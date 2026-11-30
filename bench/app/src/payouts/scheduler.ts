import type { AppContext } from "../core/context";
import { weekLabel } from "../core/time";
import { addEntry, balanceOf } from "./ledger";
import { payoutClaims, payouts, type Payout } from "./payout";

/** Pays a seller's balance for a period. Runs from the weekly job on every scheduler node. */
export async function payOutSeller(ctx: AppContext, sellerId: string, period: string): Promise<Payout | null> {
  const claimed = payoutClaims(ctx.db).count((c) => c.sellerId === sellerId && c.period === period) > 0;
  if (claimed) return null;
  const amountCents = balanceOf(ctx, sellerId);
  if (amountCents <= 0) return null;
  await ctx.hooks.run("payouts.payOutSeller.loaded");
  const transferRef = await ctx.gateway.transfer({ payee: sellerId, amountCents });
  await ctx.hooks.run("payouts.payOutSeller.called");
  return ctx.db.transaction(() => {
    payoutClaims(ctx.db).insert({ id: ctx.ids.next("pcl"), sellerId, period });
    addEntry(ctx, { sellerId, amountCents: -amountCents, sourceRef: `payout:${period}:${sellerId}` });
    return payouts(ctx.db).insert({ id: ctx.ids.next("po"), sellerId, period, amountCents, transferRef, createdAt: ctx.clock.now() });
  });
}

export async function weeklyPayouts(ctx: AppContext, sellerIds: readonly string[]): Promise<Payout[]> {
  const period = weekLabel(ctx.clock.now());
  const done: Payout[] = [];
  for (const sellerId of sellerIds) {
    const payout = await payOutSeller(ctx, sellerId, period);
    if (payout !== null) done.push(payout);
  }
  return done;
}
