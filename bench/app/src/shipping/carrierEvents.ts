import type { AppContext } from "../core/context";
import { shipments, type Shipment } from "./shipment";

export type CarrierEvent = { trackingCode: string; kind: "picked_up" | "delivered" | "returned"; at: number };

/** Webhook from the carrier. Events are sent in the order the carrier's systems process them. */
export function applyCarrierEvent(ctx: AppContext, event: CarrierEvent): Shipment | null {
  const s = shipments(ctx.db).where((x) => x.trackingCode === event.trackingCode)[0];
  ctx.hooks.run("shipping.applyCarrierEvent.loaded");
  if (s === undefined) {
    ctx.log.warn("carrier.unknown_tracking", { trackingCode: event.trackingCode });
    return null;
  }
  const table = shipments(ctx.db);
  switch (event.kind) {
    case "picked_up":
      return table.update(s.id, { state: "in_transit", updatedAt: event.at });
    case "delivered":
      if (s.state === "returned") return s;
      return table.update(s.id, { state: "delivered", deliveredAt: event.at, updatedAt: event.at });
    case "returned":
      return table.update(s.id, { state: "returned", updatedAt: event.at });
  }
}
