// Property 44 (report order) and 52 (determinism across folder, time zone and locale).
import { test } from "node:test";
import { spawnSync } from "node:child_process";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import * as hegel from "@hegeldev/hegel";
import * as gs from "@hegeldev/hegel/generators";
import { renderReport } from "../../skills/implicit-to-explicit/scripts/build.ts";
import { drawLedger } from "./gen.ts";

type J = Record<string, any>;
const LEDGER = path.resolve(import.meta.dirname, "..", "..", "skills", "implicit-to-explicit", "scripts", "ledger");

test("44 report order: coverage not read in full first, then machines in ledger order, then questions", () =>
  hegel.test((tc) => {
    const g = drawLedger(tc, { minMachines: 1 });
    for (const c of g.ledger.coverage) if (tc.draw(gs.booleans(), "shuffle read")) c.read = "in full";
    const md = renderReport(g.ledger, "docs");
    const lines = md.split("\n");
    const cov = lines.indexOf("## Coverage");
    const items = lines.slice(cov + 2).filter((l, i, a) => a.slice(0, i + 1).every((x) => x.startsWith("- "))).map((l) => /^- \*\*([^*]+)\*\*/.exec(l)?.[1]);
    const want = [...g.ledger.coverage.filter((c: J) => c.read !== "in full"), ...g.ledger.coverage.filter((c: J) => c.read === "in full")].map((c: J) => c.read);
    if (JSON.stringify(items) !== JSON.stringify(want)) throw new Error("coverage order " + JSON.stringify(items));
    const heads = lines.filter((l) => /^## [0-9]+\. /.test(l));
    if (heads.length !== g.ledger.machines.length) throw new Error("machine sections");
    g.ledger.machines.forEach((m: J, i: number) => {
      if (!heads[i].endsWith("(" + m.id.replace(/-/g, "-") + ")")) throw new Error("machine order at " + i + ": " + heads[i]);
    });
    if (lines.indexOf("## Questions") < lines.indexOf(heads[heads.length - 1])) throw new Error("questions before machines");
  }));

test("52 report and page are byte-identical across folders, time zones and locales", () => {
  const fixture = path.resolve(import.meta.dirname, "..", "fixture", "shop");
  const outs = [
    { TZ: "UTC", LANG: "C", LC_ALL: "C" },
    { TZ: "Pacific/Chatham", LANG: "de_DE.UTF-8", LC_ALL: "de_DE.UTF-8" },
  ].map((env) => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "ledger-det-"));
    fs.cpSync(fixture, root, { recursive: true });
    fs.mkdirSync(path.join(root, ".git"));
    // the page needs no picture or chart when the ledger names none
    for (const cmd of ["report", "page"]) {
      const r = spawnSync(LEDGER, [cmd, path.join(root, "docs", "state-machines.json")], { env: { ...process.env, ...env }, encoding: "utf8" });
      if (r.status !== 0) throw new Error(cmd + ": " + r.stderr + r.stdout);
    }
    const files = ["docs/state-machines.md", "docs/state-machines/index.html"].map((f) => fs.readFileSync(path.join(root, f), "utf8"));
    fs.rmSync(root, { recursive: true });
    return files;
  });
  if (JSON.stringify(outs[0]) !== JSON.stringify(outs[1])) throw new Error("output depends on folder, time zone or locale");
});
