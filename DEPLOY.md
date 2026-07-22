# Deployment security checklist

This repository must remain isolated from every existing Omnirexis production
system. Use a separate deployment target, domain, database, and environment.

## Required configuration

Configure values in the deployment platform, never in tracked files:

- `DATABASE_URL` or `SQLITE_PATH`
- `NEXT_PUBLIC_APP_URL`
- `ALLOW_REGISTRATION`
- `PREVIEW_GATE_PASSWORD` when a shared preview gate is required
- `SEED_IF_EMPTY`
- `DEMO_USER_PASSWORD` only when explicitly creating fictional demo users

Do not configure integration credentials unless the integration has been reviewed
and intentionally enabled.

## Before deployment

1. Confirm no database, journal, export, backup, log, or populated environment file
   is tracked.
2. Run the secret and personal-data review.
3. Run route verification, persistence verification, lint, and the production build.
4. Confirm registration and preview-access settings match the intended audience.
5. Confirm the database is new and contains no copied customer records.

## Database initialization

Create the schema from `prisma/schema.prisma`. The optional seed creates only
fictional demonstration records and requires `DEMO_USER_PASSWORD` at runtime.
Never package or deploy a generated SQLite database from the repository.

## Access controls

Use platform access protection for private previews. The application preview gate
is an additional control and its password must be supplied through the environment.
Do not publish demonstration credentials in documentation or source code.
