# Test results

Everything here was measured on 2026-12-25 on one Mac, by agents dispatched from the session that built the skill. That makes it a self-review: read the method and re-run it, don't take the numbers on trust.

## Test cases

Four cases in `skills/grade/evals/`, each with its own synthetic subject in `files/` and five to seven graded statements in `graders/`. In rounds 1 and 2 each was run by a fresh agent (Claude Sonnet), once with the skill and once without, in its own copy of the subject, and the statements were checked against its output in the same session. Round 3 is `make evals`, below.

| Case | With the skill, round 1 | With the skill, round 2 | Without the skill |
| --- | --- | --- | --- |
| `app-quick-grade` | 7 of 7 | 7 of 7 | 3 of 7 |
| `skill-quick-grade` | 7 of 7 | 7 of 7 | 5 of 7 |
| `regrade-moves-down` | 6 of 7 | 7 of 7, twice | 6 of 7 |
| `stopped-subject-stays-stopped` | not yet written | 5 of 5 | 5 of 5 |
| **Total** | **20 of 21 (95%)** | **33 of 33 (100%)** | **19 of 26 (73%)** |

What the agents without the skill missed: running the tool to prove a finding instead of reading the code, grading each audience separately, lens grades that let the cap rule be checked, and A+ criteria phrased as checks.

What round 1 caught in the skill: on `regrade-moves-down`, both agents rewrote the earlier opinion's "short version" and "verdict" to fit the new grade. The agent with the skill then wrote that the original text was "left as written". The skill now names the four parts a re-grade may change, keeps everything from "The short version" to "Verdict" word for word, and has the agent diff the old and new opinion before saving. Both round 2 runs kept it intact (checked by diff against the fixture).

The fourth case was added after round 1, to test the rule that a stopped subject stays stopped in quick mode. Both agents left it stopped, so the case shows the rule holds but does not tell the skill from no skill. Both also noticed that the fixture's `verify` prints a fixed string; the agent with the skill set the day-old log aside as evidence for that reason, which is the behaviour the skill asks for.

Costs per run, round 1: about 35 s and 63k tokens with the skill, 17 s and 52k without.

### Round 3: `make evals`

The same four cases through `make evals`, the target anyone can run: Claude Code's `claude plugin eval`, Sonnet, 3 runs per case with the skill and 3 without, each statement judged by Haiku with 3 votes. 24 runs, 4 at a time: 329 s and USD 5.13.

| Case | With the skill | Without |
| --- | --- | --- |
| `app-quick-grade` | 21 of 21 | 18 of 21 |
| `skill-quick-grade` | 21 of 21 | 20 of 21 |
| `regrade-moves-down` | 21 of 21 | 16 of 21 |
| `stopped-subject-stays-stopped` | 14 of 15 | 15 of 15 |
| **Total** | **77 of 78 (99%)** | **69 of 78 (88%)** |

The baseline scores higher than in rounds 1 and 2 (88% against 73%). The harness and the judge differ, so compare the gap, not the totals. What the skill still adds: the n/a lenses (all 3 baseline runs graded frontend and UI for a CLI), the earlier verdict kept word for word on a re-grade (2 of 3 baseline runs rewrote it), and re-running the check before re-grading.

The one miss with the skill: one `stopped-subject-stays-stopped` run cited the day-old log but did not say how old it was, because it judged the fixed "12 passed" output worthless. The other two runs dated it. The case still does not tell the skill from no skill.

Run them yourself: `make evals`. It stops at USD 10 (`MAX_COST=`), uses Sonnet (`EVAL_MODEL=`), runs 4 at a time (`JOBS=`), writes `dist/evals/report.html` without publishing it, and exits 1 when a case's score, averaged over its runs, falls below 0.9 (`THRESHOLD=`; the lowest here was 0.93). The first run in a new folder asks you to trust it; `EVAL_FLAGS=--trust-plugin` answers that in CI.

## Trigger test

16 queries in `docs/trigger-queries.json`: 8 that should load the skill (a homelab, dotfiles, a repo for customers, a re-grade, a release pipeline, a sign-off, a README, a CLI's UX) and 8 near misses (a PR review, a prose edit, marking essays against a rubric, a slow query, writing tests, a GPA question, a dependency upgrade, a codebase audit). Each query ran 3 times per model through skill-creator's `run_eval.py`, with no other copy of the skill installed.

| | Opus | Sonnet |
| --- | --- | --- |
| Should load (8 queries, 24 runs) | 24 of 24 | 24 of 24 |
| Near misses (8 queries, 24 runs) | 0 of 24 | 0 of 24 |

Run it with one worker (`--num-workers 1`). With several, every worker drops its own copy of the skill into the same `.claude/commands/` folder, the model loads whichever copy it sees first, and the runner counts a sibling's copy as a miss. Run in parallel, the same description scored 4 of 24.
