import type { AppContext } from "../core/context";
import { holds } from "../inventory/holds";
import { stock } from "../inventory/stock";
import { DomainError } from "../store";
import { cartHolds, carts } from "./cart";

export function checkoutCart(ctx: AppContext, cartId: string): number {
  return ctx.db.transaction(() => {
    const cart = carts(ctx.db).require(cartId);
    ctx.hooks.run("checkout.checkoutCart.loaded");
    if (cart.checkedOutAt !== null) throw new DomainError("cart.done", `cart ${cartId} is checked out`);
    const open = cartHolds(ctx, cartId);
    if (open.length === 0) throw new DomainError("cart.empty", `cart ${cartId} has no items`);
    for (const hold of open) {
      holds(ctx.db).update(hold.id, { convertedAt: ctx.clock.now() });
      const item = stock(ctx.db).require(hold.sku);
      stock(ctx.db).update(hold.sku, { onHand: item.onHand - 1 });
    }
    carts(ctx.db).update(cartId, { checkedOutAt: ctx.clock.now() });
    return open.length;
  });
}
