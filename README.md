# implicit-to-explicit

An agent skill that sweeps a codebase for every state machine, model-checks each one with TLA+ and [everystate](https://github.com/mattzcarey/everystate), draws it, reports the states and orders of events that nobody decided, and then rewrites the code so that each machine is explicit.

The idea is Tobi Lütke's, from his talk with David Senra (22 November 2026, from 43:00): ask the agent to find all the implicit state machines in a codebase, then to make a TLA model of each to make sure that all the cases are specified. Anton Zolotov turned that into a prompt (https://x.com/azolotov/status/2126953962800857287). This skill adds the last step: make each machine explicit in the code.

## Install

```sh
npx skills add FasalZein/pi-pstack --skill statechart create-formal-verification-skill maintain-formal-verification-skill -g
npx skills add /path/to/implicit-to-explicit --skill implicit-to-explicit -g
```

The skill works through the three pi-pstack skills in the first line and reads them from the folders beside its own, so install all four in the same place. It needs Node with `npx`: `statechart` runs everystate through it, and the pictures come from the `statelyai` command. No Java and no account are needed.

## Use

In pi: `/skill:implicit-to-explicit`, with an area of the code if you want less than the whole repository. The skill reports before it changes code, and asks what should happen in each case that the code does not decide.

## Files

- `skills/implicit-to-explicit/SKILL.md`: the ledger, and the steps from the sweep to the report.
- `references/signals.md`: the forms that state machines take in code.
- `references/state-bugs.md`: the ways a machine goes wrong, and the rule or action that lets the model reach each.
- `references/pictures.md`: how each machine is drawn.
- `references/make-explicit.md`: the steps after the report, and the explicit form.

## What does what

- **TLA+ and everystate check.** The model has one variable for each stored value and one action for each write, so it reaches races between two writers, crashes between two writes, and events that arrive twice or late.
- **XState draws, and in JavaScript or TypeScript it is the code.** The picture of each machine comes from an XState config. After the refactor, a JavaScript or TypeScript machine is an XState 5 machine, and the picture is drawn from its source file. Other languages get one state type and one step function.
- **A verify skill guards.** Each machine that matters keeps its model and a check for later changes.

## Against Stately's skill

[statelyai/skills](https://github.com/statelyai/skills/tree/main/skills/stately) does the same job with its own checker and XState 6. One paired run on a small order service with 8 planted bugs (same agent, same brief, measures written first) gave this:

- Finding bugs was a tie: both found and reproduced all 8, and each found a real bug that the other missed.
- In the refactor, this skill kept the stored data as it was, made the move and the fixes separate commits, passed 7 of 7 hidden acceptance tests, and left a verify skill. Stately's run passed 6 of 7 because it renamed a stored field, was twice as fast, and left less code.
- Stately's skill also reviews pull requests and has an editor. This skill does neither.

It is one run of each, so small differences mean little.

## Credits

The lead ledger, the kinds of state bug, the parity checks, and the ranking scores follow the `stately` skill of [statelyai/skills](https://github.com/statelyai/skills) (MIT), rewritten here for TLA+ models. The formal verification skills and `statechart` are Lauren Tan's [pstack](https://github.com/cursor/plugins/tree/main/pstack) (MIT), as shipped by pi-pstack.
