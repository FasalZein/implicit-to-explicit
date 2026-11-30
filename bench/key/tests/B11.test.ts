import { expect, test } from "bun:test";
import { createContext } from "../../app/src/core/context";
import { DAY } from "../../app/src/core/time";
import { applyCarrierEvent } from "../../app/src/shipping/carrierEvents";
import { buyLabel } from "../../app/src/shipping/labels";
import { createShipment, markPacked, shipments } from "../../app/src/shipping/shipment";

test("B11: a late pick-up event does not put a delivered parcel back in transit", () => {
  const ctx = createContext();
  const s = createShipment(ctx, "ord_1", "eve@example.com");
  markPacked(ctx, s.id);
  const code = buyLabel(ctx, s.id).trackingCode!;
  const t = ctx.clock.now();
  applyCarrierEvent(ctx, { trackingCode: code, kind: "delivered", at: t + 2 * DAY });
  applyCarrierEvent(ctx, { trackingCode: code, kind: "picked_up", at: t + DAY });
  expect(shipments(ctx.db).require(s.id).state).toBe("delivered");
});
