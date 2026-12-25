---
name: grade
description: Grade anything the user built or set up (a project, repo, app, CLI, lab, platform, cluster, homelab, workstation, dotfiles, dev setup, CI or release pipeline, README or agent skill), F to A+, honestly and on evidence. Load it first, before looking at the subject, whenever the user asks for a grade, a rating, "is this any good", an honest opinion of the whole thing, what an A+ would take, a re-grade after fixes, or a sign-off or approval; also for a grade of one quality of a whole setup (UX, security, reliability, reproducibility). Writes an opinion (audiences, a grade per lens, testable A+ criteria), lifts the grade when asked, and signs off with a graded approval that cites its evidence. Not for reviewing one diff or PR, editing prose, or marking essays against a rubric.
---

# Grade

Grade a thing the user built or set up, honestly and on evidence, and show the way to A+. Three steps and a loop:

1. **The opinion** (`<agent>_opinion.md`): who it is for, a grade per lens, what works and what doesn't, and A+ criteria that someone else could check.
2. **The work**, only when the user asks for it: closing those criteria.
3. **The approval** (`<agent>_approval.md`): the grade earned, each criterion's result with its evidence, and what the approval does not cover.

Then iterate. Every round re-grades against the same criteria, and the grade moves only on fresh evidence. A+ is the ceiling.

Why it works this way: a reviewer asked for an opinion drifts into style, architecture or praise. The user wants to know whether the thing is any good **for the people who use it**, judged the way they would judge it, and exactly what would make it excellent. A grade is only worth something when the evidence behind it can be re-run.

## Modes

- **Quick** ("grade my setup", "what grade would you give", "is this any good"): the opinion only, with the grade and the A+ criteria. Nothing is changed.
- **Full** ("get it to an A+", "do whatever it takes", "fix them and sign off"): the opinion, the work, the approval, and iterate.
- **Re-grade** ("fixed, re-grade it", "what's left?"): the "Iterating" section.

When the request doesn't say, run quick, and offer the full run in one line at the end.

## Look, don't touch

The subject may be the user's Mac, a running lab, a cluster or a pipeline. Until the user asks for the work, only look and test. Read files, run read-only commands and the subject's own checks (`make verify`, `make status`, its test suite, its doctor). Don't change, restart, prune, upgrade or delete anything to make a grade go up. When a check would change state (a drill, a failover, a restart), name it as a criterion instead of running it, unless the user has asked for the work. Follow the subject's own rules (its CLAUDE.md, AGENTS.md or other agent instructions, its README, its make targets or scripts, its naming and secrets policy) the whole time.

**A stopped subject stays stopped** in quick mode. Run the checks that work without it, grade the rest from the newest evidence on the current version (a run earlier in the conversation, a recent log) and say how old it is. If there is none, that lens's grade says "not run" in its "why" line and the run becomes a criterion. Starting it is part of the work.

## 1. What is being graded, and for whom

**Name the subject and its kind.** Say in one line what you are grading and which kind it is. The kind picks the lenses (see below). If it spans two kinds, borrow only the lenses that matter from the second kind and say why (a workstation that hosts labs borrows reliability); grade both full sets only when both halves are real subjects of their own (an app with its own lab).

**Name the audiences.** Take them in the user's words, from the subject's agent instructions (CLAUDE.md, AGENTS.md or similar), memory or the conversation, and ask once if none of these says. There are usually one to three, for example "me, internal (a solutions engineer)" and "the customer, potentially external", or "me" and "a teammate who takes over". Grade each lens per audience where they differ. A report its maker reads at a glance can still confuse the customer it is handed to. The opinion names the audiences in its first paragraph, and an A+ criterion that serves only one of them says which.

**Look at it like a newcomer, then like its maintainer.** Read the README or setup notes, the getting-started path, and the state, lessons or changelog files. Run the safe checks it ships with. A verdict from running it beats one from reading it, so say which you did. When a lens's best evidence can't be had here (no browser for an axe scan or screenshots, no port to run the server on, no second machine), use the next best for the same questions and say which you used: read the markup for labels on inputs, names on icon-only buttons, alt text and `lang`; read the handlers for the status codes the docs promise. Read earlier opinions or reviews by other people or tools, and note where you agree or differ. When the docs and the reality disagree, trust the reality and say so.

## Lenses

`references/lenses.md` holds the lens set for each kind of subject, with what each lens judges and which evidence counts. Read the section for the kind you named. In short:

| Kind | Lenses |
| --- | --- |
| App or tool | functional, backend, frontend, UI, UX |
| Lab, platform or infrastructure | functional, reliability, security, operability, reproducibility, footprint |
| Workstation or dev setup | reproducibility, safety, speed, upkeep |
| Workflow or pipeline (CI, release, commit flow) | reliability, speed, safety, recoverability |
| Document, skill or prompt (a README, a runbook, an agent skill) | functional, accuracy, clarity, portability, plus triggering for a skill |
| Anything else | functional, plus the lenses the user names |

Rules for every kind:

- **A lens that doesn't apply is `n/a`, not a grade.** A CLI has no frontend. UX still applies to a CLI, because its output, flags and errors are its interface.
- **Each lens gets its own grade, criteria and evidence.** Don't let a strong lens lift a weak one.
- **The overall grade is capped by the lowest graded lens, one step above it at most.** The steps are F, D, C, B, B+, A, A+, so a C in safety caps the whole at B. It is not an average, because people meet the weakest part first. Inside the cap the overall is your judgment: several lenses at the lowest grade pull it down to that grade. Say in the Overall row which lens capped it.
- **Stay in the lens.** A finding that belongs to another lens goes in that lens's row.
- **Stay in the subject.** A problem you notice outside it (the host's clock, a full disk, another project's broken container) doesn't change a grade. Put it in one "Seen on the way" line after the verdict, with its fix, and tell the user.
- **A lens the user names gets graded,** even when it isn't in the kind's set.

## Grades

| Grade | Means |
| --- | --- |
| A+ | Every criterion met, with fresh evidence on the current state. The only gaps are named out-of-reach items. |
| A | Every criterion met, but some evidence is older than the last change, or one criterion is met with a stated limit. |
| B+ / B | Works and is honest for its maker. The proof rests mostly on the maker's own environment and reading. |
| C | Works on the happy path. A user would hit a wrong result, a dead end or a lost afternoon. |
| D / F | Misleads its user, loses data, leaks a secret, or doesn't run. |

The grade moves only on evidence from the current round. Never raise it for effort, for work written but not run, or because the user wants a higher grade. Lower it when a check that used to pass now fails. A security or data-loss problem caps the overall grade at C until it is fixed, whatever the other lenses say.

## 2. The opinion

```markdown
# <Agent>'s opinion on <subject>

<What it is, in one line.> Graded for <audience 1> and <audience 2>. First written <date> against <commit, version or the state checked>. Each revision updates the status, the grades and the "Where it stands" line; the opinion text from "The short version" on stays as written, so you can check me against it.

## Status
<date of this revision; one row per issue: # | Lens | Issue | State (open / fixed: how / decided by <user>: what) | Where>

## Grades
| Lens | <audience 1> | <audience 2> | Why, in one line |
| --- | --- | --- | --- |
| <lens> | <grade or n/a> | <grade or n/a> | ... |
| **Overall** | **<grade>** | **<grade>** | capped by <lens> |

## How it gets an A+
Where it stands: **<grade>**. <two or three sentences: why this grade, and what separates it from A+>

| # | Lens | A+ criterion | How I will know it holds |
| --- | --- | --- | --- |
| A1 | <lens> | **<the outcome, bold>** <why it matters to the audience> | <a check someone else could repeat: a command, a run on a named environment, an observable result> |

Out of reach: <what only the user, a customer or time can provide>. The A+ covers everything the subject can prove on its own.

## The short version
<three to five sentences, the verdict a colleague would quote>

## What works
<bullets: concrete, each with the thing that shows it>

## What doesn't work
<numbered, worst first: what the audience would hit, when, and what it costs them>

## Verdict
<one paragraph>

## Revisions
- <date>: <what changed in this document and why>
```

- **Brutally honest, never cruel.** Say plainly what is weak and why it matters to the audience. Praise only with the thing that earns it.
- **Every A+ criterion is testable by someone else.** "Better docs" is not a criterion. "A stranger gets from `git clone` to numbers with the README alone, timed" is. So is "a new Mac reaches a working setup in under an hour from the dotfiles repo".
- **Name what is out of reach** (a real customer, production data, a second user, time in the field). It doesn't block an A+, but the approval lists it.
- Keep it to a page or two. A long opinion hides its point.

## Where the files go

- **A subject with a repo:** its private notes folder. That is `article/` or `notes/` if git-ignored or excluded (check with `git check-ignore -q <path>`), else `docs/review/`, else ask once. Never commit these files unless the user asks.
- **A subject without a repo** (a workstation, a home network): a folder the user names, else `~/Documents/grades/<subject>/`.
- **Name the files after yourself.** `<agent>` is your own name in lowercase (`claude_opinion.md`, `codex_opinion.md`), so several graders can sit side by side on one subject. One lens asked for: `<agent>_opinion_<lens>.md` and `<agent>_approval_<lens>.md`. Otherwise one pair of files.
- If your files exist, revise them in place (see "Iterating"), whatever the case of the name (`Claude_approval.md` is the same file). Don't write a fresh one beside them, because the history is the point.
- **A re-grade continues the record it was asked to re-grade,** in place, even when another grader started it. Say in the Revisions entry who re-graded.
- Other graders' files are evidence to read, never to edit. For a new grade beside them, write your own pair.

## 3. The work (full mode)

Work the criteria in the order that unblocks the others, inside the subject's own rules. For each criterion:

- Make the smallest change that makes its check pass. In code, add a test that would fail without it.
- Run the check exactly as the criterion says, on the environment it names. Record the command, the date and the result (numbers and verbatim output lines).
- Prove that important new checks bite: break the thing on purpose, see the check fail, restore it. Note what was caught.
- A snag that isn't yours to fix (a vendor bug, a licence limit, a decision only the user can make, an action a permission check blocked) stays open in the status table with its reason. Don't paper over it.
- Leave things as you found them: stop what you started, close what you opened, revoke what you minted, delete copies of sensitive files.

Update the opinion's status table as each criterion closes.

## 4. The approval

```markdown
# <Agent>'s approval of <subject>

Written <date>, against <commit, version or state>. It follows `<agent>_opinion.md`. Graded for <audiences>. <If you made the changes yourself: "I made these changes myself, so this is a self-review: read the evidence column, not the verdict.">

## Grade
**<overall grade>** (was <previous> on <date>). <one paragraph: why this grade and not the next one up>

| Lens | <audience 1> | <audience 2> | Was |
| --- | --- | --- | --- |

## The criteria
| # | Criterion | Result | Evidence (<date>) |
| --- | --- | --- | --- |
| A1 | <short> | Met / Met, with limit / Not met | <the command or run, and what it printed> |

## What I ran
<each check with its result; what was broken on purpose and caught; what was started and stopped>

## What this approval does not cover
<out-of-reach items; anything checked only on the maker's environment; limits that stay>

## Revisions
- <date>: <grade change and why>
```

- **Evidence beats verdict.** Every "Met" cites something a reader could re-run. No evidence, no "Met".
- **Disclose a self-review** in the opening paragraph.
- **Never claim a check you didn't run.** List a skipped check as skipped, with the reason.
- **Keep secrets out.** Tokens, keys, licence strings, customer data and personal data never appear, not even as evidence. Name the file that holds them instead.

## Iterating

The user comes back with "fixed, re-grade it", "what's left?" or "get it to A+". Every round:

1. Re-read both documents, and see what changed since the approval (`git log`, the changelog, or ask).
2. Re-run the checks the criteria name, on the current state. Old evidence doesn't count for a changed thing.
3. Update the opinion in place. Only four parts change: the Status table (new findings become new rows; a fixed row's State says how), the Grades table, the "Where it stands" line, and a new Revisions entry. Everything from "The short version" to "Verdict" stays word for word, even when it is now wrong: that is the record you are checked against. What you would now say goes in the Revisions entry. Before you save, diff the old and new opinion and confirm that no other line changed; if one did, put it back.
4. Update the approval in place: the new grade with `(was X on <date>)`, fresh evidence, and a Revisions entry.
5. Below A+, end with the shortest list of what would lift it, one line each.

Stop at A+, overall and in every graded lens. When the only gaps left are out of reach, say so plainly: that is the A+, and the approval names what it doesn't cover.

## Report in chat

Keep it short:

- the overall grade and each lens grade, with the previous ones
- the criteria met and not met
- what you ran
- the file paths
- the one or two things that would lift the grade, and which of them only the user can do

`references/example-run.md` is a worked full run (B+ to A, by lens and audience). Read it the first time this skill is used in a session.
