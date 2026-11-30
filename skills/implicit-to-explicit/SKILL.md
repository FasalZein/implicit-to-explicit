---
name: implicit-to-explicit
description: "Find the state machines hidden in a codebase (flags, status fields, order of calls), model-check each one, report in plain words the cases nobody decided, then make each machine explicit in the code. Its ledger tool drives the run."
disable-model-invocation: true
---

# Implicit to explicit

A state machine is anything where the right answer to an event depends on a phase that persists: an order, a job, a session, a connection, a screen. In an implicit machine that phase is spread over flags, nullable fields, status strings and the order of calls, so the code can reach phases that nobody decided. An explicit machine has one type for its states and one place for its steps, and that place refuses every other step.

## The loop

The tool `scripts/ledger` in this skill's folder is the path through the run. It keeps one file, the ledger, checks it, and names the next thing to do.

```sh
L=<the folder of this SKILL.md>/scripts/ledger
$L init docs/state-machines.json --scope "<what this run covers and leaves out>"   # once
$L next docs/state-machines.json   # do what it says, then run it again
$L all docs/state-machines.json    # when next says that nothing is open
```

- **The finish line.** The run is done when `$L check docs/state-machines.json --done` exits 0, or when every item it still lists is a question that waits for the owner. A bug you find by reading is where the work starts: it enters the ledger as a lead of its machine, and the loop takes it to a finding, a clear or a question. End your final message with the last output of `next`.
- Run `next` after each piece of work and do what it names, until it says that nothing is open. The rules live in `check`, and `next` reads them for you.
- A run with a limit of time or size covers fewer machines, each one in full: take the worst-ranked machine through its trace, its model and its attempts before the next machine starts, and leave the rest `pending`. The finish line then holds for each machine you took, and your final message names the machines still `pending`. Read the clock (`date`) before you judge how much time is left.
- Run `check` after each edit, and read the ledger in small parts, through `show FILE <id>` and `list FILE --open`.
- Read [`references/ledger.md`](references/ledger.md) before you write the first field: the format, every command, the rules by number.
- The `--scope` of `init` is the area the user named, or else the whole repository, and what the run leaves out, in plain words. Put the ledger in `docs/`, or where the project keeps its design documents.

## Sweep

Read the code in scope with [`references/signals.md`](references/signals.md). Add a coverage entry for each area (`areas` prints the file counts) and a `pending` machine for each machine you find, with its `loss` and a `why` such as "found, not traced yet".

- **With helpers** (you can start subagents): give each area to a read-only helper with `references/signals.md` and the machine fields of `ledger.md`. Re-read the cited lines of what it returns before you write it down; a claim you did not re-read keeps the mark `read (helper)`. To hand out tracing, give each helper its pending machines as a part ledger (`scripts/ledger init PART --from FILE --machine ID...`) and its own range of question numbers, because question ids are unique across the run; a helper writes no answer. Then run `scripts/ledger merge FILE PART...` and `next` on FILE.
- **Alone**: read every file of each area yourself, in full. A keyword search misses most machines. When the scope is too large, read fewer areas in full and mark the rest `not read` with a note. Model only machines whose areas you read in full.

Values that track one entity under one owner are one machine; values that change independently are separate machines. A machine that a verify skill or a `Verified code:` line of the project already checks takes the treatment `verify skill`: run the project's check, bring it in line with `/maintain-formal-verification-skill` when it lags, and record what its model leaves out.

Keep the machines in rank order, the worst first: by harm, then by the points where other code can run between a read and the write that follows, then by combinations with no meaning, then by modules. Harm is the worst that a bad state does, not how likely it is: follow the stored values to what a user sees, pays or owns. The scale is under `scores` in `ledger.md`.

## Trace a machine

For each machine that `next` names:

1. **Carriers and writers.** Each value that carries the state (a field, a column, a variable, a handle, an order of calls), and each place that writes one, with who runs it.
2. **States.** The states the code means, and each combination the values can hold that the code does not mean, as a `no meaning` state. Three booleans hold eight; when the code means four, the other four have no meaning.
3. **Events.** Each thing that can happen to the entity, also the event that creates it.
4. **Cells.** For each state and event, read the handler as it runs in that state: `moves`; `refused` at the check that rejects it; `unspecified` when no check in the handler reads this state, so the unguarded code decides (a lead); `cannot happen` when the event cannot arrive. A cell holds one event; orders of events are leads.
5. **Kinds.** Run every kind and every parity of [`references/state-bugs.md`](references/state-bugs.md) over the machine. Each hit is a lead; a kind with none says why.
6. **Treatment.** `left as is`, with its reason, only when all of this holds: two phases, one writer, no point where other code runs between a read and the write that follows, and every lead cleared. Its table and its `kinds` are filled as for a modelled machine. `modelled` for every other machine.

## Model

Every modelled machine gets a model, generated and then extended:

- `scaffold FILE MACHINE` writes the model from the table: module, configs, view, rules and runs.
- Outside its markers, add what a table cannot hold, by "The hand part of a model" in `state-bugs.md`: stored values, write sites, a second actor, a crash.
- `try FILE --machine ID` while you edit: random runs, in under a second.
- `runs FILE --machine ID` for the record: the full check, written into the ledger.

A rule counts only when a run has shown that it can fail: a copy of the config with one guard switched off, as "Start here" in `ledger.md` says.

A lead about two actors overlapping, a stale read, or a failure between two writes names its **gap**: the line where one actor waits (an await, the end of a transaction, a separate request, an outside call) and what the other does meanwhile. When you cannot name the gap, the code runs in one piece: clear the lead with the line that shows it.

## Finding or lead

A **finding** is a lead that the real code did, in a test. Everything else stays a lead, however sure the model is. A break that rests on a step the code does not settle is `checked under an assumption`, and its lead ends as a question.

- Every checked lead and every question lead of a high-harm machine is owed an attempt: the test shows what the code does today and what the user loses, and the owner still decides what it should do. `outline FILE MACHINE/LEAD` prints the test to write; `--fast-check` prints it in TypeScript. Ask the owner before you add a test library to the project.
- Replay the cheap half first: the server's half of a screen lead before the screen.
- Enter where a user, a client or a job enters, and assert on the machine's `loss`, beyond the broken rule. Inject a crash, an outage or a slow write at the store or the network, and mark the lead `replayed (fault)`.
- Keep each replay in the project's suite as an expected failure (`test.failing`, `xfail`) that names its lead, so a fix shows as an unexpected pass. When the project's rules admit no such file, ask the owner where it goes.
- A clear cites the line that blocks the sequence on every path; `state-bugs.md` says which reasons clear a lead. A lead that depends on the order of events is cleared only by a checked run.
- Before `all`, re-trace each finding, and each clear whose line is in another module, with a fresh read: a helper gets the finding alone, without your reasoning; alone, start again from the entry point. A step that fails makes the finding a question.

## Questions for the owner

A question is a product decision that the code cannot answer. Write one for each finding and each `unspecified` cell (what should happen there?) and for each state with no meaning (can stored data hold it today?); one question may cover several leads. Ask the questions that `next` names, in the session, in rounds. With the `grilling` skill installed, run them through it. Without it:

1. Ask only ready questions.
2. Give each one recommendation, with its reason: the answer the code or its tests point to.
3. Find facts yourself instead of asking for them.
4. Stop when no question is ready.

Write each answer with `answer`. Answers come only from the owner: with nobody there, leave them unwritten and go on with work that hangs on no question.

## What the reader gets

`all` writes the report `state-machines.md` and the page `state-machines/index.html` beside the ledger, with a picture of each machine and a chart of each bug path, all drawn by the tool from the ledger. Their reader reads no code:

- **Plain words.** Every name, meaning, loss, harm, lead text and question uses the product's nouns and the words its screens show, and no name from the code or the model. `check` catches code tokens, not jargon.
- **Every chart needs a view.** `runs` gives `/statechart` the model's view as `--view`; its `state` and `step` turn model values into plain words. When the hand part adds a variable or an action, extend them. Run `/statechart` by hand only to debug, and then with `--view` set to the model's view.

## Afterwards

- **Make each machine explicit**, in rank order, by [`references/make-explicit.md`](references/make-explicit.md). It changes only cells that have an answer.
- **`changed FILE` is the gate for later edits**: after you edit code, it names each machine whose cited code changed since the ledger's `commit`. Trace those again and run their checks before you move the ledger's `commit`. `runs` is the check for every machine; this skill writes no verify skill for a machine.
- **`note FILE`** prints one line for the project's `AGENTS.md`. Add it only when the owner says yes.
- **Keep the project's formatter off the generated files** (the ledger, `state-machines.md`, `state-machines/`): the tool writes them byte for byte. An ignore list is a check of the project, so ask the owner before you change one.

## Requirements

Node 22.18 or newer. The `statechart` skill in the folder beside this one, with the checker it pins (everystate): `runs` needs both, `try` the checker. The renderer is downloaded once for each machine, the first time anything is drawn; after that every command works offline. Run the command: when something is missing, it says what in one line.
