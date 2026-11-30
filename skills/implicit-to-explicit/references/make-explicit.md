# Make a machine explicit

Follow the steps for one machine at a time, in rank order. The sections after the steps describe the target.

## Steps

1. **Pin the present behavior.** Write a characterization test that builds each row of the table, applies each event through the entry points that exist today, and records the result: the next stored form, or the error. The machine is finite, so run every pair.
2. **Move without changing behavior.** Give the machine its explicit form: in JavaScript or TypeScript an XState 5 machine, in another language one state type and one step function. Add the two edge functions that read the stored form into a state and write it back. Then send each write site through them, one site at a time, and run the characterization test after each.
   - Stored data, public interfaces, and wire formats keep their form.
   - Each combination with no meaning becomes a state of its own that behaves as the present code does, named for what it is, such as `paidAndCancelled`.
   - An `unspecified` cell keeps what it did: when the present code ships a cancelled order, the machine still does. Mark each such step with a comment that names its lead.
   - When the project already manages this state with another library, ask the user before you add XState.

   Delete what the move replaced: the flags in memory, the checks that the states make impossible, the helpers that set fields by hand. The characterization test and the project's suite pass. Commit this change alone.
3. **Apply each answer as its own change.** Change the cell to the user's answer. The finding's test loses its expected-failure mark and passes, and the characterization test changes in that cell only. An `unspecified` cell becomes the decided step, or a refusal that names the state and the event. A state with no meaning goes when the user says that stored data cannot hold it: the read function then fails with an error that names the record and the values. When stored data can hold it, the read function maps it to the state that the user named. For a changed cell, the reference is the user's answer, not what either version of the code does. Ask before you add a stored value that no answer names, such as a new status.
4. **Bring the model and the picture in line.** Update the model from the code before you rerun it, by steps 4 and 5 of `/maintain-formal-verification-skill`. Each action now points to the one place for steps. Check it with `/statechart` under the same rules and the same bounds as before, plus one rule for each answer that the old rules cannot see, and report each rule as fixed, still broken, or broken by the change. Name each bound that had to change. The model must still fail on a broken variant. Draw the picture again, by `pictures.md`.
5. **Leave a guard.** For a machine whose break harms users or corrupts stored data, run `/create-formal-verification-skill` on this machine with the model that you have, so that the project gets a verify skill for it. One model serves both.
6. **Update the ledger**: what the machine was, where its one place for steps is now, and each finding as fixed, kept on the user's decision, or open.

Done for a machine when every write to its state goes through the one place for steps, the project's suite passes, the characterization test differs from step 1 in the answered cells only, each finding's test passes or its finding is marked kept or open, each test that is still marked as an expected failure fails on its own assertion, and the model describes the new code and passes.

After the first machine, offer these lines for the project's AGENTS.md, with the real path of the ledger, and add them when the user agrees:

```md
- State machines: `docs/state-machines.md` lists each machine with its states, its steps, and its open questions. Before you change a machine, read its row. After, update the row and its picture.
- Give a lifecycle with more than two phases, or a phase that crosses an await, a timer, a retry, or a second writer, one type for its states and one place for its steps (in JavaScript or TypeScript, an XState machine). Send every write through that place.
```

## Hand off

Tell the user:

- how many machines the sweep found, how many were implicit, and how many are explicit now;
- each finding: fixed, kept, or open, with its mark;
- the checks that you ran with their results, and the bounds of each model;
- each dependency that you added, such as `xstate`;
- the machines that you left as they are, and why;
- the verify skills that you left, and that `/maintain-formal-verification-skill` brings them back in line after later changes.

## The target

- **The states are named.** Each state carries only the data that exists in that state.
- **One place holds the steps.** It takes the present state and an event and gives the next state or a refusal. It has no other effect.
- **Effects follow the step.** Code that sends, charges, or writes runs after the step, and reads what to do from the next state.
- **Every write goes through the one place.** Where the language allows it, make the fields private or the type opaque, so that a new write site does not compile.

## An XState machine for stored state

Most machines in a service live in a database row, not in memory. Use XState's pure functions on a snapshot that the read function builds, and write the result back. XState ignores an event that the present state does not handle, so the one place for steps must test the event first and refuse it:

```ts
import { setup, transition } from "xstate";

type OrderEvent = { type: "PAYMENT_SUCCEEDED" } | { type: "MARK_SHIPPED" } | { type: "CANCEL" };

export const orderMachine = setup({ types: { events: {} as OrderEvent } }).createMachine({
  id: "order",
  initial: "waiting",
  states: {
    waiting: { on: { PAYMENT_SUCCEEDED: { target: "paid" }, CANCEL: { target: "cancelled" } } },
    paid: { on: { MARK_SHIPPED: { target: "shipped" }, CANCEL: { target: "refunded" } } },
    shipped: { type: "final" },
    cancelled: { type: "final" },
    refunded: { type: "final" },
  },
});

// The edge: the stored row in, one step, the next state out.
export function step(row: OrderRow, event: OrderEvent) {
  const snapshot = orderMachine.resolveState({ value: stateOf(row) });
  if (!snapshot.can(event)) throw new Error(`order ${row.id}: cannot ${event.type} in state ${stateOf(row)}`);
  const [next] = transition(orderMachine, snapshot, event);
  return next.value;
}
```

A step that changes nothing needs a named action, such as `ignored`: `can` reports a transition with no target and no action as refused.

Take the version of `xstate` from the project, or add the latest stable 5 release. For a machine that lives in memory, such as a screen or a connection, use an actor (`createActor`) and refuse unhandled events the same way.

## Two writers after the move

The one place for steps decides from the state that it was given. When that state came from an earlier read, the write must fail if the stored state changed in between. The stored form allows a conditional write (`UPDATE ... WHERE status = <the value read>`), a lock held across the read and the write, or a serializable transaction. A version column does the same and is a change to stored data, so the user approves it first. The model tells you where this matters: a rule that breaks only when a read and a write are two actions needs one of these.

## Check the code against the model

This check is for a user who asks for proof that the running code follows the model. One log line in the one place for steps records every step that the code takes, and `npx --yes everystate@0.4.3 conform -trace run.jsonl Machine.tla` checks the recorded run against the model. The trace format, the options, and the exit codes are in the everystate skill: https://github.com/mattzcarey/everystate/blob/v0.4.3/skills/formal-verification/SKILL.md

## Notes for languages without XState

- **Languages with sum types** (Rust, Swift, Kotlin, and others): one variant for each state, and a match with no default arm.
- **Python:** an `Enum` with frozen dataclasses and `match`, and a test that walks every pair of state and event, since the language does not check that the match is complete.
- **Go, C, Java before sealed types:** one status value, a constructor for each state that checks its data, and a table from each pair of state and event to a function. A test walks the table and fails on a missing pair.
- **SQL:** a `CHECK` constraint for the fields that must agree with the status is a change to stored data, so the user approves it first.
