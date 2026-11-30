# The ledger: `state-machines.json`

The ledger is the one data file of a run of this skill. You write it; `scripts/ledger` (a launcher for `scripts/ledger.ts`, run by Node 22.18 or later) checks it and generates everything else from it: the picture of each machine, the checker runs, the report `state-machines.md` and the page `state-machines/index.html`. Read this file before you write or change a ledger. The validator in `scripts/validate.ts` is the authority; a test keeps this file and the validator in step.

## Commands

All take the path of the ledger. Paths inside the ledger are relative to the repository root: the nearest folder above the ledger that holds `.git`, as a folder or as a file (a linked worktree). Run `scripts/ledger check FILE` after every edit.

| Command | Does | Exit |
|---|---|---|
| `check FILE [--json] [--done]` | Lists every error (rules 1 to 8) and every item of open work (rules 9 to 14). `--json` prints `{ "errors": [{ "rule", "path", "message" }], "open": [...] }`. | 0 no error; 1 an error; with `--done`, 2 when there is open work and no error |
| `pictures FILE` | Writes `state-machines/<id>/<id>.mmd` (Mermaid), `<id>.svg` and `<id>.map.json` for each machine with cells, and sets `picture`. | 0; 1 when Pele fails or loses a state or an arrow, naming the machine |
| `runs FILE [--machine ID]` | Runs `/statechart` on each run's config with the model's view, fills `checked`, copies the chart to `state-machines/<id>/charts/<config without .cfg>.mmd` and draws its `.svg`. | 0 when every verdict equals its `expect` and every chart is drawn; else 1, with `checked` still written |
| `report FILE` | Writes `state-machines.md` beside the ledger, each machine drawn as a `mermaid` code block. | 0, or 1 |
| `page FILE` | Writes `state-machines/index.html`: one file that loads nothing from the network, its data in `<script id="ledger-data" type="application/json">` as `{ ledger, maps, charts }`. | 0, or 1 on a missing picture, map or chart |
| `changed FILE [--lines]` | The gate: for each machine that cites a line (`at`, `clearedBy`, `steps[].at`, `missing.at`) in a file that changed between the ledger's `commit` and the working tree, prints `<id>: cited lines changed: …` (a cited line lies in a changed hunk of `git diff <commit>`, or its file was deleted, renamed or is new; a note says which) or `<id>: file changed, cited lines not: …`. Citations are lines of the ledger's commit. An insert-only hunk touches the lines on both sides of the insertion. | 0 none; 3 some; with `--lines`, 3 only when cited lines changed |
| `outline FILE MACHINE/LEAD` | Prints a test outline for a lead from the checked path of a run where its `rule` breaks: one numbered step per path step with the event, the state before and after and the cell's code lines; a step no cell takes, or an unspecified one, marked "ASSUMED: prove this in the real code first"; the lead's `assumes`; the rule that must break; the machine's `loss` to assert on. Writes nothing. | 0; 1 naming the bad value |
| `answers FILE ANSWERS` | Writes the answers of an answers file into `questions[].answer` and prints, per answered question, the machines and leads it names. Refuses, naming the value, a file with another schema, for another ledger, with an unknown question, a question twice, an option the question lacks, or an unknown key; the ledger is then unchanged. | 0; 1 |
| `all FILE` | check, pictures, runs, report, page; stops at the first failure. | the failing step's |

`pictures`, `runs`, `report` and `page` refuse a ledger with an error. They write only the *(tool)* fields, files under `state-machines/` beside the ledger, and `state-machines.md`. The ledger is written as `JSON.stringify(ledger, null, 2)` plus a newline, and only when a *(tool)* value changed; keep formatters off it.

Pictures and charts are drawn with Pele, at the version held in `scripts/render.ts` (the one `statechart/references/render.md` names; a test of the repository ties the two). The tool installs it once into `~/.cache/implicit-to-explicit/pele-<version>` (or under `$XDG_CACHE_HOME`); that first install needs the network, every later run works offline. Only `runs` needs the statechart skill: it looks beside this skill's folder, and when it is missing it exits 1, names the path, and says to install the statechart skill there.

## Words

- **id**: machine, state and event ids match `^[a-z0-9]+(-[a-z0-9]+)*$`; lead ids `^[A-Za-z][A-Za-z0-9-]*# The ledger: `state-machines.json`

The ledger is the one data file of a run of this skill. You write it; `scripts/ledger` (a launcher for `scripts/ledger.ts`, run by Node 22.18 or later) checks it and generates everything else from it: the picture of each machine, the checker runs, the report `state-machines.md` and the page `state-machines/index.html`. Read this file before you write or change a ledger. The validator in `scripts/validate.ts` is the authority; a test keeps this file and the validator in step.

## Commands

All take the path of the ledger. Paths inside the ledger are relative to the repository root: the nearest folder above the ledger that holds `.git`, as a folder or as a file (a linked worktree). Run `scripts/ledger check FILE` after every edit.

| Command | Does | Exit |
|---|---|---|
| `check FILE [--json] [--done]` | Lists every error (rules 1 to 8) and every item of open work (rules 9 to 14). `--json` prints `{ "errors": [{ "rule", "path", "message" }], "open": [...] }`. | 0 no error; 1 an error; with `--done`, 2 when there is open work and no error |
| `pictures FILE` | Writes `state-machines/<id>/<id>.mmd` (Mermaid), `<id>.svg` and `<id>.map.json` for each machine with cells, and sets `picture`. | 0; 1 when Pele fails or loses a state or an arrow, naming the machine |
| `runs FILE [--machine ID]` | Runs `/statechart` on each run's config with the model's view, fills `checked`, copies the chart to `state-machines/<id>/charts/<config without .cfg>.mmd` and draws its `.svg`. | 0 when every verdict equals its `expect` and every chart is drawn; else 1, with `checked` still written |
| `report FILE` | Writes `state-machines.md` beside the ledger, each machine drawn as a `mermaid` code block. | 0, or 1 |
| `page FILE` | Writes `state-machines/index.html`: one file that loads nothing from the network, its data in `<script id="ledger-data" type="application/json">` as `{ ledger, maps, charts }`. | 0, or 1 on a missing picture, map or chart |
| `changed FILE [--lines]` | The gate: for each machine that cites a line (`at`, `clearedBy`, `steps[].at`, `missing.at`) in a file that changed between the ledger's `commit` and the working tree, prints `<id>: cited lines changed: …` (a cited line lies in a changed hunk of `git diff <commit>`, or its file was deleted, renamed or is new; a note says which) or `<id>: file changed, cited lines not: …`. Citations are lines of the ledger's commit. An insert-only hunk touches the lines on both sides of the insertion. | 0 none; 3 some; with `--lines`, 3 only when cited lines changed |
| `outline FILE MACHINE/LEAD` | Prints a test outline for a lead from the checked path of a run where its `rule` breaks: one numbered step per path step with the event, the state before and after and the cell's code lines; a step no cell takes, or an unspecified one, marked "ASSUMED: prove this in the real code first"; the lead's `assumes`; the rule that must break; the machine's `loss` to assert on. Writes nothing. | 0; 1 naming the bad value |
| `answers FILE ANSWERS` | Writes the answers of an answers file into `questions[].answer` and prints, per answered question, the machines and leads it names. Refuses, naming the value, a file with another schema, for another ledger, with an unknown question, a question twice, an option the question lacks, or an unknown key; the ledger is then unchanged. | 0; 1 |
| `all FILE` | check, pictures, runs, report, page; stops at the first failure. | the failing step's |

`pictures`, `runs`, `report` and `page` refuse a ledger with an error. They write only the *(tool)* fields, files under `state-machines/` beside the ledger, and `state-machines.md`. The ledger is written as `JSON.stringify(ledger, null, 2)` plus a newline, and only when a *(tool)* value changed; keep formatters off it.

Pictures and charts are drawn with Pele, at the version held in `scripts/render.ts` (the one `statechart/references/render.md` names; a test of the repository ties the two). The tool installs it once into `~/.cache/implicit-to-explicit/pele-<version>` (or under `$XDG_CACHE_HOME`); that first install needs the network, every later run works offline. Only `runs` needs the statechart skill: it looks beside this skill's folder, and when it is missing it exits 1, names the path, and says to install the statechart skill there.

## Words

- **id**: machine, state and event ids match `^[a-z0-9]+(-[a-z0-9]+)*$`; , best a name that says what the lead is ("L-approve-twice"); question ids `^Q[0-9]+$`; rule ids `^[A-Za-z][A-Za-z0-9]*$`. Each is unique in its list. Lead, state, event and rule ids are local to their machine; a question names a lead as `machine-id/lead-id`.
- **path**: POSIX, relative to the repository root, with no `./`, no `..`, no leading or trailing `/`.
- **at**: a list of `path:N` or `path:N-M` strings with 1 ≤ N ≤ M. `steps[].at` and `missing.at` hold one such string.
- **reader text**: every string except ids, enum values, paths, `at`, `clearedBy`, `stored`, `command`, `config`, `engine`, `commit`, `project`, `schema` and `updated`. Write it for a reader who reads no code, in the project's own nouns.
- **(tool)**: written only by the tool: `picture` and `run.checked`.
- Every required string is non-empty. Every key not listed below is an error.

## Objects

Fields of top: `schema`, `project`, `scope`, `commit`, `updated`, `coverage`, `machines`, `questions`.
`schema` is `"implicit-to-explicit/ledger@1"`. `commit` is the code the ledger describes. `machines` are in rank order, the worst harm first.

Fields of coverage: `area`, `inScope`, `files`, `read`, `by`, `note`, `machines`.
One entry for each area the run read, also an area outside the scope that a machine draws on (`inScope: false`). An area is a folder or one file. `files` counts non-test files. "cited lines": only the lines the ledger cites were read; it is allowed only outside the scope. `note` is required unless `read` is "in full". `machines` lists machine ids, `[]` when none was found.
Values of read: `in full`, `in part`, `searched`, `not read`, `cited lines`.
Values of coverageBy: `agent`, `helper`.

Fields of machine: `id`, `name`, `loss`, `treatment`, `why`, `scores`, `carriers`, `writers`, `states`, `events`, `cells`, `kinds`, `leads`, `model`, `verify`, `picture`.
`loss` says what a user loses in a bad state. `why` is required unless the treatment is "modelled". A "pending" machine (found, not yet traced) needs only `id`, `name`, `loss`, `treatment` and `why`; every other machine needs `scores`, `carriers`, `writers`, `states`, `events`, `cells`, `kinds` and `leads` (lists may be empty). `model` is required for "modelled", `verify` for "verify skill"; otherwise each is `null` or absent. A machine with cells has exactly one state of kind "start". `picture` is *(tool)*.
Values of treatment: `modelled`, `left as is`, `verify skill`, `pending`.

Fields of scores: `harm`, `interleavings`, `noMeaning`, `modules`.
The three counts are whole numbers. `harm` is "high" when wrong money, wrong ownership or lost data can reach a user or a stored record; "medium" when a user is blocked or misled and nothing stored is wrong; "low" otherwise.
Values of harm: `high`, `medium`, `low`.

Fields of carrier: `what`, `at`.

Fields of writer: `what`, `by`, `at`.
"deploy" is a change of the running code version; "configuration" is a value in code or settings that a deploy changes.
Values of by: `user action`, `request`, `worker`, `webhook`, `timer`, `startup`, `deploy`, `configuration`, `crash`, `other code`.

Fields of state: `id`, `name`, `kind`, `means`, `stored`.
`means` is one sentence a user of the product understands. `stored` is for agents: how the values look in this state. "no meaning" is a combination the values can hold and the code does not intend. "broken only" is a state the code never reaches, reached only by a run that removes a guard on purpose: it needs no cells, no result moves into or out of it, it is the `state` of at least one chart label, and the picture leaves it out. State names are unique in their machine: they are the keys of the picture.
Values of stateKind: `start`, `normal`, `end`, `no meaning`, `broken only`.

Fields of event: `id`, `name`, `by`, `creates`.
`name` is what a person sees happen, lower case, no code name; unique in its machine. `by` takes the values of by. `creates` is true for the event that creates the entity, on at most one event; a machine whose entity is created outside the scope has none.

Fields of cell: `state`, `event`, `results`.
One cell for each state × event pair, never two. `results` holds one result, or several when the code branches on a condition.

Fields of result: `outcome`, `to`, `when`, `does`, `at`, `lead`.
- `to`: a state id, required for "moves" and "unspecified", absent otherwise.
- `when`: the condition in plain words, required when the cell has several results. The last result may say `"otherwise"`.
- `does`: required except for "cannot happen" and "not analysed".
- `at`: required for "moves", "refused" and "unspecified".
- `lead`: required for "unspecified".
"cannot happen": you read the code and the event cannot arrive in this state. "not analysed": nobody decided this pair yet; it is open work.
Values of outcome: `moves`, `refused`, `unspecified`, `cannot happen`, `not analysed`.

Fields of kind: `kind`, `leads`, `none`.
One entry for each kind and parity of `references/state-bugs.md`, named by its bold name in lower case ("a combination with no meaning", …, "cases"). `leads` lists lead ids; when it is `[]`, `none` says why this kind cannot occur here.

Fields of lead: `id`, `kind`, `text`, `states`, `cells`, `result`, `mark`, `assumes`, `steps`, `missing`, `harm`, `clearedBy`, `replay`, `rule`, `question`, `attempt`.
- `states` and `cells` (each `{ state, event }`) name what the lead is about. Every "no meaning" state is in the `states` of a lead of its machine.
- `result` may wait; its absence is open work.
- "finding": needs `steps` (each `{ does, at }`, from an entry point), `missing` (`{ does, at }`), `harm`, and the mark "replayed" or "replayed (fault)".
- "cleared": needs `clearedBy` (an at list) unless the mark is "checked".
- "question": needs `question`; a finding may name one too. The question lists the lead in its `leads`, and the reverse.
- The marks "replayed" and "replayed (fault)" need `replay`: the path of the test that reproduces it. "checked under an assumption" needs `assumes`: the step the code does not settle. A lead the checker breaks only under an assumption is a question with that mark.
- `rule`: the model rule that covers it; it must exist when the machine has a model.
Values of leadResult: `finding`, `cleared`, `question`.
Values of mark: `read`, `read (helper)`, `checked`, `checked under an assumption`, `replayed`, `replayed (fault)`.

Fields of attempt: `outcome`, `test`, `at`, `why`, `harmShown`.
A replay attempt: a lead of a machine with `harm` "high" and the mark "checked" or "checked under an assumption" needs one (rule 12 until it has). "reproduced": the lead is a finding with the mark "replayed". "refused by the code": `at` is the line that refused it, the lead is "cleared" and lists `at` in `clearedBy`. "could not build": `why` says what was missing, `test` may be absent, the lead stays a "question". `at` and `why` are absent otherwise. `harmShown` says whether the test asserts on the machine's `loss`, not only on the break; a finding of a high-harm machine with `harmShown: false` is open work (rule 12). These fields are rule 4.
Values of attemptOutcome: `reproduced`, `refused by the code`, `could not build`.

Fields of leadCell: `state`, `event`.

Fields of step: `does`, `at`.

Fields of missing: `does`, `at`.

Fields of model: `spec`, `view`, `bounds`, `leavesOut`, `chartStates`, `rules`, `runs`.
`spec` and `view` are files that exist. The view returns plain-word labels for the checker's charts; `chartStates` maps each label to one machine state, so that a step of a bug path lights up a state in the picture.

Fields of chartState: `label`, `state`, `note`, `lead`.
Each label once, on one line: `/statechart` prints each step of a path on one line. `state` is a state id, or `null` for a label that spans several states; then `note` says why, and a path step with that label lights no state. `lead` (optional) is the lead this label illustrates.

Fields of rule: `id`, `kind`, `says`.
"type" is the model's own type rule. "deadlock" is the checker's built-in check, with the id `/statechart` prints for it (`NoDeadlock`): `/statechart` checks it on every run, and its verdict counts only in a run that lists the deadlock rule.
Values of ruleKind: `rule`, `type`, `deadlock`.

Fields of run: `config`, `kind`, `differs`, `rules`, `checked`.
`config` matches `^[A-Za-z0-9_.-]+\.cfg$` and lies in the folder of `model.spec`; unique in its machine. `differs` says what the run changes, assumes or shows: absent for "code" and "finding", required for the others. `rules` lists every rule of the config, each once, and a deadlock rule only when the run counts it; at most one expects "breaks". A "reaches" run shows that the model can do the thing at all: its rule says a wanted outcome never happens and is expected to break, and its path is the proof (`differs`: "shows that an order can ship"). A rule that only "reaches" runs list needs no "code" run.
Values of runKind: `code`, `finding`, `reaches`, `lead`, `broken on purpose`, `possible fix`.

Fields of runRule: `rule`, `expect`.
Values of expect: `holds`, `breaks`.

Fields of checked: `engine`, `states`, `stopped`, `verdicts`, `path`, `chart`, `chartNote`.
*(tool)*. `engine` is the first line of `tlc.out` as printed; `states` the distinct states TLC reached (when it stopped at the first break above 500 states, the states it had found by then); `verdicts` one per rule of the run; `path`, present only when a rule breaks, the shortest path of the rule expected to break (else of the first rule that breaks), each step `{ step, label, state }` with `step` null on the first and `state` the label's state in `chartStates`; `chart` a path, or null with `chartNote` (also when Pele could not draw the chart).

Fields of verdict: `rule`, `verdict`.
Values of verdict: `holds`, `breaks`, `not checked`.

Fields of pathStep: `step`, `label`, `state`.

Fields of verify: `skill`, `command`, `inSync`, `checked`, `notCovered`.
For a machine that a verify skill of the project already checks. `skill` is a file that exists; `notCovered` is what its model leaves out, or "nothing found".

Fields of verifyChecked: `result`, `engine`, `states`, `summary`.
Values of verifyResult: `pass`, `fail`.

Fields of question: `id`, `leads`, `asks`, `options`, `recommended`, `because`, `at`, `answer`.
A product decision the code cannot answer. `leads` are `machine-id/lead-id` and may span machines. `answer` is null until the owner answers, then the answer text or "keep". `options` (optional) are the answers the page offers, each `{ id, text }` with a lower-kebab id unique in the question.

Fields of option: `id`, `text`.

An answers file (`state-machines.answers.json`, written by the page) is `{ "schema": "implicit-to-explicit/answers@1", "ledger": "<project> <commit>", "answers": [ { "question": "Q1", "answer": "<text>", "option": "<option id or null>" } ] }`, in any order of questions.

## Rules

Errors: the file is wrong. Every error names its JSON path, such as `machines[2].cells[5].results[0].to`.

1. **Rule 1, shape.** It parses; every required field is present and non-empty, and a field marked absent is absent; every enum value is known; no unknown key; ids, paths and at strings have their form; a machine with cells has one start state; at most one event creates; "otherwise" only on a last result; "cited lines" only outside the scope; at most one rule of a run expects "breaks"; `checked.path` exactly when a rule breaks. The conditional fields of coverage, results, kinds, chart labels and `checked` are rule 1; those of leads are rule 4; `differs` is rule 5.
2. **Rule 2, references.** Ids are unique in their list; every reference resolves inside its own machine; a question's leads are `machine-id/lead-id` and agree with each lead's `question`; no second cell for a pair, no config twice in a machine, no two states or events of a machine with one name, no chart label twice; no result moves into or out of a "broken only" state.
3. **Rule 3, witnesses.** Every "unspecified" result names a lead; every "no meaning" state is in the `states` of a lead of its machine; every "broken only" state is the `state` of a chart label.
4. **Rule 4, leads.** Every lead has the fields its result and mark require.
5. **Rule 5, runs.** A "finding" run has a lead of its machine with that run's breaking rule and the mark "replayed" or "replayed (fault)"; a "reaches" run expects a rule to break; `differs` is present exactly on "reaches", "lead", "broken on purpose" and "possible fix" runs.
6. **Rule 6, plain words.** Reader text holds no `|->`, `<<`, `@@`, whole-word `TRUE` or `FALSE`, SCREAMING_SNAKE word or snake_case word. Acronyms such as API pass.
7. **Rule 7, verdicts.** In `checked`, each rule of the run has one verdict, equal to its `expect`; "not checked" is an error; a verdict for a rule the run does not list is an error; `stopped: true` (the checker stopped) is an error; a breaking rule with an empty `path` is an error; each path label is in `chartStates`, and each path step's `state` is its label's state.
8. **Rule 8, coverage.** Every at of a machine (carriers, writers, results, steps, missing, clearedBy) lies inside a coverage area: the area equals the file or is a parent folder of it.

Open work: the file is right, the run is not done. `check --done` exits 2 while any remains.

9. **Rule 9, cells.** A machine that has cells, or is modelled, lacks a cell for a state × event pair ("broken only" states excepted), or holds a "not analysed" result.
10. **Rule 10, decisions.** A machine is "pending"; a lead has no result; a question that a finding names has no answer.
11. **Rule 11, rules checked.** A rule of kind "rule" has no "code" run; a rule of kind "rule" or "deadlock" holds on the code with no "broken on purpose" run that expects it to break; a modelled machine has no "reaches" run. A "type" rule is exempt.
12. **Rule 12, kinds and attempts.** A modelled machine has no `kinds` entry for a kind or parity; a checked lead of a high-harm machine has no `attempt`; a finding of a high-harm machine has `harmShown: false`.
13. **Rule 13, runs done.** A run has no `checked`.
14. **Rule 14, read in full.** A modelled machine cites a line in an in-scope area not read "in full": one item for each machine and area. The longest area that contains the file decides; areas outside the scope are not reported.

## Pictures and the page

`pictures` writes each machine with cells as a Mermaid `stateDiagram-v2`, left to right: one node per state except "broken only" ones, labelled with the state's name; a start arrow to the "start" state; one arrow for each pair of different states that a "moves" or "unspecified" result joins, labelled with the names of its events, one per line, an unspecified one followed by "(nobody decided)"; the class `nomeaning` on a "no meaning" state and `end` on an "end" state. A result that stays in its state draws no arrow: the table and the page list it. Every character other than a letter, a digit or a space is written as a Mermaid entity code, so no name breaks the diagram.

The page's data block holds `{ ledger, maps, charts }`. `maps["<machine id>"]` is `{ svg, nodes, edges }`: `nodes` maps each SVG node's `data-id` to a state id, and each edge is `{ id, from, to, events, undecided }` with `id` the SVG edge's `data-id`, as Pele reports them for the diagram. `charts["<machine id>/<config without .cfg>"]` is the chart's SVG.
