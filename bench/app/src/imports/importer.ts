import type { AppContext } from "../core/context";
import { customers } from "../customers/customer";
import { createCustomer } from "../customers/repo";
import { DomainError, type Db } from "../store";
import type { CustomerRow } from "./validate";

export type ImportBatch = { id: string; fileName: string; startedAt: number; finishedAt: number | null; rowCount: number };

export const importBatches = (db: Db) => db.table<ImportBatch>("import_batches");

/** Writes one file's customers as a batch. Call begin, then add per row, then finish or abort. */
export class CustomerImporter {
  private batchId: string | null = null;
  private rows = 0;
  private readonly ctx: AppContext;

  constructor(ctx: AppContext) {
    this.ctx = ctx;
  }

  begin(fileName: string): void {
    const open = importBatches(this.ctx.db).count((b) => b.fileName === fileName && b.finishedAt === null);
    this.ctx.hooks.run("imports.begin.loaded");
    if (open > 0) throw new DomainError("import.in_progress", `${fileName} is being imported`);
    const batch = importBatches(this.ctx.db).insert({
      id: this.ctx.ids.next("imp"),
      fileName,
      startedAt: this.ctx.clock.now(),
      finishedAt: null,
      rowCount: 0,
    });
    this.batchId = batch.id;
    this.rows = 0;
  }

  add(row: CustomerRow): void {
    const batchId = this.current();
    createCustomer(this.ctx, { ...row, importBatchId: batchId });
    this.ctx.hooks.run("imports.add.saved");
    this.rows++;
  }

  finish(): void {
    const batchId = this.current();
    importBatches(this.ctx.db).update(batchId, { finishedAt: this.ctx.clock.now(), rowCount: this.rows });
    this.ctx.hooks.run("imports.finish.saved");
    this.batchId = null;
  }

  abort(): void {
    const batchId = this.current();
    this.ctx.db.transaction(() => {
      for (const c of customers(this.ctx.db).where((c) => c.importBatchId === batchId)) customers(this.ctx.db).delete(c.id);
      importBatches(this.ctx.db).delete(batchId);
    });
    this.batchId = null;
  }

  private current(): string {
    if (this.batchId === null) throw new Error("importer: begin() was not called");
    return this.batchId;
  }
}
