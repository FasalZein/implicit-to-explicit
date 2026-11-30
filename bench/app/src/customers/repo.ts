import type { AppContext } from "../core/context";
import { customers, type Customer } from "./customer";

export const DEFAULT_CREDIT_LIMIT = 500_000;

export type NewCustomer = { name: string; email: string; creditLimitCents?: number; importBatchId?: string | null };

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function createCustomer(ctx: AppContext, input: NewCustomer): Customer {
  ctx.hooks.run("customers.createCustomer.start");
  return customers(ctx.db).insert({
    id: ctx.ids.next("cus"),
    name: input.name.trim(),
    email: normalizeEmail(input.email),
    creditLimitCents: input.creditLimitCents ?? DEFAULT_CREDIT_LIMIT,
    balanceCents: 0,
    importBatchId: input.importBatchId ?? null,
    version: 1,
    createdAt: ctx.clock.now(),
  });
}

export function findCustomerByEmail(ctx: AppContext, email: string): Customer | undefined {
  const wanted = normalizeEmail(email);
  return customers(ctx.db).where((c) => c.email === wanted)[0];
}
