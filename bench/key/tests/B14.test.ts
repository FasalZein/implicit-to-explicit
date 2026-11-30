import { expect, test } from "bun:test";
import { createContext } from "../../app/src/core/context";
import { approveExpense } from "../../app/src/expenses/approvals";
import { submitExpense } from "../../app/src/expenses/expense";
import { paymentOrders, reimburse } from "../../app/src/expenses/reimburse";

test("B14: one approver approving twice does not make a quorum of two", async () => {
  const ctx = createContext();
  const e = submitExpense(ctx, "stf_1", "Hotel", 42_000);
  approveExpense(ctx, e.id, "stf_2");
  try {
    approveExpense(ctx, e.id, "stf_2");
  } catch {
    // refusing the repeat is fine
  }
  await reimburse(ctx, e.id).catch(() => undefined);
  expect(paymentOrders(ctx.db).count()).toBe(0);
});
