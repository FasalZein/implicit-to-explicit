# Make a machine explicit

Follow the steps for one machine at a time, in rank order. The sections after the steps describe the target.

## Steps

1. **Pin the present behavior.** Write a characterization test that builds each state of the table, also the combinations with no meaning, applies each event through the entry points that exist today, and records the result: the next stored form, or the error. The machine is finite, so run every pair. Add one test for each finding: it follows the finding's steps and is red.
2. **Move without changing behavior.** Add the state type, the one step function, and the two edge functions. Send each write site through them, one site at a time, and run the characterization test after each. An `unspecified` cell keeps what it did: when the present code ships a cancelled order, the step function still does. Mark each such cell with a comment that names its finding. Then delete what the move replaced: the flags in memory, the checks that the type makes impossible, the helpers that set fields by hand. Commit this change alone.
3. **Apply each decision as its own change.** Change the cell to the user's answer. The finding's test turns green, and the characterization test changes in that cell only. An `unspecified` cell becomes the decided step, or a refusal that names the state and the event. For a changed cell, the reference is the user's decision, not what either version of the code does.
4. **Bring the model in line**, as `/maintain-formal-verification-skill` says: from the code, not from the result. Each action now points to the step function. Check it with `/statechart` under the same rules and the same bounds as before, and report each rule as fixed, still broken, or broken by the change. The model must still fail on a broken variant.
5. **Leave a guard.** For a machine whose break harms users or corrupts stored data, run `/create-formal-verification-skill` with the model that you have, so that the project gets a verify skill for it. One model serves both.
6. **Update the ledger**: what the machine was, where its one place for steps is now, and each finding as fixed, kept on the user's decision, or open.

Done for a machine when every write to its state goes through the step function, the characterization test passes apart from the decided cells, each finding's test is green or its finding is marked kept or open, and the model describes the new code and passes.

After the first machine, offer this line for the project's AGENTS.md, and add it when the user agrees:

```md
- Give a lifecycle with more than two phases, or a phase that crosses an await, a timer, a retry, or a second writer, one type for its states and one function for its steps. Send every write through that function.
```

Stored data, public interfaces, and wire formats keep their form unless the user approves a change. Use the language and the libraries that the project has. A state machine library belongs in the change only when the project already uses one.

## Hand off

Tell the user:

- how many machines the sweep found, how many were implicit, and how many are explicit now;
- each finding: fixed, kept, or open, with its mark;
- the checks that you ran with their results, and the bounds of each model;
- the machines that you left as they are, and why;
- the verify skills that you left, and that `/maintain-formal-verification-skill` brings them back in line after later changes.

## The target

- **One type names the states.** Each state carries only the data that exists in that state, so a combination with no meaning cannot be built.
- **One place holds the steps.** One function, or one table, takes the present state and an event and returns the next state or a refusal. It has no other effect.
- **Each event is named.** The events are a type too, so the compiler or one test shows that every pair of state and event has an answer.
- **Effects follow the step.** Code that sends, charges, or writes runs after the step function returns, and reads what to do from the next state.
- **Every write goes through the one place.** Where the language allows it, make the fields private or the type opaque, so that a new write site does not compile.

Before, four values can disagree, and each handler tests the ones that it remembers:

```ts
type Order = { paid: boolean; shipped: boolean; cancelled: boolean; refundId?: string };

function ship(o: Order) {
  if (o.paid) o.shipped = true; // also ships a cancelled order
}
```

After, the states are named, and one function holds the steps:

```ts
type Order =
  | { state: "placed" }
  | { state: "paid" }
  | { state: "shipped" }
  | { state: "cancelled"; refundId?: string };

type OrderEvent = { type: "pay" } | { type: "ship" } | { type: "cancel"; refundId?: string };

function step(o: Order, e: OrderEvent): Order {
  switch (o.state) {
    case "placed":
      if (e.type === "pay") return { state: "paid" };
      if (e.type === "cancel") return { state: "cancelled" };
      break;
    case "paid":
      if (e.type === "ship") return { state: "shipped" };
      if (e.type === "cancel") return { state: "cancelled", refundId: e.refundId };
      break;
  }
  throw new Error(`order: cannot ${e.type} in state ${o.state}`);
}
```

## The edge of the machine

One function reads the stored form into the state type, and one writes it back.

The read function meets every combination that the stored values can hold. For each combination with no meaning, the user's answer decides: stored data cannot hold it, so the read function fails with an error that names the record and the values; or stored data can hold it, so it maps to the state that the user named. A read function that rejects rows that exist takes the feature down.

Two writers can still race after the machine is explicit, because the step function decides from the state that it was given. When that state came from an earlier read, the write must fail if the stored state changed in between: a conditional update, a version column, or the transaction that the project already uses. The model tells you where: a rule that breaks only when a read and a write are two actions needs one of these.

## Check the code against the model

The step function is one place, so one log line there records every step that the running code takes. everystate checks that a recorded run is a behavior of the model:

```sh
npx everystate conform -trace run.jsonl Machine.tla
```

Each line of the trace is one step, such as `{"action": "Ship", "state": {"state": "shipped"}}`. Exit status 0 means that the run conforms, and 20 means that the code took a step that the model does not allow. Do this for a machine with more than one writer, or with steps that wait on the outside world, and feed it from a test that runs retries and failures. The options and the trace format are in the everystate skill: https://github.com/mattzcarey/everystate/blob/main/skills/formal-verification/SKILL.md

Pin the everystate version in each command that you leave in the project.

## Notes for some languages

- **TypeScript:** a discriminated union, and a `switch` with a `never` check in the default branch.
- **Rust:** an enum with data, and a `match` with no wildcard arm. A step that consumes `self` makes the old state unusable.
- **Swift, Kotlin, Scala, F#, OCaml, Haskell:** enums with associated values, sealed classes, or variants, with an exhaustive match.
- **Python:** an `Enum` with frozen dataclasses and `match`, and a test that walks every pair of state and event, since the language does not check that the match is complete.
- **Go, C, Java before sealed types:** one status value, a constructor for each state that checks its data, and a table from each pair of state and event to a function. A test walks the table and fails on a missing pair.
- **SQL:** one status column as the source of truth. A `CHECK` constraint for the fields that must agree with it is a change to stored data, so the user approves it first.
