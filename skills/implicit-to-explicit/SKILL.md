---
name: implicit-to-explicit
description: "Find every state machine in a codebase, model-check each one in TLA+, draw it, report the cases that nobody decided, then make each machine explicit in the code."
disable-model-invocation: true
---

# Implicit to explicit

A state machine is anything where the right answer to an event depends on a phase that persists: an order, a job, a session, a connection, a screen. In an implicit machine, that phase is spread over flags, nullable fields, status strings, and the order of calls, so the code can reach phases that nobody decided. In an explicit machine, one type names the states and one place holds the steps, and that place refuses every other step.

This skill takes a codebase from the first form to the second: sweep for every machine, check each one with a model checker, report, then make each machine explicit. Write the report for a user who does not read TLA+.

Three skills do part of the work. Read each one when a step names it:

- [`/statechart`](../statechart/SKILL.md) checks a TLA+ model and gives each broken rule as its shortest path. It runs everystate, unless the machine sets another engine.
- [`/create-formal-verification-skill`](../create-formal-verification-skill/SKILL.md) holds the rules for a model that is true to the code, and leaves a check for later changes.
- [`/maintain-formal-verification-skill`](../maintain-formal-verification-skill/SKILL.md) brings an old model back in line with the code.

The scope is the area that the user named, or else the whole repository.

## The ledger

Keep one document for the whole run: `state-machines.md`, in `docs/` or where the project keeps its design documents. It holds the coverage record, one row for each machine, and under each machine its table, its picture, and its leads. It is also the report. Beside it, the folder `state-machines/` holds one folder for each machine with its model, its config, and its picture. The checker's output stays in a scratch folder, as `/statechart` says. When the ledger exists from an earlier run, update it in place, and mark a row whose code is gone as `removed?`.

A **lead** is a state, an event, or an exit of a handler where a machine may go wrong. Every lead in the ledger ends as one of these:

- **finding**: it has a state, an event, numbered steps from an entry point with `file:line` for each, the line that acts without the needed check, and the harm in one sentence.
- **cleared**: with the `file:line` that blocks the sequence on every path. You read that line yourself. A lead that depends on the order of events is cleared only by a `checked` verdict.
- **question**: the sequence has a step that you could not confirm, or the outcome is a product decision that nobody made.

Mark each claim with how you know it:

- `read`: you read it in the source.
- `checked`: the model checker showed it, at the bounds that you state.
- `replayed`: the real code did it, in a test that enters where a user, a client, or a job enters and observes what they can observe. Produce an order of steps with overlapping calls. A crash, an outage, or a slow write has no entry point: inject it at the store or the network, and write `replayed (fault)`.

Reading settles what one call does. Only `replayed` makes a finding a bug in the code.

Keep each replay as a test in the project's suite. It asserts the rule that the finding breaks, names the finding, and is marked as an expected failure (`test.failing`, `xfail`, or what the test runner has). The suite stays green, and a fix shows as an unexpected pass.

## 1. Sweep

1. **Write the coverage record first.** List each area in scope (package, feature, service) with its file count, before you read one of them in depth. The count of machines follows from the code, and this list is how you know that you saw all of it.
2. **Take what is already verified.** For each verify skill in the project, and each `Verified code:` line in the project's AGENTS.md, run `/maintain-formal-verification-skill` and reuse its model. The ledger row names that skill.
3. **Sweep each area in turn** with [`references/signals.md`](references/signals.md). Read every implementation behind one interface: each holds its own copy of the lifecycle. In a large repository, give each area to a read-only helper agent (in pi, a `scout` child) with `references/signals.md` and the row below, and re-trace from the cited lines what it returns.
4. **Write one row for each machine**, in the project's nouns:
   - its name, and what a user loses when it is in a bad state;
   - each value that carries state, with `file:line`: field, column, variable, handle, or call order;
   - each place that writes one of those values, with `file:line`, and who runs it: a request, a worker, a webhook, a timer, a user action;
   - the states that the code means to have, and the count of combinations that the values can hold. Three booleans hold eight; when the code means four, the other four are leads;
   - four scores: the harm; the points where other code can run between a read of the state and the write that follows it; the combinations with no meaning; the modules that read or write the values.
5. **Merge and split.** Values that track one entity under one owner are one machine. Values that change independently of each other are separate machines.

Done when each area in the coverage record is marked swept, with its machines or `none`, and each row has every item. When you must stop early, the report opens with the areas that you did not sweep.

## 2. Trace each machine

Rank the rows once, over the whole ledger: by harm, then by the points where other code can run between a read and a write, then by combinations with no meaning, then by modules. A row with no failing path yet keeps its rank. Work in rank order from here on.

For each machine:

1. **Write its table**: a row for each state, also the combinations that the code does not mean to have, and a column for each event, also the event that creates the entity. Each cell holds what the code does there, with `file:line`: the next state, or `refused` where a check rejects the event. Mark a cell `unspecified` when no check in the handler reads this state, so that the outcome is whatever the unguarded code does. The table shows one event at a time. Orders of events belong to the leads.
2. **Collect its leads.** Run every kind and every parity in [`references/state-bugs.md`](references/state-bugs.md) over the machine. Each hit, each `unspecified` cell, and each combination with no meaning is a lead.
3. **Draw it** from the table, by [`references/pictures.md`](references/pictures.md).

A machine with two phases, one writer, no point where other code can run between a read and a write, and no lead stays as it is. Mark its row `left as is` with that reason. Steps 3 and 5 pass over it.

Done when no cell is empty, each machine records its leads or `none` for every kind and every parity, and each picture has one step for each cell that holds a next state.

## 3. Check

Write a TLA+ model for each machine, by "What makes it good" in `/create-formal-verification-skill`. These points decide whether the model can reach what an implicit machine hides:

- **Model the state as the code stores it**: one variable for each flag, field, or column. A single variable for the intended state can only reach the intended states.
- **One action for each write site.** A read and a later write are two actions. Three things make them one: a lock held across both, a write that is conditional on the value read, or a serializable transaction. A transaction at the database's default isolation leaves them two.
- **Take each guard from a line of code**, and cite its `file:line` in a comment. A check that the code lacks stays a lead, so the action stays enabled there. This is how an `unspecified` cell becomes a path that the checker finds.
- **Let the world act.** Each lead names an event that the code does not control: a second caller in the same handler, a crash between two writes, a retry, an event that arrives twice, late, or out of order. Make each one an action. Wherever code can run at the same time as itself, model two callers. Bound the world with a `CONSTRAINT`, so that a state where the bound ran out is not checked as a dead end.
- **Put two machines in one model when a lead crosses them**: all of the one, and of the other only the values and steps that the lead needs.
- **Write the rules from what the machine should do, apart from what the code does**: a type rule, and one rule for each lead. `references/state-bugs.md` names the rule for each kind.

Check each model with `/statechart`, with small constants: two callers and two or three retries find most design bugs. `/statechart` and `/create-formal-verification-skill` say how to judge a broken rule and a pass.

Done when each rule of each model holds or breaks (`not checked` is no verdict), each broken rule is `replayed` in the real code or traced to a model error that you fixed, each rule that holds has broken once on a broken variant, and each lead in the ledger is closed.

## 4. Report, then ask

The ledger is the report. It opens with the coverage, then the ranked rows. Under each machine it gives:

- the picture and the table;
- each finding and each question, with its mark;
- the checker's chart of the bug paths, as a `mermaid` block, when `/statechart` writes one;
- the bounds of the check, what the model leaves out, and the paths of the model files.

Before you show it, re-trace with a fresh read each finding, and each cleared lead whose blocking line is in another module. When a helper agent is at hand, give it the finding alone, without the reasoning that led to it. A finding with a step that fails becomes a question.

Then ask the user what the code cannot tell you. For each finding and each `unspecified` cell: what should happen there? For each combination with no meaning: can stored data hold it today? These are product decisions. Bundle them into few questions, and recommend the answer that the code or its tests point to.

When no user can answer, every open case keeps its present behavior and stays in the ledger as a question.

Done when each finding, each `unspecified` cell, and each combination with no meaning has in the ledger the user's answer or `keep`.

## 5. Make each machine explicit

Read [`references/make-explicit.md`](references/make-explicit.md) and follow it for each machine, in rank order. It changes only the cells that have an answer.
