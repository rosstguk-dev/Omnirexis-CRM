# Isolated Omnirexis CRM — Railway single-instance service
# Does not relate to the Omnirexis website image or Vercel project.

# Prisma 7 requires Node ^20.19 || ^22.12 || >=24.
# Railway previously used Node 20.20.2 with package engine warnings; use Node 22 LTS.
FROM node:22-bookworm-slim AS base

# better-sqlite3 native build deps
RUN apt-get update \
  && apt-get install -y --no-install-recommends python3 make g++ \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# 1) Manifest first
COPY package.json package-lock.json ./

# 2) Prisma schema + CLI config MUST exist before npm ci
#    because package.json postinstall runs: prisma generate
COPY prisma/schema.prisma ./prisma/schema.prisma
COPY prisma/seed.ts ./prisma/seed.ts
COPY prisma.config.ts ./prisma.config.ts

# 3) Install deps (postinstall → prisma generate now has schema)
RUN npm ci

# 4) Remaining application source
COPY . .

# 5) Generate client + build Next.js (does NOT write the volume DB)
ENV NEXT_TELEMETRY_DISABLED=1
RUN npx prisma generate && npm run build

# Persistent data is provided by a Railway Volume mounted at /app/data
# (do not use Dockerfile VOLUME — Railway requires platform volumes).
RUN mkdir -p /app/data

ENV NODE_ENV=production
ENV HOSTNAME=0.0.0.0
ENV PORT=3000
ENV SQLITE_PATH=/app/data/crm.db
ENV DATABASE_URL=file:/app/data/crm.db
ENV ALLOW_REGISTRATION=false
ENV SEED_IF_EMPTY=true

EXPOSE 3000

# Healthcheck hits non-DB route first (process up); DB is prepared on start
HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["npm", "run", "start:prod"]
