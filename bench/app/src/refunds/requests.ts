import type { AppContext } from "../core/context";
import { invoices } from "../invoices/invoice";
import { DomainError } from "../store";
import { refunds, type Refund } from "./refund";

export type RefundRequest = { invoiceId: string; amountCents: number; reason: string; requestedBy: string };

function checkAmount(ctx: AppContext, invoiceId: string, amountCents: number): void {
  const invoice = invoices(ctx.db).require(invoiceId);
  ctx.hooks.run("refunds.checkAmount.loaded");
  if (invoice.status !== "paid") throw new DomainError("refund.invoice_not_paid", `invoice ${invoiceId} is ${invoice.status}`);
  if (!(amountCents > 0) || amountCents > invoice.paidCents) throw new DomainError("refund.amount", `bad amount ${amountCents}`);
}

export function requestRefund(ctx: AppContext, input: RefundRequest): Refund {
  checkAmount(ctx, input.invoiceId, input.amountCents);
  return refunds(ctx.db).insert({
    id: ctx.ids.next("ref"),
    ...input,
    requestedAt: ctx.clock.now(),
    approvedBy: null,
    approvedAt: null,
    rejectedAt: null,
    executedAt: null,
    gatewayRef: null,
    attempts: 0,
  });
}

export function editRefund(ctx: AppContext, id: string, changes: { amountCents?: number; reason?: string }): Refund {
  const table = refunds(ctx.db);
  const refund = table.require(id);
  ctx.hooks.run("refunds.editRefund.loaded");
  if (refund.approvedAt !== null || refund.rejectedAt !== null) throw new DomainError("refund.decided", `refund ${id} is decided`);
  const amountCents = changes.amountCents ?? refund.amountCents;
  checkAmount(ctx, refund.invoiceId, amountCents);
  return table.update(id, { amountCents, reason: changes.reason ?? refund.reason });
}

export function rejectRefund(ctx: AppContext, id: string, staffId: string): Refund {
  const table = refunds(ctx.db);
  const refund = table.require(id);
  ctx.hooks.run("refunds.rejectRefund.loaded");
  if (refund.approvedAt !== null || refund.rejectedAt !== null) throw new DomainError("refund.decided", `refund ${id} is decided`);
  ctx.log.info("refund.rejected", { refundId: id, staffId });
  return table.update(id, { rejectedAt: ctx.clock.now() });
}
