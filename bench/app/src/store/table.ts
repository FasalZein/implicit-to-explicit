import { NotFound, UniqueViolation } from "./errors";

export type Row = { id: string };

export class Table<T extends Row> {
  private rows = new Map<string, T>();
  readonly name: string;
  private readonly unique: readonly (keyof T & string)[];

  constructor(name: string, unique: readonly (keyof T & string)[] = []) {
    this.name = name;
    this.unique = unique;
  }

  insert(row: T): T {
    if (this.rows.has(row.id)) throw new UniqueViolation(this.name, "id", row.id);
    this.checkUnique(row);
    this.rows.set(row.id, structuredClone(row));
    return structuredClone(row);
  }

  get(id: string): T | undefined {
    const row = this.rows.get(id);
    return row === undefined ? undefined : structuredClone(row);
  }

  require(id: string): T {
    const row = this.get(id);
    if (row === undefined) throw new NotFound(this.name, id);
    return row;
  }

  update(id: string, patch: Partial<Omit<T, "id">>): T {
    const current = this.require(id);
    const next = { ...current, ...patch, id } as T;
    this.checkUnique(next);
    this.rows.set(id, structuredClone(next));
    return structuredClone(next);
  }

  upsert(row: T): T {
    return this.rows.has(row.id) ? this.update(row.id, row) : this.insert(row);
  }

  delete(id: string): boolean {
    return this.rows.delete(id);
  }

  where(predicate: (row: T) => boolean): T[] {
    const out: T[] = [];
    for (const row of this.rows.values()) if (predicate(row)) out.push(structuredClone(row));
    return out;
  }

  all(): T[] {
    return this.where(() => true);
  }

  count(predicate: (row: T) => boolean = () => true): number {
    let n = 0;
    for (const row of this.rows.values()) if (predicate(row)) n++;
    return n;
  }

  snapshot(): Map<string, T> {
    return new Map(this.rows);
  }

  restore(snapshot: Map<string, T>): void {
    this.rows = new Map(snapshot);
  }

  private checkUnique(row: T): void {
    for (const column of this.unique) {
      const value = row[column];
      if (value === null || value === undefined) continue;
      for (const other of this.rows.values()) {
        if (other.id !== row.id && other[column] === value) throw new UniqueViolation(this.name, column, value);
      }
    }
  }
}
