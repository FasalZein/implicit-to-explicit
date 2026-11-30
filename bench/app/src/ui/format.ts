import { formatCents } from "../core/money";
import type { InvoiceLine } from "../invoices/invoice";
import { lineTotal } from "../invoices/totals";

export type RowView = { description: string; quantity: string; price: string; total: string };

export function rowView(line: InvoiceLine): RowView {
  return {
    description: line.description,
    quantity: String(line.quantity),
    price: formatCents(line.unitCents),
    total: formatCents(lineTotal(line)),
  };
}
