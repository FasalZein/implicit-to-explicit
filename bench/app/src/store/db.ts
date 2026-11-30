import { Table, type Row } from "./table";

export class Db {
  private tables = new Map<string, Table<any>>();
  private depth = 0;

  table<T extends Row>(name: string, unique: readonly (keyof T & string)[] = []): Table<T> {
    let table = this.tables.get(name);
    if (table === undefined) {
      table = new Table<T>(name, unique);
      this.tables.set(name, table);
    }
    return table;
  }

  /** Runs fn atomically: every table is restored when fn throws. fn must be synchronous. */
  transaction<R>(fn: () => R): R {
    if (this.depth > 0) return fn();
    const snapshots = [...this.tables.values()].map((t) => [t, t.snapshot()] as const);
    this.depth++;
    try {
      const result = fn();
      if (result instanceof Promise) throw new Error("transaction body must be synchronous");
      return result;
    } catch (error) {
      for (const [table, snapshot] of snapshots) table.restore(snapshot);
      throw error;
    } finally {
      this.depth--;
    }
  }
}
