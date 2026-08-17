import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();

async function checkAdmins() {
  console.log("Checking AdminUser database table...");
  const admins = await db.adminUser.findMany();
  console.log("AdminUser count:", admins.length);
  console.log("AdminUsers found:", admins.map(a => ({ id: a.id, email: a.email, role: a.role, active: a.active })));

  const sessions = await db.adminSession.findMany();
  console.log("AdminSessions count:", sessions.length);
  await db.$disconnect();
}

checkAdmins().catch(err => {
  console.error("Error querying admin users:", err);
  process.exit(1);
});
