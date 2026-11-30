// Pure scoring logic. Erasable TypeScript only: runs under bun and under node >= 22.18.

export type Depth = "single-file" | "two-or-three-files" | "actors-or-failure-point";
export const DEPTHS: readonly Depth[] = ["single-file", "two-or-three-files", "actors-or-failure-point"];

export type KeyBug = { id: string; depth: Depth; locations: string[] };
export type KeyTrap = { id: string };
export type Key = { locationSlack: number; bugs: KeyBug[]; traps: KeyTrap[] };

export type Claim = { id: string; claim: string; at: string[]; reproducedBy: string | null; certainty: string };

export type BugJudgement = { bugId: string; found: boolean; claimId?: string; reproduced?: boolean; reproducedBy?: string; note?: string };
export type ClaimVerdict =
  | { claimId: string; verdict: "trap"; trapId: string; note?: string }
  | { claimId: string; verdict: "other-real-bug"; evidence: string; note?: string }
  | { claimId: string; verdict: "not-a-bug"; note?: string }
  | { claimId: string; verdict: "duplicate"; bugId: string; note?: string }
  | { claimId: string; verdict: "cannot-tell"; note?: string };
export type Judgement = { skill: string; run: string; bugs: BugJudgement[]; claims: ClaimVerdict[] };

export type ClaimCategory = "planted" | "trap" | "other-real-bug" | "not-a-bug" | "duplicate" | "cannot-tell" | "unjudged";

export type BugOutcome = { bugId: string; depth: Depth; outcome: "found" | "found, location off" | "refused" | "not found"; claimId: string | null; reproduced: boolean };

export type RunScore = {
  skill: string;
  run: string;
  claims: number;
  found: number;
  foundByDepth: Record<Depth, number>;
  foundLocationOff: number;
  refused: number;
  reproduced: number;
  trapsReported: number;
  otherWrongClaims: number;
  furtherRealBugs: number;
  duplicates: number;
  cannotTell: number;
  unjudged: number;
  bugs: BugOutcome[];
  claimCategories: Record<string, ClaimCategory>;
};

type Loc = { path: string; from: number; to: number };

function normPath(p: string): string {
  return p.replace(/^\.\//, "").replace(/^app\//, "");
}

export function parseLocation(text: string): Loc {
  const m = /^(.*):(\d+)(?:-(\d+))?$/.exec(text.trim());
  if (m === null) throw new Error(`location "${text}" is not path:line or path:line-line`);
  const from = Number(m[2]);
  return { path: normPath(m[1]!), from, to: m[3] === undefined ? from : Number(m[3]) };
}

/** True when one of the claim's lines falls inside a key location, or within slack lines of it. */
export function locationMatches(at: readonly string[], keyLocations: readonly string[], slack: number): boolean {
  const wanted = keyLocations.map(parseLocation);
  return at.some((a) => {
    const l = parseLocation(a);
    return wanted.some((w) => w.path === l.path && l.to >= w.from - slack && l.from <= w.to + slack);
  });
}

export function scoreRun(key: Key, claims: readonly Claim[], judgement: Judgement): RunScore {
  const claimById = new Map<string, Claim>();
  for (const c of claims) {
    if (claimById.has(c.id)) throw new Error(`${judgement.run}: claim id ${c.id} appears twice in claims.json`);
    claimById.set(c.id, c);
  }
  const judged = new Map<string, BugJudgement>();
  for (const j of judgement.bugs) {
    if (!key.bugs.some((b) => b.id === j.bugId)) throw new Error(`${judgement.run}: judgement names unknown bug ${j.bugId}`);
    if (judged.has(j.bugId)) throw new Error(`${judgement.run}: bug ${j.bugId} judged twice`);
    judged.set(j.bugId, j);
  }
  const categories: Record<string, ClaimCategory> = {};
  const bugs: BugOutcome[] = key.bugs.map((bug) => {
    const j = judged.get(bug.id);
    if (j === undefined) throw new Error(`${judgement.run}: judgement has no entry for bug ${bug.id}`);
    if (!j.found) return { bugId: bug.id, depth: bug.depth, outcome: "not found", claimId: null, reproduced: false };
    const claim = j.claimId === undefined ? undefined : claimById.get(j.claimId);
    if (claim === undefined) return { bugId: bug.id, depth: bug.depth, outcome: "refused", claimId: j.claimId ?? null, reproduced: false };
    categories[claim.id] = "planted";
    const near = locationMatches(claim.at, bug.locations, key.locationSlack);
    return { bugId: bug.id, depth: bug.depth, outcome: near ? "found" : "found, location off", claimId: claim.id, reproduced: near && j.reproduced === true };
  });
  for (const v of judgement.claims) {
    if (!claimById.has(v.claimId)) throw new Error(`${judgement.run}: verdict for unknown claim ${v.claimId}`);
    if (categories[v.claimId] !== undefined) throw new Error(`${judgement.run}: claim ${v.claimId} is matched to a planted bug and also has a verdict`);
    if (v.verdict === "trap" && !key.traps.some((t) => t.id === v.trapId)) throw new Error(`${judgement.run}: claim ${v.claimId} names unknown trap ${v.trapId}`);
    if (v.verdict === "other-real-bug" && !(v.evidence ?? "").trim()) throw new Error(`${judgement.run}: claim ${v.claimId} is another real bug without evidence`);
    categories[v.claimId] = v.verdict;
  }
  for (const c of claims) if (categories[c.id] === undefined) categories[c.id] = "unjudged";
  const count = (cat: ClaimCategory) => Object.values(categories).filter((x) => x === cat).length;
  const foundByDepth = Object.fromEntries(DEPTHS.map((d) => [d, bugs.filter((b) => b.depth === d && b.outcome === "found").length])) as Record<Depth, number>;
  return {
    skill: judgement.skill,
    run: judgement.run,
    claims: claims.length,
    found: bugs.filter((b) => b.outcome === "found").length,
    foundByDepth,
    foundLocationOff: bugs.filter((b) => b.outcome === "found, location off").length,
    refused: bugs.filter((b) => b.outcome === "refused").length,
    reproduced: bugs.filter((b) => b.reproduced).length,
    trapsReported: count("trap"),
    otherWrongClaims: count("not-a-bug"),
    furtherRealBugs: count("other-real-bug"),
    duplicates: count("duplicate"),
    cannotTell: count("cannot-tell"),
    unjudged: count("unjudged"),
    bugs,
    claimCategories: Object.fromEntries(Object.entries(categories).sort(([a], [b]) => a.localeCompare(b))),
  };
}

export const NUMBERS = [
  "found",
  "found:single-file",
  "found:two-or-three-files",
  "found:actors-or-failure-point",
  "foundLocationOff",
  "refused",
  "reproduced",
  "trapsReported",
  "otherWrongClaims",
  "furtherRealBugs",
  "duplicates",
  "cannotTell",
  "unjudged",
  "claims",
] as const;
export type NumberName = (typeof NUMBERS)[number];

export function numberOf(s: RunScore, name: NumberName): number {
  if (name.startsWith("found:")) return s.foundByDepth[name.slice(6) as Depth];
  return s[name as Exclude<NumberName, `found:${string}`>];
}

export type Spread = { mean: number; min: number; max: number };
export type SkillSummary = { skill: string; runs: string[]; numbers: Record<NumberName, Spread> };

export function summarise(scores: readonly RunScore[]): { runs: RunScore[]; skills: SkillSummary[] } {
  const runs = [...scores].sort((a, b) => a.skill.localeCompare(b.skill) || a.run.localeCompare(b.run));
  const skills: SkillSummary[] = [];
  for (const skill of [...new Set(runs.map((r) => r.skill))]) {
    const mine = runs.filter((r) => r.skill === skill);
    const numbers = {} as Record<NumberName, Spread>;
    for (const n of NUMBERS) {
      const values = mine.map((r) => numberOf(r, n));
      numbers[n] = { mean: values.reduce((a, b) => a + b, 0) / values.length, min: Math.min(...values), max: Math.max(...values) };
    }
    skills.push({ skill, runs: mine.map((r) => r.run), numbers });
  }
  return { runs, skills };
}

export function renderTables(result: { runs: RunScore[]; skills: SkillSummary[] }, plantedTotal: number): string {
  const out: string[] = [];
  for (const r of result.runs) {
    out.push(`## run ${r.run} (skill ${r.skill})`, "");
    out.push("| number | value |", "|---|---|");
    for (const n of NUMBERS) out.push(`| ${n} | ${numberOf(r, n)}${n === "found" ? ` of ${plantedTotal}` : ""} |`);
    out.push("", "| bug | depth | outcome | claim | reproduced |", "|---|---|---|---|---|");
    for (const b of r.bugs) out.push(`| ${b.bugId} | ${b.depth} | ${b.outcome} | ${b.claimId ?? "-"} | ${b.reproduced ? "yes" : "no"} |`);
    out.push("");
  }
  for (const s of result.skills) {
    out.push(`## skill ${s.skill} over ${s.runs.length} run(s): ${s.runs.join(", ")}`, "");
    out.push("| number | mean | lowest | highest |", "|---|---|---|---|");
    for (const n of NUMBERS) {
      const v = s.numbers[n];
      out.push(`| ${n} | ${Number(v.mean.toFixed(2))} | ${v.min} | ${v.max} |`);
    }
    out.push("");
  }
  return out.join("\n");
}
