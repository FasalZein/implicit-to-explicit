import type { AppContext } from "../core/context";
import { MINUTE } from "../core/time";
import { DomainError, type Db } from "../store";
import { stock } from "./stock";

export const HOLD_TIME = 30 * MINUTE;

export type Hold = { id: string; sku: string; cartId: string; until: number; releasedAt: number | null; convertedAt: number | null };

export const holds = (db: Db) => db.table<Hold>("stock_holds");

export async function placeHold(ctx: AppContext, sku: string, cartId: string): Promise<Hold> {
  const item = stock(ctx.db).require(sku);
  if (item.available <= 0) throw new DomainError("stock.unavailable", `${sku} is sold out`);
  await ctx.hooks.run("inventory.placeHold.loaded");
  return ctx.db.transaction(() => {
    stock(ctx.db).update(sku, { available: item.available - 1 });
    return holds(ctx.db).insert({ id: ctx.ids.next("hld"), sku, cartId, until: ctx.clock.now() + HOLD_TIME, releasedAt: null, convertedAt: null });
  });
}

export function releaseHold(ctx: AppContext, holdId: string): void {
  ctx.db.transaction(() => {
    const hold = holds(ctx.db).require(holdId);
    ctx.hooks.run("inventory.releaseHold.loaded");
    if (hold.releasedAt !== null || hold.convertedAt !== null) return;
    holds(ctx.db).update(holdId, { releasedAt: ctx.clock.now() });
    const item = stock(ctx.db).require(hold.sku);
    stock(ctx.db).update(hold.sku, { available: item.available + 1 });
  });
}
