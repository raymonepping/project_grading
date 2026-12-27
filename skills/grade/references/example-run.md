# Worked example: a reporting tool, B+ to A

A full run on a fictional app with two audiences. The shape is what to copy.

**Subject and audiences.** A command-line tool, with an API and a small web page, that turns a web shop's order export into a monthly sales report. Audiences, in the user's words: "me, internal" (the developer who runs it at each month's end) and "the shop owner, potentially external" (who reads the report and may run it themselves): Internal and External in the tables.

**First opinion.** A functional verdict, not a code review. Four problems, worst first: two headline totals that contradicted each other, an expired API key turning the status page red, a self-check ("doctor") that checked less than its name suggested, and no decided story for what the owner sends back. The user decided the story (an export file); the four were fixed and approved.

**A+ criteria.** Each one testable by someone else:

| # | Criterion | How it was checked |
| --- | --- | --- |
| A1 | The month's total matches the payment provider's own statement | The provider's statement read next to the tool's report, on a real account |
| A2 | Every doctor alarm has rung | The provider unreachable, an empty export, a second currency and a full disk, each detected and recovered |
| A3 | A stranger gets from clone to a report with the README alone | A fresh clone into an empty folder, timed |
| A4 | The owner knows what to send | The owner's instructions followed word for word, their files fed in unchanged |
| A5 | One document per month | One report with totals, refunds and the provider's figure, the same in CLI, API and web page |
| A6 | Re-proven, not remembered | The full test suites, end to end, and ten deliberate breakages each caught |

**What the runs found.** Running the checks found what reading did not: a test account that refuses one endpoint by design (a false warning), time strings carrying a zone suffix the parser choked on, a date window that silently returned the previous month, and a nightly import that made the total read 0 on the first day of a month. Each was fixed or written down.

**Grades.** Per lens and audience, the overall capped by the one open limit:

| Lens | Internal (private, producer) | External (public, consumer) |
| --- | --- | --- |
| Functional | A | A |
| Backend | A | n/a |
| Frontend | A | A |
| UI | A | A |
| UX | A | A |
| **Overall** | **A** | **A** |

**Why not A+.** A1 was met with a limit: the live total could only match a day later, because the provider publishes its statement once a day. The approval said so, named the one run that closes it, and listed what stays out of reach (a month of a real shop's orders).

**Habits worth copying.**

- An action a permission check blocked stayed open in the status table, with its reason, until the user said go.
- Everything started for a check was stopped after it.
- Copies of a file holding real customer emails were deleted after use, and a script checked that no email reached any output.
- The backend lens was `n/a` for the shop owner, who never sees it, rather than a grade borrowed from the internal audience.
