# Trainer Grading: User Acceptance Tests

| Field | Value |
|---|---|
| **Tickets** | MP-71 |
| **Written** | 2026-11-27, from the acceptance criteria and test cases |
| **Result** | 5 scenarios. 3 PASS in a browser run on a local test environment (2026-11-30), 2 NOT RUN (CSV export, added 2026-12-01). **User sign-off pending** |

Run these on a test environment with test accounts. Do not create test data on the shared database. Mark each **PASS**, **FAIL** or **BLOCKED** and sign with name and date.

| UAT | As | Do this | You should see | Result | Tester and date |
|---|---|---|---|---|---|
| UAT-MP-71-1 | Trainer | Grade one trainee, then several | Competent or Not Yet Competent saved with method | PASS | Browser run, local test environment, 2026-11-30. User sign-off pending |
| UAT-MP-71-2 | Trainer | Reassess and correct a result | Attempts and history are kept | PASS | Browser run, local test environment, 2026-11-30. User sign-off pending |
| UAT-MP-71-3 | Trainee | Open the dashboard | Your results | PASS | Browser run, local test environment, 2026-11-30. User sign-off pending |
| UAT-MP-71-4 | Trainer | Grade a few outcomes, then press **Export CSV** and open the file in Excel or Google Sheets | One row per trainee, the same results and totals as the grade sheet, in full words, names shown correctly | NOT RUN | Added 2026-12-01 (GR-31 to GR-35) |
| UAT-MP-71-5 | Trainer | Export a closed batch. Try to open another trainer's batch export | The closed batch exports. The other batch is refused | NOT RUN | Added 2026-12-01 (GR-34) |

## Notes From the Run of 2026-11-30

- UAT-MP-71-1: one trainee graded Competent (practical), then two together Not Yet Competent (oral).
- UAT-MP-71-2: Not Yet Competent, reassessed Competent, then corrected back. The page asked for a reason, and the History button showed all three attempts with it.
- UAT-MP-71-3: the trainee saw their own outcomes and count, and nothing about other trainees. The trainee view was the Trainee Dashboard.
- These were UAT-MP-69-2 to UAT-MP-69-4 before the ticket was split.
- After the run, the two parts became separate sidebar pages with a new layout. The browser run was repeated on them the same day and passed.
