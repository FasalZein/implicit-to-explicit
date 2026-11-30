import type { AppContext } from "../core/context";
import { invoices } from "../invoices/invoice";
import { DomainError } from "../store";
import { refunds, type Refund } from "./refund";

/** Sends an approved refund to the payment provider. Run through worker.ts. */
export async function executeRefund(ctx: AppContext, id: string): Promise<Refund> {
  const table = refunds(ctx.db);
  const refund = table.require(id);
  await ctx.hooks.run("refunds.executeRefund.loaded");
  if (refund.executedAt !== null) return refund;
  if (refund.approvedAt === null) throw new DomainError("refund.not_approved", `refund ${id} is not approved`);
  table.update(id, { attempts: refund.attempts + 1 });
  const gatewayRef = await ctx.gateway.refund({ invoiceId: refund.invoiceId, amountCents: refund.amountCents });
  await ctx.hooks.run("refunds.executeRefund.called");
  const done = table.update(id, { executedAt: ctx.clock.now(), gatewayRef });
  await ctx.hooks.run("refunds.executeRefund.saved");
  const invoice = invoices(ctx.db).require(refund.invoiceId);
  ctx.log.info("refund.executed", { refundId: id, invoice: invoice.number, gatewayRef });
  return done;
}
