import type { AppContext } from "../core/context";
import { adjustBalance } from "../customers/credit";
import { DomainError } from "../store";
import { invoices, payments, type Invoice } from "./invoice";

/** Books a bank or card payment against an invoice. The reference is unique per payment. */
export function recordPayment(ctx: AppContext, invoiceId: string, amountCents: number, reference: string): Invoice {
  if (!(amountCents > 0)) throw new DomainError("payment.amount", `bad amount ${amountCents}`);
  return ctx.db.transaction(() => {
    const table = invoices(ctx.db);
    const invoice = table.require(invoiceId);
    ctx.hooks.run("invoices.recordPayment.loaded");
    if (invoice.status === "draft") throw new DomainError("invoice.not_issued", `invoice ${invoiceId} is a draft`);
    if (invoice.status === "paid") throw new DomainError("invoice.already_paid", `invoice ${invoiceId} is paid`);
    payments(ctx.db).insert({ id: ctx.ids.next("pay"), invoiceId, amountCents, reference, receivedAt: ctx.clock.now() });
    adjustBalance(ctx, invoice.customerId, -amountCents);
    const paidCents = invoice.paidCents + amountCents;
    const settled = paidCents >= invoice.totalCents;
    return table.update(invoiceId, {
      paidCents,
      status: settled ? "paid" : invoice.status,
      paidAt: settled ? ctx.clock.now() : null,
    });
  });
}
