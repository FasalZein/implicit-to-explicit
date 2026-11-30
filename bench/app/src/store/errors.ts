export class DomainError extends Error {
  readonly code: string;
  constructor(code: string, message?: string) {
    super(message ?? code);
    this.name = "DomainError";
    this.code = code;
  }
}

export class NotFound extends DomainError {
  constructor(table: string, id: string) {
    super("not_found", `${table} ${id} not found`);
  }
}

export class UniqueViolation extends Error {
  readonly table: string;
  readonly column: string;
  constructor(table: string, column: string, value: unknown) {
    super(`unique violation on ${table}.${column}: ${String(value)}`);
    this.name = "UniqueViolation";
    this.table = table;
    this.column = column;
  }
}
