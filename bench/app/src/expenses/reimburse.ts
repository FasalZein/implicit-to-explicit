import type { AppContext } from "../core/context";
import { DomainError, type Db } from "../store";
import { QUORUM, expenseApprovals } from "./approvals";
import { expenses } from "./expense";

export type Reimbursement = { id: string; expenseId: string; payee: string; amountCents: number; paidAt: number };
export type PaymentOrder = { id: string; payee: string; amountCents: number; memo: string };

export const reimbursements = (db: Db) => db.table<Reimbursement>("reimbursements", ["expenseId"]);
export const paymentOrders = (db: Db) => db.table<PaymentOrder>("payment_orders");

export async function reimburse(ctx: AppContext, expenseId: string): Promise<Reimbursement> {
  const expense = expenses(ctx.db).require(expenseId);
  const current = expenseApprovals(ctx.db).count((a) => a.expenseId === expenseId && a.expenseVersion === expense.version);
  if (expense.approvalCount < QUORUM || current < expense.approvalCount) {
    throw new DomainError("expense.not_approved", `expense ${expenseId} lacks approvals`);
  }
  await ctx.hooks.run("expenses.reimburse.checked");
  return ctx.db.transaction(() => {
    const row = reimbursements(ctx.db).insert({
      id: ctx.ids.next("rmb"),
      expenseId,
      payee: expense.submittedBy,
      amountCents: expense.amountCents,
      paidAt: ctx.clock.now(),
    });
    paymentOrders(ctx.db).insert({ id: ctx.ids.next("ord"), payee: expense.submittedBy, amountCents: expense.amountCents, memo: `expense ${expenseId}` });
    return row;
  });
}
