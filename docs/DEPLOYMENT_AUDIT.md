# Deployment audit record

This file records the controls that must be checked for each isolated deployment.
It intentionally contains no deployment URLs, credentials, database contents, or
customer information.

## Required checks

- The deployment target, domain, database, and environment are dedicated to this CRM.
- No populated environment files or credential files are tracked.
- No SQLite database, journal, export, backup, log, or generated-data file is tracked.
- The database is created from `prisma/schema.prisma` rather than packaged data.
- Any seeded records are clearly fictional and use reserved example domains.
- Registration and preview access controls have been reviewed.
- Route verification, persistence verification, lint, and production build pass.
- The current tree and retained Git history have both been scanned before publication.

Record environment-specific results outside the public repository if they contain
private infrastructure details.
