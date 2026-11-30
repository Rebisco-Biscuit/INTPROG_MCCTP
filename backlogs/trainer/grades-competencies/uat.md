# UAT: Grades and Competencies

| Field | Value |
|---|---|
| **Tickets** | MP-69 |
| **Written** | 2026-11-27, from the acceptance criteria and test cases |
| **Result** | 4 scenarios, 4 PASS in a browser run on a local test environment (2026-11-30). **User sign-off pending** |

Run these on a test environment with test accounts. Do not create test data on the shared database. Mark each **PASS**, **FAIL** or **BLOCKED** and sign with name and date.

| UAT | As | Do this | You should see | Result | Tester and date |
|---|---|---|---|---|---|
| UAT-MP-69-1 | Trainer | Define competencies for your program | Saved for that program only | PASS | Browser run, local test environment, 2026-11-30. User sign-off pending |
| UAT-MP-69-2 | Trainer | Grade one trainee, then several | Competent or Not Yet Competent saved with method | PASS | Browser run, local test environment, 2026-11-30. User sign-off pending |
| UAT-MP-69-3 | Trainer | Reassess and correct a result | Attempts and history are kept | PASS | Browser run, local test environment, 2026-11-30. User sign-off pending |
| UAT-MP-69-4 | Trainee | Open the dashboard | Your results | PASS | Browser run, local test environment, 2026-11-30. User sign-off pending |

## Notes From the Run of 2026-11-30

- UAT-MP-69-1: a competency and two outcomes added on the Setup tab, still there after a reload, and not shown for the other program.
- UAT-MP-69-2: one trainee graded Competent (practical), then two together Not Yet Competent (oral).
- UAT-MP-69-3: Not Yet Competent, reassessed Competent, then corrected back. The page asked for a reason, and the History button showed all three attempts with it.
- UAT-MP-69-4: the trainee saw their own outcomes and count, and nothing about other trainees. The trainee view was the Trainee Dashboard.
