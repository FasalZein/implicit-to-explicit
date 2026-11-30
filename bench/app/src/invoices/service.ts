import type { AppContext } from "../core/context";
import { assertWithinCredit, adjustBalance } from "../customers/credit";
import { customers } from "../customers/customer";
import { DomainError } from "../store";
import { invoices, type Invoice, type InvoiceLine } from "./invoice";
import { nextInvoiceNumber } from "./numbering";
import { invoiceTotal, validateLines } from "./totals";

export function createDraft(ctx: AppContext, customerId: string, lines: InvoiceLine[]): Invoice {
  customers(ctx.db).require(customerId);
  ctx.hooks.run("invoices.createDraft.loaded");
  validateLines(lines);
  return invoices(ctx.db).insert({
    id: ctx.ids.next("inv"),
    customerId,
    status: "draft",
    number: null,
    lines,
    totalCents: invoiceTotal(lines),
    paidCents: 0,
    issuedAt: null,
    paidAt: null,
    voidedAt: null,
  });
}

export function updateDraft(ctx: AppContext, id: string, lines: InvoiceLine[]): Invoice {
  const table = invoices(ctx.db);
  const invoice = table.require(id);
  ctx.hooks.run("invoices.updateDraft.loaded");
  if (invoice.status !== "draft") throw new DomainError("invoice.not_draft", `invoice ${id} is ${invoice.status}`);
  validateLines(lines);
  return table.update(id, { lines, totalCents: invoiceTotal(lines) });
}

/** Issues a draft after the credit check. Issuing an invoice that is already out returns it unchanged. */
export async function issueInvoice(ctx: AppContext, id: string): Promise<Invoice> {
  const invoice = invoices(ctx.db).require(id);
  await ctx.hooks.run("invoices.issueInvoice.loaded");
  if (invoice.status === "issued" || invoice.status === "paid") return invoice;
  if (invoice.status !== "draft") throw new DomainError("invoice.not_draft", `invoice ${id} is ${invoice.status}`);
  assertWithinCredit(customers(ctx.db).require(invoice.customerId), invoice.totalCents);
  return finalizeIssue(ctx, id);
}

/** Assigns the number and books the amount on the customer's balance. */
export async function finalizeIssue(ctx: AppContext, id: string): Promise<Invoice> {
  const draft = invoices(ctx.db).require(id);
  await ctx.hooks.run("invoices.finalizeIssue.loaded");
  if (draft.status !== "draft") throw new DomainError("invoice.not_draft", `invoice ${id} is ${draft.status}`);
  const number = await nextInvoiceNumber(ctx);
  const issued = ctx.db.transaction(() => {
    const row = invoices(ctx.db).update(id, { status: "issued", number, issuedAt: ctx.clock.now() });
    adjustBalance(ctx, row.customerId, row.totalCents);
    return row;
  });
  const customer = customers(ctx.db).require(issued.customerId);
  ctx.outbox.send(customer.email, "invoice-issued", { number, total: String(issued.totalCents) });
  await ctx.hooks.run("invoices.finalizeIssue.called");
  return issued;
}

export function voidInvoice(ctx: AppContext, id: string): Invoice {
  return ctx.db.transaction(() => {
    const table = invoices(ctx.db);
    const invoice = table.require(id);
    ctx.hooks.run("invoices.voidInvoice.loaded");
    if (invoice.status !== "issued") throw new DomainError("invoice.not_issued", `invoice ${id} is ${invoice.status}`);
    adjustBalance(ctx, invoice.customerId, -(invoice.totalCents - invoice.paidCents));
    return table.update(id, { status: "void", voidedAt: ctx.clock.now() });
  });
}
