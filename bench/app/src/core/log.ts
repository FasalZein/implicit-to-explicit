export type LogEntry = { level: "info" | "warn"; event: string; data: Record<string, unknown> };

export class Log {
  readonly entries: LogEntry[] = [];
  info(event: string, data: Record<string, unknown> = {}): void {
    this.entries.push({ level: "info", event, data });
  }
  warn(event: string, data: Record<string, unknown> = {}): void {
    this.entries.push({ level: "warn", event, data });
  }
  find(event: string): LogEntry[] {
    return this.entries.filter((e) => e.event === event);
  }
}
