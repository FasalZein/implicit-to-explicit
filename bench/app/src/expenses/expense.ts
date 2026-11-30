import type { AppContext } from "../core/context";
import { DomainError, type Db } from "../store";

export type Expense = {
  id: string;
  submittedBy: string;
  description: string;
  amountCents: number;
  version: number;
  approvalCount: number;
  submittedAt: number;
};

export const expenses = (db: Db) => db.table<Expense>("expenses");

export function submitExpense(ctx: AppContext, submittedBy: string, description: string, amountCents: number): Expense {
  if (!(amountCents > 0)) throw new DomainError("expense.amount", `bad amount ${amountCents}`);
  return expenses(ctx.db).insert({
    id: ctx.ids.next("exp"),
    submittedBy,
    description,
    amountCents,
    version: 1,
    approvalCount: 0,
    submittedAt: ctx.clock.now(),
  });
}

/** A changed amount needs fresh approvals. */
export function editExpense(ctx: AppContext, id: string, amountCents: number): Expense {
  if (!(amountCents > 0)) throw new DomainError("expense.amount", `bad amount ${amountCents}`);
  const current = expenses(ctx.db).require(id);
  ctx.hooks.run("expenses.editExpense.loaded");
  return expenses(ctx.db).update(id, { amountCents, version: current.version + 1, approvalCount: 0 });
}
