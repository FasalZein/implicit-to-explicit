import { describe, expect, test } from "bun:test";
import { customers } from "../src/customers/customer";
import { importCustomers } from "../src/imports/runner";
import { setup } from "./helpers";

describe("customer import", () => {
  test("a valid file creates every customer", () => {
    const ctx = setup();
    const r = importCustomers(ctx, "march.csv", "name,email,credit_limit\nOla Reed,ola@example.com,100\nBo Lind,bo@example.com,\n");
    expect(r).toEqual({ ok: true, imported: 2 });
    expect(customers(ctx.db).all().map((c) => c.creditLimitCents)).toEqual([10_000, 500_000]);
  });

  test("a bad row is reported with its line", () => {
    const ctx = setup();
    const r = importCustomers(ctx, "april.csv", "name,email\nOla Reed,not-an-email\n");
    expect(r).toEqual({ ok: false, error: "line 2: bad email not-an-email" });
  });
});
