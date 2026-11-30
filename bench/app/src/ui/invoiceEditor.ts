import type { InvoiceLine } from "../invoices/invoice";
import { invoiceTotal } from "../invoices/totals";
import { formatCents } from "../core/money";
import type { InvoiceApi } from "./api";
import { rowView, type RowView } from "./format";

export type EditorView = { rows: RowView[]; total: string; banner: string; canIssue: boolean; number: string | null };

/** View logic of the invoice editor screen. Autosave calls save() after each pause in typing. */
export class InvoiceEditor {
  lines: InvoiceLine[];
  dirty = false;
  saving = false;
  error: string | null = null;
  number: string | null = null;
  private readonly api: InvoiceApi;
  readonly invoiceId: string;

  constructor(api: InvoiceApi, invoiceId: string, lines: InvoiceLine[]) {
    this.api = api;
    this.invoiceId = invoiceId;
    this.lines = lines;
  }

  editLine(index: number, patch: Partial<InvoiceLine>): void {
    this.lines = this.lines.map((line, i) => (i === index ? { ...line, ...patch } : line));
    this.dirty = true;
  }

  addLine(line: InvoiceLine): void {
    this.lines = [...this.lines, line];
    this.dirty = true;
  }

  removeLine(index: number): void {
    this.lines = this.lines.filter((_, i) => i !== index);
    this.dirty = true;
  }

  async save(): Promise<void> {
    this.saving = true;
    this.error = null;
    try {
      const saved = await this.api.saveDraft(this.invoiceId, this.lines);
      this.lines = saved.lines;
      this.dirty = false;
    } catch (error) {
      this.error = error instanceof Error ? error.message : String(error);
    } finally {
      this.saving = false;
    }
  }

  async issue(): Promise<void> {
    if (this.dirty) await this.save();
    if (this.error !== null) return;
    const result = await this.api.issue(this.invoiceId);
    this.number = result.number;
  }

  view(): EditorView {
    const banner = this.error ?? (this.saving ? "Saving…" : this.dirty ? "Unsaved changes" : "All changes saved");
    return {
      rows: this.lines.map(rowView),
      total: formatCents(invoiceTotal(this.lines)),
      banner,
      canIssue: this.number === null && this.lines.length > 0,
      number: this.number,
    };
  }
}
