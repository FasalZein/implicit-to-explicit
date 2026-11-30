import type { Db } from "../store";

export type Ticket = {
  id: string;
  customerEmail: string;
  subject: string;
  assignedTo: string | null;
  openedAt: number;
  closedAt: number | null;
  awaitingCustomerSince: number | null;
  lastReminderAt: number | null;
};

export const tickets = (db: Db) => db.table<Ticket>("tickets");
