# implicit-to-explicit

An agent skill that sweeps a codebase for every state machine, model-checks each one with TLA+ and [everystate](https://github.com/mattzcarey/everystate), reports the states and orders of events that nobody decided, and then rewrites the code so that each machine is explicit.

The idea is Tobi Lütke's, from his talk with David Senra (22 November 2026, from 43:00): ask the agent to find all the implicit state machines in a codebase, then to make a TLA model of each to make sure that all the cases are specified. Anton Zolotov turned that into a prompt (https://x.com/azolotov/status/2126953962800857287). This skill adds the last step: make each machine explicit in the code.

## Install

```sh
npx skills add FasalZein/pi-pstack --skill statechart create-formal-verification-skill maintain-formal-verification-skill -g
npx skills add /path/to/implicit-to-explicit --skill implicit-to-explicit -g
```

The skill works through the three pi-pstack skills in the first line and reads them from the folders beside its own, so install all four in the same place. `statechart` runs everystate through `npx`. No Java is needed.

## Use

In pi: `/skill:implicit-to-explicit`, with an area of the code if you want less than the whole repository. The skill reports before it changes code, and asks what should happen in each case that the code does not decide.

## Files

- `skills/implicit-to-explicit/SKILL.md`: the ledger, and the steps from the sweep to the report.
- `references/signals.md`: the forms that state machines take in code.
- `references/state-bugs.md`: the ways a machine goes wrong, and the rule or action that lets the model reach each.
- `references/make-explicit.md`: the steps after the report, and the explicit form.

## How it differs from Stately's skill

[statelyai/skills](https://github.com/statelyai/skills/tree/main/skills/stately) covers the same ground with its own checker, XState machines, and the Stately editor. This skill needs no account and no library: the models are TLA+, the checker is everystate, and the explicit form is a type and a function in the project's own language. It also leaves a verify skill, so that a later change to a machine is checked against its model.

## Credits

The lead ledger, the kinds of state bug, the parity checks, and the ranking scores follow the `stately` skill of [statelyai/skills](https://github.com/statelyai/skills) (MIT), rewritten here for TLA+ models. The formal verification skills and `statechart` are Lauren Tan's [pstack](https://github.com/cursor/plugins/tree/main/pstack) (MIT), as shipped by pi-pstack.
