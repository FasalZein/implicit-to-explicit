import type { AppContext } from "../core/context";
import { DomainError, UniqueViolation } from "../store";
import { parseCsv } from "./csv";
import { CustomerImporter } from "./importer";
import { toCustomerRow } from "./validate";

export type ImportResult = { ok: true; imported: number } | { ok: false; error: string };

export function importCustomers(ctx: AppContext, fileName: string, text: string): ImportResult {
  const records = parseCsv(text);
  const importer = new CustomerImporter(ctx);
  importer.begin(fileName);
  try {
    records.forEach((record, i) => importer.add(toCustomerRow(record, i + 2)));
    importer.finish();
    return { ok: true, imported: records.length };
  } catch (error) {
    if (!(error instanceof DomainError) && !(error instanceof UniqueViolation)) throw error;
    ctx.log.warn("import.failed", { fileName, message: error.message });
    return { ok: false, error: error.message };
  }
}
