export function parseQuantity(input: string): number | null {
  const n = Number(input.replace(",", "."));
  return Number.isFinite(n) && n > 0 ? n : null;
}

export function parsePrice(input: string): number | null {
  const n = Number(input.replace(",", "."));
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : null;
}
