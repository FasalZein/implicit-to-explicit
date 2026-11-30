import type { AppContext } from "../core/context";
import { DomainError, type Db } from "../store";

export type ShipmentState = "pending" | "packed" | "in_transit" | "delivered" | "returned";

export type Shipment = {
  id: string;
  orderId: string;
  customerEmail: string;
  state: ShipmentState;
  trackingCode: string | null;
  updatedAt: number;
  deliveredAt: number | null;
};

export const shipments = (db: Db) => db.table<Shipment>("shipments", ["trackingCode"]);

export function createShipment(ctx: AppContext, orderId: string, customerEmail: string): Shipment {
  return shipments(ctx.db).insert({
    id: ctx.ids.next("shp"),
    orderId,
    customerEmail,
    state: "pending",
    trackingCode: null,
    updatedAt: ctx.clock.now(),
    deliveredAt: null,
  });
}

export function markPacked(ctx: AppContext, id: string): Shipment {
  const s = shipments(ctx.db).require(id);
  ctx.hooks.run("shipping.markPacked.loaded");
  if (s.state !== "pending") throw new DomainError("shipment.state", `shipment ${id} is ${s.state}`);
  return shipments(ctx.db).update(id, { state: "packed", updatedAt: ctx.clock.now() });
}
