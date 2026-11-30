// Fourth batch: replay attempts (rule 4, rule 12) and the command outline.
import { test } from "node:test";
import * as hegel from "@hegeldev/hegel";
import * as gs from "@hegeldev/hegel/generators";
import { validate } from "../../skills/implicit-to-explicit/scripts/validate.ts";
import { outline, outlineFastCheck } from "../../skills/implicit-to-explicit/scripts/agent.ts";
import { stripTypeScriptTypes } from "node:module";
import { spawnSync } from "node:child_process";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { drawLedger, ctxOf, words } from "./gen.ts";

type J = Record<string, any>;
const show = (x: unknown) => JSON.stringify(x);
const keys = (xs: { rule: number; path: string }[]) => xs.map((x) => x.rule + " " + x.path);

// A valid lead with an attempt of the given outcome, added to machine 0 (modelled, harm high).
function withAttempt(g: J, outcome: string): { m: J; i: number } {
  const m = g.ledger.machines[0];
  const at = m.carriers[0].at[0];
  let lead: J;
  if (outcome === "reproduced")
    lead = { id: "LA", kind: "a stuck state", text: "t", result: "finding", mark: "replayed", replay: "t.ts", steps: [{ does: "d", at }], missing: { does: "d", at }, harm: "h", attempt: { outcome, test: "t.ts", harmShown: true } };
  else if (outcome === "refused by the code") lead = { id: "LA", kind: "a stuck state", text: "t", result: "cleared", mark: "checked", clearedBy: [at], attempt: { outcome, test: "t.ts", at, harmShown: false } };
  else {
    lead = { id: "LA", kind: "a stuck state", text: "t", result: "question", mark: "checked under an assumption", assumes: "a", question: "Q7", attempt: { outcome, why: "w", harmShown: false } };
    g.ledger.questions.push({ id: "Q7", leads: [m.id + "/LA"], asks: "a", recommended: "r", because: "b", answer: "keep" });
  }
  m.leads.push(lead);
  return { m, i: m.leads.length - 1 };
}

const MUT: Record<string, [string, (l: J) => string][]> = {
  reproduced: [
    ["mark", (l) => ((l.mark = "replayed (fault)"), "mark")],
    ["not a finding", (l) => ((l.result = "cleared"), (l.clearedBy = [l.steps[0].at]), "mark")],
    ["why present", (l) => ((l.attempt.why = "w"), "attempt.why")],
    ["at present", (l) => ((l.attempt.at = "x.ts:1"), "attempt.at")],
  ],
  "refused by the code": [
    ["at missing", (l) => (delete l.attempt.at, "attempt.at")],
    ["not in clearedBy", (l) => ((l.clearedBy = [l.clearedBy[0].replace(/:.*$/, ":99")]), "clearedBy")],
    ["why present", (l) => ((l.attempt.why = "w"), "attempt.why")],
    ["not cleared", (l) => (delete l.result, "result")],
  ],
  "could not build": [
    ["not a question", (l) => (delete l.result, "result")],
    ["why missing", (l) => (delete l.attempt.why, "attempt.why")],
    ["at present", (l) => ((l.attempt.at = "x.ts:1"), "attempt.at")],
  ],
};

test("attempt: each outcome is valid as written, and each broken conditional field is one rule 4 error at its path", () =>
  hegel.test((tc) => {
    const g = drawLedger(tc, { minMachines: 1, modelled: true });
    const outcome = tc.draw(gs.sampledFrom(Object.keys(MUT)), "outcome");
    const { m, i } = withAttempt(g, outcome);
    const clean = validate(g.ledger, ctxOf(g)).errors;
    if (clean.length) throw new Error(outcome + " valid lead gave " + show(clean));
    void m;
    for (const [name, mut] of MUT[outcome]) {
      const l = JSON.parse(JSON.stringify(g.ledger));
      const p = "machines[0].leads[" + i + "]." + mut(l.machines[0].leads[i]);
      const got = keys(validate(l, ctxOf(g)).errors);
      if (got.length !== 1 || got[0] !== "4 " + p) throw new Error(outcome + "/" + name + ": want [4 " + p + "] got " + show(got));
    }
  }));

test("attempt: rule 12 asks for one on a checked lead of a high-harm machine, and for harmShown on its findings", () =>
  hegel.test((tc) => {
    const g = drawLedger(tc, { minMachines: 1, modelled: true });
    const m = g.ledger.machines[0];
    const harm = tc.draw(gs.sampledFrom(["high", "medium", "low"]), "harm");
    m.scores.harm = harm;
    const mark = tc.draw(gs.sampledFrom(["checked", "checked under an assumption", "read"]), "mark");
    m.leads[0].mark = mark;
    if (mark === "checked under an assumption") m.leads[0].assumes = "a";
    if (mark !== "checked") m.leads[0].clearedBy = [m.carriers[0].at[0]];
    const open12 = () => validate(g.ledger, ctxOf(g)).open.filter((o) => o.rule === 12 && o.path.startsWith("machines[0].leads"));
    const want = harm === "high" && mark !== "read" ? ["machines[0].leads[0].attempt"] : [];
    // only L1 (leads[0]) is under test here; the drawn ledger's other leads have their own items
    if (show(open12().filter((o) => o.path.startsWith("machines[0].leads[0].")).map((o) => o.path)) !== show(want)) throw new Error(harm + " " + mark + ": " + show(open12()));
    // a finding with harmShown false
    const { i } = withAttempt(g, "reproduced");
    m.leads[i].attempt.harmShown = false;
    const has = open12().some((o) => o.path === "machines[0].leads[" + i + "].attempt.harmShown");
    if (has !== (harm === "high")) throw new Error("harmShown open work " + has + " with harm " + harm);
    const errs = validate(g.ledger, ctxOf(g)).errors;
    if (errs.length) throw new Error("errors " + show(errs));
  }));

test("outline: every path step in order, the assumed ones marked, the rule and the loss named", () =>
  hegel.test((tc) => {
    const g = drawLedger(tc, { minMachines: 1, modelled: true });
    const m = g.ledger.machines[0];
    const run = m.model.runs.find((r: J) => r.kind === "broken on purpose");
    tc.assume(run !== undefined);
    const rule = run.rules[0].rule;
    m.leads[0].rule = rule;
    if (tc.draw(gs.booleans(), "null label")) m.model.chartStates.push({ label: "spans states", state: null, note: "n" });
    const labels: J[] = m.model.chartStates;
    const n = tc.draw(gs.integers({ minValue: 1, maxValue: 8 }), "steps");
    const path = Array.from({ length: n }, (_, i) => {
      const c = labels[tc.draw(gs.integers({ minValue: 0, maxValue: labels.length - 1 }), "label " + i)];
      return { step: i === 0 ? null : "step-" + i, label: c.label, state: c.state };
    });
    run.checked.path = path;
    const text = outline(g.ledger, m.id + "/L1");
    let from = 0;
    for (let i = 1; i < n; i++) {
      const start = text.indexOf("\n" + i + ". step-" + i + " (event: ", from);
      if (start < 0) throw new Error("step " + i + " missing or out of order:\n" + text);
      const next = i + 1 < n ? text.indexOf("\n" + (i + 1) + ". step-" + (i + 1) + " (event: ", start) : text.indexOf("\n\nThe rule that must break: ", start);
      const seg = text.slice(start, next);
      // the oracle: a step is assumed when no cell of the before state has a drawn result to the after state, or one such result is unspecified
      const b = path[i - 1].state;
      const a = path[i].state;
      const rs = (m.cells as J[]).filter((c) => c.state === b).flatMap((c) => c.results).filter((r: J) => (r.outcome === "moves" || r.outcome === "unspecified") && r.to === a);
      const assumed = rs.length === 0 || rs.some((r: J) => r.outcome === "unspecified");
      if (seg.includes("ASSUMED: prove this in the real code first") !== assumed) throw new Error("step " + i + " assumed=" + assumed + ":\n" + seg);
      if (path[i].state === null && !seg.includes("no single state")) throw new Error("a label with no state is not shown as such");
      from = start + 1;
    }
    const r = m.model.rules.find((x: J) => x.id === rule);
    if (!text.includes("The rule that must break: " + rule + ": " + r.says)) throw new Error("rule");
    if (!text.includes("The loss to assert on: " + m.loss)) throw new Error("loss");
  }));

test("outline: an unknown machine or lead, or a malformed reference, is an error that names it", () =>
  hegel.test((tc) => {
    const g = drawLedger(tc, { minMachines: 1, modelled: true });
    const ref = tc.draw(gs.sampledFrom(["nope/L1", "m0/Lnope", "m0", "m0/L1/x", words(tc)]), "ref");
    let msg = "";
    try {
      outline(g.ledger, ref);
    } catch (e) {
      msg = (e as Error).message;
    }
    const parts = ref.split("/");
    const bad = parts.length !== 2 ? ref : !g.ledger.machines.some((x: J) => x.id === parts[0]) ? parts[0] : parts[1];
    if (!msg.includes(show(bad))) throw new Error(show(ref) + " gave " + show(msg));
  }));

// Seventh batch: outline --fast-check. Every generated test is also type-checked once, at the end, with the
// typescript development dependency (tsc), against a stub of the part of fast-check it uses.
const tsDir = fs.mkdtempSync(path.join(os.tmpdir(), "ledger-fc-"));
let tsCount = 0;
const litOf = (s: string) => JSON.stringify(s).replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
test("outline --fast-check: one command per step in order, the table's states, marked places, assumed steps, the loss", () =>
  hegel.test((tc) => {
    const g = drawLedger(tc, { minMachines: 1, modelled: true });
    const m = g.ledger.machines[0];
    const run = m.model.runs.find((r: J) => r.kind === "broken on purpose");
    tc.assume(run !== undefined);
    m.leads[0].rule = run.rules[0].rule;
    if (tc.draw(gs.booleans(), "null label")) m.model.chartStates.push({ label: "spans states", state: null, note: "n" });
    if (tc.draw(gs.booleans(), "assumes")) m.leads[0].assumes = words(tc, "assumes");
    m.loss = words(tc, "loss") + " \u2028 */ \" ` $" + "{x}";
    const labels: J[] = m.model.chartStates;
    const n = tc.draw(gs.integers({ minValue: 2, maxValue: 7 }), "steps");
    const p = Array.from({ length: n }, (_, i) => {
      const c = labels[tc.draw(gs.integers({ minValue: 0, maxValue: labels.length - 1 }), "label " + i)];
      return { step: i === 0 ? null : words(tc, "step") + " " + i, label: c.label, state: c.state };
    });
    run.checked.path = p;
    const text = outlineFastCheck(g.ledger, m.id + "/L1");
    stripTypeScriptTypes(text); // throws on a syntax error
    fs.writeFileSync(path.join(tsDir, "t" + tsCount++ + ".ts"), text);
    const lines = text.split("\n");
    const at = (k: number) => lines.findIndex((x) => x.startsWith("class Step" + k + " "));
    for (let k = 1; k < n; k++) {
      const i = at(k);
      if (i < 0 || (k > 1 && i < at(k - 1))) throw new Error("command " + k + " missing or out of order");
      const body = lines.slice(i, i + 13).join("\n");
      const lit = (s: string | null) => (s === null ? "null" : litOf(s));
      if (!body.includes("return m.state === " + lit(p[k - 1].state) + ";")) throw new Error("step " + k + " check");
      if (!body.includes("m.state = " + lit(p[k].state) + ";")) throw new Error("step " + k + " model side");
      if (!body.includes("// TODO(real code): ")) throw new Error("step " + k + " has no marked place");
      if (!body.includes("return " + litOf(p[k].step as string) + ";")) throw new Error("step " + k + " name");
      const b = p[k - 1].state;
      const rs = (m.cells as J[]).filter((c) => c.state === b).flatMap((c) => c.results).filter((r: J) => (r.outcome === "moves" || r.outcome === "unspecified") && r.to === p[k].state);
      const assumed = rs.length === 0 || rs.some((r: J) => r.outcome === "unspecified");
      if (lines[i - 1].startsWith("// ASSUMED: prove this in the real code first") !== assumed) throw new Error("step " + k + " assumed=" + assumed);
    }
    if (lines.some((x) => x.startsWith("class Step" + n + " "))) throw new Error("one command too many");
    // the scheduled run takes the commands in the path's order
    const want = "      const commands = [" + Array.from({ length: n - 1 }, (_, k) => "new Step" + (k + 1) + "()").join(", ") + "];";
    if (!lines.includes(want)) throw new Error("commands not in the path's order");
    // the assumptions are marked first, before the code
    const firstAssumed = lines.findIndex((x) => x.startsWith("// ASSUMED"));
    const anyAssumed = Boolean(m.leads[0].assumes) || lines.some((x) => x.startsWith("// ASSUMED: prove this in the real code first;"));
    if (anyAssumed && (firstAssumed < 0 || firstAssumed > lines.findIndex((x) => x.startsWith("import ")))) throw new Error("the assumed step is not marked first");
    if (!text.includes("assert.equal(lossHappened(real), false, " + litOf(m.loss) + ");")) throw new Error("the final assertion is not on the loss");
  }, { testCases: 40 }));

test.after(() => {
  if (tsCount === 0) return fs.rmSync(tsDir, { recursive: true }); // the test was filtered out
  // the typescript development dependency checks every generated test; only fast-check itself is missing
  // the part of fast-check's API the printed test uses, as fast-check 3 and 4 document it (a stub: fast-check
  // is not a dependency of this repository, and the printed test is never run here)
  fs.writeFileSync(path.join(tsDir, "fast-check.d.ts"), [
    'declare module "fast-check" {',
    "  export interface Scheduler { schedule<T>(p: PromiseLike<T>, label?: string): Promise<T> }",
    "  export interface Arbitrary<T> { readonly _t?: T }",
    "  export interface AsyncCommand<Model extends object, Real> { check(m: Readonly<Model>): boolean | Promise<boolean>; run(m: Model, r: Real): Promise<void>; toString(): string }",
    "  export interface AsyncPropertyWithHooks<Ts> { readonly _ts?: Ts }",
    "  function scheduler(): Arbitrary<Scheduler>;",
    "  function asyncProperty<T>(a: Arbitrary<T>, f: (t: T) => Promise<unknown>): AsyncPropertyWithHooks<[T]>;",
    "  function assert<Ts>(p: AsyncPropertyWithHooks<Ts>): Promise<void>;",
    "  function scheduledModelRun<Model extends object, Real>(s: Scheduler, setup: () => { model: Model; real: Real }, cmds: Iterable<AsyncCommand<Model, Real>>): Promise<void>;",
    "  const fc: { scheduler: typeof scheduler; asyncProperty: typeof asyncProperty; assert: typeof assert; scheduledModelRun: typeof scheduledModelRun };",
    "  export default fc;",
    "}",
  ].join("\n") + "\n");
  const files = fs.readdirSync(tsDir).map((f) => path.join(tsDir, f));
  const r = spawnSync(path.resolve("node_modules/.bin/tsc"), ["--ignoreConfig", "--noEmit", "--strict", "--skipLibCheck", "--target", "es2022", "--module", "nodenext", "--moduleResolution", "nodenext", "--types", "node", "--typeRoots", path.resolve("node_modules/@types"), ...files], { encoding: "utf8" });
  const bad = (r.stdout + r.stderr).split("\n").filter((x) => /error TS/.test(x));
  fs.rmSync(tsDir, { recursive: true });
  if (bad.length) throw new Error("tsc on " + tsCount + " generated tests:\n" + bad.slice(0, 5).join("\n"));
});
