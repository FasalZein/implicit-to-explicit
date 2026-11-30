// Pure cores of the commands outline, answers and changed: text and decisions for an agent.
type J = Record<string, any>;
const show = (v: unknown) => JSON.stringify(v);

// ---------- outline ----------
// The run whose checked path shows the lead's rule breaking: a finding or lead run first, then any.
function runFor(m: J, rule: string): J | null {
  const runs: J[] = (m.model?.runs ?? []).filter((r: J) => r.checked?.path?.length && r.rules.some((x: J) => x.rule === rule && x.expect === "breaks"));
  const rank = (r: J) => ["finding", "lead", "code", "broken on purpose", "possible fix", "reaches"].indexOf(r.kind);
  return runs.sort((a, b) => rank(a) - rank(b))[0] ?? null;
}

type Step = { step: string; before: J; after: J; events: string[]; lines: string[]; assumed: string | null };
type Plan = { m: J; lead: J; run: J; rule: J; steps: Step[]; stateName: (id: string | null, label: string) => string };

// The lead, its run and the steps of its checked bug path. Throws with the bad value when it cannot.
function plan(l: J, ref: string): Plan {
  const parts = ref.split("/");
  if (parts.length !== 2) throw new Error("outline: write machine-id/lead-id, got " + show(ref));
  const m = l.machines.find((x: J) => x.id === parts[0]);
  if (!m) throw new Error("outline: no machine " + show(parts[0]));
  const lead = (m.leads ?? []).find((x: J) => x.id === parts[1]);
  if (!lead) throw new Error("outline: no lead " + show(parts[1]) + " in machine " + show(m.id));
  if (!lead.rule) throw new Error("outline: the lead " + show(ref) + " names no model rule");
  const run = runFor(m, lead.rule);
  if (!run) throw new Error("outline: no checked run of " + show(m.id) + " shows the rule " + show(lead.rule) + " breaking; run ledger runs first");
  const stateName = (id: string | null, label: string) => {
    if (id === null) return "no single state (" + label + ")";
    const name = m.states.find((s: J) => s.id === id).name;
    return name === label ? name : name + " (" + label + ")";
  };
  const path: J[] = run.checked.path;
  const steps: Step[] = [];
  for (let i = 1; i < path.length; i++) {
    const before = path[i - 1];
    const after = path[i];
    // the cells of this machine that take the step: the before state, a drawn result to the after state
    const cells = (m.cells ?? []).filter((c: J) => c.state === before.state && c.results.some((r: J) => (r.outcome === "moves" || r.outcome === "unspecified") && r.to === after.state));
    const events = cells.map((c: J) => m.events.find((e: J) => e.id === c.event).name);
    const lines = cells.flatMap((c: J) => c.results.filter((r: J) => r.to === after.state && r.at).flatMap((r: J) => r.at));
    const unspecified = cells.some((c: J) => c.results.some((r: J) => r.outcome === "unspecified" && r.to === after.state));
    const assumed = cells.length === 0 ? "the table has no cell that takes this step" : unspecified ? "the code leaves this step unspecified" : null;
    steps.push({ step: after.step, before, after, events, lines, assumed });
  }
  return { m, lead, run, rule: m.model.rules.find((r: J) => r.id === lead.rule), steps, stateName };
}

// The test outline of a lead, as text for an agent.
export function outline(l: J, ref: string): string {
  const { m, lead, run, rule, steps, stateName } = plan(l, ref);
  const o: string[] = [];
  o.push("Test outline for " + m.id + "/" + lead.id + ": " + lead.text);
  o.push("From the bug path of the run " + run.config + ". Write it as a test of the project's own kind.", "");
  const first = run.checked.path[0];
  o.push("Start: " + stateName(first.state, first.label) + ".");
  steps.forEach((s, k) => {
    let line = k + 1 + ". " + s.step + " (event: " + (s.events.length ? s.events.join(" or ") : "no cell of the table takes this step") + "): from " + stateName(s.before.state, s.before.label) + " to " + stateName(s.after.state, s.after.label) + ".";
    line += s.lines.length ? " Code: " + s.lines.join(", ") + "." : "";
    if (s.assumed) line += " ASSUMED: prove this in the real code first; " + s.assumed + ".";
    o.push(line);
  });
  if (lead.assumes) o.push("", "ASSUMED by the lead: " + lead.assumes + " Prove this in the real code first.");
  o.push("", "The rule that must break: " + rule.id + ": " + rule.says);
  o.push("The loss to assert on: " + m.loss + (lead.harm ? " (" + lead.harm + ")" : ""));
  return o.join("\n") + "\n";
}

// a comment that stays one comment: no line terminator of any kind
const cm = (s: string) => s.replace(/[\r\n\u2028\u2029]+/g, " ");
// a string literal; U+2028 and U+2029 escaped too, for older parsers
const lit = (s: string) => JSON.stringify(s).replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");

// The test of a lead as TypeScript on fast-check's commands and scheduler. Text only: the tool does not
// depend on fast-check. The model side comes from the table; the real side is a marked place.
export function outlineFastCheck(l: J, ref: string): string {
  const { m, lead, run, rule, steps, stateName } = plan(l, ref);
  const first = run.checked.path[0];
  const o: string[] = [];
  o.push("// Test for " + cm(m.id + "/" + lead.id) + ": " + cm(lead.text));
  o.push("// From the bug path of the run " + cm(run.config) + " (rule " + cm(rule.id) + ": " + cm(rule.says) + ").");
  o.push("// Ask the owner before adding fast-check to the project. The scheduler orders only the waits this test");
  o.push("// wraps with it (s.schedule, s.scheduleFunction), not another process.");
  const assumed = steps.map((s, k) => [s, k] as const).filter(([s]) => s.assumed);
  if (lead.assumes || assumed.length) {
    o.push("// ASSUMED: prove this in the real code first:");
    if (lead.assumes) o.push("//   " + cm(lead.assumes));
    for (const [s, k] of assumed) o.push("//   step " + (k + 1) + " (" + cm(s.step) + "): " + s.assumed);
  }
  o.push('import assert from "node:assert/strict";', 'import { test } from "node:test";', 'import fc, { type AsyncCommand } from "fast-check";', "");
  o.push("type Model = { state: string | null };");
  o.push("type Real = Record<string, unknown>; // TODO(real code): the project's objects under test", "");
  steps.forEach((s, k) => {
    o.push("// step " + (k + 1) + ": " + cm(s.step) + (s.events.length ? " (event: " + cm(s.events.join(" or ")) + ")" : "") + (s.lines.length ? "; code: " + cm(s.lines.join(", ")) : ""));
    if (s.assumed) o.push("// ASSUMED: prove this in the real code first; " + s.assumed + ".");
    o.push("class Step" + (k + 1) + " implements AsyncCommand<Model, Real> {");
    o.push("  check(m: Readonly<Model>): boolean {");
    o.push("    return m.state === " + (s.before.state === null ? "null" : lit(s.before.state)) + "; // " + cm(stateName(s.before.state, s.before.label)));
    o.push("  }");
    o.push("  async run(m: Model, real: Real): Promise<void> {");
    o.push("    // TODO(real code): " + cm(s.step) + ": call the project's code here, through the scheduler for each wait");
    o.push("    void real;");
    o.push("    m.state = " + (s.after.state === null ? "null" : lit(s.after.state)) + "; // " + cm(stateName(s.after.state, s.after.label)));
    o.push("  }");
    o.push("  toString(): string {");
    o.push("    return " + lit(s.step) + ";");
    o.push("  }");
    o.push("}", "");
  });
  o.push("// the loss to assert on: " + cm(m.loss));
  o.push("function lossHappened(real: Real): boolean {");
  o.push('  throw new Error("TODO(real code): read from the project whether the loss happened: " + JSON.stringify(real));');
  o.push("}", "");
  o.push("test(" + lit(lead.text) + ", async () => {");
  o.push("  await fc.assert(");
  o.push("    fc.asyncProperty(fc.scheduler(), async (s) => {");
  o.push("      const model: Model = { state: " + (first.state === null ? "null" : lit(first.state)) + " }; // " + cm(stateName(first.state, first.label)));
  o.push("      const real: Real = {}; // TODO(real code): set up the project's objects in that state");
  o.push("      const commands = [" + steps.map((_, k) => "new Step" + (k + 1) + "()").join(", ") + "];");
  o.push("      await fc.scheduledModelRun(s, () => ({ model, real }), commands);");
  o.push("      assert.equal(lossHappened(real), false, " + lit(m.loss) + ");");
  o.push("    }),");
  o.push("  );");
  o.push("});");
  return o.join("\n") + "\n";
}

// ---------- answers ----------
export const ANSWERS_SCHEMA = "implicit-to-explicit/answers@1";
export type Applied = { errors: string[]; ledger: J; report: string[] };

// Checks an answers file against the ledger and returns the ledger with the answers written in.
export function applyAnswers(l: J, a: unknown): Applied {
  const errors: string[] = [];
  const isObj = (v: unknown): v is J => typeof v === "object" && v !== null && !Array.isArray(v);
  if (!isObj(a)) return { errors: ["answers: expected an object, got " + show(a)], ledger: l, report: [] };
  for (const k of Object.keys(a)) if (!["schema", "ledger", "answers"].includes(k)) errors.push("answers." + k + ": unknown key " + show(k));
  if (a.schema !== ANSWERS_SCHEMA) errors.push("answers.schema: expected " + show(ANSWERS_SCHEMA) + ", got " + show(a.schema));
  const mine = l.project + " " + l.commit;
  if (a.ledger !== mine) errors.push("answers.ledger: the file is for " + show(a.ledger) + ", this ledger is " + show(mine));
  if (!Array.isArray(a.answers)) {
    errors.push("answers.answers: expected a list, got " + show(a.answers));
    return { errors, ledger: l, report: [] };
  }
  const next = JSON.parse(JSON.stringify(l));
  const seen = new Set<string>();
  const report: string[] = [];
  a.answers.forEach((x: unknown, i: number) => {
    const p = "answers.answers[" + i + "]";
    if (!isObj(x)) return void errors.push(p + ": expected an object, got " + show(x));
    for (const k of Object.keys(x)) if (!["question", "answer", "option"].includes(k)) errors.push(p + "." + k + ": unknown key " + show(k));
    const q = next.questions.find((y: J) => y.id === x.question);
    if (!q) return void errors.push(p + ".question: no question " + show(x.question) + " in the ledger");
    if (seen.has(x.question)) return void errors.push(p + ".question: question " + show(x.question) + " answered twice");
    seen.add(x.question);
    if (typeof x.answer !== "string" || x.answer.trim() === "") return void errors.push(p + ".answer: expected a non-empty text, got " + show(x.answer));
    if (x.option !== null && x.option !== undefined && !(q.options ?? []).some((o: J) => o.id === x.option))
      return void errors.push(p + ".option: question " + show(q.id) + " has no option " + show(x.option));
    if (!("option" in x)) return void errors.push(p + ".option: missing: an option id or null");
    q.answer = x.answer;
    const machines = [...new Set(q.leads.map((r: string) => r.split("/")[0]))];
    report.push(q.id + " (" + x.answer + "): machines " + machines.join(", ") + "; leads " + q.leads.join(", "));
  });
  return { errors, ledger: errors.length ? l : next, report };
}

// ---------- changed ----------
// The changed line ranges of the old side (the ledger's commit) of each file, from 'git diff -U0 -M'.
export type FileChange = { path: string; status: "modified" | "added" | "deleted" | "renamed"; to?: string; old: [number, number][] };
// The changed files since a commit, with the changed line ranges of the old side (the commit's lines).
// Paths come from 'git diff -z --name-status -M', whose fields git separates with NUL and never quotes;
// the hunks of each file come from its own 'git diff -U0', of which only the @@ lines are read.
// '--end-of-options' keeps the commit from being read as an option.
export function changesSince(commit: string, git: (args: string[]) => string): FileChange[] {
  const base = ["diff", "--no-color", "--no-ext-diff", "-M"];
  const f = git([...base, "-z", "--name-status", "--end-of-options", commit, "--"]).split("\0");
  const out: FileChange[] = [];
  for (let i = 0; i + 1 < f.length && f[i] !== ""; ) {
    const status = f[i];
    if (status.startsWith("R")) {
      out.push({ path: f[i + 1], status: "renamed", to: f[i + 2], old: [] });
      i += 3;
    } else if (status.startsWith("C")) {
      out.push({ path: f[i + 2], status: "added", old: [] });
      i += 3;
    } else {
      out.push({ path: f[i + 1], status: status === "D" ? "deleted" : status === "A" ? "added" : "modified", old: [] });
      i += 2;
    }
  }
  for (const c of out) {
    if (c.status === "deleted" || c.status === "added") continue;
    const paths = c.status === "renamed" ? [c.path, c.to as string] : [c.path];
    c.old = parseHunks(git([...base, "-U0", "--end-of-options", commit, "--", ...paths]));
  }
  return out;
}

// The old-side line ranges of the @@ lines of a diff.
export function parseHunks(diff: string): [number, number][] {
  const old: [number, number][] = [];
  for (const line of diff.split("\n")) {
    const h = /^@@ -([0-9]+)(?:,([0-9]+))? \+[0-9]+(?:,[0-9]+)? @@/.exec(line);
    if (!h) continue;
    const start = Number(h[1]);
    const n = h[2] === undefined ? 1 : Number(h[2]);
    // n = 0: lines inserted after old line 'start'; it touches the old lines on either side
    old.push(n === 0 ? [start, start + 1] : [start, start + n - 1]);
  }
  return old;
}

export type MachineChange = { id: string; lines: string[]; files: string[] };
// For each machine: the citations whose own lines changed (or whose file was deleted or renamed),
// and the changed files of which no cited line changed.
export function classify(l: J, changes: FileChange[], added: string[]): MachineChange[] {
  const byPath = new Map(changes.map((c) => [c.path, c]));
  const out: MachineChange[] = [];
  for (const m of l.machines) {
    const cites: string[] = [];
    JSON.stringify(m, (k, v) => {
      if ((k === "at" || k === "clearedBy") && Array.isArray(v)) cites.push(...v);
      else if (k === "at" && typeof v === "string") cites.push(v);
      return v;
    });
    const lines = new Set<string>();
    const fileHit = new Set<string>();
    for (const at of cites) {
      const mm = /^(.+):([0-9]+)(?:-([0-9]+))?$/.exec(at);
      if (!mm) continue;
      const [file, from, to] = [mm[1], Number(mm[2]), Number(mm[3] ?? mm[2])];
      const c = byPath.get(file);
      if (added.includes(file)) lines.add(at + " (file not in the ledger's commit)");
      if (!c) continue;
      if (c.status === "added") lines.add(at + " (file not in the ledger's commit)");
      else if (c.status === "deleted") lines.add(at + " (file deleted)");
      else if (c.status === "renamed") {
        // a renamed file counts as cited lines changed, so that the citation's path gets fixed
        const hit = c.old.some(([a, b]) => a <= to && from <= b);
        lines.add(at + " (file renamed to " + c.to + (hit ? ", and the cited lines changed)" : "; check the citation)"));
      } else if (c.old.some(([a, b]) => a <= to && from <= b)) lines.add(at);
      else fileHit.add(file);
    }
    const linesFiles = new Set([...lines].map((x) => x.replace(/:[0-9].*$/, "")));
    const files = [...fileHit].filter((f) => !linesFiles.has(f));
    if (lines.size || files.length) out.push({ id: m.id, lines: [...lines].sort(), files: files.sort() });
  }
  return out;
}
