# Shared Account IDs Implementation Plan

> **For agentic workers:** Use the executing-plans skill to implement this plan task-by-task in this session.

**Goal:** Generate non-overlapping integer IDs for User and AdminUser.

**Architecture:** Both defaults use PostgreSQL account_id_seq. A transactional
migration preserves user IDs and remaps colliding admin IDs using cascading FKs.

**Tech Stack:** PostgreSQL 17, Prisma 7.8.0, Node.js built-in test runner, Docker.

**Spec:** docs/superpowers/specs/2026-12-09-shared-account-ids-design.md

## Global Constraints

- Preserve user IDs, data and related records.
- Keep Int HTTP/GraphQL contracts; do not update dependencies.
- Use only isolated local PostgreSQL for destructive test fixtures.
- Preserve existing WIP; do not commit or push.

## Task 1: Migrate and verify shared ID allocation

**Files:**
- Modify: apps/main/prisma/schema.prisma
- Create: apps/main/prisma/migrations/20261209190000_shared_account_ids/migration.sql
- Create: apps/main/test/shared-account-ids.migration.test.mjs

**Interfaces:** Existing create calls omit id; defaults must return integer IDs.
Existing AdminSession and AdminUserPermission FKs use ON UPDATE CASCADE.

- [x] Add real PostgreSQL regression tests with minimal tables reproducing existing
  sequences and foreign keys. Before migration, inserting into each table must
  demonstrate the same generated ID. After migration, assert no intersections,
  unchanged user IDs, preserved permissions/session links and unchanged unique admin IDs.
- [x] Cover empty tables, previously consumed/deleted IDs and concurrent inserts
  with independent psql connections. Use a randomly named disposable database;
  remove it in test cleanup. Run `node --test apps/main/test/shared-account-ids.migration.test.mjs`.
- [x] Implement transaction, table locks, sequence initialization, collision
  remapping, common defaults and cleanup of old sequences. Use
  `@default(dbgenerated("nextval('account_id_seq'::regclass)"))` for both IDs.
- [x] Run the regression tests, validate Prisma, regenerate client and build main.
- [x] Apply the existing prisma:migrate:deploy script against the checked local
  environment, verify aggregate collision count and main startup, review diff.

## Results

- Baseline: all four regression tests failed on independent counters.
- Shared sequence: all four tests passed, including 24 concurrent inserts.
- Prisma validation, client generation and main build succeeded.
- Local migration applied: zero ID intersections and zero orphaned admin references.
- Swagger returned HTTP 200 after the change. No commits or dependency updates.
