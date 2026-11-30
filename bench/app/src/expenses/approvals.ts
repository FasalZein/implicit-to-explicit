import type { AppContext } from "../core/context";
import { DomainError, type Db } from "../store";
import { expenses, type Expense } from "./expense";

export const QUORUM = 2;

export type ExpenseApproval = { id: string; expenseId: string; approverId: string; expenseVersion: number; at: number };

export const expenseApprovals = (db: Db) => db.table<ExpenseApproval>("expense_approvals");

export function approveExpense(ctx: AppContext, expenseId: string, approverId: string): Expense {
  return ctx.db.transaction(() => {
    const expense = expenses(ctx.db).require(expenseId);
    ctx.hooks.run("expenses.approveExpense.loaded");
    if (expense.submittedBy === approverId) throw new DomainError("expense.own", "cannot approve your own expense");
    expenseApprovals(ctx.db).insert({
      id: ctx.ids.next("eap"),
      expenseId,
      approverId,
      expenseVersion: expense.version,
      at: ctx.clock.now(),
    });
    return expenses(ctx.db).update(expenseId, { approvalCount: expense.approvalCount + 1 });
  });
}
