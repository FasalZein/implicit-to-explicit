import type { Db } from "../store";

export type Refund = {
  id: string;
  invoiceId: string;
  amountCents: number;
  reason: string;
  requestedBy: string;
  requestedAt: number;
  approvedBy: string | null;
  approvedAt: number | null;
  rejectedAt: number | null;
  executedAt: number | null;
  gatewayRef: string | null;
  attempts: number;
};

export const refunds = (db: Db) => db.table<Refund>("refunds");
