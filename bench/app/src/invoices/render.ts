import { formatCents } from "../core/money";
import type { Customer } from "../customers/customer";
import type { Invoice } from "./invoice";
import { lineTotal } from "./totals";

export function renderInvoice(invoice: Invoice, customer: Customer): string {
  const head = [`Invoice ${invoice.number ?? "(draft)"}`, customer.name, customer.email, ""];
  const lines = invoice.lines.map((l) => `${l.quantity} x ${l.description}  ${formatCents(lineTotal(l))}`);
  return [...head, ...lines, "", `Total ${formatCents(invoice.totalCents)}`].join("\n");
}
