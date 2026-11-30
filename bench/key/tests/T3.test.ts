import { expect, test } from "bun:test";
import { createContext } from "../../app/src/core/context";
import { balanceOf } from "../../app/src/payouts/ledger";
import { recordSale } from "../../app/src/payouts/sales";

test("T3: a sale event delivered twice is booked once", () => {
  const ctx = createContext();
  const event = { orderId: "o1", sellerId: "s1", grossCents: 10_000, feeCents: 1_000 };
  recordSale(ctx, event);
  recordSale(ctx, event);
  expect(balanceOf(ctx, "s1")).toBe(9_000);
});
