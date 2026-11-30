import type { AppContext } from "../core/context";
import type { Invoice } from "./invoice";
import { finalizeIssue, issueInvoice } from "./service";

const NUMBERING = "invoice-numbering";

/** Entry point for staff and the editor screen. */
export function issue(ctx: AppContext, invoiceId: string): Promise<Invoice> {
  return ctx.locks.withLock(NUMBERING, () => issueInvoice(ctx, invoiceId));
}

/** Entry point for the subscription renewal job; its drafts come from the plan price list. */
export function issueRenewal(ctx: AppContext, invoiceId: string): Promise<Invoice> {
  return ctx.locks.withLock(NUMBERING, () => finalizeIssue(ctx, invoiceId));
}
