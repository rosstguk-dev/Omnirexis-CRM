// Prisma CLI config — isolated Omnirexis CRM only.
// Prefer SQLITE_PATH / DATABASE_URL for Railway volume or local files.
import "dotenv/config";
import path from "node:path";
import { defineConfig } from "prisma/config";

function resolveUrl() {
  if (process.env.SQLITE_PATH?.trim()) {
    const p = process.env.SQLITE_PATH.trim();
    const abs = path.isAbsolute(p) ? p : path.join(process.cwd(), p);
    return `file:${abs}`;
  }
  if (process.env.DATABASE_URL?.trim()) {
    return process.env.DATABASE_URL.trim();
  }
  return "file:./prisma/dev.db";
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: resolveUrl(),
  },
});
