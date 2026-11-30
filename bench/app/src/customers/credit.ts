import type { AppContext } from "../core/context";
import { DomainError } from "../store";
import { customers, type Customer } from "./customer";

export function assertWithinCredit(customer: Customer, amountCents: number): void {
  if (customer.balanceCents + amountCents > customer.creditLimitCents) {
    throw new DomainError("customer.credit_limit", `customer ${customer.id} would exceed the credit limit`);
  }
}

export function adjustBalance(ctx: AppContext, customerId: string, deltaCents: number): Customer {
  const table = customers(ctx.db);
  const customer = table.require(customerId);
  ctx.hooks.run("customers.adjustBalance.loaded");
  return table.update(customerId, { balanceCents: customer.balanceCents + deltaCents });
}
