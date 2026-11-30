import type { AppContext } from "../core/context";
import { UniqueViolation, type Db } from "../store";

export type LedgerEntry = { id: string; sellerId: string; amountCents: number; sourceRef: string; at: number };

export const ledger = (db: Db) => db.table<LedgerEntry>("seller_ledger", ["sourceRef"]);

/** Adds an entry once per sourceRef; returns false when the source was booked before. */
export function addEntry(ctx: AppContext, entry: Omit<LedgerEntry, "id" | "at">): boolean {
  try {
    ledger(ctx.db).insert({ id: ctx.ids.next("led"), at: ctx.clock.now(), ...entry });
    ctx.hooks.run("payouts.addEntry.saved");
    return true;
  } catch (error) {
    if (error instanceof UniqueViolation) return false;
    throw error;
  }
}

export function balanceOf(ctx: AppContext, sellerId: string): number {
  return ledger(ctx.db)
    .where((e) => e.sellerId === sellerId)
    .reduce((sum, e) => sum + e.amountCents, 0);
}
