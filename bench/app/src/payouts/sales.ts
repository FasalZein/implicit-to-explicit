import type { AppContext } from "../core/context";
import { addEntry } from "./ledger";

export type SaleEvent = { orderId: string; sellerId: string; grossCents: number; feeCents: number };

/** Handles the marketplace "order completed" event, which the marketplace may deliver more than once. */
export function recordSale(ctx: AppContext, event: SaleEvent): void {
  const booked = addEntry(ctx, {
    sellerId: event.sellerId,
    amountCents: event.grossCents - event.feeCents,
    sourceRef: `sale:${event.orderId}`,
  });
  ctx.hooks.run("payouts.recordSale.saved");
  ctx.log.info(booked ? "sale.booked" : "sale.seen", { orderId: event.orderId });
}
