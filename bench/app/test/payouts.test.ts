import { describe, expect, test } from "bun:test";
import { balanceOf } from "../src/payouts/ledger";
import { recordSale } from "../src/payouts/sales";
import { weeklyPayouts } from "../src/payouts/scheduler";
import { setup } from "./helpers";

describe("payouts", () => {
  test("the weekly run pays the balance and zeroes it", async () => {
    const ctx = setup();
    recordSale(ctx, { orderId: "o1", sellerId: "s1", grossCents: 10_000, feeCents: 1_000 });
    recordSale(ctx, { orderId: "o2", sellerId: "s1", grossCents: 5_000, feeCents: 500 });
    const done = await weeklyPayouts(ctx, ["s1", "s2"]);
    expect(done.map((p) => p.amountCents)).toEqual([13_500]);
    expect(balanceOf(ctx, "s1")).toBe(0);
    expect(await weeklyPayouts(ctx, ["s1"])).toEqual([]);
  });
});
