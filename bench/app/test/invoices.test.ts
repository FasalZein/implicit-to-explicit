import { describe, expect, test } from "bun:test";
import { createCustomer } from "../src/customers/repo";
import { customers } from "../src/customers/customer";
import { issue } from "../src/invoices/desk";
import { recordPayment } from "../src/invoices/payments";
import { createDraft, voidInvoice } from "../src/invoices/service";
import { renderInvoice } from "../src/invoices/render";
import { setup } from "./helpers";

describe("invoices", () => {
  test("issuing assigns consecutive numbers and books the balance", async () => {
    const ctx = setup();
    const c = createCustomer(ctx, { name: "Lena Moss", email: "lena@example.com" });
    const a = await issue(ctx, createDraft(ctx, c.id, [{ description: "Chair", quantity: 2, unitCents: 4_500 }]).id);
    const b = await issue(ctx, createDraft(ctx, c.id, [{ description: "Table", quantity: 1, unitCents: 12_000 }]).id);
    expect([a.number, b.number]).toEqual(["INV-00001", "INV-00002"]);
    expect(customers(ctx.db).require(c.id).balanceCents).toBe(21_000);
  });

  test("full payment settles the invoice", async () => {
    const ctx = setup();
    const c = createCustomer(ctx, { name: "Lena Moss", email: "lena@example.com" });
    const inv = await issue(ctx, createDraft(ctx, c.id, [{ description: "Chair", quantity: 1, unitCents: 4_500 }]).id);
    recordPayment(ctx, inv.id, 2_000, "bank-1");
    const paid = recordPayment(ctx, inv.id, 2_500, "bank-2");
    expect(paid.status).toBe("paid");
    expect(customers(ctx.db).require(c.id).balanceCents).toBe(0);
  });

  test("issuing over the credit limit is refused", async () => {
    const ctx = setup();
    const c = createCustomer(ctx, { name: "Lena Moss", email: "lena@example.com", creditLimitCents: 1_000 });
    const draft = createDraft(ctx, c.id, [{ description: "Sofa", quantity: 1, unitCents: 5_000 }]);
    await expect(issue(ctx, draft.id)).rejects.toThrow("credit limit");
  });

  test("voiding releases the open amount", async () => {
    const ctx = setup();
    const c = createCustomer(ctx, { name: "Lena Moss", email: "lena@example.com" });
    const inv = await issue(ctx, createDraft(ctx, c.id, [{ description: "Chair", quantity: 1, unitCents: 4_500 }]).id);
    voidInvoice(ctx, inv.id);
    expect(customers(ctx.db).require(c.id).balanceCents).toBe(0);
    expect(renderInvoice(inv, c)).toContain("INV-00001");
  });
});
