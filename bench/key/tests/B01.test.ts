import { expect, test } from "bun:test";
import { createContext } from "../../app/src/core/context";
import { createCustomer } from "../../app/src/customers/repo";
import { issue } from "../../app/src/invoices/desk";
import { createDraft, voidInvoice } from "../../app/src/invoices/service";
import { recordPayment } from "../../app/src/invoices/payments";
import { invoices } from "../../app/src/invoices/invoice";

test("B01: a payment that arrives for a voided invoice is refused and the invoice stays void", async () => {
  const ctx = createContext();
  const c = createCustomer(ctx, { name: "Rhea Holt", email: "rhea@example.com" });
  const inv = await issue(ctx, createDraft(ctx, c.id, [{ description: "Cabinet", quantity: 1, unitCents: 4_500 }]).id);
  voidInvoice(ctx, inv.id);
  let refused = false;
  try {
    recordPayment(ctx, inv.id, 4_500, "late-transfer");
  } catch {
    refused = true;
  }
  expect(refused).toBe(true);
  expect(invoices(ctx.db).require(inv.id).status).toBe("void");
});
