import type { AppContext } from "../core/context";
import type { Db } from "../store";

/** available = onHand minus open holds; kept on the row for the shop's listing pages. */
export type StockItem = { id: string; name: string; onHand: number; available: number };

export const stock = (db: Db) => db.table<StockItem>("stock");

export function receiveStock(ctx: AppContext, sku: string, name: string, quantity: number): StockItem {
  const table = stock(ctx.db);
  const current = table.get(sku);
  ctx.hooks.run("inventory.receiveStock.loaded");
  if (current === undefined) return table.insert({ id: sku, name, onHand: quantity, available: quantity });
  return table.update(sku, { onHand: current.onHand + quantity, available: current.available + quantity });
}
