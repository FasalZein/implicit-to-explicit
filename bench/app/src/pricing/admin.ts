import type { AppContext } from "../core/context";
import { DomainError } from "../store";
import { rates, type Rate } from "./rates";

/** Finance override when the feed is wrong. */
export function setManualRate(ctx: AppContext, currency: string, perEuro: number, staffId: string): Rate {
  if (!(perEuro > 0)) throw new DomainError("rate.invalid", `bad rate ${perEuro}`);
  const row = rates(ctx.db).upsert({ id: currency, perEuro, updatedAt: ctx.clock.now(), source: "manual" });
  ctx.hooks.run("pricing.setManualRate.saved");
  ctx.log.info("rate.manual", { currency, perEuro, staffId });
  return row;
}
