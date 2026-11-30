import { expect, test } from "bun:test";
import { createContext } from "../../app/src/core/context";
import { recordSale } from "../../app/src/payouts/sales";
import { payOutSeller } from "../../app/src/payouts/scheduler";

test("B04: two scheduler nodes paying the same seller and week transfer the money once", async () => {
  const ctx = createContext();
  recordSale(ctx, { orderId: "o1", sellerId: "s1", grossCents: 10_000, feeCents: 1_000 });
  let second: Promise<unknown> = Promise.resolve();
  ctx.hooks.once("payouts.payOutSeller.loaded", () => {
    second = payOutSeller(ctx, "s1", "2026-W09").catch((e) => e);
  });
  await payOutSeller(ctx, "s1", "2026-W09").catch((e) => e);
  await second;
  expect(ctx.gateway.transfers.length).toBe(1);
});
