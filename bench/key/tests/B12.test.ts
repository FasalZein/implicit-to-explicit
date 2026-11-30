import { expect, test } from "bun:test";
import { createContext } from "../../app/src/core/context";
import { holds, placeHold } from "../../app/src/inventory/holds";
import { receiveStock } from "../../app/src/inventory/stock";

test("B12: two carts holding the last unit at the same moment get one hold between them", async () => {
  const ctx = createContext();
  receiveStock(ctx, "lamp", "Desk lamp", 1);
  let second: Promise<unknown> = Promise.resolve();
  ctx.hooks.once("inventory.placeHold.loaded", () => {
    second = placeHold(ctx, "lamp", "crt_b").catch((e) => e);
  });
  await placeHold(ctx, "lamp", "crt_a").catch((e) => e);
  await second;
  expect(holds(ctx.db).count((h) => h.releasedAt === null)).toBe(1);
});
