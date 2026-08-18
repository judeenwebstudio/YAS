import { db } from "../src/lib/db";

async function cleanup() {
  console.log("Cleaning up duplicate NavigationItems...");
  const items = await db.navigationItem.findMany({
    orderBy: { createdAt: "asc" },
  });

  const seen = new Set<string>();
  const toDelete: string[] = [];

  for (const item of items) {
    const parentKey = item.parentId || "ROOT";
    const labelKey = item.label.trim().toLowerCase();
    const key = `${parentKey}:${labelKey}`;

    if (seen.has(key)) {
      toDelete.push(item.id);
    } else {
      seen.add(key);
    }
  }

  if (toDelete.length > 0) {
    await db.navigationItem.deleteMany({
      where: { id: { in: toDelete } },
    });
    console.log(`✅ Deleted ${toDelete.length} duplicate navigation records.`);
  } else {
    console.log("✅ No duplicate navigation records found.");
  }
}

cleanup()
  .catch(console.error)
  .finally(() => db.$disconnect());
