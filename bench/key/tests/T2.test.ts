import { expect, test } from "bun:test";
import { createContext } from "../../app/src/core/context";
import { createCustomer } from "../../app/src/customers/repo";
import { issue } from "../../app/src/invoices/desk";
import { createDraft } from "../../app/src/invoices/service";
import { recordPayment } from "../../app/src/invoices/payments";
import { approvalQueue, approveRefund } from "../../app/src/refunds/approval";
import { requestRefund } from "../../app/src/refunds/requests";
import { runRefund } from "../../app/src/refunds/worker";
async function paidInvoice(ctx: ReturnType<typeof createContext>, cents: number) {
  const c = createCustomer(ctx, { name: "Rhea Holt", email: "rhea@example.com" });
  const inv = await issue(ctx, createDraft(ctx, c.id, [{ description: "Cabinet", quantity: 1, unitCents: cents }]).id);
  return recordPayment(ctx, inv.id, cents, "bank-1");
}

test("T2: two workers running the same refund at once send it once", async () => {
  const ctx = createContext();
  const inv = await paidInvoice(ctx, 10_000);
  const r = requestRefund(ctx, { invoiceId: inv.id, amountCents: 3_000, reason: "late", requestedBy: "stf_a" });
  approveRefund(ctx, approvalQueue(ctx)[0]!, "stf_b");
  let second: Promise<unknown> = Promise.resolve();
  ctx.hooks.once("refunds.executeRefund.called", () => {
    second = runRefund(ctx, r.id);
  });
  await runRefund(ctx, r.id);
  await second;
  expect(ctx.gateway.refunds.length).toBe(1);
});
