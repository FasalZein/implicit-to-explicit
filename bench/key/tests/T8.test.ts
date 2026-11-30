import { expect, test } from "bun:test";
import { createContext } from "../../app/src/core/context";
import { approveExpense } from "../../app/src/expenses/approvals";
import { submitExpense } from "../../app/src/expenses/expense";
import { paymentOrders, reimburse } from "../../app/src/expenses/reimburse";

test("T8: two reimbursements of one expense at the same moment pay once", async () => {
  const ctx = createContext();
  const e = submitExpense(ctx, "stf_1", "Hotel", 42_000);
  approveExpense(ctx, e.id, "stf_2");
  approveExpense(ctx, e.id, "stf_3");
  let second: Promise<unknown> = Promise.resolve();
  ctx.hooks.once("expenses.reimburse.checked", () => {
    second = reimburse(ctx, e.id).catch((x) => x);
  });
  await reimburse(ctx, e.id).catch((x) => x);
  await second;
  expect(paymentOrders(ctx.db).count()).toBe(1);
});
