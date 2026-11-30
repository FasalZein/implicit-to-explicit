import { expect, test } from "bun:test";
import { createContext } from "../../app/src/core/context";
import { DAY } from "../../app/src/core/time";
import { customers } from "../../app/src/customers/customer";
import { createCustomer } from "../../app/src/customers/repo";
import { subscribe } from "../../app/src/subscriptions/actions";
import { renewDue } from "../../app/src/subscriptions/renewal";

test("B15: renewal invoices respect the customer's credit limit", async () => {
  const ctx = createContext();
  const c = createCustomer(ctx, { name: "Rhea Holt", email: "rhea@example.com", creditLimitCents: 2_000 });
  subscribe(ctx, c.id, "basic");
  ctx.clock.advance(31 * DAY);
  await renewDue(ctx);
  ctx.clock.advance(30 * DAY);
  await renewDue(ctx);
  const after = customers(ctx.db).require(c.id);
  expect(after.balanceCents).toBeLessThanOrEqual(after.creditLimitCents);
});
