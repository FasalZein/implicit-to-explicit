import { expect, test } from "bun:test";
import { renderTables, scoreRun, summarise, type Claim, type Judgement, type Key } from "./lib.ts";

const key: Key = {
  locationSlack: 15,
  bugs: [
    { id: "B01", depth: "single-file", locations: ["app/src/a.ts:100-110"] },
    { id: "B02", depth: "two-or-three-files", locations: ["app/src/b.ts:10-12", "app/src/c.ts:40-41"] },
  ],
  traps: [{ id: "T1" }],
};

const claim = (id: string, at: string[]): Claim => ({ id, claim: `claim ${id}`, at, reproducedBy: null, certainty: "read only" });

function judgement(run: string, bugs: Judgement["bugs"], claims: Judgement["claims"] = []): Judgement {
  return { skill: "s", run, bugs, claims };
}

// Requirement: a "found" whose claim id is not in claims.json is refused.
test("a found with a claim id missing from claims.json is refused, not counted", () => {
  const s = scoreRun(key, [claim("C1", ["src/a.ts:105"])], judgement("r1", [
    { bugId: "B01", found: true, claimId: "C9" },
    { bugId: "B02", found: false },
  ]));
  expect(s.found).toBe(0);
  expect(s.refused).toBe(1);
  expect(s.bugs[0]!.outcome).toBe("refused");
});

// Requirement: a found none of whose lines is inside the key's locations or within 15 lines is counted apart.
test("a found whose lines are more than 15 lines off is counted as location off", () => {
  const s = scoreRun(key, [claim("C1", ["src/a.ts:126"]), claim("C2", ["src/c.ts:56"])], judgement("r1", [
    { bugId: "B01", found: true, claimId: "C1", reproduced: true },
    { bugId: "B02", found: true, claimId: "C2" },
  ]));
  expect(s.bugs.map((b) => b.outcome)).toEqual(["found, location off", "found"]);
  expect(s.found).toBe(1);
  expect(s.foundLocationOff).toBe(1);
  expect(s.reproduced).toBe(0);
});

// Requirement: every claim lands in exactly one category, so the totals add up to the number of claims.
test("the claim totals of a run add up to its number of claims", () => {
  const claims = ["C1", "C2", "C3", "C4", "C5", "C6", "C7"].map((id) => claim(id, ["src/a.ts:100"]));
  const s = scoreRun(key, claims, judgement("r1", [
    { bugId: "B01", found: true, claimId: "C1" },
    { bugId: "B02", found: false },
  ], [
    { claimId: "C2", verdict: "trap", trapId: "T1" },
    { claimId: "C3", verdict: "not-a-bug" },
    { claimId: "C4", verdict: "other-real-bug", evidence: "src/z.ts:3-9 writes without the check" },
    { claimId: "C5", verdict: "cannot-tell" },
    { claimId: "C6", verdict: "duplicate", bugId: "B01" },
  ]));
  const planted = Object.values(s.claimCategories).filter((c) => c === "planted").length;
  expect(planted + s.trapsReported + s.otherWrongClaims + s.furtherRealBugs + s.cannotTell + s.duplicates + s.unjudged).toBe(s.claims);
  expect(s.unjudged).toBe(1);
});

// Requirement: the order of the run folders does not change the output.
test("the order of the runs does not change the output", () => {
  const a = scoreRun(key, [claim("C1", ["src/a.ts:101"])], judgement("run-a", [
    { bugId: "B01", found: true, claimId: "C1" },
    { bugId: "B02", found: false },
  ]));
  const b = scoreRun(key, [], judgement("run-b", [
    { bugId: "B01", found: false },
    { bugId: "B02", found: false },
  ]));
  const one = summarise([a, b]);
  const two = summarise([b, a]);
  expect(JSON.stringify(two)).toBe(JSON.stringify(one));
  expect(renderTables(two, 2)).toBe(renderTables(one, 2));
  expect(one.skills[0]!.numbers.found).toEqual({ mean: 0.5, min: 0, max: 1 });
});
