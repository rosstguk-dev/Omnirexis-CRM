import { initializeVercelPreviewSchema } from "../../src/lib/vercel-preview-schema";

const databasePath = process.argv[2];

if (!databasePath) {
  process.exit(1);
}

initializeVercelPreviewSchema(databasePath);
