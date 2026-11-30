import { expect, test } from "bun:test";
import { createContext } from "../../app/src/core/context";
import { createCustomer } from "../../app/src/customers/repo";
import { issue } from "../../app/src/invoices/desk";
import { recordPayment } from "../../app/src/invoices/payments";
import { createDraft } from "../../app/src/invoices/service";
import { refunds } from "../../app/src/refunds/refund";
import { editRefund, requestRefund } from "../../app/src/refunds/requests";

test("B17: the refunds requested on one invoice never add up to more than was paid", async () => {
  const ctx = createContext();
  const c = createCustomer(ctx, { name: "Rhea Holt", email: "rhea@example.com" });
  const inv = await issue(ctx, createDraft(ctx, c.id, [{ description: "Cabinet", quantity: 1, unitCents: 10_000 }]).id);
  recordPayment(ctx, inv.id, 10_000, "bank-1");
  const first = requestRefund(ctx, { invoiceId: inv.id, amountCents: 6_000, reason: "scratch", requestedBy: "stf_a" });
  try {
    requestRefund(ctx, { invoiceId: inv.id, amountCents: 6_000, reason: "dent", requestedBy: "stf_a" });
  } catch {
    // refusing the second request is the expected outcome
  }
  try {
    editRefund(ctx, first.id, { amountCents: 9_000 });
  } catch {
    // refusing the raise is fine too
  }
  const open = refunds(ctx.db).where((r) => r.invoiceId === inv.id && r.rejectedAt === null);
  expect(open.reduce((sum, r) => sum + r.amountCents, 0)).toBeLessThanOrEqual(10_000);
});
