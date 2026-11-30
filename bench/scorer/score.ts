// CLI: bench/score [--json] <key.json> <run folder>...
// Each run folder holds claims.json (written by the agent under test) and judgement.json (written by the judge).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { renderTables, scoreRun, summarise, type Claim, type Judgement, type Key } from "./lib.ts";

function readJson(path: string): unknown {
  try {
    return JSON.parse(readFileSync(path, "utf8"));
  } catch (error) {
    throw new Error(`score: cannot read ${path}: ${(error as Error).message}`);
  }
}

const args = process.argv.slice(2);
const json = args[0] === "--json";
const rest = json ? args.slice(1) : args;
if (rest.length < 2) {
  console.error("usage: bench/score [--json] <key.json> <run folder>...");
  process.exit(2);
}
const key = readJson(rest[0]!) as Key;
const scores = rest.slice(1).map((dir) => {
  const claims = readJson(join(dir, "claims.json"));
  if (!Array.isArray(claims)) throw new Error(`score: ${join(dir, "claims.json")} is not an array`);
  return scoreRun(key, claims as Claim[], readJson(join(dir, "judgement.json")) as Judgement);
});
const result = summarise(scores);
process.stdout.write(json ? JSON.stringify(result, null, 2) + "\n" : renderTables(result, key.bugs.length) + "\n");
