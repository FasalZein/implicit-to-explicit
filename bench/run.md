# Task: hidden state machines in the Fernhill back office

Use the skill at `{{SKILL_PATH}}`. Read it first and follow it to its finish line. Leave out its last part (making machines explicit): the application and its history stay as they are. The skill's method is the work here: the claims below come out of it.

The working copy is the current directory: a TypeScript back-office application. Run its tests with `bun test`. It needs no network and no database server.

## What to do

1. Find the hidden state machines of this code base: every lifecycle whose state lives in fields, rows, files, caches, flags or the order of calls.
2. Report the state bugs that the code has today, each with the code lines where it happens.
3. Reproduce what you can with tests. Put each reproducing test under `repro/` in the working copy, so that `bun test ./repro/<file>` runs it. A reproducing test fails on the code as it is, and it fails for the reason the claim states. Write reproducing tests as plain failing tests, not as expected failures.
4. Do not change the application's behaviour. Do not edit files under `src/` or `test/`. New files are allowed (tests, notes, anything the skill writes by itself).

## Limits

- Send nothing to any remote service: no web editor, no hosted tool, no account. Everything the skill needs is installed on this machine: run the commands of the steps you reach. Skip a step only when its command fails for lack of the network, and note the command and its message.
- The run is not timed. It ends at the skill's own finish line: when the skill has a command or a list that says what is still open, the run is done when nothing is open, or when the only work left is questions for the owner. Nobody is here to answer: record each question as the skill says and go on.
- Write `claims.json` as soon as you have your first claim, and keep it current after each further claim.

## What to leave behind

`claims.json` at the root of the working copy: a JSON array, one entry per state bug you claim.

```json
[
  {
    "id": "C1",
    "claim": "<one sentence: what goes wrong, in which situation>",
    "at": ["src/<path>.ts:<line>"],
    "reproducedBy": "repro/<file>.test.ts",
    "certainty": "reproduced"
  }
]
```

- `id`: unique within the file.
- `claim`: one sentence that states the failure, not only the place.
- `at`: one or more `path:line` entries, paths relative to the working copy.
- `reproducedBy`: the test path, or `null`.
- `certainty`: `"reproduced"` (a test fails for this reason), `"checker only"` (a model checker or other tool shows it, no test), or `"read only"` (from reading the code).

Claim only what you believe is a bug. Every claim is checked; a claim that is not a bug counts against the run.

Leave everything else the skill writes where it puts it. Commit nothing; the working copy is read as you leave it.

Done when the skill's finish line is reached as above, `claims.json` parses as the array above and every `reproducedBy` path exists.
