// The tool's lists agree with the skill's documents: G4 (kinds) and the format document (references/ledger.md).
import { test } from "node:test";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { PELE_VERSION, PELE_OPTIONS, CHART_CSS } from "../../skills/implicit-to-explicit/scripts/render.ts";
import { KINDS } from "../../skills/implicit-to-explicit/scripts/kinds.ts";
import { KEYS, ENUMS, BY, ID, LEAD_ID, QUESTION_ID, RULE_ID, CONFIG } from "../../skills/implicit-to-explicit/scripts/validate.ts";

const ref = (f: string) => fs.readFileSync(new URL("../../skills/implicit-to-explicit/references/" + f, import.meta.url), "utf8");

test("G4 the kinds list equals the bold names of references/state-bugs.md", () => {
  const names = [...ref("state-bugs.md").matchAll(/^(?:[0-9]+\. |- )\*\*([^*]+?)\.\*\*/gm)].map((m) => m[1].toLowerCase());
  if (JSON.stringify(names) !== JSON.stringify(KINDS)) throw new Error("state-bugs.md: " + JSON.stringify(names));
});

test("references/ledger.md lists exactly the validator's fields and values", () => {
  const doc = ref("ledger.md");
  // each object's fields are listed in the document as a line "Fields of <name>: a, b, c."
  for (const [name, keys] of Object.entries(KEYS)) {
    const m = new RegExp("^Fields of " + name + ": (.*)\\.$", "m").exec(doc);
    if (!m) throw new Error("ledger.md has no field line for " + name);
    const listed = m[1].split(", ").map((x) => x.replace(/`/g, ""));
    if (JSON.stringify(listed) !== JSON.stringify(keys)) throw new Error(name + ": doc " + JSON.stringify(listed) + " validator " + JSON.stringify(keys));
  }
  for (const [name, values] of Object.entries({ ...ENUMS, by: BY })) {
    const m = new RegExp("^Values of " + name + ": (.*)\\.$", "m").exec(doc);
    if (!m) throw new Error("ledger.md has no value line for " + name);
    const listed = m[1].split(", ").map((x) => x.replace(/`/g, ""));
    if (JSON.stringify(listed) !== JSON.stringify(values)) throw new Error(name + ": doc " + JSON.stringify(listed));
  }
  const rules = [...doc.matchAll(/^([0-9]+)\. \*\*Rule/gm)].map((m) => Number(m[1]));
  if (JSON.stringify(rules) !== JSON.stringify([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14])) throw new Error("rules " + rules);
});

// Fifth batch: the tool holds Pele's version (and the options and chart colours) as constants; they must
// equal what statechart/references/render.md names. Also the dev dependency pins the same Pele.
test("the Pele version, options and chart colours equal statechart/references/render.md", () => {
  const skill = process.env.STATECHART_SKILL ?? path.join(os.homedir(), ".agents", "skills", "statechart");
  const md = fs.readFileSync(path.join(skill, "references", "render.md"), "utf8");
  const v = /`pele@([0-9]+\.[0-9]+\.[0-9]+)`/.exec(md);
  if (!v || v[1] !== PELE_VERSION) throw new Error("render.md names pele@" + (v && v[1]) + ", the tool holds " + PELE_VERSION);
  const o = /`(\{ limit: [^`]+\})`/.exec(md);
  const opts = o ? Function("return (" + o[1] + ")")() : null;
  if (JSON.stringify(opts) !== JSON.stringify(PELE_OPTIONS)) throw new Error("render.md options " + (o && o[1]));
  const css = /```css\n([\s\S]*?)```/.exec(md);
  if (!css || css[1] !== CHART_CSS) throw new Error("the chart colours differ from render.md");
  const pkg = JSON.parse(fs.readFileSync(new URL("../../package.json", import.meta.url), "utf8"));
  if (pkg.devDependencies.pele !== PELE_VERSION) throw new Error("package.json pins pele " + pkg.devDependencies.pele);
});

// Review P1: a pasted copy of the document inside itself, or a cut pattern, must fail this test.
test("references/ledger.md has each heading and each line once, and names every id pattern of the validator", () => {
  const doc = ref("ledger.md");
  const lines = doc.split("\n").filter((l) => l.trim() !== "" && !/^\|?[-| ]+\|?$/.test(l));
  const seen = new Set<string>();
  for (const l of lines) {
    if (seen.has(l)) throw new Error("ledger.md repeats the line " + JSON.stringify(l.slice(0, 80)));
    seen.add(l);
  }
  const heads = doc.split("\n").filter((l) => l.startsWith("#"));
  if (new Set(heads).size !== heads.length) throw new Error("ledger.md repeats a heading");
  for (const re of [ID, LEAD_ID, QUESTION_ID, RULE_ID, CONFIG]) {
    const src = re.source;
    if (!doc.includes("`" + src + "`")) throw new Error("ledger.md does not name the pattern `" + src + "`");
  }
});
