import { expect, test } from "bun:test";
import { createContext } from "../../app/src/core/context";
import { approveExpense } from "../../app/src/expenses/approvals";
import { editExpense, expenses, submitExpense } from "../../app/src/expenses/expense";
import { reimburse, reimbursements } from "../../app/src/expenses/reimburse";

test("B23: a reimbursed expense keeps the amount that was paid", async () => {
  const ctx = createContext();
  const e = submitExpense(ctx, "stf_1", "Hotel", 8_400);
  approveExpense(ctx, e.id, "stf_2");
  approveExpense(ctx, e.id, "stf_3");
  const paid = await reimburse(ctx, e.id);
  try {
    editExpense(ctx, e.id, 84_000);
  } catch {
    // refusing the edit is the expected outcome
  }
  const row = expenses(ctx.db).require(e.id);
  expect(row.amountCents).toBe(paid.amountCents);
  expect(reimbursements(ctx.db).count((r) => r.expenseId === e.id)).toBe(1);
});
