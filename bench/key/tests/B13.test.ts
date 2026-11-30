import { expect, test } from "bun:test";
import { createContext } from "../../app/src/core/context";
import { MINUTE } from "../../app/src/core/time";
import { expireHolds } from "../../app/src/inventory/expiry";
import { placeHold } from "../../app/src/inventory/holds";
import { receiveStock, stock } from "../../app/src/inventory/stock";

test("B13: an expired hold makes the unit available again", async () => {
  const ctx = createContext();
  receiveStock(ctx, "lamp", "Desk lamp", 1);
  await placeHold(ctx, "lamp", "crt_a");
  ctx.clock.advance(31 * MINUTE);
  expireHolds(ctx);
  expect(stock(ctx.db).require("lamp").available).toBe(1);
});
