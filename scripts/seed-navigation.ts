import { seedDefaultNavigation } from "../src/lib/navigation";
import { db } from "../src/lib/db";

async function main() {
  console.log("⚡ Starting YAS Navigation Idempotent Repair & Seed...");
  await seedDefaultNavigation({ forceRepair: true });
  const count = await db.navigationItem.count({ where: { isArchived: false } });
  console.log(`✅ YAS Navigation Repair Complete! Active non-archived items in DB: ${count}`);
}

main()
  .catch((err) => {
    console.error("❌ Seed repair failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
