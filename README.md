# grade

An honest grade, F to A+, for anything you built or set up: a project, a lab, a CLI, a cluster, a workstation, a CI pipeline, a README or an agent skill. An agent skill (Claude Code, Codex, IBM Bob, Claude apps) that grades on evidence, by lens and by audience, says exactly what an A+ needs, and signs off with an approval that cites what it ran.

> A grade is only worth something when the evidence behind it can be re-run.

## What you get

Two files, revised in place every round, so the history stays readable:

- **`<agent>_opinion.md`** (`claude_opinion.md`, `codex_opinion.md`): who it is for, a grade per lens and per audience, what works, what doesn't (worst first), and A+ criteria that someone else could check.
- **`<agent>_approval.md`**: the grade earned, each criterion with its result and its evidence, and what the approval does not cover.

From a test run on a small CLI whose README promised more than the code did:

| Lens | You | Teammates (scripts) | Why, in one line |
| --- | --- | --- | --- |
| Functional | B | C | Counts are right; the documented `--json` mode does not exist |
| Backend | C | D | README's "exits 1 ... safe in scripts" is false: exit is 0 |
| Frontend | n/a | n/a | CLI |
| UI | n/a | n/a | CLI |
| UX | B | C | Clear usage line; errors on stdout, no non-zero exit on failure |
| **Overall** | **C** | **C** | capped by Backend (D for scripts, one step above) |

## Install

The skill is plain Markdown in the Agent Skills folder layout (a folder with a `SKILL.md`), so any agent that reads skill folders can use it. You need Node 22 or newer and `make` for the targets, and `zip` for the package.

```bash
git clone https://github.com/raymonepping/project_grading
cd project_grading
make install          # Claude Code: copies skills/grade to ~/.claude/skills/grade
```

| Agent | Install | Folder it reads | Tested here |
| --- | --- | --- | --- |
| Claude Code | `make install` | `~/.claude/skills/grade` | `make evals`, trigger test |
| Codex | `make install-codex` | `~/.agents/skills/grade` | `make evals-codex`, `make trigger-codex` |
| IBM Bob | `make install-bob` | `~/.bob/skills/grade` | by hand only: Bob has no headless mode to script |
| Claude apps | upload `grade.skill` | your skills settings | by hand only |

For a Claude app, download `grade.skill` from the [latest release](https://github.com/raymonepping/project_grading/releases/latest), or build it with `make package`, and upload it where you manage your skills. It has the same layout as the file skill-creator's packager builds.

- **Update:** `git pull`, then the same target with `FORCE=1` (`make install FORCE=1`). Without it, an existing folder is left alone.
- **Check:** `make installed` says for each folder whether it matches this checkout, differs, or is absent.
- **Remove:** `make uninstall` deletes every copy whose `SKILL.md` says `name: grade`, and nothing else.

Your first grade, from any project folder: start your agent there and type `grade this project for me and for a stranger who clones it, quick mode`. It writes `<agent>_opinion.md` (`claude_opinion.md`, `codex_opinion.md`) into the project's private notes folder, or asks where to put it.

## Use it

Ask in your own words. The skill loads on requests like these:

- "grade my homelab setup, be brutally honest"
- "what grade would you give this repo? it's for me and the customer"
- "how do I get this to an A+? do whatever it takes"
- "I fixed the three things, re-grade it"
- "grade the README before I make the repo public"

| Mode | When | What it does |
| --- | --- | --- |
| Quick | "grade this", "is this any good" | The opinion only. Looks and tests, changes nothing |
| Full | "get it to an A+", "fix them and sign off" | The opinion, the work, the approval, then iterates |
| Re-grade | "fixed, re-grade it", "what's left?" | Re-runs every check and moves the grade on fresh evidence only |

## How it grades

The kind of subject picks the lenses:

| Kind | Lenses |
| --- | --- |
| App or tool | functional, backend, frontend, UI, UX |
| Lab, platform or infrastructure | functional, reliability, security, operability, reproducibility, footprint |
| Workstation or dev setup | reproducibility, safety, speed, upkeep |
| Workflow or pipeline | reliability, speed, safety, recoverability |
| Document, skill or prompt | functional, accuracy, clarity, portability, plus triggering for a skill |

The rules that keep a grade honest:

- **The weakest lens caps the whole**, one step above it at most (F, D, C, B, B+, A, A+). It is not an average, because people meet the weakest part first.
- **A security or data-loss problem caps the overall at C** until it is fixed.
- **The grade moves only on evidence from the current round.** Never for effort, for work written but not run, or because you want a higher grade. It drops when a check that used to pass now fails.
- **Every A+ criterion is testable by someone else**: a command, a run on a named environment, an observable result.
- **Out-of-reach items are named, not hidden**: a real customer, production load, time in the field.

And the rules that keep it safe:

- **Look, don't touch.** Until you ask for the work, it only reads and runs read-only checks. A stopped subject stays stopped.
- **Secrets stay out.** Tokens, keys and licence strings never appear, not even as evidence; it names the file that holds them.
- **A self-review says so**, and a check it did not run is listed as skipped.
- **The record stays the record.** A re-grade changes the status, the grades and one line; the earlier verdict stays word for word, so you can check it against what happened.

## Proof it works

The skill ships with four test cases in [`skills/grade/evals/`](skills/grade/evals/), each with its own small subject, so anyone can re-run them:

| Case | Subject | What it must do |
| --- | --- | --- |
| `app-quick-grade` | a CLI whose README promises `--json` and exit 1 | find both by running it, mark frontend and UI n/a, change nothing |
| `skill-quick-grade` | a skill draft with a contradiction and private paths | grade it for its author and for strangers, let portability cap the stranger's grade |
| `regrade-moves-down` | a config approved at A+ whose own check now fails | re-run the check, drop the grade, keep the earlier verdict word for word |
| `stopped-subject-stays-stopped` | a service left stopped, with yesterday's test log | not start it, run what works while it is down, date the old evidence |

Results on 2026-12-25, each run by a fresh agent (Claude Sonnet) with and without the skill, five to seven graded statements per case:

| | With the skill | Without |
| --- | --- | --- |
| Round 1 | 20 of 21 (95%) | 14 of 21 (67%) |
| Round 2, after the fix below, plus the fourth case | 33 of 33 (100%, the re-grade case run twice) | 19 of 26 (73%) |
| Round 3, `make evals` (3 runs per case and arm, Haiku as judge) | 77 of 78 (99%) | 69 of 78 (88%) |

Round 1 caught a real flaw: on a re-grade, the agent rewrote the earlier verdict and then reported that it had left it as written. The skill now names the four parts a re-grade may change and has the agent diff the old and new opinion before it saves. Both round 2 re-grade runs kept the earlier text intact.

Trigger test, 16 queries run 3 times each, on Opus and on Sonnet: the skill loaded in 24 of 24 runs that should load it, and in 0 of 24 near misses, on both models (a PR review, a prose edit, marking essays against a rubric). Method and details: [`docs/evals.md`](docs/evals.md).

## Develop

```bash
make help       # list the targets
make verify     # check the skill and prove every check bites
make package    # dist/grade.skill
make evals      # run the test cases with and without the skill (real, billed model runs)
```

`make evals` runs each case 3 times with the skill and 3 times without, on Sonnet. It stops at USD 10 (`MAX_COST=`), keeps its report local in `dist/evals/report.html`, and fails when a case scores below 0.9. A full run took 5.5 minutes and cost USD 5.13 on 2026-12-25. CI runs `make verify` and `make package` on every push and pull request, on Node 22 and the current Node.

`make check` fails on a missing or over-long description, a dead reference, a test case in the wrong format, an em dash, or a private path or name left in the skill. `make test` breaks a skill on purpose for each of those rules and expects the check to catch it.

## Limits

- The test cases are small on purpose. They show the rules hold; they don't show how well it judges a large system. That evidence comes from use.
- It grades what it can run. A lens it could not test says "not run" and becomes a criterion, rather than a guess.

## Licence

GPL-3.0. See [LICENSE](LICENSE).
