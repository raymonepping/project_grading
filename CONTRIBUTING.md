# Contributing

You need Node 22 or newer, `zip`, `unzip` and `make`. The evals also need Claude Code (`claude`), and the Codex evals need Codex (`codex`).

## Before and after every change

```sh
make verify
```

It checks the skill (frontmatter, references, test cases, writing rules, no private names), runs the checker's own tests, and proves the package equals the source. CI runs the same on every push and pull request.

## Change the skill

The skill is `skills/grade/SKILL.md` plus `skills/grade/references/`. Keep it short: every line is read by the agent on every grade. Write plain, imperative sentences, and no em dashes (`make check` fails on one).

A change in behaviour needs a test case that would fail without it. Run the evals before you open the pull request and paste the summary line into it.

## Add a test case

A test case is a folder under `skills/grade/evals/<case-name>/`, in the layout `claude plugin eval` reads:

```text
skills/grade/evals/<case-name>/
  case.yaml        schema_version: "1.1", name: <case-name>, expected_outcome: <what a good result looks like>
  prompt.md        a settings block (tags, max_turns, timeout_seconds, allowed_tools), then the user's prompt
  place-files.sh   copies files/ into the run's folder (and git init when the case needs a diff)
  files/           the subject to grade: synthetic, self-contained, no path outside the case
  graders/NN-<what>.md   one statement per file, after a header: type: llm, focus: trace, weight: 1
```

Copy an existing case (`skill-quick-grade` is the smallest) and change it. Then:

1. Write each grader as a statement about the result that a judge can check from the trace ("the README's port 3000 is named as wrong"), not about how the agent got there.
2. Make sure the case can tell the arms apart: at least one grader should fail without the skill. Probe it alone:

   ```sh
   make evals EVAL_FLAGS="--trust-plugin --case <case-name>"
   ```

   With the skill should beat without it. If both arms pass everything, the case proves nothing yet.
3. `make verify`.

Fixtures use fictional names and values only. Secret scanners run on this repository, so a real-looking token in a fixture will block the push.

## Run the evals

These are real, billed model runs.

| Target | What it runs | Results |
| --- | --- | --- |
| `make evals` | every case, 3 runs with and 3 without the skill, on Sonnet, capped at USD 25 (`MAX_COST=`) | `dist/evals/report.html` |
| `make evals-codex` | the same cases through `codex exec`, judged by Claude Haiku | `dist/evals-codex/cases.md` |
| `make trigger-codex` | the 27 prompts in `docs/trigger-queries.json`: does Codex load the skill? | `dist/evals-codex/trigger.md` |

`CODEX_FLAGS="--case <name> --runs 1"` narrows a Codex run. The Claude trigger test uses skill-creator's `run_eval` script; `docs/evals.md` has the exact command.

## Licensing

By contributing, you agree that your contribution is licensed under GPL-3.0 with the additional terms in `NOTICE`.

## Report a grade that felt wrong

Open an issue with the "A grade felt wrong" template. Name the lens, paste the row, and leave out secrets and customer data.
