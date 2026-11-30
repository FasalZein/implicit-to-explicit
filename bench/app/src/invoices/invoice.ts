import type { Db } from "../store";

export type InvoiceStatus = "draft" | "issued" | "paid" | "void";

export type InvoiceLine = { description: string; quantity: number; unitCents: number };

export type Invoice = {
  id: string;
  customerId: string;
  status: InvoiceStatus;
  number: string | null;
  lines: InvoiceLine[];
  totalCents: number;
  paidCents: number;
  issuedAt: number | null;
  paidAt: number | null;
  voidedAt: number | null;
};

export const invoices = (db: Db) => db.table<Invoice>("invoices", ["number"]);

export type Payment = { id: string; invoiceId: string; amountCents: number; reference: string; receivedAt: number };

export const payments = (db: Db) => db.table<Payment>("payments", ["reference"]);
