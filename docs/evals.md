# Test results

Everything here was measured on 2026-12-25 on one Mac, by agents dispatched from the session that built the skill. That makes it a self-review: read the method and re-run it, don't take the numbers on trust.

## Test cases

Four cases in `skills/grade/evals/`, each with its own synthetic subject in `files/` and five to seven graded statements in `graders/`. Each was run by a fresh agent (Claude Sonnet), once with the skill and once without, in its own copy of the subject.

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

Re-run them: `make evals` (uses `claude plugin eval`; real, billed model runs).

## Trigger test

16 queries in `docs/trigger-queries.json`: 8 that should load the skill (a homelab, dotfiles, a repo for customers, a re-grade, a release pipeline, a sign-off, a README, a CLI's UX) and 8 near misses (a PR review, a prose edit, marking essays against a rubric, a slow query, writing tests, a GPA question, a dependency upgrade, a codebase audit). Each query ran 3 times with Claude Opus through skill-creator's `run_eval.py`.

| | Loaded the skill |
| --- | --- |
| Should load (8 queries, 24 runs) | 24 of 24 |
| Near misses (8 queries, 24 runs) | 0 of 24 |

Run it with one worker (`--num-workers 1`). With several, every worker drops its own copy of the skill into the same `.claude/commands/` folder, the model loads whichever copy it sees first, and the runner counts a sibling's copy as a miss. Run in parallel, the same description scored 4 of 24.
