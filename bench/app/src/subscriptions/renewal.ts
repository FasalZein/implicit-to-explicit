import type { AppContext } from "../core/context";
import { issueRenewal } from "../invoices/desk";
import { createDraft } from "../invoices/service";
import { planById } from "./plans";
import { PERIOD, subscriptions } from "./subscription";

/** Daily job: closes or renews every subscription whose period is over. */
export async function renewDue(ctx: AppContext): Promise<void> {
  const table = subscriptions(ctx.db);
  const due = table.where((s) => s.endedAt === null && s.periodEnd <= ctx.clock.now());
  await ctx.hooks.run("subscriptions.renewDue.loaded");
  for (const sub of due) {
    if (sub.paused) {
      table.update(sub.id, { periodEnd: sub.periodEnd + PERIOD });
      continue;
    }
    if (sub.cancelAtPeriodEnd) {
      table.update(sub.id, { endedAt: ctx.clock.now() });
      continue;
    }
    const plan = planById(sub.planId);
    try {
      const draft = createDraft(ctx, sub.customerId, [{ description: `${plan.name} plan`, quantity: 1, unitCents: plan.priceCents }]);
      await issueRenewal(ctx, draft.id);
      await ctx.hooks.run("subscriptions.renewDue.called");
      table.update(sub.id, { periodEnd: sub.periodEnd + PERIOD });
    } catch (error) {
      ctx.log.warn("renewal.failed", { subscriptionId: sub.id, message: String(error) });
    }
  }
}
