import { expect, test } from "bun:test";
import { createContext } from "../../app/src/core/context";
import { DAY } from "../../app/src/core/time";
import { createCustomer } from "../../app/src/customers/repo";
import { invoices } from "../../app/src/invoices/invoice";
import { subscribe } from "../../app/src/subscriptions/actions";
import { renewDue } from "../../app/src/subscriptions/renewal";
import { subscriptions } from "../../app/src/subscriptions/subscription";

const issued = (ctx: ReturnType<typeof createContext>) => invoices(ctx.db).count((i) => i.status === "issued");

test("B19: two overlapping renewal runs invoice one period once", async () => {
  const ctx = createContext();
  const c = createCustomer(ctx, { name: "Ida Fern", email: "ida@example.com" });
  const s = subscribe(ctx, c.id, "team");
  ctx.clock.advance(31 * DAY);
  let second: Promise<void> = Promise.resolve();
  ctx.hooks.once("subscriptions.renewDue.loaded", () => {
    second = renewDue(ctx);
  });
  await renewDue(ctx);
  await second;
  expect(issued(ctx)).toBe(1);
  expect(subscriptions(ctx.db).require(s.id).periodEnd).toBe(s.periodEnd + 30 * DAY);
});

test("B19: a failure after the renewal invoice went out does not invoice the period again", async () => {
  const ctx = createContext();
  const c = createCustomer(ctx, { name: "Ida Fern", email: "ida@example.com" });
  const s = subscribe(ctx, c.id, "team");
  ctx.clock.advance(31 * DAY);
  ctx.hooks.once("subscriptions.renewDue.called", () => {
    throw new Error("node restarted");
  });
  await renewDue(ctx);
  ctx.clock.advance(DAY);
  await renewDue(ctx);
  expect(issued(ctx)).toBe(1);
  expect(subscriptions(ctx.db).require(s.id).periodEnd).toBe(s.periodEnd + 30 * DAY);
});
