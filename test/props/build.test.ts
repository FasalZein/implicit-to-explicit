// Properties 28-32 (pictures), 41-44 (report), 47-48 and 50 (page) on the pure core.
import { test } from "node:test";
import * as fs from "node:fs";
import * as hegel from "@hegeldev/hegel";
import * as gs from "@hegeldev/hegel/generators";
import { createMachine } from "xstate";
import { machineConfig, renderReport, buildPage, parseStatechart, splitStep, esc } from "../../skills/implicit-to-explicit/scripts/build.ts";
import { drawLedger } from "./gen.ts";

type J = Record<string, any>;
const show = (x: unknown) => JSON.stringify(x);
const TEMPLATE = fs.readFileSync(new URL("../../skills/implicit-to-explicit/assets/viewer.html", import.meta.url), "utf8");
const drawn = (m: J) => m.cells.flatMap((c: J) => c.results.filter((r: J) => r.outcome === "moves" || r.outcome === "unspecified").map((r: J) => ({ c, r })));

test("28 and 29 the config has one transition per drawn result, keyed by its own event", () =>
  hegel.test((tc) => {
    const g = drawLedger(tc, { minMachines: 1 });
    for (const m of g.ledger.machines) {
      if (!m.cells?.length) continue;
      const cfg = machineConfig(m);
      const name = (id: string, list: J[]) => (list.find((x) => x.id === id) as J).name;
      const want = drawn(m).map(({ c, r }: J) => show([name(c.state, m.states), name(c.event, m.events), "#" + r.to, r.when ?? null])).sort();
      const got: string[] = [];
      for (const [sname, node] of Object.entries(cfg.states) as [string, J][])
        for (const [ev, ts] of Object.entries(node.on ?? {}) as [string, J[]][]) for (const t of ts) got.push(show([sname, ev, t.target, t.guard ?? null]));
      got.sort();
      if (show(want) !== show(got)) throw new Error("want " + show(want) + "\ngot " + show(got));
    }
  }));

test("30 every target resolves, in XState 5, to the intended state", () =>
  hegel.test((tc) => {
    const g = drawLedger(tc, { minMachines: 1 });
    for (const m of g.ledger.machines) {
      if (!m.cells?.length) continue;
      const machine = createMachine(machineConfig(m) as any);
      for (const s of m.states) {
        const node = machine.getStateNodeById(s.id);
        if (node.key !== s.name) throw new Error("node " + s.id + " has key " + node.key);
        for (const [ev, ts] of node.transitions) for (const t of ts) for (const target of t.target ?? []) {
          const ids = new Set(m.states.map((x: J) => x.id));
          if (!ids.has(target.id)) throw new Error(ev + " resolves to " + target.id);
        }
      }
    }
  }));

test("31 and 32 state nodes: description, tag, final, initial, unspecified action of the same machine", () =>
  hegel.test((tc) => {
    const g = drawLedger(tc, { minMachines: 1 });
    for (const m of g.ledger.machines) {
      if (!m.cells?.length) continue;
      const cfg = machineConfig(m);
      if (Object.keys(cfg.states).length !== m.states.length) throw new Error("node count");
      if (cfg.initial !== m.states.find((s: J) => s.kind === "start").name) throw new Error("initial");
      for (const s of m.states) {
        const node = cfg.states[s.name];
        if (node.id !== s.id || node.description !== s.means) throw new Error("node " + s.id);
        if ((node.tags?.includes("no meaning") ?? false) !== (s.kind === "no meaning")) throw new Error("tag " + s.id);
        const out = drawn(m).some(({ c }: J) => c.state === s.id);
        if ((node.type === "final") !== (s.kind === "end" && !out)) throw new Error("final " + s.id);
      }
      const lead = m.leads.find((l: J) => l.id === "L1");
      for (const node of Object.values(cfg.states) as J[])
        for (const ts of Object.values(node.on ?? {}) as J[][])
          for (const t of ts) if (t.actions && show(t.actions) !== show(["unspecified: " + lead.text])) throw new Error("action " + show(t.actions));
    }
  }));

test("41 report: every reader text of the ledger appears, escaped", () =>
  hegel.test((tc) => {
    const g = drawLedger(tc);
    const md = renderReport(g.ledger, "docs");
    const texts: string[] = [g.ledger.scope];
    for (const m of g.ledger.machines) {
      texts.push(m.name, m.loss);
      for (const s of m.states ?? []) texts.push(s.name, s.means);
      for (const e of m.events ?? []) texts.push(e.name);
      for (const l of m.leads ?? []) texts.push(l.text);
      for (const c of m.cells ?? []) for (const r of c.results) if (r.does) texts.push(r.does);
      for (const r of m.model?.rules ?? []) texts.push(r.says, r.id);
      for (const run of m.model?.runs ?? []) texts.push(esc(run.config));
    }
    for (const q of g.ledger.questions) texts.push(q.asks, q.recommended, q.because);
    for (const t of texts) if (!md.includes(t.startsWith("MC") ? t : esc(t))) throw new Error("missing " + show(t));
  }));

test("42 and 43 report: hostile text cannot break a table row or add raw HTML", () =>
  hegel.test((tc) => {
    const g = drawLedger(tc, { minMachines: 1 });
    const md = renderReport(g.ledger, "docs");
    for (const m of g.ledger.machines) {
      if (!m.cells?.length) continue;
      const header = md.split("\n").find((l) => l.startsWith("| State | "));
      if (!header) throw new Error("no table");
    }
    // a row is one line: the number of table lines equals header + rule + states for each machine
    const rows = md.split("\n").filter((l) => l.startsWith("|")).length;
    const want = g.ledger.machines.filter((m: J) => m.cells?.length).reduce((n: number, m: J) => n + 2 + m.states.length, 0);
    if (rows !== want) throw new Error("table lines " + rows + " want " + want);
    // unescaped pipes inside a row: count cells
    for (const line of md.split("\n").filter((l) => l.startsWith("| ") && !l.startsWith("| State"))) {
      const cells = line.replace(/\\\\/g, "").replace(/\\\|/g, "").split("|").length - 2;
      const m = g.ledger.machines.find((m: J) => m.cells?.length && cells === m.events.length + 1);
      if (!m) throw new Error("row with " + cells + " cells: " + line);
    }
    const tags = md.match(/<[a-zA-Z!/][^>]*>?/g) ?? [];
    for (const t of tags) if (t !== "<br>" && !/^<[^ >]*\.(svg|tla|mjs|md)>$/.test(t)) throw new Error("raw HTML " + show(t));
  }));

const HOSTILE = gs.sampledFrom(["</script>", "</SCRIPT ", "</script/", "<!--", "<script>", "-->", "\u2028", "\u2029", "\u0000", "$&", "$'", "$" + "`", "$1", "$$", "plain"]);

test("47 and 48 page: the JSON block round-trips and the rest is the template", () =>
  hegel.test((tc) => {
    const parts = tc.draw(gs.arrays(HOSTILE, { maxSize: 6 }), "parts");
    const text = parts.join("");
    const data = { ledger: { scope: text, machines: [] }, pictures: { a: "<svg>" + text + "</svg>" }, charts: { "a/b": text } };
    const html = buildPage(TEMPLATE, data);
    const open = '<script id="ledger-data" type="application/json">';
    const start = html.indexOf(open) + open.length;
    const end = html.slice(start).search(/<\/script[\s/>]/i) + start;
    const block = html.slice(start, end);
    if (show(JSON.parse(block)) !== show(data)) throw new Error("round trip");
    if (html.slice(0, start) + html.slice(end) !== TEMPLATE) throw new Error("template changed");
    if (block.includes("<!--")) throw new Error("comment opener");
  }));

test("50 page template loads nothing from the network", () => {
  if (/(https?:|\bsrc=["']\/\/|url\(\s*["']?\/\/|@import)/i.test(TEMPLATE)) throw new Error("network reference in viewer.html");
});

// A faithful fake of /statechart's report.md (backends/report.ts), pinned by the e2e differential test.
function fakeReport(rules: { name: string; v: string }[], path: string[], states: number): string {
  const o = ["# Spec", "", "TLC reached " + states.toLocaleString("en-US") + " states and 3 steps."];
  const breaks = rules.filter((r) => r.v === "breaks");
  for (const b of breaks) {
    o.push("", "## " + b.name + " breaks", "The shortest path has " + (path.length - 1) + " steps:");
    path.forEach((p, i) => o.push(i + ". " + p));
  }
  const holds = rules.filter((r) => r.v === "holds").map((r) => r.name);
  const not = rules.filter((r) => r.v === "not checked").map((r) => r.name);
  if (holds.length) o.push("", "## Rules that hold", holds.join(", "));
  if (not.length) o.push("", "## Rules not checked", not.join(", "));
  return o.join("\n") + "\n";
}

test("35 and 37 runs: verdicts, state count and the path are read exactly from /statechart output", () =>
  hegel.test((tc) => {
    const names = ["NoLost", "NoLostRows", "TypeOK", "NoDeadlock"];
    const rules = names.filter(() => tc.draw(gs.booleans(), "has")).map((name) => ({ name, v: tc.draw(gs.sampledFrom(["holds", "breaks", "not checked"]), name) }));
    const labels = ["Paid", "Paid: twice", "Cancelled, refunded"];
    const steps = tc.draw(gs.arrays(gs.sampledFrom(labels), { minSize: 1, maxSize: 5 }), "path");
    const lines = steps.map((l, i) => (i === 0 ? l : "a step: with colon: " + l));
    const states = tc.draw(gs.integers({ minValue: 0, maxValue: 2_000_000 }), "states");
    const p = parseStatechart(fakeReport(rules, lines, states), "TLC2 (everystate 0.4.3)\nmore\n");
    if (p.engine !== "TLC2 (everystate 0.4.3)" || p.states !== states) throw new Error("engine or states");
    for (const r of rules) if (p.verdicts.get(r.name) !== r.v) throw new Error(r.name + " read as " + p.verdicts.get(r.name));
    if (p.verdicts.size !== rules.length) throw new Error("extra verdicts");
    for (const r of rules.filter((r) => r.v === "breaks")) {
      const got = (p.paths.get(r.name) ?? []).map((s, i) => splitStep(s.text, i === 0, new Set(labels)));
      if (show(got.map((x) => x?.label)) !== show(steps)) throw new Error("path " + show(got));
    }
  }));
