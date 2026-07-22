async function main() {
  const temporaryWorkingDirectory = process.argv[2];
  if (!temporaryWorkingDirectory) process.exit(1);
  process.chdir(temporaryWorkingDirectory);

  const { prisma } = await import("../../src/lib/db");
  const userCount = await prisma.user.count();
  await prisma.$disconnect();

  if (userCount !== 0) {
    process.exit(1);
  }
}

void main();
