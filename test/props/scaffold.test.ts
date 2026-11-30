// Seventh batch: scaffold. The generated model parses and checks with the real checker with no hand
// edit, and its reachable states and steps equal what the table says (computed here, apart from the tool).
import { test } from "node:test";
import { spawnSync } from "node:child_process";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import * as hegel from "@hegeldev/hegel";
import type { TestCase } from "@hegeldev/hegel";
import * as gs from "@hegeldev/hegel/generators";
import { scaffold, merge } from "../../skills/implicit-to-explicit/scripts/scaffold.ts";

type J = Record<string, any>;
const show = (x: unknown) => JSON.stringify(x);
// names with characters TLA+ does not allow in an identifier, and two that differ only in them
const NAMES = ["Paid!", "Paid?", "a: b", "x*)y", "\\* not a comment", "end", "É", "two\nlines", "Order (1)", "\"q\""];

export function drawMachine(tc: TestCase): J {
  const nStates = tc.draw(gs.integers({ minValue: 1, maxValue: 5 }), "states");
  const nEvents = tc.draw(gs.integers({ minValue: 1, maxValue: 3 }), "events");
  const states = Array.from({ length: nStates }, (_, i) => ({
    id: ["s", "s-1", "s1", "1s", "a-b"][i],
    name: tc.draw(gs.sampledFrom(NAMES), "name") + " #" + i,
    kind: i === 0 ? "start" : tc.draw(gs.sampledFrom(["normal", "end", "no meaning"]), "kind"),
    means: "m",
    stored: "s",
  }));
  const events = Array.from({ length: nEvents }, (_, i) => ({ id: ["e", "e-1", "e1"][i], name: tc.draw(gs.sampledFrom(NAMES), "event name") + " #" + i, by: "request", creates: false }));
  const cells: J[] = [];
  for (const s of states)
    for (const e of events) {
      const n = tc.draw(gs.integers({ minValue: 1, maxValue: 3 }), "results");
      const results = Array.from({ length: n }, (_, k) => {
        const outcome = tc.draw(gs.sampledFrom(["moves", "refused", "unspecified", "cannot happen", "not analysed"]), "outcome");
        const r: J = { outcome };
        if (outcome === "moves" || outcome === "unspecified") r.to = states[tc.draw(gs.integers({ minValue: 0, maxValue: nStates - 1 }), "to")].id;
        if (n > 1) r.when = k === n - 1 ? "otherwise" : tc.draw(gs.sampledFrom(NAMES), "when");
        if (outcome === "unspecified") r.lead = "L1";
        return r;
      });
      cells.push({ state: s.id, event: e.id, results });
    }
  return { id: "m-1", name: "M", states, events, cells, leads: [{ id: "L1", text: "nobody decided *) this" }] };
}

// the table's side, computed apart from the tool
function table(m: J) {
  const start = m.states[0].id;
  const seen = new Set([start]);
  const steps = new Set<string>();
  const todo = [start];
  while (todo.length) {
    const s = todo.pop() as string;
    for (const c of m.cells.filter((x: J) => x.state === s))
      for (const r of c.results)
        if (r.to !== undefined) {
          steps.add(s + " Ev_" + c.event.replace(/-/g, "_") + " " + r.to);
          if (!seen.has(r.to)) {
            seen.add(r.to);
            todo.push(r.to);
          }
        }
  }
  return { states: [...seen].sort(), steps: [...steps].sort() };
}

const HAVE = spawnSync("everystate", ["--version"], { encoding: "utf8" }).stdout?.includes("0.4.3") === true;
const checker = (dir: string, cfg: string, spec: string, extra: string[] = []) => {
  // the everystate on PATH when there is one (fast), else the pinned one through npx
  const r = HAVE ? spawnSync("everystate", ["-config", cfg, ...extra, spec], { cwd: dir, encoding: "utf8" }) : spawnSync("npx", ["--yes", "everystate@0.4.3", "-config", cfg, ...extra, spec], { cwd: dir, encoding: "utf8" });
  return r.stdout;
};

test("scaffold: the module checks with the real checker, and its states and steps are the table's", () =>
  hegel.test((tc) => {
    const m = drawMachine(tc);
    const sc = scaffold(m, "M1.tla");
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ledger-scaffold-"));
    for (const f of sc.files) fs.writeFileSync(path.join(dir, f.name), merge(f.name, null, f.comment, f.body, f.head, f.tail));
    checker(dir, "MC_code.cfg", "M1.tla", ["-deadlock", "-dump", "dot,actionlabels", "g.dot"]);
    const dot = fs.existsSync(path.join(dir, "g.dot")) ? fs.readFileSync(path.join(dir, "g.dot"), "utf8") : "";
    const node = new Map([...dot.matchAll(/^(-?\d+) \[label="state = \\"([^\\]+)\\""/gm)].map((x) => [x[1], x[2]]));
    const steps = [...dot.matchAll(/^(-?\d+) -> (-?\d+) \[label="([^"]+)"/gm)].filter((x) => x[3] !== "Done").map((x) => node.get(x[1]) + " " + x[3] + " " + node.get(x[2]));
    const want = table(m);
    if (show([...new Set(node.values())].sort()) !== show(want.states)) throw new Error("states " + show([...node.values()]) + " want " + show(want.states) + "\n" + dot);
    if (show([...new Set(steps)].sort()) !== show(want.steps)) throw new Error("steps " + show(steps) + " want " + show(want.steps));
    // the code run checks clean, or reports exactly the deadlock that the table predicts
    const res = JSON.parse(checker(dir, "MC_code.cfg", "M1.tla", ["-json"]));
    const run = sc.runs.find((r) => r.config === "MC_code.cfg") as J;
    const dl = run.rules.find((r: J) => r.rule === "NoDeadlock").expect === "breaks";
    if (res.status !== (dl ? "deadlock" : "ok")) throw new Error("code run " + show(res) + " want deadlock " + dl);
    // one reaches run: the end state is reached exactly when the table reaches it
    const reach = sc.runs.find((r) => r.kind === "reaches");
    if (reach) {
      const rr = JSON.parse(checker(dir, reach.config, "M1.tla", ["-json", "-deadlock"]));
      const sid = m.states.find((s: J) => s.kind === "end" && reach.config === "MC_reaches_" + s.id.replace(/-/g, "_") + ".cfg").id;
      if ((rr.status === "invariant") !== want.states.includes(sid)) throw new Error("reaches " + show(rr) + " for " + sid);
    }
    fs.rmSync(dir, { recursive: true });
  }, { testCases: 12 }));

test("scaffold: a second run replaces only the block, refuses a hand edit inside it and a file with no markers", () =>
  hegel.test((tc) => {
    const m = drawMachine(tc);
    const a = scaffold(m, "M1.tla").files[0];
    const first = merge("M1.tla", null, a.comment, a.body, a.head, a.tail);
    const outside = "\nMine == state = state \\* the agent's line\n";
    const edited = first.replace("\n====\n", outside + "====\n");
    // a change of the table
    m.cells[0].results = [{ outcome: "moves", to: m.states[m.states.length - 1].id }];
    const b = scaffold(m, "M1.tla").files[0];
    const second = merge("M1.tla", edited, b.comment, b.body, b.head, b.tail);
    const cut = (t: string) => [t.slice(0, t.indexOf("\\* BEGIN ledger scaffold")), t.slice(t.indexOf("\\* END ledger scaffold"))];
    if (show(cut(second)) !== show(cut(edited))) throw new Error("text outside the block changed");
    if (!second.includes(b.body)) throw new Error("block not replaced");
    let msg = "";
    try {
      merge("M1.tla", second.replace("TableNext ==", "TableNext == FALSE \\/"), b.comment, b.body, b.head, b.tail);
    } catch (e) {
      msg = (e as Error).message;
    }
    if (!msg.includes("M1.tla") || !msg.includes("by hand")) throw new Error("hand edit: " + show(msg));
    msg = "";
    try {
      merge("M1.tla", "---- MODULE M1 ----\n====\n", b.comment, b.body, b.head, b.tail);
    } catch (e) {
      msg = (e as Error).message;
    }
    if (!msg.includes("M1.tla") || !msg.includes("no scaffold markers")) throw new Error("no markers: " + show(msg));
  }));
