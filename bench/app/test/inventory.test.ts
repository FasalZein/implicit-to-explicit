import { describe, expect, test } from "bun:test";
import { addToCart, openCart } from "../src/checkout/cart";
import { checkoutCart } from "../src/checkout/checkout";
import { holds, releaseHold } from "../src/inventory/holds";
import { receiveStock, stock } from "../src/inventory/stock";
import { setup } from "./helpers";

describe("stock and checkout", () => {
  test("checkout turns holds into sales", async () => {
    const ctx = setup();
    receiveStock(ctx, "lamp", "Desk lamp", 2);
    const cart = openCart(ctx, "eve@example.com");
    await addToCart(ctx, cart.id, "lamp");
    expect(checkoutCart(ctx, cart.id)).toBe(1);
    expect(stock(ctx.db).require("lamp")).toMatchObject({ onHand: 1, available: 1 });
  });

  test("a sold-out item cannot be held, and release frees it", async () => {
    const ctx = setup();
    receiveStock(ctx, "lamp", "Desk lamp", 1);
    const a = openCart(ctx, "a@example.com");
    const b = openCart(ctx, "b@example.com");
    await addToCart(ctx, a.id, "lamp");
    await expect(addToCart(ctx, b.id, "lamp")).rejects.toThrow("sold out");
    releaseHold(ctx, holds(ctx.db).all()[0]!.id);
    await addToCart(ctx, b.id, "lamp");
    expect(stock(ctx.db).require("lamp").available).toBe(0);
  });
});
