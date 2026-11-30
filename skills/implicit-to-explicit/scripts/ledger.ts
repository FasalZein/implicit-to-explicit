// ledger: check a ledger of implicit-to-explicit and generate its pictures, runs, report and page.
// Usage: ledger <check|pictures|runs|report|page|all> FILE [--json] [--done] [--machine ID]
import { execFile } from "node:child_process";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import { buildPage, machineConfig, parseStatechart, renderReport, splitStep } from "./build.ts";
import { generatedBase, validate, type Findings } from "./validate.ts";

type J = Record<string, any>;
export type Tools = {
  // runs /statechart on a spec; writes report.md, tlc.out and maybe chart.mmd into out
  statechart: (spec: string, config: string, view: string, out: string) => Promise<{ status: number; output: string }>;
  // renders an XState config file to an SVG file
  renderMachine: (configFile: string, svgFile: string) => Promise<void>;
  // renders Mermaid text to SVG text
  renderChart: (mermaid: string) => Promise<string>;
};
export type Io = { out: (s: string) => void; err: (s: string) => void };

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const TEMPLATE = path.join(HERE, "..", "assets", "viewer.html");

function sh(cmd: string, args: string[], opts: { cwd?: string } = {}): Promise<{ status: number; output: string }> {
  return new Promise((resolve) => {
    execFile(cmd, args, { cwd: opts.cwd, maxBuffer: 64 * 1024 * 1024 }, (error, stdout, stderr) => {
      const status = error ? (typeof (error as J).code === "number" ? (error as J).code : 1) : 0;
      resolve({ status, output: String(stdout) + String(stderr) });
    });
  });
}

const PELE = "pele@1.9.0";
async function peleModule(): Promise<J> {
  const dir = path.join(process.env.XDG_CACHE_HOME || path.join(os.homedir(), ".cache"), "implicit-to-explicit", "pele-1.9.0");
  const entry = path.join(dir, "node_modules", "pele", "dist", "pele.js");
  if (!fs.existsSync(entry)) {
    fs.mkdirSync(dir, { recursive: true });
    if (!fs.existsSync(path.join(dir, "package.json"))) fs.writeFileSync(path.join(dir, "package.json"), '{"private":true}\n');
    const r = await sh("npm", ["install", "--no-audit", "--no-fund", "--no-save", PELE], { cwd: dir });
    if (r.status !== 0) throw new Error("install " + PELE + " into " + dir + " failed:\n" + r.output);
  }
  return import(entry);
}

export const realTools: Tools = {
  statechart: (spec, config, view, out) => {
    const script = path.join(HERE, "..", "..", "statechart", "scripts", "statechart");
    if (!fs.existsSync(script)) throw new Error("run /statechart: no sibling skill at " + script);
    return sh(script, [spec, "--config", config, "--view", view, "--out", out], { cwd: path.dirname(spec) });
  },
  renderMachine: async (configFile, svgFile) => {
    const r = await sh("npx", ["--yes", "statelyai@0.23.2", "render", configFile, "-o", svgFile]);
    if (r.status !== 0) throw new Error("render " + configFile + " with statelyai@0.23.2 failed (exit " + r.status + "):\n" + r.output);
  },
  renderChart: async (mermaid) => {
    const pele = await peleModule();
    const svg: string = pele.render(mermaid, { limit: 1_000_000, outputLimit: 8_000_000, maxEdges: 10_000 }).svg;
    // statechart/references/render.md: its colors go in a <style> element at the start of each SVG
    const renderMd = path.join(HERE, "..", "..", "statechart", "references", "render.md");
    const css = /```css\n([\s\S]*?)```/.exec(fs.readFileSync(renderMd, "utf8"));
    if (!css) throw new Error("read the chart colors: no css block in " + renderMd);
    const open = svg.indexOf(">") + 1;
    return svg.slice(0, open) + "<style>" + css[1] + "</style>" + svg.slice(open);
  },
};

export function findRoot(start: string): string {
  let dir = path.resolve(start);
  for (;;) {
    if (fs.existsSync(path.join(dir, ".git"))) return dir;
    const up = path.dirname(dir);
    if (up === dir) throw new Error("find the repository root: no .git above " + start);
    dir = up;
  }
}

type Loaded = { file: string; root: string; ledgerDir: string; text: string; ledger: J; findings: Findings };

function load(file: string): Loaded {
  const abs = path.resolve(file);
  const text = fs.readFileSync(abs, "utf8");
  const root = findRoot(path.dirname(abs));
  const ledgerDir = path.relative(root, path.dirname(abs)).split(path.sep).join("/");
  let ledger: J;
  try {
    ledger = JSON.parse(text);
  } catch (e) {
    return { file: abs, root, ledgerDir, text, ledger: {}, findings: { errors: [{ rule: 1, path: "$", message: "$: not JSON: " + (e as Error).message }], open: [] } };
  }
  const findings = validate(ledger, { ledgerDir, exists: (p) => fs.statSync(path.join(root, p), { throwIfNoEntry: false })?.isFile() === true });
  return { file: abs, root, ledgerDir, text, ledger, findings };
}

function save(l: Loaded): void {
  const next = JSON.stringify(l.ledger, null, 2) + "\n";
  // G15: no write when no (tool) value changed
  if (JSON.stringify(JSON.parse(l.text)) === JSON.stringify(l.ledger)) return;
  fs.writeFileSync(l.file, next);
  l.text = next;
}

function writeIfChanged(file: string, content: string | Buffer): void {
  const old = fs.existsSync(file) ? fs.readFileSync(file) : null;
  if (old && Buffer.compare(old, Buffer.from(content)) === 0) return;
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
}

function printFindings(f: Findings, io: Io, json: boolean): void {
  if (json) return io.out(JSON.stringify(f, null, 2) + "\n");
  for (const e of f.errors) io.out("error (rule " + e.rule + ") " + e.message + "\n");
  for (const o of f.open) io.out("open (rule " + o.rule + ") " + o.message + "\n");
  io.out(f.errors.length + " errors, " + f.open.length + " open\n");
}

function guard(l: Loaded, io: Io, what: string): boolean {
  if (l.findings.errors.length === 0) return true;
  printFindings({ errors: l.findings.errors, open: [] }, io, false);
  io.err(what + ": the ledger has " + l.findings.errors.length + " errors; run check\n");
  return false;
}

const abs = (l: Loaded, p: string) => path.join(l.root, ...p.split("/"));

async function pictures(l: Loaded, tools: Tools, io: Io): Promise<number> {
  if (!guard(l, io, "pictures")) return 1;
  const base = generatedBase(l.ledgerDir);
  for (const m of l.ledger.machines) {
    if (!m.cells || m.cells.length === 0) continue;
    const dir = abs(l, base + "/" + m.id);
    for (const f of [m.id + ".machine.json", m.id + ".svg"]) fs.rmSync(path.join(dir, f), { force: true });
    fs.mkdirSync(dir, { recursive: true });
    const cfg = path.join(dir, m.id + ".machine.json");
    fs.writeFileSync(cfg, JSON.stringify(machineConfig(m), null, 2) + "\n");
    try {
      await tools.renderMachine(cfg, path.join(dir, m.id + ".svg"));
    } catch (e) {
      io.err("pictures: machine " + JSON.stringify(m.id) + ": " + (e as Error).message + "\n");
      return 1;
    }
    m.picture = base + "/" + m.id + "/" + m.id + ".svg";
  }
  save(l);
  return 0;
}

async function runs(l: Loaded, tools: Tools, io: Io, only: string | null): Promise<number> {
  if (!guard(l, io, "runs")) return 1;
  if (only !== null && !l.ledger.machines.some((m: J) => m.id === only)) {
    io.err("runs: no machine " + JSON.stringify(only) + "\n");
    return 1;
  }
  const base = generatedBase(l.ledgerDir);
  let status = 0;
  for (const m of l.ledger.machines) {
    if (!m.model || (only !== null && m.id !== only)) continue;
    const md = m.model;
    const charts = abs(l, base + "/" + m.id + "/charts");
    fs.rmSync(charts, { recursive: true, force: true });
    const labels = new Map<string, string>(md.chartStates.map((c: J) => [c.label, c.state]));
    for (const run of md.runs) {
      const where = "runs: machine " + JSON.stringify(m.id) + ", config " + JSON.stringify(run.config);
      const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "ledger-run-"));
      try {
        const spec = abs(l, md.spec);
        const r = await tools.statechart(spec, path.join(path.dirname(spec), run.config), abs(l, md.view), scratch);
        const reportFile = path.join(scratch, "report.md");
        const tlcFile = path.join(scratch, "tlc.out");
        if (!fs.existsSync(reportFile) || !fs.existsSync(tlcFile)) {
          io.err(where + ": /statechart wrote no report.md or tlc.out (exit " + r.status + "):\n" + r.output + "\n");
          status = 1;
          continue;
        }
        const parsed = parseStatechart(fs.readFileSync(reportFile, "utf8"), fs.readFileSync(tlcFile, "utf8"));
        if (parsed.stopped) {
          io.err(where + ": the checker stopped before it finished\n");
          status = 1;
        }
        const verdicts = run.rules.map((x: J) => ({ rule: x.rule, verdict: parsed.verdicts.get(x.rule) ?? "not checked" }));
        for (const x of run.rules) {
          const v = parsed.verdicts.get(x.rule);
          if (v === undefined) {
            io.err(where + ", rule " + JSON.stringify(x.rule) + ": the checker gave no verdict\n");
            status = 1;
          } else if (v !== x.expect) {
            io.err(where + ", rule " + JSON.stringify(x.rule) + ": verdict " + JSON.stringify(v) + ", expected " + JSON.stringify(x.expect) + "\n");
            status = 1;
          }
        }
        for (const name of parsed.verdicts.keys())
          if (!run.rules.some((x: J) => x.rule === name)) {
            io.err(where + ", rule " + JSON.stringify(name) + ": the checker checked a rule the run does not list\n");
            status = 1;
          }
        const expected = run.rules.find((x: J) => x.expect === "breaks");
        const breaking = expected && parsed.paths.has(expected.rule) ? expected.rule : run.rules.map((x: J) => x.rule).find((r: string) => parsed.paths.has(r));
        const pathSteps: J[] = [];
        const lbls = new Set(labels.keys());
        (breaking ? (parsed.paths.get(breaking) as { text: string }[]) : []).forEach((s, i) => {
          const split = splitStep(s.text, i === 0, lbls);
          if (!split || !labels.has(split.label)) {
            io.err(where + ": the path label " + JSON.stringify(split ? split.label : s.text) + " is not in chartStates\n");
            status = 1;
            return;
          }
          pathSteps.push({ step: split.step, label: split.label, state: labels.get(split.label) });
        });
        const checked: J = { engine: parsed.engine, states: parsed.states, verdicts, path: pathSteps };
        const mmd = path.join(scratch, "chart.mmd");
        const stem = run.config.replace(/\.cfg$/, "");
        if (fs.existsSync(mmd)) {
          const text = fs.readFileSync(mmd, "utf8");
          let svg: string;
          try {
            svg = await tools.renderChart(text);
          } catch (e) {
            io.err(where + ": rendering the chart failed: " + (e as Error).message + "\n" + text + "\n");
            return 1;
          }
          writeIfChanged(path.join(charts, stem + ".mmd"), text);
          writeIfChanged(path.join(charts, stem + ".svg"), svg);
          checked.chart = base + "/" + m.id + "/charts/" + stem + ".svg";
        } else {
          checked.chart = null;
          checked.chartNote =
            parsed.states > 500
              ? "The checker draws no chart above 500 states when no rule breaks."
              : "The checker wrote no chart for this run.";
        }
        run.checked = checked;
      } finally {
        fs.rmSync(scratch, { recursive: true, force: true });
      }
    }
  }
  save(l);
  return status;
}

function report(l: Loaded, io: Io): number {
  if (!guard(l, io, "report")) return 1;
  writeIfChanged(path.join(path.dirname(l.file), "state-machines.md"), renderReport(l.ledger, l.ledgerDir));
  return 0;
}

function page(l: Loaded, io: Io): number {
  if (!guard(l, io, "page")) return 1;
  const pictures: J = {};
  const charts: J = {};
  const read = (p: string): string | null => {
    const f = abs(l, p);
    if (!fs.existsSync(f)) {
      io.err("page: the file " + JSON.stringify(p) + " that the ledger names is missing\n");
      return null;
    }
    return fs.readFileSync(f, "utf8");
  };
  for (const m of l.ledger.machines) {
    if (m.picture !== undefined) {
      const s = read(m.picture);
      if (s === null) return 1;
      pictures[m.id] = s;
    }
    for (const run of m.model?.runs ?? [])
      if (run.checked && run.checked.chart !== null) {
        const s = read(run.checked.chart);
        if (s === null) return 1;
        charts[m.id + "/" + run.config.replace(/\.cfg$/, "")] = s;
      }
  }
  const html = buildPage(fs.readFileSync(TEMPLATE, "utf8"), { ledger: l.ledger, pictures, charts });
  writeIfChanged(abs(l, generatedBase(l.ledgerDir) + "/index.html"), html);
  return 0;
}

export async function main(argv: string[], tools: Tools, io: Io): Promise<number> {
  const [cmd, file, ...rest] = argv;
  const flags = new Set(rest.filter((x) => x.startsWith("--")));
  const mi = rest.indexOf("--machine");
  const only = mi >= 0 ? rest[mi + 1] : null;
  const known = ["check", "pictures", "runs", "report", "page", "all"];
  if (!known.includes(cmd) || !file) {
    io.err("Usage: ledger <" + known.join("|") + "> FILE [--json] [--done] [--machine ID]\n");
    return 1;
  }
  if (mi >= 0 && (only === undefined || only === null || only.startsWith("--"))) {
    io.err("ledger: --machine needs an id\n");
    return 1;
  }
  let l: Loaded;
  try {
    l = load(file);
  } catch (e) {
    io.err("ledger " + cmd + " " + file + ": " + (e as Error).message + "\n");
    return 1;
  }
  if (cmd === "check") {
    printFindings(l.findings, io, flags.has("--json"));
    if (l.findings.errors.length) return 1;
    return flags.has("--done") && l.findings.open.length ? 2 : 0;
  }
  if (cmd === "pictures") return pictures(l, tools, io);
  if (cmd === "runs") return runs(l, tools, io, only ?? null);
  if (cmd === "report") return report(l, io);
  if (cmd === "page") return page(l, io);
  // all: each step reloads the ledger, so that it sees what the step before wrote
  if (l.findings.errors.length) {
    printFindings(l.findings, io, false);
    return 1;
  }
  for (const step of ["pictures", "runs", "report", "page"]) {
    const code = await main([step, file], tools, io);
    if (code !== 0) return code;
  }
  return 0;
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) {
  main(process.argv.slice(2), realTools, { out: (s) => process.stdout.write(s), err: (s) => process.stderr.write(s) }).then(
    (code) => process.exit(code),
    (e) => {
      process.stderr.write("ledger: " + ((e as Error).stack ?? String(e)) + "\n");
      process.exit(1);
    },
  );
}
