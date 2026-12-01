# implicit-to-explicit

An agent skill that finds the state machines hidden in a codebase (flags, status fields, the order of calls), model-checks each one with TLA+, reports in plain words the states and orders of events that nobody decided, and then rewrites the code so that each machine is explicit.

The idea is Tobi Lütke's, from his talk with David Senra (22 November 2026, from 43:00): ask the agent to find all the implicit state machines in a codebase, then to make a TLA model of each to make sure that all the cases are specified. Anton Zolotov turned that into a prompt (https://x.com/azolotov/status/2126953962800857287). This skill adds the last step: make each machine explicit in the code.

## What you get

- **The ledger**, `docs/state-machines.json`: one file with every machine's table, its leads, its model runs and the questions for you, kept by the agent through the skill's tool `scripts/ledger`, which checks it and names the next step.
- **The report**, `state-machines.md` beside the ledger: each machine with its picture, its findings and its open questions, in words for a reader who reads no code.
- **The page**, `state-machines/index.html`: one offline file to click through each machine, its states, and the path of each bug.

## Install

```sh
npx skills add FasalZein/pi-pstack --skill statechart maintain-formal-verification-skill -g
npx skills add FasalZein/implicit-to-explicit -g
```

Install them in the same place: the tool looks for `statechart` in the folder beside its own. It needs Node 22.18 or later (on Node 23: 23.6 or later). `statechart` runs the TLA+ checker (everystate); `maintain-formal-verification-skill` is used only for a check that your project already has. The tool draws its pictures with Pele, which it installs into a cache folder the first time, over the network.

## Use

In pi: `/skill:implicit-to-explicit`, with an area of the code if you want less than the whole repository. The agent asks you, in the session, what should happen in each case that the code does not decide, and changes the code only after the report.

## Files

- `skills/implicit-to-explicit/SKILL.md`: the loop through the tool, and the work that only the agent can do.
- `skills/implicit-to-explicit/references/ledger.md`: the ledger's format, every command of the tool, and its rules.
- `skills/implicit-to-explicit/references/signals.md`: the forms that state machines take in code.
- `skills/implicit-to-explicit/references/state-bugs.md`: the ways a machine goes wrong, and what a model needs to reach each.
- `skills/implicit-to-explicit/references/make-explicit.md`: the steps after the report, and the explicit form (XState 5 in JavaScript or TypeScript).

## Credits

From the `stately` skill of [statelyai/skills](https://github.com/statelyai/skills) (MIT) come the lead ledger and the ways a lead ends, the kinds of state bug and the checks for what is absent (here the parities), the ranking of machines, the fresh re-trace before a finding is reported, and the run that shows a model can reach an outcome at all; all rewritten here for TLA+ models. The formal verification skills and `statechart` are Lauren Tan's [pstack](https://github.com/cursor/plugins/tree/main/pstack) (MIT), as shipped by pi-pstack.

## Licence

MIT. See [LICENSE](LICENSE). The page embeds two fonts (SIL Open Font License 1.1) and Phosphor icons (MIT): their notices are in [`skills/implicit-to-explicit/assets/THIRD-PARTY-NOTICES.md`](skills/implicit-to-explicit/assets/THIRD-PARTY-NOTICES.md).
