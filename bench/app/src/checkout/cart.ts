import type { AppContext } from "../core/context";
import { holds, placeHold } from "../inventory/holds";
import type { Db } from "../store";

export type Cart = { id: string; customerEmail: string; checkedOutAt: number | null };

export const carts = (db: Db) => db.table<Cart>("carts");

export function openCart(ctx: AppContext, customerEmail: string): Cart {
  return carts(ctx.db).insert({ id: ctx.ids.next("crt"), customerEmail, checkedOutAt: null });
}

export async function addToCart(ctx: AppContext, cartId: string, sku: string): Promise<void> {
  carts(ctx.db).require(cartId);
  await ctx.hooks.run("checkout.addToCart.loaded");
  await placeHold(ctx, sku, cartId);
}

export function cartHolds(ctx: AppContext, cartId: string) {
  return holds(ctx.db).where((h) => h.cartId === cartId && h.releasedAt === null && h.convertedAt === null);
}
