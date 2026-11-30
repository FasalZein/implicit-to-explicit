import { DomainError } from "../store";
import type { CsvRecord } from "./csv";

export type CustomerRow = { name: string; email: string; creditLimitCents: number };

export function toCustomerRow(record: CsvRecord, line: number): CustomerRow {
  const name = record["name"] ?? "";
  const email = record["email"] ?? "";
  const limit = record["credit_limit"] ?? "";
  if (name === "") throw new DomainError("import.row", `line ${line}: name is empty`);
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new DomainError("import.row", `line ${line}: bad email ${email}`);
  const creditLimitCents = limit === "" ? 500_000 : Number(limit) * 100;
  if (!Number.isInteger(creditLimitCents) || creditLimitCents < 0) throw new DomainError("import.row", `line ${line}: bad credit limit`);
  return { name, email, creditLimitCents };
}
