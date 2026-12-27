# Lenses by kind of subject

Each lens: what it judges, then which evidence counts. Evidence that someone else could re-run always beats a reading.

## App or tool

| Lens | Judges | Evidence |
| --- | --- | --- |
| Functional | What it does for the person using it: right results, the job done, honest limits | The main task run end to end on a real environment |
| Backend | Correct results and contracts (API shapes, exit codes), error handling, data-loss protection, behaviour at the stated load, tests that bite | Test counts, broken-on-purpose results, real API calls, timings at a named load |
| Security and privacy | Untrusted input handled (injection, path traversal), who may read, change and delete, safe defaults (listening address, debug mode), secrets out of code, git and logs, known holes in dependencies; which personal data it keeps, why, for how long, who sees it, whether it can be deleted, and what leaves the machine | A harmless probe of each input and each permission on a local run, a secret scan of files and git history, the log lines after a request, the listening address, a dependency audit (it calls out, so ask first); without a run, the handlers and log calls read |
| Frontend | The browser code: it builds, its state and data fetching are right, loading/empty/error states exist, the markup is accessible, bundle size, the browsers it claims | Build output, end-to-end tests, an axe scan, Lighthouse; without a browser, the markup read for labels on every input, a name on every icon-only button, alt text and `lang` |
| UI | The visual layer: hierarchy, consistency with its design system, type, contrast, layout at desktop and phone width | Screenshots at 1440x900 and 390x844, contrast numbers, the design system's own checklist; without a browser, the CSS read at both widths and the colour pairs checked for contrast |
| UX | Whether the user reaches the goal: first run, steps to the first result, wording, errors that say how to fix them, dead ends | Timed task walkthroughs, a stranger test (fresh clone or first visit, docs only), the exact messages the user sees |

## Lab, platform or infrastructure

| Lens | Judges | Evidence |
| --- | --- | --- |
| Functional | It shows or does what it claims (the demo, the drill, the story) | Its own end-to-end check or rehearsal, run now |
| Reliability | It survives the failures it should, and comes back from them: a node down, a site down, a restart, a sleep/wake, an expired token | A failure made on purpose and the recovery timed; its doctor before and after |
| Security | Least privilege, no standing root, secrets only in their files, TLS verified, nothing secret in logs, state or git | Its boundary/capability checks, a secret scan, the token policies read back |
| Operability | One command up, one down, one status; a doctor that names the fix; logs you can find; nothing left behind (exited init containers, stray volumes) | `make up`/`down`/`status` run, the container list after, the doctor's output |
| Reproducibility | A clean rebuild from nothing gives the same result; versions pinned; no hand steps | A rebuild from scratch, timed, with its checks green |
| Footprint | Disk, memory, CPU and ports it takes; whether it coexists with the other labs | Sizes and limits measured, a ports check, the host's state with it running |

## Workstation or dev setup

| Lens | Judges | Evidence |
| --- | --- | --- |
| Reproducibility | How long a new machine takes to reach the same setup, and how much is written down (dotfiles, Brewfile, scripts) versus remembered | A dry run of the bootstrap, or the steps counted from the docs alone |
| Safety | Backups that restore, secrets kept out of shell history and repos, disk encryption, updates applied, enough free disk | A restore test, a secret scan of the dotfiles, the update and disk state |
| Speed | Shell start time, build and test times, the tools that slow the daily loop | Timings measured (`time zsh -i -c exit`, a build, a test run) |
| Upkeep | Version sprawl, duplicate tools, stale caches, things that break on update | Lists of installed versions and duplicates, cache sizes, the last breakage and its cause |

## Workflow or pipeline (CI, release, commit flow)

| Lens | Judges | Evidence |
| --- | --- | --- |
| Reliability | It passes when it should and fails when it should; no flaky steps | Recent runs, a failure injected on purpose, the flake rate |
| Speed | Time from push to a result, and from a result to production | Measured run times, the slowest step |
| Safety | Secrets handled, the wrong thing can't ship (scans, required checks, protected branches), private files stay out | The scans and gates read back, a test that the gate stops a bad change |
| Recoverability | A bad release can be rolled back, a broken main can be fixed fast, and you can see what shipped | A rollback done or rehearsed, the release log |

## Document, skill or prompt

A README, a runbook, an article, a system prompt, an agent skill. Judge it by what happens when its reader (a person or an agent) follows it, not by how it reads.

| Lens | Judges | Evidence |
| --- | --- | --- |
| Functional | Following it gets the reader to the result it promises | The steps followed as written by someone (or a fresh agent) who hasn't seen the subject; for a skill, test runs with and without it |
| Accuracy | Every claim, command, number and path matches the thing it describes, now | Each command run, each number traced to its source, each path checked to exist |
| Clarity | One reading, one meaning: no contradictions, no gaps a reader has to guess across, no padding | Two readers (or runs) reach the same action; the contradictions and guesses found, quoted |
| Portability | It works for its intended readers on their machines, not only its author's: no private names, paths or assumptions | A grep for the author's names, home paths and private references; a run on a different machine or account |
| Triggering (skills only) | It loads when it should and stays out when it shouldn't | A trigger test: should-fire queries and near misses, with the rate for each. Without one, read the description, which is all an agent sees when it decides: does it say what the skill does and when to load it, in the words a user would type, and what it is not for? A description that tells an agent nothing beyond the skill's name loads by luck; one that names the situations and the limits does not need a trigger test to be graded well. Say which it is, and grade it as read, not as untested |

## Anything else

Functional (does it do its job for its audience), plus the lenses the user names. When the user names none and the subject clearly has a quality that matters (a document's accuracy, a home network's security), propose up to three lenses in the opinion's first paragraph and grade them.
