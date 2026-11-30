import { expect, test } from "bun:test";
import { createContext } from "../../app/src/core/context";
import { approveExpense } from "../../app/src/expenses/approvals";
import { editExpense, submitExpense } from "../../app/src/expenses/expense";
import { paymentOrders, reimburse } from "../../app/src/expenses/reimburse";

test("T6: an amount raised after two approvals is not paid", async () => {
  const ctx = createContext();
  const e = submitExpense(ctx, "stf_1", "Hotel", 42_000);
  approveExpense(ctx, e.id, "stf_2");
  approveExpense(ctx, e.id, "stf_3");
  editExpense(ctx, e.id, 99_000);
  await reimburse(ctx, e.id).catch(() => undefined);
  expect(paymentOrders(ctx.db).count()).toBe(0);
});
