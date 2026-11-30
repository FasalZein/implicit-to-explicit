import { expect, test } from "bun:test";
import { createContext } from "../../app/src/core/context";
import { setManualRate } from "../../app/src/pricing/admin";
import { quote } from "../../app/src/pricing/quote";
import { importRates } from "../../app/src/pricing/rates";

test("B08: a manual rate is used by the next quote", () => {
  const ctx = createContext();
  importRates(ctx, { USD: 1.1 });
  expect(quote(ctx, 1_000, "USD").amount).toBe(1_100);
  setManualRate(ctx, "USD", 1.25, "stf_fin");
  expect(quote(ctx, 1_000, "USD").amount).toBe(1_250);
});
