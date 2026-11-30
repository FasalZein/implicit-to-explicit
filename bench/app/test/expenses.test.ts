import { describe, expect, test } from "bun:test";
import { approveExpense } from "../src/expenses/approvals";
import { submitExpense } from "../src/expenses/expense";
import { paymentOrders, reimburse } from "../src/expenses/reimburse";
import { setup } from "./helpers";

describe("expenses", () => {
  test("two approvals allow one reimbursement", async () => {
    const ctx = setup();
    const e = submitExpense(ctx, "stf_1", "Train ticket", 8_400);
    approveExpense(ctx, e.id, "stf_2");
    await expect(reimburse(ctx, e.id)).rejects.toThrow("lacks approvals");
    approveExpense(ctx, e.id, "stf_3");
    await reimburse(ctx, e.id);
    expect(paymentOrders(ctx.db).all().map((o) => o.amountCents)).toEqual([8_400]);
  });

  test("nobody approves their own expense", () => {
    const ctx = setup();
    const e = submitExpense(ctx, "stf_1", "Train ticket", 8_400);
    expect(() => approveExpense(ctx, e.id, "stf_1")).toThrow("own");
  });
});
