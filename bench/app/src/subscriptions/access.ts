import type { AppContext } from "../core/context";
import { subscriptions } from "./subscription";

export function hasAccess(ctx: AppContext, customerId: string): boolean {
  return subscriptions(ctx.db).count((s) => s.customerId === customerId && s.endedAt === null && !s.paused) > 0;
}
