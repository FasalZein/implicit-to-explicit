import type { AppContext } from "../core/context";
import { holds } from "./holds";

/** Every minute: ends holds whose time is up. */
export function expireHolds(ctx: AppContext): number {
  const now = ctx.clock.now();
  const due = holds(ctx.db).where((h) => h.releasedAt === null && h.convertedAt === null && h.until <= now);
  ctx.hooks.run("inventory.expireHolds.loaded");
  for (const hold of due) holds(ctx.db).update(hold.id, { releasedAt: now });
  return due.length;
}
