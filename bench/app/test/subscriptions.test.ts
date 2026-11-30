import { describe, expect, test } from "bun:test";
import { DAY } from "../src/core/time";
import { createCustomer } from "../src/customers/repo";
import { invoices } from "../src/invoices/invoice";
import { hasAccess } from "../src/subscriptions/access";
import { cancelAtPeriodEnd, pause, resume, subscribe } from "../src/subscriptions/actions";
import { renewDue } from "../src/subscriptions/renewal";
import { subscriptions } from "../src/subscriptions/subscription";
import { setup } from "./helpers";

describe("subscriptions", () => {
  test("a due subscription is invoiced and extended", async () => {
    const ctx = setup();
    const c = createCustomer(ctx, { name: "Ida Fern", email: "ida@example.com" });
    const s = subscribe(ctx, c.id, "team");
    ctx.clock.advance(31 * DAY);
    await renewDue(ctx);
    expect(invoices(ctx.db).all().map((i) => [i.status, i.totalCents])).toEqual([["issued", 4_900]]);
    expect(subscriptions(ctx.db).require(s.id).periodEnd).toBeGreaterThan(ctx.clock.now());
  });

  test("cancel at period end ends the subscription", async () => {
    const ctx = setup();
    const c = createCustomer(ctx, { name: "Ida Fern", email: "ida@example.com" });
    const s = subscribe(ctx, c.id, "basic");
    cancelAtPeriodEnd(ctx, s.id);
    ctx.clock.advance(31 * DAY);
    await renewDue(ctx);
    expect(hasAccess(ctx, c.id)).toBe(false);
  });

  test("a paused subscription is not invoiced", async () => {
    const ctx = setup();
    const c = createCustomer(ctx, { name: "Ida Fern", email: "ida@example.com" });
    const s = subscribe(ctx, c.id, "basic");
    pause(ctx, s.id);
    ctx.clock.advance(31 * DAY);
    await renewDue(ctx);
    expect(invoices(ctx.db).count()).toBe(0);
    resume(ctx, s.id);
    expect(hasAccess(ctx, c.id)).toBe(true);
  });
});
