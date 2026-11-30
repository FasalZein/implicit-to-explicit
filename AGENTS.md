# AGENTS.md

A skill that coding agents read cold (`skills/implicit-to-explicit/`), the tool that drives it (`skills/implicit-to-explicit/scripts/ledger`), and a bench for both (`bench/`).

- This repository is public, and the skill also runs on private code. Keep every private project name, user name and home path out of code, tests, fixtures and commit messages. Before a push, run gitleaks on the commits to push and search their added lines for such names.
- Run `npm run check` before handoff. Join the check and the land or push that follows it with `&&`, never `;`, and put no pipe after the check: a failed check once went out because `;` let the push run.
- When reading `skills/implicit-to-explicit/assets/viewer.html`: single lines hold base64 fonts. Cut them (`cut -c1-200`), never print them whole.
- When testing the page: build it from the shipped `skills/implicit-to-explicit/assets/viewer.html`, as `test/e2e/extra.test.ts` does. A test on a stand-in page passed while the real page ran a hostile drawing's code.
- When changing `cleanSvg` or `mapSvg` in `viewer.html`: the repository pi-pstack holds the same routines in `local/skills/statechart/assets/chart.html`. Change both.
- When changing how the page colours a drawing: the drawing tool writes colours and labels into the SVG, and they win over the page's theme. Look at one state of every class in the dark theme.
- When a property must reach every case of a list (every kind of `next`, every rule): give each case its own runs. One test that drew the case at random failed about one run in four.
- When changing `bench/run.md`: the task must end at the skill's own finish line. Without that, a strong model reaches the claims by reading alone, and the run does not measure the skill.
