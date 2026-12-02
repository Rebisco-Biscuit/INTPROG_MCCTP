# UAT: Trainer Clearance

| Field | Value |
|---|---|
| **Tickets** | MP-61 |
| **Written** | 2026-11-27, from the acceptance criteria and test cases |
| **Result** | 6 scenarios, **6 PASS**. **Accepted by Chelsea (project leader) on 2026-12-02**, on `e4f7e2d`, run locally on a throwaway database with made-up accounts. Scenarios 5 and 6 added 2026-12-01 |

Run these on a test environment with test accounts. Do not create test data on the shared database. Mark each **PASS**, **FAIL** or **BLOCKED** and sign with name and date.

| UAT | As | Do this | You should see | Result | Tester and date |
|---|---|---|---|---|---|
| UAT-MP-61-1 | Trainer | Tick all four checks and validate | It moves to the Registrar | PASS | Chelsea (project leader), 2026-12-02 |
| UAT-MP-61-2 | Trainer | Validate with a check missing | Not possible | PASS | Chelsea (project leader), 2026-12-02 |
| UAT-MP-61-3 | Trainer | Reject without and then with a reason | Reason required | PASS | Chelsea (project leader), 2026-12-02 |
| UAT-MP-61-4 | Trainer | Open history and search | Your batches only | PASS | Chelsea (project leader), 2026-12-02 |
| UAT-MP-61-5 | Trainee, then Trainer | As the trainer reject a request with a reason. Log in as the trainee and open it | The trainee sees the reason and can submit a new request | PASS | Chelsea (project leader), 2026-12-02 |
| UAT-MP-61-6 | Trainer | Open a request you already decided from the Request history table | The form and its timeline, with no Validate or Reject buttons | PASS | Chelsea (project leader), 2026-12-02 |
