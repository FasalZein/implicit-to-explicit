import { expect, test } from "bun:test";
import { createContext } from "../../app/src/core/context";
import { DAY } from "../../app/src/core/time";
import { createCustomer } from "../../app/src/customers/repo";
import { cancelAtPeriodEnd, pause, subscribe } from "../../app/src/subscriptions/actions";
import { renewDue } from "../../app/src/subscriptions/renewal";
import { subscriptions } from "../../app/src/subscriptions/subscription";

test("B06: a subscription cancelled at period end and then paused still ends", async () => {
  const ctx = createContext();
  const c = createCustomer(ctx, { name: "Rhea Holt", email: "rhea@example.com" });
  const s = subscribe(ctx, c.id, "basic");
  cancelAtPeriodEnd(ctx, s.id);
  pause(ctx, s.id);
  for (let month = 0; month < 3; month++) {
    ctx.clock.advance(31 * DAY);
    await renewDue(ctx);
  }
  expect(subscriptions(ctx.db).require(s.id).endedAt).not.toBeNull();
});
