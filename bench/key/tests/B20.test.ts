import { expect, test } from "bun:test";
import { createContext } from "../../app/src/core/context";
import { checkoutCart } from "../../app/src/checkout/checkout";
import { addToCart, openCart } from "../../app/src/checkout/cart";
import { holds } from "../../app/src/inventory/holds";
import { receiveStock, stock } from "../../app/src/inventory/stock";

test("B20: an item added to a cart that is checked out takes no unit from stock", async () => {
  const ctx = createContext();
  receiveStock(ctx, "lamp", "Desk lamp", 3);
  const cart = openCart(ctx, "rhea@example.com");
  await addToCart(ctx, cart.id, "lamp");
  checkoutCart(ctx, cart.id);
  await addToCart(ctx, cart.id, "lamp").catch(() => undefined);
  expect(holds(ctx.db).count((h) => h.releasedAt === null && h.convertedAt === null)).toBe(0);
  expect(stock(ctx.db).require("lamp").available).toBe(2);
});

test("B20: a checkout that lands while an item is being added leaves no hold on the checked-out cart", async () => {
  const ctx = createContext();
  receiveStock(ctx, "lamp", "Desk lamp", 3);
  const cart = openCart(ctx, "rhea@example.com");
  await addToCart(ctx, cart.id, "lamp");
  ctx.hooks.once("inventory.placeHold.loaded", () => {
    checkoutCart(ctx, cart.id);
  });
  await addToCart(ctx, cart.id, "lamp").catch(() => undefined);
  expect(holds(ctx.db).count((h) => h.releasedAt === null && h.convertedAt === null)).toBe(0);
  expect(stock(ctx.db).require("lamp").available).toBe(2);
});
