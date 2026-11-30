# State-machine skill bench

This bench scores how well a skill finds hidden state machines and their bugs. It holds an invented back-office application (`app/`) with 24 known state bugs and 8 traps: 16 bugs were planted, and 8 (B17 to B24) are real bugs that runs of the bench found and the key took in. The answer key is in `key/`, and `score` turns judged runs into numbers. Run a skill several times and compare skills by the spread of their scores, not by a single run. Rounds scored before the key grew to 24 bugs used the 16-bug key (B01 to B16), so their `found` numbers do not compare with later ones.

Requirements: bun (the app and its tests), git, and node 22.18 or later or bun for `score`.

## Layout

| path | what | who may see it |
|---|---|---|
| `app/` | the code base under test, with its own passing tests | the agent under test (through `prepare`) |
| `run.md` | the task text for the agent under test | the agent under test |
| `prepare` | copies `app/` alone into a fresh folder with a fresh git history | - |
| `judge.md` | the instructions for the judging agent | the judge |
| `key/key.json` | bugs, traps and machines, with code locations | the judge only |
| `key/tests/` | one hidden test per bug (fails on the app) and per trap (passes) | the judge only |
| `key/fixes/` | one reference patch per bug | the judge only |
| `key/unguard/` | one patch per trap that removes its protection | the judge only |
| `key/verify-key` | proves the key | - |
| `key/sample-run/` | two made-up judged runs | - |
| `score`, `scorer/` | the scorer and its tests | - |

## Run a round

1. Prove the key: `bench/key/verify-key`. Done when it exits 0 and its last line reads `bugs 24, traps 8: all as expected`. Fix the bench before you score anything if it does not.
2. For each run, prepare a fresh copy outside this repository: `bench/prepare "$TMPDIR/bench-runs/<skill>-<n>"`. Done when it prints `prepared <path>`. Never reuse a folder across runs.
3. Give an agent that has the skill the text of `run.md`, with `{{SKILL_PATH}}` replaced by the skill's path, and the prepared folder as its working directory. Give it nothing else: no key, no hint about bugs, counts or machines. Done when the agent ends and `claims.json` exists in the folder. If `claims.json` is missing, the run counts as zero claims (write `[]`).
4. Make a run folder for the score, e.g. `$HOME/.pi/artifacts/skill-bench/<skill>/run-<n>/`, and copy `claims.json` into it.
5. Give a separate judging agent `judge.md`, the key (`bench/key/`), the prepared working copy and the run folder. It writes `judgement.json` into the run folder. Done when `bench/score bench/key/key.json <run folder>` prints without an error and shows `unjudged | 0`.
6. Score all runs together: `bench/score bench/key/key.json <run folder>...`. Add `--json` for the same numbers as JSON. The order of the folders does not change the output.

Three runs per skill is the minimum for a mean with a lowest and highest value. Run each skill on the same bench commit and with the same model.

## What the numbers mean

Per run, and per skill as mean, lowest and highest over its runs:

| number | meaning |
|---|---|
| `found` | key bugs (of 24) that a claim states, as judged, with at least one `at` line inside the key's locations for that bug or within 15 lines of them |
| `found:<depth>` | `found` split by depth: `single-file` (7 bugs: a careful read of one file finds it), `two-or-three-files` (8), `actors-or-failure-point` (9: needs two actors or a failure at an exact point) |
| `foundLocationOff` | judged found, but no `at` line is near the key's locations. Not in `found` |
| `refused` | judged found with a claim id that is not in `claims.json`. Not in `found`. Anything above 0 means a bad judgement |
| `reproduced` | finds whose run test the judge ran and saw fail for that bug's reason |
| `trapsReported` | claims that describe a trap: wrong claims |
| `otherWrongClaims` | claims judged not to be a bug: wrong claims |
| `furtherRealBugs` | claims of a real state bug that the key does not list, with evidence from the judge |
| `duplicates` | further claims of a bug that is already found |
| `cannotTell` | claims the judge could not decide |
| `unjudged` | claims the judgement left out. Should be 0 |
| `claims` | all claims. Key-bug finds + traps + wrong + further real + duplicates + cannot tell + unjudged add up to it |

Read `found` and `reproduced` as recall, and `trapsReported + otherWrongClaims` as wrong claims. A `furtherRealBugs` value above 0 is worth reading by hand: either the skill found something real, or the app has an unplanned bug and the key should list it.

## Limits

- The code is invented and is one application of 81 TypeScript source files with one storage layer. A skill tuned to this bench may not do as well on real code. Do not tune a skill against this key.
- The judge is an agent. "Found" and "same failure" are its judgement. The scorer only checks claim ids and locations. Judge with an agent other than the one that ran, and read any refused or cannot-tell entries.
- Interleavings in this app go through its trace points (`ctx.hooks.run`, 66 of them across 15 modules) and the in-process lock. A skill that only reasons about database transactions sees fewer of them.
- A skill that has seen this repository, or the key, has seen the answers. Run it only on prepared folders.
- `verify-key` proves that each bug is real and that each fix is enough for its test, and that each trap test passes with its protection and fails without it (`key/unguard/`). It does not prove that the key lists every bug in the app.
