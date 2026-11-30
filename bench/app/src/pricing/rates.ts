import type { AppContext } from "../core/context";
import type { Db } from "../store";

export type Rate = { id: string; perEuro: number; updatedAt: number; source: "feed" | "manual" };

export const rates = (db: Db) => db.table<Rate>("fx_rates");

const memo = new WeakMap<Db, Map<string, number>>();

function memoFor(db: Db): Map<string, number> {
  let m = memo.get(db);
  if (m === undefined) {
    m = new Map();
    memo.set(db, m);
  }
  return m;
}

export function rateFor(ctx: AppContext, currency: string): number {
  const m = memoFor(ctx.db);
  const hit = m.get(currency);
  if (hit !== undefined) return hit;
  const value = rates(ctx.db).require(currency).perEuro;
  ctx.hooks.run("pricing.rateFor.loaded");
  m.set(currency, value);
  return value;
}

export function forgetRate(ctx: AppContext, currency: string): void {
  memoFor(ctx.db).delete(currency);
}

/** Nightly feed import. */
export function importRates(ctx: AppContext, feed: Record<string, number>): void {
  ctx.db.transaction(() => {
    for (const [currency, perEuro] of Object.entries(feed)) {
      rates(ctx.db).upsert({ id: currency, perEuro, updatedAt: ctx.clock.now(), source: "feed" });
    }
  });
  ctx.hooks.run("pricing.importRates.saved");
  for (const currency of Object.keys(feed)) forgetRate(ctx, currency);
}
