# The ledger: `state-machines.json`

The ledger is the one data file of a run of this skill. You write it; `scripts/ledger` checks it and generates everything else from it: the picture of each machine, the checker runs, the report `state-machines.md` and the page `state-machines/index.html`. Read this file before you write or change a ledger. The validator in `scripts/validate.ts` is the authority; a test keeps this file and the validator in step.

## Commands

All take the path of the ledger. Paths inside the ledger are relative to the repository root: the nearest folder above the ledger that holds `.git`, as a folder or as a file (a linked worktree). Run `scripts/ledger check FILE` after every edit.

| Command | Does | Exit |
|---|---|---|
| `check FILE [--json] [--done]` | Lists every error (rules 1 to 8) and every item of open work (rules 9 to 14). `--json` prints `{ "errors": [{ "rule", "path", "message" }], "open": [...] }`. | 0 no error; 1 an error; with `--done`, 2 when there is open work and no error |
| `pictures FILE` | Writes `state-machines/<id>/<id>.machine.json` and `<id>.svg` for each machine with cells, and sets `picture`. | 0, or 1 |
| `runs FILE [--machine ID]` | Runs `/statechart` on each run's config with the model's view, fills `checked`, copies the chart to `state-machines/<id>/charts/<config without .cfg>.mmd` and draws its `.svg`. | 0 when every verdict equals its `expect`; else 1, with `checked` still written |
| `report FILE` | Writes `state-machines.md` beside the ledger. | 0, or 1 |
| `page FILE` | Writes `state-machines/index.html`: one file that loads nothing from the network. | 0, or 1 on a missing picture or chart |
| `all FILE` | check, pictures, runs, report, page; stops at the first failure. | the failing step's |

`pictures`, `runs`, `report` and `page` refuse a ledger with an error. They write only the *(tool)* fields, files under `state-machines/` beside the ledger, and `state-machines.md`. The ledger is written as `JSON.stringify(ledger, null, 2)` plus a newline, and only when a *(tool)* value changed; keep formatters off it.

## Words

- **id**: machine, state and event ids match `^[a-z0-9]+(-[a-z0-9]+)*$`; lead ids `^L[0-9]+$`; question ids `^Q[0-9]+$`; rule ids `^[A-Za-z][A-Za-z0-9]*$`. Each is unique in its list. Lead, state, event and rule ids are local to their machine; a question names a lead as `machine-id/lead-id`.
- **path**: POSIX, relative to the repository root, with no `./`, no `..`, no leading or trailing `/`.
- **at**: a list of `path:N` or `path:N-M` strings with 1 ≤ N ≤ M. `steps[].at` and `missing.at` hold one such string.
- **reader text**: every string except ids, enum values, paths, `at`, `clearedBy`, `stored`, `command`, `config`, `engine`, `commit`, `project`, `schema` and `updated`. Write it for a reader who reads no code, in the project's own nouns.
- **(tool)**: written only by the tool: `picture` and `run.checked`.
- Every required string is non-empty. Every key not listed below is an error.

## Objects

Fields of top: `schema`, `project`, `scope`, `commit`, `updated`, `coverage`, `machines`, `questions`.
`schema` is `"implicit-to-explicit/ledger@1"`. `commit` is the code the ledger describes. `machines` are in rank order, the worst harm first.

Fields of coverage: `area`, `files`, `read`, `by`, `note`, `machines`.
One entry for each area the run read, also an area outside the scope that a machine draws on. `files` counts non-test files. `note` is required unless `read` is "in full". `machines` lists machine ids, `[]` when none was found.
Values of read: `in full`, `in part`, `searched`, `not read`.
Values of coverageBy: `agent`, `helper`.

Fields of machine: `id`, `name`, `loss`, `treatment`, `why`, `scores`, `carriers`, `writers`, `states`, `events`, `cells`, `kinds`, `leads`, `model`, `verify`, `picture`.
`loss` says what a user loses in a bad state. `why` is required unless the treatment is "modelled". A "pending" machine (found, not yet traced) needs only `id`, `name`, `loss`, `treatment` and `why`; every other machine needs `scores`, `carriers`, `writers`, `states`, `events`, `cells`, `kinds` and `leads` (lists may be empty). `model` is required for "modelled", `verify` for "verify skill"; otherwise each is `null` or absent. A machine with cells has exactly one state of kind "start". `picture` is *(tool)*.
Values of treatment: `modelled`, `left as is`, `verify skill`, `pending`.

Fields of scores: `harm`, `interleavings`, `noMeaning`, `modules`.
The three counts are whole numbers.
Values of harm: `high`, `medium`, `low`.

Fields of carrier: `what`, `at`.

Fields of writer: `what`, `by`, `at`.
Values of by: `user action`, `request`, `worker`, `webhook`, `timer`, `startup`, `deploy`, `configuration`, `crash`, `other code`.

Fields of state: `id`, `name`, `kind`, `means`, `stored`.
`means` is one sentence a user of the product understands. `stored` is for agents: how the values look in this state. "no meaning" is a combination the values can hold and the code does not intend. State names are unique in their machine: they are the keys of the picture.
Values of stateKind: `start`, `normal`, `end`, `no meaning`.

Fields of event: `id`, `name`, `by`, `creates`.
`name` is what a person sees happen, lower case, no code name; unique in its machine. `by` takes the values of by. `creates` is true for the event that creates the entity.

Fields of cell: `state`, `event`, `results`.
One cell for each state × event pair, never two. `results` holds one result, or several when the code branches on a condition.

Fields of result: `outcome`, `to`, `when`, `does`, `at`, `lead`.
- `to`: a state id, required for "moves" and "unspecified", absent otherwise.
- `when`: the condition in plain words, required when the cell has several results.
- `does`: required except for "cannot happen" and "not analysed".
- `at`: required for "moves", "refused" and "unspecified".
- `lead`: required for "unspecified".
"cannot happen": you read the code and the event cannot arrive in this state. "not analysed": nobody decided this pair yet; it is open work.
Values of outcome: `moves`, `refused`, `unspecified`, `cannot happen`, `not analysed`.

Fields of kind: `kind`, `leads`, `none`.
One entry for each kind and parity of `references/state-bugs.md`, named by its bold name in lower case ("a combination with no meaning", …, "cases"). `leads` lists lead ids; when it is `[]`, `none` says why this kind cannot occur here.

Fields of lead: `id`, `kind`, `text`, `states`, `cells`, `result`, `mark`, `assumes`, `steps`, `missing`, `harm`, `clearedBy`, `replay`, `rule`, `question`.
- `states` and `cells` (each `{ state, event }`) name what the lead is about. Every "no meaning" state is in the `states` of a lead of its machine.
- `result` may wait; its absence is open work.
- "finding": needs `steps` (each `{ does, at }`, from an entry point), `missing` (`{ does, at }`), `harm`, and the mark "replayed" or "replayed (fault)".
- "cleared": needs `clearedBy` (an at list) unless the mark is "checked".
- "question": needs `question`; a finding may name one too. The question lists the lead in its `leads`, and the reverse.
- The marks "replayed" and "replayed (fault)" need `replay`: the path of the test that reproduces it. "checked under an assumption" needs `assumes`: the step the code does not settle. A lead the checker breaks only under an assumption is a question with that mark.
- `rule`: the model rule that covers it; it must exist when the machine has a model.
Values of leadResult: `finding`, `cleared`, `question`.
Values of mark: `read`, `read (helper)`, `checked`, `checked under an assumption`, `replayed`, `replayed (fault)`.

Fields of leadCell: `state`, `event`.

Fields of step: `does`, `at`.

Fields of missing: `does`, `at`.

Fields of model: `spec`, `view`, `bounds`, `leavesOut`, `chartStates`, `rules`, `runs`.
`spec` and `view` are files that exist. The view returns plain-word labels for the checker's charts; `chartStates` maps each label to one machine state, so that a step of a bug path lights up a state in the picture.

Fields of chartState: `label`, `state`.
Each label once, on one line: `/statechart` prints each step of a path on one line.

Fields of rule: `id`, `kind`, `says`.
"type" is the model's own type rule; "deadlock" is the checker's built-in check, with the id `/statechart` prints for it (`NoDeadlock`).
Values of ruleKind: `rule`, `type`, `deadlock`.

Fields of run: `config`, `kind`, `differs`, `rules`, `checked`.
`config` matches `^[A-Za-z0-9_.-]+\.cfg$` and lies in the folder of `model.spec`; unique in its machine. `differs` says what the run changes or assumes: absent for "code" and "finding", required for the others. `rules` lists every rule the checker reports for the config, deadlock included, each once; at most one expects "breaks".
Values of runKind: `code`, `finding`, `lead`, `broken on purpose`, `possible fix`.

Fields of runRule: `rule`, `expect`.
Values of expect: `holds`, `breaks`.

Fields of checked: `engine`, `states`, `verdicts`, `path`, `chart`, `chartNote`.
*(tool)*. `engine` is the first line of `tlc.out`; `states` the distinct states; `verdicts` one per rule of the run; `path` the shortest path of the rule expected to break (else of the first rule that breaks), each step `{ step, label, state }` with `step` null on the first; `chart` a path, or null with `chartNote`.

Fields of verdict: `rule`, `verdict`.
Values of verdict: `holds`, `breaks`, `not checked`.

Fields of pathStep: `step`, `label`, `state`.

Fields of verify: `skill`, `command`, `inSync`, `checked`, `notCovered`.
For a machine that a verify skill of the project already checks. `skill` is a file that exists; `notCovered` is what its model leaves out, or "nothing found".

Fields of verifyChecked: `result`, `engine`, `states`, `summary`.
Values of verifyResult: `pass`, `fail`.

Fields of question: `id`, `leads`, `asks`, `recommended`, `because`, `at`, `answer`.
A product decision the code cannot answer. `leads` are `machine-id/lead-id` and may span machines. `answer` is null until the owner answers, then the answer text or "keep".

## Rules

Errors: the file is wrong. Every error names its JSON path, such as `machines[2].cells[5].results[0].to`.

1. **Rule 1, shape.** It parses; every required field is present and non-empty; every enum value is known; no unknown key; ids, paths and at strings have their form; a machine with cells has one start state; at most one rule of a run expects "breaks".
2. **Rule 2, references.** Ids are unique in their list; every reference resolves inside its own machine; a question's leads are `machine-id/lead-id` and agree with each lead's `question`; no second cell for a pair, no config twice in a machine, no two states or events of a machine with one name, no chart label twice.
3. **Rule 3, unspecified.** Every "unspecified" result names a lead; every "no meaning" state is in the `states` of a lead of its machine.
4. **Rule 4, leads.** Every lead has the fields its result and mark require.
5. **Rule 5, runs.** A "finding" run has a lead of its machine with that run's breaking rule and the mark "replayed" or "replayed (fault)"; `differs` is present exactly on "lead", "broken on purpose" and "possible fix" runs.
6. **Rule 6, plain words.** Reader text holds no `|->`, `<<`, `@@`, whole-word `TRUE` or `FALSE`, SCREAMING_SNAKE word or snake_case word. Acronyms such as API pass.
7. **Rule 7, verdicts.** In `checked`, each rule of the run has one verdict, equal to its `expect`; "not checked" is an error; each path label is in `chartStates`.
8. **Rule 8, coverage.** Every at of a machine (carriers, writers, results, steps, missing, clearedBy) lies inside a coverage area: the area equals the file or is a parent folder of it.

Open work: the file is right, the run is not done. `check --done` exits 2 while any remains.

9. **Rule 9, cells.** A machine that has cells, or is modelled, lacks a cell for a state × event pair, or holds a "not analysed" result.
10. **Rule 10, decisions.** A machine is "pending"; a lead has no result; a question that a finding names has no answer.
11. **Rule 11, rules checked.** A rule of kind "rule" has no "code" run, or holds on the code with no "broken on purpose" run that expects it to break.
12. **Rule 12, kinds.** A machine other than "pending" has no `kinds` entry for a kind or parity.
13. **Rule 13, runs done.** A run has no `checked`.
14. **Rule 14, read in full.** A modelled machine cites a line in an area not read "in full". The longest area that contains the file decides.

## Pictures

`pictures` builds an XState config per machine with cells: each state is a node keyed by its name, with `id` the state id, `description` its `means`, the tag "no meaning" on such a state, and `type: "final"` on an "end" state with no drawn way out (a self-loop is a way out). Each "moves" or "unspecified" result is a transition from the cell's state, keyed by the event's name, with target `#<state id>`, `guard` its `when`, and on "unspecified" the action `unspecified: <lead text>`. Other outcomes draw nothing.
