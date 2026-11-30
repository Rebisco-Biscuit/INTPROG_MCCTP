# SEC-03: Security, row level security on the Supabase tables

| Field | Value |
|---|---|
| Category | Security / Database |
| Priority | Medium |
| Discovered | Audit finding A-2 (`shared/withdrawal/audit-pre-staging.md`), open item O-28 |
| Affected | Every table in the `public` schema |
| Status | **FIX WRITTEN, not applied to Supabase** |
| Migration | `20261130_enable_row_level_security` |

---

## Problem

Row level security was off on all 42 tables in `public`. A read-only check on 2026-11-30 showed that the Supabase API roles (`anon`, `authenticated`) held `REFERENCES`, `TRIGGER` and `TRUNCATE` on 43 tables and views, and no `SELECT`, `INSERT`, `UPDATE` or `DELETE`. So the REST API should not be able to read or write the data, but nothing except the grants prevented it. This was read from the database, not tested with the anon key.

## Fix

- Row level security on for every table in `public`, with no policies.
- All rights on the tables and views removed from `anon` and `authenticated`, also by default for tables created later.
- The backend is not changed. It connects as `postgres`, which owns the tables and has `BYPASSRLS`. The frontend does not query Supabase. File storage is not affected.

**Rule for new migrations:** a migration that creates a table must also run `ALTER TABLE ... ENABLE ROW LEVEL SECURITY`. This is not turned on automatically.

## Acceptance Criteria

| # | Criteria | Status | Notes |
|---|---|---|---|
| RLS-1 | Every table in `public` has row level security on | PASS (local) | 42 of 42 |
| RLS-2 | `anon` and `authenticated` have no rights on the tables, also on a table created afterwards | PASS (local) | 0 grants |
| RLS-3 | A role without `BYPASSRLS` that does not own a table reads no rows, even with `SELECT` granted | PASS (local) | |
| RLS-4 | The table owner still reads and writes without `BYPASSRLS` | PASS (local) | |
| RLS-5 | No difference from `schema.prisma` is introduced by the migration | PASS (local) | No row level security statement in `migrate diff` |
| RLS-6 | Applied to Supabase and the application still reads and writes | NOT DONE | Needs the project leader |
| RLS-7 | The REST API returns nothing with the anon key | NOT TESTED | After RLS-6 |

Local checks: a throwaway PostgreSQL 17 with the roles `anon` and `authenticated` created to match Supabase, and the migration applied with `prisma migrate deploy`.

## Summary: 5 PASS, 1 NOT DONE, 1 NOT TESTED
