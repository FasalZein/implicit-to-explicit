import type { AppContext } from "../core/context";
import { issue } from "../invoices/desk";
import type { InvoiceLine } from "../invoices/invoice";
import { updateDraft } from "../invoices/service";

/** What the invoice editor screen needs from the server. */
export interface InvoiceApi {
  saveDraft(invoiceId: string, lines: InvoiceLine[]): Promise<{ lines: InvoiceLine[]; totalCents: number }>;
  issue(invoiceId: string): Promise<{ number: string }>;
}

/** In-process adapter used by the desktop build and by tests. */
export function inProcessApi(ctx: AppContext): InvoiceApi {
  return {
    async saveDraft(invoiceId, lines) {
      const saved = updateDraft(ctx, invoiceId, lines);
      await ctx.hooks.run("ui.saveDraft.saved");
      return { lines: saved.lines, totalCents: saved.totalCents };
    },
    async issue(invoiceId) {
      const issued = await issue(ctx, invoiceId);
      await ctx.hooks.run("ui.issue.called");
      if (issued.number === null) throw new Error(`invoice ${invoiceId} has no number after issue`);
      return { number: issued.number };
    },
  };
}
