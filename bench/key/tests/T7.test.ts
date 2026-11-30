import { expect, test } from "bun:test";
import { createContext } from "../../app/src/core/context";
import { customers } from "../../app/src/customers/customer";
import { createCustomer } from "../../app/src/customers/repo";
import { invoices } from "../../app/src/invoices/invoice";
import { sequences } from "../../app/src/invoices/numbering";
import { createDraft } from "../../app/src/invoices/service";
import { inProcessApi } from "../../app/src/ui/api";
import { InvoiceEditor } from "../../app/src/ui/invoiceEditor";

test("T7: a double click on issue issues the invoice once", async () => {
  const ctx = createContext();
  const c = createCustomer(ctx, { name: "Uma Pike", email: "uma@example.com" });
  const d = createDraft(ctx, c.id, [{ description: "Shelf", quantity: 1, unitCents: 2_000 }]);
  const editor = new InvoiceEditor(inProcessApi(ctx), d.id, d.lines);
  await Promise.all([editor.issue(), editor.issue()]);
  expect(sequences(ctx.db).require("invoice").value).toBe(1);
  expect(invoices(ctx.db).require(d.id).number).toBe("INV-00001");
  expect(customers(ctx.db).require(c.id).balanceCents).toBe(2_000);
});
