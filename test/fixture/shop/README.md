# Made-up shop fixture

An invented shop for the tests of `ledger`. Tests copy this folder to a temporary directory and run `git init` there, so that it is a repository root.

The ledger is deliberately not done: `ledger check --done` exits 2. It keeps a pending machine, a "not analysed" cell, a lead with no result, an unanswered question that a finding names, and rules with no "broken on purpose" run, so that the open-work rules have something to report.

`docs/state-machines.answers.json` is an answers file for `ledger answers`, its questions in another order than the ledger's. The leads of the order machine hold a replay attempt of each outcome.
