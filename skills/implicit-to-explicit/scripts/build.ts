// Pure builders: the picture config, the parse of /statechart output, the report and the page.
type J = Record<string, any>;

// ---------- pictures ----------
export function machineConfig(m: J): J {
  const states: J = {};
  const nameOf = new Map<string, string>();
  for (const s of m.states) nameOf.set(s.id, s.name);
  const eventName = new Map<string, string>();
  for (const e of m.events) eventName.set(e.id, e.name);
  const leadText = new Map<string, string>();
  for (const l of m.leads ?? []) leadText.set(l.id, l.text);
  const start = m.states.find((s: J) => s.kind === "start");
  const out = new Set<string>();
  for (const s of m.states) {
    const node: J = { id: s.id, description: s.means };
    if (s.kind === "no meaning") node.tags = ["no meaning"];
    states[s.name] = node;
  }
  for (const c of m.cells) {
    for (const r of c.results) {
      if (r.outcome !== "moves" && r.outcome !== "unspecified") continue;
      const node = states[nameOf.get(c.state) as string];
      node.on ??= {};
      const key = eventName.get(c.event) as string;
      const t: J = { target: "#" + r.to };
      if (r.when !== undefined) t.guard = r.when;
      if (r.outcome === "unspecified") t.actions = ["unspecified: " + leadText.get(r.lead)];
      (node.on[key] ??= []).push(t);
      out.add(c.state);
    }
  }
  for (const s of m.states) if (s.kind === "end" && !out.has(s.id)) states[s.name].type = "final";
  return { id: m.id, initial: start.name, states };
}

// ---------- /statechart output ----------
export type Parsed = {
  engine: string;
  states: number;
  verdicts: Map<string, "holds" | "breaks" | "not checked">;
  paths: Map<string, { step: string | null; text: string }[]>;
  stopped: boolean;
};

export function parseStatechart(report: string, tlcOut: string): Parsed {
  const engine = (tlcOut.split("\n")[0] ?? "").trim();
  if (engine === "") throw new Error("parse tlc.out: the first line is empty");
  const reached = /TLC reached ([0-9,]+) states?/.exec(report);
  if (!reached) throw new Error("parse report.md: no line \"TLC reached N states\"");
  const states = Number(reached[1].replaceAll(",", ""));
  const verdicts = new Map<string, "holds" | "breaks" | "not checked">();
  const paths = new Map<string, { step: string | null; text: string }[]>();
  let stopped = false;
  const lines = report.split("\n");
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    let m = /^## (\S+) breaks$/.exec(line);
    if (m) {
      verdicts.set(m[1], "breaks");
      const steps: { step: string | null; text: string }[] = [];
      for (let j = i + 1; j < lines.length && !lines[j].startsWith("## "); j++) {
        const s = /^([0-9]+)\. (.*)$/.exec(lines[j]);
        if (s) steps.push({ step: null, text: s[2] });
      }
      if (steps.length) paths.set(m[1], steps);
      continue;
    }
    if (line === "## Rules that hold" || line === "## Rules not checked") {
      const v = line === "## Rules that hold" ? "holds" : "not checked";
      for (const r of (lines[i + 1] ?? "").split(", ")) if (r !== "") verdicts.set(r, v);
    }
    if (line === "## TLC stopped") stopped = true;
  }
  return { engine, states, verdicts, paths, stopped };
}

// Each path line after the first is "<step>: <label>". The step text may hold ": " itself, so
// the split is the one whose label is a chart label; with none, the line is reported as unknown.
export function splitStep(text: string, first: boolean, labels: Set<string>): { step: string | null; label: string } | null {
  if (first) return { step: null, label: text };
  let at = text.indexOf(": ");
  while (at >= 0) {
    const label = text.slice(at + 2);
    if (labels.has(label)) return { step: text.slice(0, at), label };
    at = text.indexOf(": ", at + 1);
  }
  return null;
}

// ---------- report ----------
export function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/([\\`*_[\]|#$~])/g, "\\$1")
    .replace(/\r\n|\r|\n|\u2028|\u2029/g, "<br>")
    .split("\u0000")
    .join("&#xFFFD;");
}

export function relLink(fromDir: string, to: string): string {
  const a = fromDir === "" ? [] : fromDir.split("/");
  const b = to.split("/");
  let i = 0;
  while (i < a.length && i < b.length - 1 && a[i] === b[i]) i++;
  return [...a.slice(i).map(() => ".."), ...b.slice(i)].map(encodeURIComponent).join("/");
}

export function renderReport(l: J, ledgerDir: string): string {
  const o: string[] = [];
  const e = esc;
  const link = (p: string) => "<" + relLink(ledgerDir, p) + ">";
  const list = (xs: string[] | undefined) => (xs ?? []).map((x) => "`" + x.replace(/`/g, "") + "`").join(", ");
  o.push("# State machines: " + e(l.project), "");
  o.push(e(l.scope), "");
  o.push("Commit " + e(l.commit) + ", updated " + e(l.updated) + ".", "");
  o.push("## Coverage", "");
  const cov = [...l.coverage.filter((c: J) => c.read !== "in full"), ...l.coverage.filter((c: J) => c.read === "in full")];
  for (const c of cov) {
    o.push("- **" + e(c.read) + "**: " + e(c.area) + " (" + c.files + " files, by " + e(c.by) + ")" + (c.note !== undefined ? ". " + e(c.note) : "") + (c.machines.length ? " Machines: " + c.machines.map(e).join(", ") : " No machine found."));
  }
  o.push("");
  l.machines.forEach((m: J, i: number) => {
    o.push("## " + (i + 1) + ". " + e(m.name) + " (" + e(m.id) + ")", "");
    o.push("- Treatment: " + e(m.treatment) + (m.why !== undefined ? ". " + e(m.why) : ""));
    o.push("- What a user loses: " + e(m.loss));
    if (m.scores) o.push("- Scores: harm " + e(m.scores.harm) + ", interleavings " + m.scores.interleavings + ", no-meaning states " + m.scores.noMeaning + ", modules " + m.scores.modules);
    if (m.picture !== undefined) o.push("- Picture: [" + e(m.id) + "](" + link(m.picture) + ")");
    o.push("");
    if (m.carriers?.length || m.writers?.length) {
      o.push("### Carriers and writers", "");
      for (const c of m.carriers ?? []) o.push("- Carrier: " + e(c.what) + " at " + list(c.at));
      for (const w of m.writers ?? []) o.push("- Writer (" + e(w.by) + "): " + e(w.what) + " at " + list(w.at));
      o.push("");
    }
    if (m.states?.length) {
      o.push("### States", "");
      for (const s of m.states) o.push("- **" + e(s.name) + "** (" + e(s.id) + ", " + e(s.kind) + "): " + e(s.means));
      o.push("", "### Events", "");
      for (const ev of m.events) o.push("- **" + e(ev.name) + "** (" + e(ev.id) + ", by " + e(ev.by) + (ev.creates ? ", creates it" : "") + ")");
      o.push("");
    }
    if (m.cells?.length && m.events?.length) {
      o.push("### Table", "", "| State | " + m.events.map((ev: J) => e(ev.name)).join(" | ") + " |", "|---|" + m.events.map(() => "---").join("|") + "|");
      const stateName = new Map(m.states.map((s: J) => [s.id, s.name]));
      for (const s of m.states) {
        const row = m.events.map((ev: J) => {
          const c = m.cells.find((x: J) => x.state === s.id && x.event === ev.id);
          if (!c) return "—";
          return c.results
            .map((r: J) => {
              const parts: string[] = [];
              if (r.when !== undefined) parts.push("when " + e(r.when) + ":");
              parts.push(e(r.outcome) + (r.to !== undefined ? " to " + e(stateName.get(r.to) as string) : ""));
              if (r.does !== undefined) parts.push("— " + e(r.does));
              if (r.lead !== undefined) parts.push("(" + e(r.lead) + ")");
              if (r.at !== undefined) parts.push(list(r.at));
              return parts.join(" ");
            })
            .join("<br>");
        });
        o.push("| " + e(s.name) + " | " + row.join(" | ") + " |");
      }
      o.push("");
    }
    if (m.kinds?.length) {
      o.push("### Kinds of state bug considered", "");
      for (const k of m.kinds) o.push("- " + e(k.kind) + ": " + (k.leads.length ? k.leads.map(e).join(", ") : "none. " + e(k.none)));
      o.push("");
    }
    if (m.leads?.length) {
      o.push("### Leads", "");
      for (const ld of m.leads) {
        o.push("- **" + e(ld.id) + "** (" + e(ld.kind) + ", " + (ld.result !== undefined ? e(ld.result) : "no result yet") + ", " + e(ld.mark) + "): " + e(ld.text));
        if (ld.states) o.push("  - States: " + ld.states.map(e).join(", "));
        if (ld.cells) o.push("  - Cells: " + ld.cells.map((c: J) => e(c.state) + " × " + e(c.event)).join(", "));
        if (ld.assumes !== undefined) o.push("  - Assumes: " + e(ld.assumes));
        if (ld.steps) {
          o.push("  - Steps:");
          ld.steps.forEach((s: J, k: number) => o.push("    " + (k + 1) + ". " + e(s.does) + " " + list([s.at])));
        }
        if (ld.missing) o.push("  - Missing: " + e(ld.missing.does) + " " + list([ld.missing.at]));
        if (ld.harm !== undefined) o.push("  - Harm: " + e(ld.harm));
        if (ld.clearedBy) o.push("  - Cleared by: " + list(ld.clearedBy));
        if (ld.replay !== undefined) o.push("  - Replay: " + list([ld.replay]));
        if (ld.rule !== undefined) o.push("  - Rule: " + e(ld.rule));
        if (ld.question !== undefined) o.push("  - Question: " + e(ld.question));
      }
      o.push("");
    }
    if (m.model) {
      const md = m.model;
      o.push("### Model", "", "- Spec: [" + e(md.spec.split("/").pop()) + "](" + link(md.spec) + "), view: [" + e(md.view.split("/").pop()) + "](" + link(md.view) + ")");
      o.push("- Bounds: " + e(md.bounds), "- Leaves out: " + e(md.leavesOut));
      o.push("- Chart states: " + md.chartStates.map((c: J) => e(c.label) + " → " + e(c.state)).join("; "), "");
      for (const r of md.rules) o.push("- Rule **" + e(r.id) + "** (" + e(r.kind) + "): " + e(r.says));
      o.push("");
      for (const run of md.runs) {
        o.push("#### Run " + e(run.config) + " (" + e(run.kind) + ")", "");
        if (run.differs !== undefined) o.push("Differs: " + e(run.differs), "");
        for (const r of run.rules) {
          const v = run.checked?.verdicts.find((x: J) => x.rule === r.rule);
          o.push("- " + e(r.rule) + ": expect " + e(r.expect) + ", " + (v ? "verdict " + e(v.verdict) : "not checked yet"));
        }
        if (run.checked) {
          const c = run.checked;
          o.push("- Engine " + e(c.engine) + ", " + c.states + " distinct states");
          o.push(c.chart !== null ? "- Chart: [" + e(run.config) + "](" + link(c.chart) + ")" : "- No chart: " + e(c.chartNote));
          if (c.path.length) {
            o.push("", "Bug path:", "");
            c.path.forEach((s: J, k: number) => o.push(k + 1 + ". " + (s.step !== null ? e(s.step) + ": " : "") + e(s.label) + " (" + e(s.state) + ")"));
          }
        }
        o.push("");
      }
    }
    if (m.verify) {
      const v = m.verify;
      o.push("### Verify skill", "", "- Skill: [" + e(v.skill) + "](" + link(v.skill) + "), command " + list([v.command]));
      o.push("- In sync: " + e(v.inSync));
      o.push("- Checked: " + e(v.checked.result) + ", " + e(v.checked.engine) + ", " + v.checked.states + " states. " + e(v.checked.summary));
      o.push("- Not covered: " + e(v.notCovered), "");
    }
  });
  o.push("## Questions", "");
  for (const q of l.questions) {
    o.push("### " + e(q.id) + ": " + e(q.asks), "");
    o.push("- Leads: " + q.leads.map(e).join(", "));
    o.push("- Recommended: " + e(q.recommended), "- Because: " + e(q.because));
    if (q.at) o.push("- At: " + list(q.at));
    o.push("- Answer: " + (q.answer === null ? "not answered" : e(q.answer)), "");
  }
  return o.join("\n") + "\n";
}

// ---------- page ----------
export const DATA_OPEN = '<script id="ledger-data" type="application/json">';
export function jsonForScript(v: unknown): string {
  return JSON.stringify(v)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}
export function buildPage(template: string, data: unknown): string {
  const at = template.indexOf(DATA_OPEN);
  if (at < 0 || template.indexOf(DATA_OPEN, at + 1) >= 0) throw new Error("build page: the template must hold exactly one " + DATA_OPEN);
  const end = at + DATA_OPEN.length;
  if (!template.startsWith("</script>", end)) throw new Error("build page: the template's data element must be empty");
  return template.slice(0, end) + jsonForScript(data) + template.slice(end);
}
