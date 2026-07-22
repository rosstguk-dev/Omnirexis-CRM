import type { NextConfig } from "next";

/**
 * Isolated Omnirexis CRM Next.js config.
 * Independent of the Omnirexis website deployment.
 */
const nextConfig: NextConfig = {
  // Native SQLite driver (local + Railway single instance)
  serverExternalPackages: [
    "better-sqlite3",
    "@prisma/adapter-better-sqlite3",
  ],
  outputFileTracingIncludes: {
    "/*": ["./prisma/migrations/20260722000000_init/migration.sql"],
  },
};

export default nextConfig;
