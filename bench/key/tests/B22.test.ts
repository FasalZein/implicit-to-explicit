import { expect, test } from "bun:test";
import { createContext } from "../../app/src/core/context";
import { DAY } from "../../app/src/core/time";
import { createCustomer } from "../../app/src/customers/repo";
import { hasAccess } from "../../app/src/subscriptions/access";
import { cancelAtPeriodEnd, keepSubscription, subscribe } from "../../app/src/subscriptions/actions";
import { renewDue } from "../../app/src/subscriptions/renewal";

test("B22: a keep accepted while the renewal job runs is not undone by the job", async () => {
  const ctx = createContext();
  const c = createCustomer(ctx, { name: "Ida Fern", email: "ida@example.com" });
  const s = subscribe(ctx, c.id, "team");
  cancelAtPeriodEnd(ctx, s.id);
  ctx.clock.advance(31 * DAY);
  let kept = false;
  // the customer clicks "keep" after the job read the due list and before it handles this subscription
  ctx.hooks.once("subscriptions.renewDue.loaded", () => {
    keepSubscription(ctx, s.id);
    kept = true;
  });
  await renewDue(ctx);
  expect(kept).toBe(true);
  expect(hasAccess(ctx, c.id)).toBe(true);
});
