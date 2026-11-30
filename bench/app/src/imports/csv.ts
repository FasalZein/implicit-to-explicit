export type CsvRecord = Record<string, string>;

export function parseCsv(text: string): CsvRecord[] {
  const lines = text.split(/\r?\n/).filter((l) => l.trim() !== "");
  const header = lines[0];
  if (header === undefined) return [];
  const names = header.split(",").map((h) => h.trim());
  return lines.slice(1).map((line) => {
    const cells = line.split(",");
    const record: CsvRecord = {};
    names.forEach((name, i) => (record[name] = (cells[i] ?? "").trim()));
    return record;
  });
}
