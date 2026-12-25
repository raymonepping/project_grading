# Changelog

## 1.0.0 (2026-12-25)

The first public release of the `grade` skill.

- The skill: quick, full and re-grade modes; lens sets for apps, labs, workstations, pipelines and documents or skills; the cap rule; an opinion and an approval, revised in place.
- Four test cases with synthetic subjects in `skills/grade/evals/`, run with `make evals` (Sonnet, a no-skill baseline arm, a USD 10 cost cap, report kept local).
- `make verify`: the checker and the tests that prove each check catches a skill broken on purpose. Runs in CI on Node 22 and the current Node on every push and pull request.
- `grade.skill` attached to the release, for the Claude apps.
- Results with `make evals`: 77 of 78 checks with the skill, 69 of 78 without (USD 5.13, 329 s). Trigger test: 24 of 24 should-load and 0 of 24 near misses, on Opus and on Sonnet.
