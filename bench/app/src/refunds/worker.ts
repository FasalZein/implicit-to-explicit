import type { AppContext } from "../core/context";
import { executeRefund } from "./execution";
import { refunds, type Refund } from "./refund";

export function runRefund(ctx: AppContext, id: string): Promise<Refund> {
  return ctx.locks.withLock(`refund:${id}`, () => executeRefund(ctx, id));
}

/** Periodic job: sends every approved refund that has not gone out yet. */
export async function sendPendingRefunds(ctx: AppContext): Promise<number> {
  let sent = 0;
  const due = refunds(ctx.db).where((r) => r.approvedAt !== null && r.executedAt === null && r.rejectedAt === null);
  await ctx.hooks.run("refunds.sendPendingRefunds.loaded");
  for (const refund of due) {
    try {
      await runRefund(ctx, refund.id);
      sent++;
    } catch (error) {
      ctx.log.warn("refund.send_failed", { refundId: refund.id, message: String(error) });
    }
  }
  return sent;
}
