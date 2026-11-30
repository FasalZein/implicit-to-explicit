import { createContext, type AppContext } from "../src/core/context";
import { createCustomer } from "../src/customers/repo";
import { issue } from "../src/invoices/desk";
import { recordPayment } from "../src/invoices/payments";
import { createDraft } from "../src/invoices/service";

export function setup(): AppContext {
  return createContext();
}

export async function paidInvoice(ctx: AppContext, totalCents = 10_000) {
  const customer = createCustomer(ctx, { name: "Ada Brook", email: `ada${ctx.ids.next("t")}@example.com` });
  const draft = createDraft(ctx, customer.id, [{ description: "Desk lamp", quantity: 1, unitCents: totalCents }]);
  const issued = await issue(ctx, draft.id);
  return recordPayment(ctx, issued.id, totalCents, `bank-${issued.id}`);
}
