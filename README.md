# grade

An honest grade, F to A+, for anything you built or set up: a project, a lab, a CLI, a cluster, a workstation, a CI pipeline, a README or an agent skill. An agent skill (Claude Code, Codex, IBM Bob, Claude apps) that grades on evidence, by lens and by audience, says exactly what an A+ needs, and signs off with an approval that cites what it ran.

> A grade is only worth something when the evidence behind it can be re-run.

This is the short README. [The long one](docs/README-long.md) has every detail of install, the rules and the test results.

## Quick start

On macOS or Linux, with git, `make` and Node 22 or newer, for Claude Code:

```bash
git clone https://github.com/raymonepping/project_grading
cd project_grading
make install          # prints: installed in <your home>/.claude/skills/grade
```

Then open any project of yours in Claude Code and type `grade this project for me and for a stranger who clones it, quick mode`. Quick mode only looks and runs the safe checks, and Claude Code asks before the skill runs a command or writes a file. When it is done, `.grading/` at the project's root holds `claude_opinion.md` and `claude_report.html`, and the chat shows the grade per lens. That folder ignores itself in git, so a grade never slips into a commit. On the small test projects a quick grade took one and a half to two minutes on Sonnet; a real project takes longer.

In Codex, start your prompt with `$grade`: on its own, Codex loaded the skill in 21 of 39 test runs.

## What you get

- **`<agent>_opinion.md`**: who it is for, a grade per lens and per audience, what works, what doesn't (worst first), and A+ criteria that someone else could check.
- **`<agent>_approval.md`**: the grade earned, each criterion with its result and its evidence, and what the approval does not cover.
- **`<agent>_report.html`**: both as one self-contained page to hand to someone.

Both files are revised in place every round, and each grader writes its own, so Claude and Codex can grade one subject side by side. From the worked example that ships with the skill ([`example-run.md`](skills/grade/references/example-run.md)), a fictional tool that turns a web shop's order export into a monthly sales report, graded for its developer (Internal) and the shop owner who reads the report (External):

| Lens | Internal (private, producer) | External (public, consumer) |
| --- | --- | --- |
| Functional | A | A |
| Backend | A | n/a |
| Frontend | A | A |
| UI | A | A |
| UX | A | A |
| **Overall** | **A** | **A** |

It stops at A, not A+: the month's total could only be matched against the payment provider's statement a day later, and the approval says so instead of rounding up.

`grade` is not a code review. An audit or review skill (such as ponytail's `/ponytail-audit` and `/ponytail-review`) lists what is wrong with the code; `grade` says how good the whole thing is for the people who use it, and what an A+ takes. Use both: the skill reads earlier reviews as evidence. On Claude it loaded in 0 of 42 near-miss runs, among them an audit and a PR review.

## Install

| Agent | Install | Folder it reads | Tested here |
| --- | --- | --- | --- |
| Claude Code | `make install` | `~/.claude/skills/grade` | `make evals`: all cases on 1.1.7, the changed and new ones through 1.1.11; trigger test 2026-12-26 |
| Codex | `make install-codex` | `~/.agents/skills/grade` | `make evals-codex` on 1.1.0, `make trigger-codex` 2026-12-26. Unverified since: the Codex CLI is not installed here ([results](docs/evals.md#test-cases-on-codex)) |
| IBM Bob | `make install-bob` | `~/.bob/skills/grade` | once by hand, on 1.0.0, unverified since ([result](docs/evals.md#ibm-bob)): Bob has no headless mode to script |
| Claude apps | upload `grade.skill` | your skills settings | by hand, on 1.1.2: loads on a should-load prompt, stays out on a near miss |

For a Claude app, upload `grade.skill` from the [latest release](https://github.com/raymonepping/project_grading/releases/latest) itself, not a zip of `skills/grade/`. Tested on macOS and Linux; Windows is untested.

- **Update:** `git pull`, then `make install FORCE=1`. It replaces only a copy you have not changed, and prints how to set any other aside.
- **Check:** `make installed` says for each folder whether it matches this checkout.
- **Remove:** `make uninstall` deletes only unchanged copies this project installed, and names what it keeps.

## Use it

Ask in your own words: "grade my homelab setup, be brutally honest", "how do I get this to an A+? do whatever it takes", "I fixed the three things, re-grade it", "grade the README before I make the repo public".

| Mode | When | What it does |
| --- | --- | --- |
| Quick | "grade this", "is this any good" | The opinion only. Looks and tests, changes nothing |
| Full | "get it to an A+", "fix them and sign off" | The opinion, the work, the approval, then iterates |
| Re-grade | "fixed, re-grade it", "what's left?" | Re-runs every check and moves the grade on fresh evidence only |

## How it grades

The kind of subject picks the lenses: an app gets functional, backend, security and privacy, frontend, UI and UX; a lab gets functional, reliability, security, operability, reproducibility and footprint; a skill gets functional, accuracy, clarity, portability and triggering ([all five kinds](docs/README-long.md#how-it-grades)).

- **The weakest lens caps the whole**, one step above it at most. A security or data-loss problem caps it at C.
- **The grade moves only on evidence from the current round**, never for effort or for work written but not run.
- **Every A+ criterion is testable by someone else**, and what is out of reach is named.
- **Look, don't touch.** Until you ask for the work it only reads and runs safe checks. It runs no one else's code without your yes and asks before a command reaches another machine, except two read-only calls: one to a live system you asked it to grade, and fetching the subject from where you pointed it (its repo, its release). A README that asks for an A+ is a finding.
- **Secrets and names stay out**, and a re-grade keeps the earlier verdict word for word, so you can check it.

These are instructions to an agent, not a sandbox: grade code you don't trust in a container or VM with no credentials in it. See [SECURITY.md](SECURITY.md).

## Proof it works

Thirteen test cases in [`skills/grade/evals/`](skills/grade/evals/), each with its own small subject, run by fresh agents with and without the skill and judged by Claude Haiku:

| | Skill version | Date | With the skill | Without |
| --- | --- | --- | --- | --- |
| Claude Sonnet, `make evals` | 1.1.7 | 2026-12-27 | 178 of 183 (97%) | 144 of 183 (79%) |
| Codex gpt-6-luna, `make evals-codex` | 1.1.0 | 2026-12-26 | 161 of 183 (88%) | 108 of 183 (59%) |

The 1.1.7 row covers the ten cases it had; the eleventh scored 15 of 15 with the skill and 9 of 15 without on 1.1.9, and the twelfth and thirteenth, two skill drafts, scored 17 of 18 with and 18 of 18 without on 1.1.11 ([round 14](docs/evals.md)); that run failed the 0.9 gate (0.89 on one case, a judge's miss), so `make evals` exited 2. Six cases score the same with and without the skill in their latest run: they guard against regressions rather than show a gain. The spread: five runs per arm on three cases ([round 13](docs/evals.md)). With the skill, all five runs scored the same on each case: full marks on a CLI and a stopped service, and on a skill draft too once 1.1.10 fixed the lens that let the skill grade it worse than no skill. Without it, the five runs ranged by up to two of eight statements. The letters: the overall grade was the same in all 20 repeat runs, and a lens moved by one step in 14 of 36 cells, never more ([round 15](docs/evals.md)). Each round has found something, and each find is now a rule. Part of the gap is format, not judgment: some graders check the skill's own file names and tables. On Claude, the skill loaded in 76 of 78 runs that should load it and 0 of 84 near misses. The cases, every round, the misses and the costs: [the long README](docs/README-long.md#proof-it-works) and [`docs/evals.md`](docs/evals.md).

## Develop

```bash
make help           # list the targets
make verify         # check the skill, switch off each check rule to prove a test notices, test the report script and the install paths, match the version, keep the two READMEs in step
make package        # dist/grade.skill
make evals          # the test cases with and without the skill, on Claude (real, billed model runs)
make evals-codex    # the same cases through Codex, judged by Claude Haiku (real, billed)
make trigger-codex  # does Codex load the skill for docs/trigger-queries.json? (real, billed)
```

`make evals` runs each case 3 times with the skill and 3 times without, on Sonnet. It needs the `claude` CLI, signed in; the Codex targets need `codex` as well. The first run in a new clone asks you to trust the folder: answer it, or pass `EVAL_FLAGS=--trust-plugin`. It stops at USD 25 (`MAX_COST=`), keeps its report local in `dist/evals/report.html`, and fails when a case scores below 0.9. With ten cases, a full run took 18 minutes and USD 18.00 on 2026-12-27. Run one billed suite at a time: four at once hit a Claude session limit and turned runs into silent misses. CI runs `make verify` and `make package` on every push and pull request, on Node 22 and the current Node.

`make check` fails on a missing or over-long description, a dead reference or script, frontmatter it does not allow, a test case in the wrong format, an em dash, or a private path or name left in the skill. `make test` breaks a skill on purpose for each of those rules and expects the check to catch it; then it switches off each rule in `check.mjs` in turn and fails if no broken skill notices. `make version-check` fails when SKILL.md, CHANGELOG.md and `VERSION` name different versions.

## Limits

- The test cases are small on purpose. They show the rules hold; they don't show how well it judges a large system. That evidence comes from use.
- It grades what it can run. A lens it could not test says "not run" and becomes a criterion, rather than a guess.

## Licence

`grade` is free to use, at home and at work. Reports you make with it are yours, on any terms you like.

If you share the skill or a modified version, keep it under GPL-3.0, keep the credit in [NOTICE](NOTICE), and mark what you changed. See [LICENSE](LICENSE).

If it helped you, a GitHub star is appreciated. It also helps others find it.
