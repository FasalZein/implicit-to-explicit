import { describe, expect, test } from "bun:test";
import { DAY, HOUR } from "../src/core/time";
import { applyCarrierEvent } from "../src/shipping/carrierEvents";
import { buyLabel } from "../src/shipping/labels";
import { createShipment, markPacked } from "../src/shipping/shipment";
import { warnLateShipments } from "../src/shipping/tracking";
import { setup } from "./helpers";

describe("shipping", () => {
  test("a parcel goes from packed to delivered", () => {
    const ctx = setup();
    const s = createShipment(ctx, "ord_1", "eve@example.com");
    markPacked(ctx, s.id);
    const labelled = buyLabel(ctx, s.id);
    const t = ctx.clock.now();
    applyCarrierEvent(ctx, { trackingCode: labelled.trackingCode!, kind: "picked_up", at: t + HOUR });
    const done = applyCarrierEvent(ctx, { trackingCode: labelled.trackingCode!, kind: "delivered", at: t + DAY });
    expect(done?.state).toBe("delivered");
  });

  test("a parcel in transit for over a week triggers a mail", () => {
    const ctx = setup();
    const s = createShipment(ctx, "ord_1", "eve@example.com");
    markPacked(ctx, s.id);
    const labelled = buyLabel(ctx, s.id);
    applyCarrierEvent(ctx, { trackingCode: labelled.trackingCode!, kind: "picked_up", at: ctx.clock.now() });
    ctx.clock.advance(8 * DAY);
    expect(warnLateShipments(ctx)).toBe(1);
  });
});
