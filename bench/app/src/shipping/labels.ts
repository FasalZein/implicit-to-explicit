import type { AppContext } from "../core/context";
import { DomainError } from "../store";
import { shipments, type Shipment } from "./shipment";

export function buyLabel(ctx: AppContext, id: string): Shipment {
  const s = shipments(ctx.db).require(id);
  ctx.hooks.run("shipping.buyLabel.loaded");
  if (s.state !== "packed") throw new DomainError("shipment.state", `shipment ${id} is ${s.state}`);
  if (s.trackingCode !== null) return s;
  return shipments(ctx.db).update(id, { trackingCode: `FH${ctx.ids.next("trk").replace("trk_", "").padStart(8, "0")}` });
}
