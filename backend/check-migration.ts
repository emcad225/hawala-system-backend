import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const result = await prisma.$queryRaw<
    Array<{
      migration_name: string;
      finished_at: Date | null;
    }>
  >`
    SELECT migration_name, finished_at
    FROM "_prisma_migrations"
    WHERE migration_name = '20260902010120_financial_audit_and_currency';
  `;

  console.log(result);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
