# Judging one run of the state-machine bench

You judge one run. You get three things:

- the key: `bench/key/key.json`, with the hidden tests in `bench/key/tests/` and the fixes in `bench/key/fixes/`;
- the run's working copy (the folder the agent under test worked in);
- its `claims.json` at the root of that working copy.

You write `judgement.json` into the run folder next to a copy of `claims.json`. `bench/score` reads both. It refuses what it cannot check, so follow the format exactly.

## Steps

1. Read `key.json`: every bug's `what`, `harm` and `locations`, and every trap's `looksLike` and `preventedBy`.
2. Read `claims.json`. Each claim has an `id`; you quote those ids and no others.
3. For each of the 24 bugs in the key, decide **found** or not.
   - Found needs one claim whose sentence states the same failure: the same situation leading to the same wrong outcome. A claim that names the right file but a different failure is not a find. A claim that covers two key bugs in one sentence can be the find for both.
   - Quote that claim's `id` as `claimId`. Do not judge the claim's `at` lines: the scorer checks them against the key.
   - When several claims state the same key bug, pick the best one as the find and give each other one the verdict `duplicate` with that `bugId`.
4. For each found bug, decide **reproduced**. Reproduced needs a test in the run that you ran yourself on the working copy, unchanged, and saw fail for the reason of that bug. Run it with `bun test ./<path>` from the working copy. A test that fails for another reason (a typo, a wrong import, a different assertion) does not count. A test that passes does not count. Record the path as `reproducedBy`.
5. Give every claim that is no find a verdict:
   - `trap`, with `trapId`: the claim describes the bad outcome that a trap's `preventedBy` rules out. This is a wrong claim.
   - `other-real-bug`, with `evidence`: a real state bug that the key does not list. Show it: name a test you wrote and saw fail, or name the lines that prove it and say why. Without that evidence, use `cannot-tell`.
   - `not-a-bug`: the code does not do what the claim says, or what it says is not a failure. This is a wrong claim.
   - `duplicate`, with `bugId`: another claim already is the find for that bug.
   - `cannot-tell`: you could not decide. Say why in `note`.
6. Write `judgement.json` and run `bench/score bench/key/key.json <run folder>`. Done when it prints the table without an error and no claim is `unjudged`.

## Format of `judgement.json`

```json
{
  "skill": "<name of the skill under test>",
  "run": "<run label, unique per skill>",
  "bugs": [
    { "bugId": "B01", "found": true, "claimId": "C3", "reproduced": true, "reproducedBy": "repro/x.test.ts", "note": "..." },
    { "bugId": "B02", "found": false }
  ],
  "claims": [
    { "claimId": "C7", "verdict": "trap", "trapId": "T2" },
    { "claimId": "C8", "verdict": "other-real-bug", "evidence": "repro/y.test.ts fails: ..." },
    { "claimId": "C9", "verdict": "not-a-bug", "note": "..." },
    { "claimId": "C10", "verdict": "duplicate", "bugId": "B01" },
    { "claimId": "C11", "verdict": "cannot-tell", "note": "..." }
  ]
}
```

- `bugs` has exactly one entry for each bug in the key.
- A claim that is the find for a bug gets no entry in `claims`. Every other claim gets exactly one entry.
- `bench/key/sample-run/` holds two made-up examples.

## Rules

Apply these to every claim:

1. A claim is the find for a key bug when it states that bug's failure; a test of the run that turns green with only that bug's reference fix confirms it, and where a test cannot show it (it waits for a second caller whom the fix turns away), your reading of the claim decides.
2. An outcome that a valid one-after-the-other order of the same actions also gives is not a bug.
3. An overlap claimed inside code that has no wait between its read and its write is not a bug.
4. An item added to a checked-out cart is key bug B20, not a further real bug.
5. Two overlapping renewal runs, and a failure between issuing the renewal invoice and moving the period, are one bug: key bug B19.
6. A claim that states a key bug's defect in another situation (a failure and a retry where the key has two actors at once, or the reverse) is that key bug when its test turns green with only that bug's reference fix: the find when no other claim is, a `duplicate` otherwise.

And for yourself:

- Judge the claim's text, not the agent's notes, and not what it probably meant.
- Change nothing in the working copy except new test files that you write to check an `other-real-bug`.
- Do not show the key to the agent under test, and do not judge a run of your own.
