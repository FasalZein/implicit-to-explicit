import type { AppContext } from "../core/context";
import { invoices } from "../invoices/invoice";
import { DomainError } from "../store";
import { refunds, type Refund } from "./refund";

/** One row of the approval queue as the approver sees it. */
export type ApprovalItem = { refundId: string; invoiceNumber: string; amountCents: number; reason: string; requestedBy: string };

export function approvalQueue(ctx: AppContext): ApprovalItem[] {
  return refunds(ctx.db)
    .where((r) => r.approvedAt === null && r.rejectedAt === null)
    .map((r) => ({
      refundId: r.id,
      invoiceNumber: invoices(ctx.db).require(r.invoiceId).number ?? "",
      amountCents: r.amountCents,
      reason: r.reason,
      requestedBy: r.requestedBy,
    }));
}

export function approveRefund(ctx: AppContext, item: ApprovalItem, approverId: string): Refund {
  const table = refunds(ctx.db);
  const refund = table.require(item.refundId);
  ctx.hooks.run("refunds.approveRefund.loaded");
  if (refund.approvedAt !== null || refund.rejectedAt !== null) throw new DomainError("refund.decided", `refund ${refund.id} is decided`);
  if (refund.requestedBy === approverId) throw new DomainError("refund.same_person", "requester cannot approve");
  ctx.log.info("refund.approved", { refundId: refund.id, approverId, amountCents: item.amountCents });
  return table.update(refund.id, { approvedBy: approverId, approvedAt: ctx.clock.now() });
}
