# Worked example: a reporting tool, B+ to A

A full run on an app with two audiences, with the names taken out. The shape is what to copy.

**Subject and audiences.** A read-only command-line tool, with an API and a small web UI, that reports a secrets server's health and its licensed client count. Audiences, in the user's words: "me, internal" (the engineer who runs it during customer visits) and "the customer, potentially external" (who receives its reports and may run it themselves): Internal and External in the tables.

**First opinion.** A functional verdict, not a code review. Four problems, worst first: two headline client numbers that contradicted each other, an expired login turning the health check red, a self-check ("doctor") that checked less than its name suggested, and no decided story for what a customer sends back. The user decided the story (an export file); the four were fixed and approved.

**A+ criteria.** Each one testable by someone else:

| # | Criterion | How it was checked |
| --- | --- | --- |
| A1 | The count matches the server's own licence figure | The server's licence report read next to the tool's export, on a real server |
| A2 | Every doctor alarm has rung on a real cluster | A standby site, a replica site, one node and the unseal service stopped on a lab cluster, each detected and recovered |
| A3 | A stranger gets from clone to numbers with the README alone | A fresh clone into an empty folder, timed |
| A4 | A customer knows what to send | The customer instructions followed word for word, their files fed in unchanged |
| A5 | One document per licence conversation | One report with count, entitlement and licence figure, the same in CLI, API and UI |
| A6 | Re-proven, not remembered | The full test suites, end to end, and ten deliberate breakages each caught |

**What the runs found.** Running the checks found what reading did not: a standby site that refuses a health path by design (a false warning), time strings carrying a suffix the parser choked on, a date window that silently returned the previous billing period, and a daily snapshot that made the licence figure read 0 for the first day. Each was fixed or written down.

**Grades.** Per lens and audience, the overall capped by the one open limit:

| Lens | Internal (private, producer) | External (public, consumer) |
| --- | --- | --- |
| Functional | A | A |
| Backend | A | n/a |
| Frontend | A | A |
| UI | A | A |
| UX | A | A |
| **Overall** | **A** | **A** |

**Why not A+.** A1 was met with a limit: the live numbers could only match a day later, because the server takes its licence snapshot once a day. The approval said so, named the one run that closes it, and listed what stays out of reach (a real customer's export).

**Habits worth copying.**

- An action a permission check blocked stayed open in the status table, with its reason, until the user said go.
- Everything started for a check was stopped after it.
- Copies of a file holding real licence ids were deleted after use, and a script checked that no id reached any output.
- The backend lens was `n/a` for the customer, who never sees it, rather than a grade borrowed from the internal audience.
