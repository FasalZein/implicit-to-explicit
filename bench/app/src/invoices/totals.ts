import { DomainError } from "../store";
import type { InvoiceLine } from "./invoice";

export function lineTotal(line: InvoiceLine): number {
  return Math.round(line.quantity * line.unitCents);
}

export function invoiceTotal(lines: readonly InvoiceLine[]): number {
  return lines.reduce((sum, line) => sum + lineTotal(line), 0);
}

export function validateLines(lines: readonly InvoiceLine[]): void {
  if (lines.length === 0) throw new DomainError("invoice.empty", "an invoice needs at least one line");
  for (const line of lines) {
    if (!(line.quantity > 0)) throw new DomainError("invoice.quantity", `bad quantity ${line.quantity}`);
    if (!(line.unitCents >= 0)) throw new DomainError("invoice.price", `bad unit price ${line.unitCents}`);
  }
}
