# Omnirexis CRM

An isolated CRM application built with Next.js, Prisma, and SQLite.

## Local setup

1. Install the dependencies with `npm ci`.
2. Copy `.env.example` to `.env`.
3. Set `DATABASE_URL` to a local SQLite file URL.
4. Generate the Prisma client with `npm run db:generate`.
5. Create the database schema with `npm run db:push`.
6. Start the application with `npm run dev`.

The development server uses port 3001 unless configured otherwise.

## Fictional demonstration data

The optional seed contains only clearly fictional records and reserved `example.com`
addresses. Before running it, set `DEMO_USER_PASSWORD` in your untracked local
environment. To replace an already populated local database intentionally, also set
`SEED_ALLOW_WIPE=true` for that command only.

Run the seed with:

```sh
npm run db:seed
```

Generated SQLite files are local artifacts and must never be committed.

## Validation

```sh
npm run verify:routes
npm run verify:persistence
npm run lint
npm run build
```

## Security

- Never commit populated environment files, databases, exports, logs, or backups.
- Store passwords, tokens, API keys, webhook endpoints, and database credentials in
  the deployment platform or an ignored local environment file.
- Do not point this isolated application at production Omnirexis systems.
- Review the Git history separately before publishing an existing repository.

## Deployment

See `DEPLOY.md` and `RAILWAY.md`. Deployments must use a dedicated database,
environment, domain, and target.
