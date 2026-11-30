import { expect, test } from "bun:test";
import { createContext } from "../../app/src/core/context";
import { createCustomer } from "../../app/src/customers/repo";
import { issue } from "../../app/src/invoices/desk";
import { createDraft } from "../../app/src/invoices/service";
import { type Invoice } from "../../app/src/invoices/invoice";

test("T1: two invoices issued at the same moment get different numbers", async () => {
  const ctx = createContext();
  const c = createCustomer(ctx, { name: "Rhea Holt", email: "rhea@example.com" });
  const d1 = createDraft(ctx, c.id, [{ description: "A", quantity: 1, unitCents: 100 }]);
  const d2 = createDraft(ctx, c.id, [{ description: "B", quantity: 1, unitCents: 100 }]);
  let second: Promise<Invoice> | undefined;
  ctx.hooks.once("invoices.nextInvoiceNumber.loaded", async () => {
    second = issue(ctx, d2.id);
    // let the second issue run as far as it can before the first one writes the number
    for (let i = 0; i < 50; i++) await Promise.resolve();
  });
  const a = await issue(ctx, d1.id);
  const b = await second!;
  expect(a.number).not.toBe(b.number);
});

