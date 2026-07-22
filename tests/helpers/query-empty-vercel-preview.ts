import { prisma } from "../../src/lib/db";

async function main() {
  const userCount = await prisma.user.count();
  await prisma.$disconnect();

  if (userCount !== 0) {
    process.exit(1);
  }
}

void main();
