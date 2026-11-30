import type { Db } from "../store";

export type Customer = {
  id: string;
  name: string;
  email: string;
  creditLimitCents: number;
  balanceCents: number;
  importBatchId: string | null;
  version: number;
  createdAt: number;
};

export const customers = (db: Db) => db.table<Customer>("customers", ["email"]);
