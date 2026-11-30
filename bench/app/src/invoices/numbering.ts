import type { AppContext } from "../core/context";
import type { Db } from "../store";

type Sequence = { id: string; value: number };

export const sequences = (db: Db) => db.table<Sequence>("sequences");

export function formatInvoiceNumber(value: number): string {
  return `INV-${String(value).padStart(5, "0")}`;
}

/** Reserves the next invoice number. Callers hold the numbering lock (see desk.ts). */
export async function nextInvoiceNumber(ctx: AppContext): Promise<string> {
  const table = sequences(ctx.db);
  const current = table.get("invoice") ?? { id: "invoice", value: 0 };
  await ctx.hooks.run("invoices.nextInvoiceNumber.loaded");
  const value = current.value + 1;
  table.upsert({ id: "invoice", value });
  await ctx.hooks.run("invoices.nextInvoiceNumber.saved");
  return formatInvoiceNumber(value);
}
