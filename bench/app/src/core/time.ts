export const MINUTE = 60_000;
export const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;

export function isoDay(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

export function weekLabel(ms: number): string {
  const d = new Date(ms);
  const start = Date.UTC(d.getUTCFullYear(), 0, 1);
  const week = Math.floor((ms - start) / (7 * DAY)) + 1;
  return `${d.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
}
