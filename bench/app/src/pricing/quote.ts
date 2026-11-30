import type { AppContext } from "../core/context";
import { rateFor } from "./rates";

export type Quote = { currency: string; amount: number; rate: number };

export function quote(ctx: AppContext, euroCents: number, currency: string): Quote {
  if (currency === "EUR") return { currency, amount: euroCents, rate: 1 };
  const rate = rateFor(ctx, currency);
  ctx.hooks.run("pricing.quote.loaded");
  return { currency, amount: Math.round(euroCents * rate), rate };
}
