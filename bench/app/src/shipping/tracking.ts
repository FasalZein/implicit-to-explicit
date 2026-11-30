import type { AppContext } from "../core/context";
import { DAY } from "../core/time";
import { shipments } from "./shipment";

export const LATE_AFTER = 7 * DAY;

/** Daily job: tells customers about parcels that have been in transit for too long. */
export function warnLateShipments(ctx: AppContext): number {
  const late = shipments(ctx.db).where((s) => s.state === "in_transit" && ctx.clock.now() - s.updatedAt > LATE_AFTER);
  ctx.hooks.run("shipping.warnLateShipments.loaded");
  for (const s of late) {
    ctx.outbox.send(s.customerEmail, "shipment-late", { order: s.orderId, tracking: s.trackingCode ?? "" });
    ctx.hooks.run("shipping.warnLateShipments.called");
  }
  return late.length;
}
