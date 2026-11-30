// The tool's lists agree with the skill's documents: G4 (kinds) and the format document (references/ledger.md).
import { test } from "node:test";
import * as fs from "node:fs";
import { KINDS } from "../../skills/implicit-to-explicit/scripts/kinds.ts";
import { KEYS, ENUMS, BY } from "../../skills/implicit-to-explicit/scripts/validate.ts";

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
