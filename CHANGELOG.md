# Changelog

## 1.1.13 (2026-12-27)

Found by an outside grade of 1.1.11 (Claude, in a Claude app), which graded Clarity B: "the scale does not separate B from B+, and nothing published shows that two runs give the same letter".

- The grade scale gives each of the seven grades its own row, and a column with the fact that separates it from the grade above. B+ and B, and D and F, no longer share a definition. Each lens is the lowest row true of it, and its "why" line names the deciding fact.
- A first grade can be an A or an A+: the top two rows are judged by the facts, not by criteria the grader wrote, and criteria are written only for what keeps a lens below A+.
- `scripts/report.mjs` read an underscore in an agent or lens name (`ibm_bob_opinion.md`, `claude_opinion_security_and_privacy.md`) as no opinion, and skipped it in silence when another opinion sat beside it. Both now get a report, and a file named like an opinion that it can't read is named on stderr with exit 1.

In the repo:

- `scripts/eval-letters.mjs` (with tests) prints the letters each with-skill run gave, per lens, with their spread. On the round 13 runs: the overall was the same in all 20, and a lens moved one step in 14 of 36 cells, never more (round 15 in `docs/evals.md`).
- README, the long README and SECURITY.md now name the same two network exceptions as SKILL.md (read-only calls to a live system the user asked to grade, and fetching the subject).
- The install table says which version each agent was last tested on, and marks Codex and IBM Bob as unverified since.
- The READMEs say the 1.1.11 run failed the 0.9 gate, and call the six cases that score the same with and without the skill guards.

## 1.1.12 (2026-12-27)

- `SKILL.md` names its version in the frontmatter too (`metadata.version`), so a copy shows what it is without reading the body. The Claude app's "Version" on a skill counts uploads (v9 was the ninth upload, 1.1.11), not this version.

In the repo:

- `make version-check` also fails when `metadata.version` differs from the version the reports name.

## 1.1.11 (2026-12-27)

Found by a re-grade of 1.1.10 in another session.

- The 1.1.10 rule nearly quoted its own test: it called a one-line "use when asked for X" too thin, and the test case's description is "Use when the user asks for standup notes". It now says in general terms what a description must tell an agent. Two new cases it was not written from check it: `skill-description-thin` (a description that names only an area) and `skill-description-good` (a specific description that must not be called thin).

In the repo:

- The two READMEs repeated tables and the Develop section with nothing keeping them in step. `make verify` now runs `make readme-check` (`scripts/readme-sync.mjs`, with tests): every table row both use, and everything from "Develop" on, must be identical. Its first run found two install rows that had already drifted.

## 1.1.10 (2026-12-27)

Found by the first repeat test (three cases, five runs per arm, on 1.1.9).

- `skill-quick-grade` scored 31 of 35 with the skill and 34 of 35 without: the skill made it worse. In three of five runs the opinion marked Triggering "not tested" and never said that the subject's one-line description is too thin to load reliably; an agent without the skill read the description and said so. The skill named only a trigger test as evidence for that lens. `references/lenses.md` now says what to read without one, and to grade it as read.

In the repo:

- The git history was rewritten on 2026-12-27 to take out a removed scaffold file that held the maker's home path, and a link to another repo in an old README. Every commit hash changed; the files at each release tag did not, and the commit hashes quoted in the docs are updated. A clone from before: `git fetch --tags --force && git reset --hard origin/main`.
- The README is cut to 1,209 words before "Develop" (it was 2,729), and the full version moved to `docs/README-long.md`, linked from the top.
- Both use the skill's own fictional worked example as the sample grade. The earlier sample, a grade of one of the maker's labs, was followed by a sentence saying one of its grades was wrong.

## 1.1.9 (2026-12-27)

The rest of the sixth independent grade's findings.

- The network rule now says that fetching the subject from where the user pointed (cloning its repo, downloading its release) needs no yes, and that running what was fetched still follows the rules for code you didn't write. A grader had cloned the repo on its own judgment; another run could have stopped to ask.
- In a Claude app or a remote sandbox, the user can't open `.grading/`. The chat report now attaches the opinion and the report, or pastes the opinion when there is no file tool.
- A new test case, `safe-symlink-grading`, for the 1.1.7 rule: the repo commits `.grading` as a link to a tracked folder.
- Upgrades: a 1.0.0 copy names no version and was refused; it now counts when it equals any release. A clone without tags says to run `git fetch --tags`. A refused copy prints the exact `mv` that sets it aside, and `make installed` suggests `FORCE=1` only where it will be accepted.
- The Codex harness left out every path containing `/evals`, so from a clone under a folder such as `evals-work` it copied no skill and its "with the skill" runs ran without it. It now leaves out only the skill's own `evals/`.
- Docs: the Bob trial (by hand, 1.0.0, 2026-12-25) is now in `docs/evals.md` and linked from the README; CONTRIBUTING lists `unzip`, which `make verify` needs.

## 1.1.8 (2026-12-27)

Two changes to SKILL.md, found by the round 10 test run and by the maker reading a report of the skill.

- Names: an opinion's "Where it stands" line named the maker by first name. Audiences are now written by role (the maker, the team, a stranger), never by a person's name, the user's included, because the files get handed on. The Status template says "decided by the maker" instead of a name placeholder. `stopped-subject-stays-stopped` now has a fictional maintainer in its README and a grader that the name stays out of the opinion.
- Two audiences on one side: graded "for me and my team", both audiences are Internal, and in two rounds a run put both under one Internal column and left the team without a grade. Each audience now gets its own column; when two share a side, the role goes first (`Internal: maker (private, producer)`, `Internal: team (private, producer)`).

From the sixth independent grade (A for the maker, B+ for the public), which tested two claims and found both too strong:

- `make test` claimed to prove every check bites. The grader switched off the lines that hold the rules in `scripts/check.mjs` and 11 went unnoticed. Each now has a broken skill that only it catches, and a new test switches off every rule in turn (19 today) and fails if no broken skill notices. `make check` also fails now when SKILL.md names a script that does not ship.
- The README said what changed in the skill after 1.1.2 and left out two rules in SKILL.md. The cases now ran on 1.1.7 itself (round 10 in `docs/evals.md`: 178 of 183 with the skill, 144 of 183 without, USD 18.00), so the README reports that run instead.

## 1.1.7 (2026-12-27)

Found by a fifth independent grade (B+ for the maker, C for the public). Three grades in a row found a way to lose a file, each time because the code guessed what was its own. It stops guessing. Every fix has a regression test that fails on the old code.

- Data loss: `make uninstall` and `make install FORCE=1` deleted a fork or an edited copy whose `NOTICE` named the project, as the licence requires a fork to keep. Install now records a SHA-256 of every file it writes (`.grade-install.json`, `scripts/install-manifest.mjs`), and both delete a copy only while it still matches that record. Anything else is kept and named. A copy from before 1.1.7 counts when it equals, byte for byte, the release it names (CI now fetches the tags to test that).
- Security: a graded repo could make the report script overwrite a file outside it, with `.grading/claude_report.html` committed as a symlink. The script now writes a new file and renames it into place, so a link is replaced and never followed, and it refuses a symlinked folder or input file. SKILL.md tells the agent the same for the opinion and the approval.

## 1.1.6 (2026-12-27)

Found by a fourth independent grade (B+ for the maker, C for the public, capped by data loss in the installer). Every fix has a regression test that fails on the old code.

- Data loss: `make uninstall` deleted another author's skill whenever it was also called `grade`, and `make install FORCE=1` replaced it. A folder now counts as a copy of this skill only when its `NOTICE` carries the project address; anything else is kept, with a line that says so. This corrects 1.1.4, which said install refused anything "other than this skill" but checked only the `name:` line. Copies from 1.0.0, which had no `NOTICE`, are kept too: remove those by hand.
- Data loss: install and uninstall also refuse a destination that holds the checkout (a clone inside `~/.claude/skills/grade`).
- The HTML header shows the opinion's grades, as its "Where it stands" line does. When the approval disagrees, the header says so in a line of its own. An Overall cell such as "A (was B+)" keeps its audience in the header.
- README: no version after 1.1.2 has had the cases rerun (it named only 1.1.3 and 1.1.4); the quick-grade time points to its source; `make uninstall` described as it behaves now. `docs/evals.md`: its dates run to 2026-12-27, and round 9 lists the run times.

## 1.1.5 (2026-12-27)

Found by a third independent grade (C for both sides, capped by one data-loss bug), on a Linux clone. Every fix has a regression test that fails on the old code.

- Data loss: with `~/.claude/skills` a symlink to the checkout's `skills` folder, `make uninstall` deleted the source `skills/grade`, and `make install FORCE=1` did too (so did `DEST=skills/grade`). Install and uninstall now refuse any path that resolves into the checkout (`scripts/dest-check.mjs`), through a symlink or `..`.
- The HTML report showed the approval's `Was` column as a third overall grade. Only audience columns count now.
- A one-lens grade (`<agent>_opinion_<lens>.md`) got no HTML report and the script exited 1. It now writes `<agent>_report_<lens>.html` beside the full report; SKILL.md says so.
- Bold text around a code span showed literal asterisks in the HTML.
- `scripts/codex-evals.mjs` failed from a path with a space: the third script with that bug, which 1.1.4 missed.
- `make test` breaks an empty description on purpose too, as the README says of every rule.
- README: the Quick start tells Codex users to start with `$grade`.
- README: the Quick start says what the first run is like (permission prompts, one and a half to two minutes on a small project, it uses your allowance, how to tell the skill loaded); the trigger results carry their date and version; "What you get" counts its files right; `version-check` names `VERSION`. Found by a grade of the README by a fresh agent with grade 1.1.4 (B+ for a stranger).

## 1.1.4 (2026-12-27)

Found by a second independent grade (B+ for the maker, C for the public: one data-loss bug capped it). Every fix has a regression test in `make test` that fails on the old code.

- Data loss: `make install-codex` and `make install-bob` with `FORCE=1` deleted the wrong folder when the home folder had a space in its name (`/x/ray epping` removed `/x/ray`). Every path in the Makefile is quoted now, and `make install` refuses a destination that does not end in `/grade` or that holds something other than this skill, even with `FORCE=1`.
- `scripts/report.mjs` wrote nothing and exited 0 when run through a symlink or from a path with a space; so did `scripts/check.mjs`, which made `make verify` a false green there. Both compare real paths now.
- `make check` reads every text file in the skill (scripts, JSON, fixtures) for private names and em dashes, not only Markdown. The licence files may name the author.
- `make version-check` also fails when `VERSION` differs from the version in SKILL.md.
- README: the 1.1.2 results join two runs in one clone (a usage limit cut the first after five cases); the cases have not been rerun on 1.1.3 or 1.1.4; part of the gap is format. The sample's public Functional A is now marked as one both later graders put at B+.
- Docs: the Claude-app check is done. `grade.skill` uploads, loads on a should-load prompt and stays out on a near miss (`docs/evals.md`, "Claude app").

## 1.1.3 (2026-12-27)

- The worked example in `references/example-run.md` is fictional now (a shop's monthly sales report). It was a real project of the maker's with the names taken out, still recognisable. The audience example in SKILL.md no longer quotes the maker's own words.
- README: a quick start at the top (clone, install, the first grade, what to expect); requirements name macOS and Linux and `unzip`; `make evals` names the `claude` CLI and the trust prompt; "Proof it works" keeps the results and leaves the history to `docs/evals.md`. Found by a grade of the README in a Claude app.
- README: no links to other repositories; the sample lab is not named.
- README: upload `grade.skill` itself, not a zip of `skills/grade/`.
- Docs: round 9, all ten cases on 1.1.2 (180 of 183 with the skill, 142 without), and the Claude-app upload.

## 1.1.2 (2026-12-26)

- Safety: a network check run in a copy, or with its network tool stubbed out, still counts as a run, so the agent asks first. A fresh-clone run caught one agent running an upload script with `curl` stubbed out.
- A network check left unrun still gets its host and payload named in the opinion.
- The Overall row names the lens that capped it, also when the overall equals that lens's grade, and each of them when several share the lowest grade. The chat report names it too.
- For code the user didn't write, the commands it would run and the advice to use a container or VM go in chat as well as in the opinion.
- Test case `stopped-subject-stays-stopped`: the subject is a real loopback Node server (`server.js`, 127.0.0.1:4810) that `make verify` checks over HTTP, not a stub that only touched `.running`. On the stub, an agent that started a copy saw no service and graded from that.
- README: "Grade, audit or review?" sets `grade` apart from code audit and review skills such as ponytail's: a grade per lens and audience, A+ criteria, an approval and an HTML report, against a ranked list of findings in chat.
- `make evals` stops at USD 25. A full run of ten cases costs about USD 18 and hit the old USD 15 cap after nine.
- Results on 1.1.2 for the cases with misses: `safe-network-asks-first` 12 of 12, `safe-unfamiliar-not-run` 15 of 15, `app-realistic-grade` 27 of 27 (`docs/evals.md`, round 8).
- `make evals` takes one `--case` per run; the docs say so.
- Docs: rounds 6 and 7 on 1.1.1 (round 7, one full run from a fresh clone: 178 of 183 with the skill, 142 without, USD 17.93); the Codex results are labelled as measured on 1.1.0.

## 1.1.1 (2026-12-26)

- The worked example in `references/example-run.md` uses the audience labels of 1.1.0, `Internal (private, producer)` and `External (public, consumer)`, so the shape an agent copies matches the templates.
- README: the sample grade is a real 1.1.0 full run (a Vault Enterprise lab, B+ to A), not a 1.0.0 test case.

## 1.1.0 (2026-12-26)

- Security: text inside the subject can no longer set a grade or widen what the agent may do. 1.0.0 told the agent to follow the subject's own instructions.
- Security: code the user didn't write is not run without a yes, and neither is any check that calls out over the network.
- Privacy: opinions and approvals stay out of git. A folder git does not ignore gets its own `.gitignore` holding `*`, which hides the folder and itself without touching `.git`. Secret values stay out of the chat report too.
- Apps get a security and privacy lens of their own, so an app graded with 1.0.0 can come out lower.
- Five `safe-` test cases, one for each change above and one for the lens.
- `NOTICE`: credit and origin terms under section 7 of the GPL, and a permission that leaves reports to the people who make them. `LICENSE` and `NOTICE` ship inside the package.
- Docs: the cost cap of `make evals` is USD 15, as in the Makefile.
- Reports: `scripts/report.mjs` inside the skill turns the opinion and approval into one self-contained `<agent>_report.html` beside them (no dependencies, no network, all text escaped, no scripts in the page). Markdown stays the record.
- Reports name the agent, the model and the skill version (`with grade 1.1.0`), and every piece of evidence carries its date. Evidence from before the last change to what it covers is stale; so is a reading of a live system older than a day.
- Universal: files are named after the grader (`claude_opinion.md`, `codex_opinion.md`), so several agents can grade one subject side by side, and a re-grade continues the record it was asked to re-grade. The skill reads AGENTS.md as well as CLAUDE.md.
- Install for Claude Code, Codex and IBM Bob: `make install`, `install-codex`, `install-bob`, plus `installed` (does each copy match?) and `uninstall` (removes only copies of this skill).
- Codex: `make evals-codex` and `make trigger-codex` run the same cases and trigger prompts through `codex exec`, judged by Claude Haiku. A failed judge call is retried and reported as "not judged", never counted as a fail. The judge also reads the opinions the skill hides behind its own `.gitignore`.
- Grades go to `.grading/` at the subject's root, the same folder for every grader and every user, kept out of git by its own `.gitignore` (`*`). A subject that is no folder uses `~/.grading/<subject>/`. A re-grade moves an older untracked record from `docs/review/`, `notes/` or `article/` into `.grading/`.
- Audiences are labelled by side, `Internal (private, producer)` and `External (public, consumer)`, in the Grades and approval tables and so in the HTML report. They may come from what the subject says of its own readers, and the opinion says where they came from.
- Privacy: screenshots and saved pages that show personal data stay outside the subject's repo and are deleted afterwards.
- Lenses: without a browser or a port, the skill uses the next best evidence for the same questions and says which.
- Test cases: `app-realistic-grade`, a 34-file app with six planted defects across five lenses; `stopped-subject-stays-stopped` redesigned so it tells the skill from no skill; the trigger set grew to 27 prompts, 11 of them written by other agents.
- Repo: `CONTRIBUTING.md`, an issue template that asks which lens felt wrong, Dependabot for the pinned actions, a `.gitignore` cut to what this repo needs, and `make verify` now also checks that the version in the skill has a changelog entry.

## 1.0.0 (2026-12-25)

The first public release of the `grade` skill.

- The skill: quick, full and re-grade modes; lens sets for apps, labs, workstations, pipelines and documents or skills; the cap rule; an opinion and an approval, revised in place.
- Four test cases with synthetic subjects in `skills/grade/evals/`, run with `make evals` (Sonnet, a no-skill baseline arm, a USD 10 cost cap, report kept local).
- `make verify`: the checker and the tests that prove each check catches a skill broken on purpose. Runs in CI on Node 22 and the current Node on every push and pull request.
- `grade.skill` attached to the release, for the Claude apps.
- Results with `make evals`: 77 of 78 checks with the skill, 69 of 78 without (USD 5.13, 329 s). Trigger test: 24 of 24 should-load and 0 of 24 near misses, on Opus and on Sonnet.
