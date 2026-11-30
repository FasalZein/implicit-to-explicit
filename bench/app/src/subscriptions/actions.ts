import type { AppContext } from "../core/context";
import { DomainError } from "../store";
import { planById } from "./plans";
import { PERIOD, subscriptions, type Subscription } from "./subscription";

function live(ctx: AppContext, id: string): Subscription {
  const sub = subscriptions(ctx.db).require(id);
  ctx.hooks.run("subscriptions.live.loaded");
  if (sub.endedAt !== null) throw new DomainError("subscription.ended", `subscription ${id} has ended`);
  return sub;
}

export function subscribe(ctx: AppContext, customerId: string, planId: string): Subscription {
  planById(planId);
  ctx.hooks.run("subscriptions.subscribe.loaded");
  return subscriptions(ctx.db).insert({
    id: ctx.ids.next("sub"),
    customerId,
    planId,
    periodEnd: ctx.clock.now() + PERIOD,
    paused: false,
    cancelAtPeriodEnd: false,
    endedAt: null,
  });
}

export function cancelAtPeriodEnd(ctx: AppContext, id: string): Subscription {
  live(ctx, id);
  return subscriptions(ctx.db).update(id, { cancelAtPeriodEnd: true });
}

export function keepSubscription(ctx: AppContext, id: string): Subscription {
  live(ctx, id);
  return subscriptions(ctx.db).update(id, { cancelAtPeriodEnd: false });
}

export function pause(ctx: AppContext, id: string): Subscription {
  live(ctx, id);
  return subscriptions(ctx.db).update(id, { paused: true });
}

export function resume(ctx: AppContext, id: string): Subscription {
  live(ctx, id);
  return subscriptions(ctx.db).update(id, { paused: false });
}
