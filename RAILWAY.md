# Railway deployment notes

Use a new Railway project dedicated to this CRM. Do not connect it to an existing
Omnirexis service, database, volume, workflow, or domain.

## Service configuration

- Build command: `npm run build`
- Start command: `npm run start:prod`
- Health endpoint: `/api/health`
- Persistent data: mount a dedicated volume and configure `SQLITE_PATH`

Set all environment values in Railway. Keep `DATABASE_URL`, `SQLITE_PATH`,
`PREVIEW_GATE_PASSWORD`, `DEMO_USER_PASSWORD`, and any future integration secrets
out of Git and deployment logs.

## First deployment

1. Create an empty, dedicated persistent volume.
2. Configure the application and database environment values.
3. Deploy the application without a packaged database.
4. Create the schema from `prisma/schema.prisma`.
5. Seed only if fictional demonstration data is required.
6. Verify access controls before sharing the deployment.

Generated `.db` files are ignored repository artifacts and must not be committed or
packaged as application source.
