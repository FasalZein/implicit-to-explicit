import { expect, test } from "bun:test";
import { createContext } from "../../app/src/core/context";
import { customers } from "../../app/src/customers/customer";
import { createCustomer } from "../../app/src/customers/repo";
import { issue } from "../../app/src/invoices/desk";
import { createDraft, updateDraft } from "../../app/src/invoices/service";

test("B18: a draft raised while it is being issued is not issued past the credit limit", async () => {
  const ctx = createContext();
  const c = createCustomer(ctx, { name: "Lena Moss", email: "lena@example.com", creditLimitCents: 10_000 });
  const d = createDraft(ctx, c.id, [{ description: "Chair", quantity: 1, unitCents: 1_000 }]);
  // the editor saves a larger draft after the desk loaded the invoice and before it checked the credit
  ctx.hooks.once("invoices.issueInvoice.loaded", () => {
    updateDraft(ctx, d.id, [{ description: "Sofa", quantity: 1, unitCents: 50_000 }]);
  });
  await issue(ctx, d.id).catch(() => undefined);
  const after = customers(ctx.db).require(c.id);
  expect(after.balanceCents).toBeLessThanOrEqual(after.creditLimitCents);
});
