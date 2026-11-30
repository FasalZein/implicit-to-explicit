import { describe, expect, test } from "bun:test";
import { quote } from "../src/pricing/quote";
import { importRates } from "../src/pricing/rates";
import { setup } from "./helpers";

describe("pricing", () => {
  test("quotes use the imported rate and follow a new feed", () => {
    const ctx = setup();
    importRates(ctx, { USD: 1.1, GBP: 0.85 });
    expect(quote(ctx, 1_000, "USD").amount).toBe(1_100);
    importRates(ctx, { USD: 1.2 });
    expect(quote(ctx, 1_000, "USD").amount).toBe(1_200);
    expect(quote(ctx, 1_000, "EUR").amount).toBe(1_000);
  });
});
