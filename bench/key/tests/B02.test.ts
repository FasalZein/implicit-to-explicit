import { expect, test } from "bun:test";
import { createContext } from "../../app/src/core/context";
import { createCustomer } from "../../app/src/customers/repo";
import { issue } from "../../app/src/invoices/desk";
import { createDraft } from "../../app/src/invoices/service";
import { recordPayment } from "../../app/src/invoices/payments";
import { approvalQueue, approveRefund } from "../../app/src/refunds/approval";
import { editRefund, requestRefund } from "../../app/src/refunds/requests";
import { refunds } from "../../app/src/refunds/refund";
async function paidInvoice(ctx: ReturnType<typeof createContext>, cents: number) {
  const c = createCustomer(ctx, { name: "Rhea Holt", email: "rhea@example.com" });
  const inv = await issue(ctx, createDraft(ctx, c.id, [{ description: "Cabinet", quantity: 1, unitCents: cents }]).id);
  return recordPayment(ctx, inv.id, cents, "bank-1");
}

test("B02: approving what the approver saw does not approve an amount changed after they looked", async () => {
  const ctx = createContext();
  const inv = await paidInvoice(ctx, 10_000);
  const r = requestRefund(ctx, { invoiceId: inv.id, amountCents: 2_000, reason: "scratch", requestedBy: "stf_a" });
  const seen = approvalQueue(ctx)[0]!;
  editRefund(ctx, r.id, { amountCents: 9_000 });
  try {
    approveRefund(ctx, seen, "stf_b");
  } catch {
    // refusing is the expected outcome
  }
  const row = refunds(ctx.db).require(r.id);
  expect(row.approvedAt === null || row.amountCents === seen.amountCents).toBe(true);
});
