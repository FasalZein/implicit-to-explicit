import type { Db } from "../store";
import { DAY } from "../core/time";

export const PERIOD = 30 * DAY;

export type Subscription = {
  id: string;
  customerId: string;
  planId: string;
  periodEnd: number;
  paused: boolean;
  cancelAtPeriodEnd: boolean;
  endedAt: number | null;
};

export const subscriptions = (db: Db) => db.table<Subscription>("subscriptions");
