// Fourth batch: the answers file (implicit-to-explicit/answers@1) and its checks.
import { test } from "node:test";
import * as hegel from "@hegeldev/hegel";
import type { TestCase } from "@hegeldev/hegel";
import * as gs from "@hegeldev/hegel/generators";
import { applyAnswers } from "../../skills/implicit-to-explicit/scripts/agent.ts";
import { drawLedger, words } from "./gen.ts";

type J = Record<string, any>;
const show = (x: unknown) => JSON.stringify(x);

// A ledger with 1 to 4 questions, some with options, and a valid answers file in a shuffled order.
function draw(tc: TestCase): { l: J; file: J } {
  const l = drawLedger(tc, { minMachines: 1 }).ledger;
  l.questions = [];
  const n = tc.draw(gs.integers({ minValue: 1, maxValue: 4 }), "questions");
  for (let i = 0; i < n; i++) {
    const q: J = { id: "Q" + (i + 1), leads: [l.machines[0].id + "/L" + i], asks: "a", recommended: "r", because: "b", answer: null };
    if (tc.draw(gs.booleans(), "options")) q.options = [{ id: "yes", text: "Yes." }, { id: "no-" + i, text: "No." }];
    l.questions.push(q);
  }
  const answered = l.questions.filter(() => tc.draw(gs.booleans(), "answered"));
  const order = answered.map((q: J) => ({ q, k: tc.draw(gs.integers({ minValue: 0, maxValue: 99 }), "order") })).sort((a: J, b: J) => a.k - b.k).map((x: J) => x.q);
  const answers = order.map((q: J) => {
    const opt = q.options && tc.draw(gs.booleans(), "pick option") ? q.options[tc.draw(gs.integers({ minValue: 0, maxValue: 1 }), "which")].id : null;
    return { question: q.id, answer: words(tc, "answer") + " x", option: opt };
  });
  return { l, file: { schema: "implicit-to-explicit/answers@1", ledger: l.project + " " + l.commit, answers } };
}

test("answers: a valid file in any order writes each answer and only those, and names each question's machines and leads", () =>
  hegel.test((tc) => {
    const { l, file } = draw(tc);
    const before = show(l);
    const r = applyAnswers(l, file);
    if (r.errors.length) throw new Error(show(r.errors));
    if (show(l) !== before) throw new Error("the input ledger was changed in place");
    for (const q of r.ledger.questions) {
      const a = file.answers.find((x: J) => x.question === q.id);
      if (q.answer !== (a ? a.answer : null)) throw new Error(q.id + " answer " + show(q.answer));
    }
    if (r.report.length !== file.answers.length) throw new Error("report " + show(r.report));
    file.answers.forEach((a: J, i: number) => {
      const q = l.questions.find((x: J) => x.id === a.question);
      if (!r.report[i].startsWith(a.question + " ") || !q.leads.every((x: string) => r.report[i].includes(x))) throw new Error("report line " + show(r.report[i]));
    });
    const { questions: _a, ...restA } = r.ledger;
    const { questions: _b, ...restB } = l;
    if (show(restA) !== show(restB)) throw new Error("something other than an answer changed");
  }));

const REFUSE: Record<string, (f: J, l: J) => string> = {
  schema: (f) => ((f.schema = "implicit-to-explicit/answers@2"), "implicit-to-explicit/answers@2"),
  ledger: (f) => ((f.ledger = "another-shop abc"), "another-shop abc"),
  question: (f) => (f.answers.push({ question: "Q99", answer: "a", option: null }), "Q99"),
  twice: (f, l) => (f.answers.push({ question: l.questions[0].id, answer: "a", option: null }, { question: l.questions[0].id, answer: "b", option: null }), l.questions[0].id),
  option: (f, l) => (f.answers.push({ question: l.questions[0].id, answer: "a", option: "maybe" }), "maybe"),
  topKey: (f) => ((f.extra = 1), "extra"),
  answerKey: (f, l) => (f.answers.push({ question: l.questions[0].id, answer: "a", option: null, note: "n" }), "note"),
  emptyAnswer: (f, l) => (f.answers.push({ question: l.questions[0].id, answer: " ", option: null }), " "),
};

test("answers: each refusal is one error that names the bad value, and the ledger is unchanged", () =>
  hegel.test((tc) => {
    const { l, file } = draw(tc);
    const name = tc.draw(gs.sampledFrom(Object.keys(REFUSE)), "refusal");
    // the twice, option and key cases add to the first question; make sure the file does not answer it already
    file.answers = file.answers.filter((a: J) => a.question !== l.questions[0].id);
    const bad = REFUSE[name](file, l);
    const before = show(l);
    const r = applyAnswers(l, file);
    if (r.errors.length !== 1 || !r.errors[0].includes(show(bad))) throw new Error(name + ": " + show(r.errors));
    if (show(r.ledger) !== before || show(l) !== before) throw new Error(name + ": the ledger changed");
  }));
