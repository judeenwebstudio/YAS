import { db } from "@/lib/db";
import { hashPassword } from "@/lib/security";

async function seedAdminUser() {
  const email = (process.env.ADMIN_EMAIL || "sirajubai4646@gmail.com").trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || "blackx ju";
  const name = "YAS Administrator";

  console.log(`[Seed Admin] Upserting admin account for ${email}...`);

  const passwordHash = await hashPassword(password);

  const admin = await db.adminUser.upsert({
    where: { email },
    update: {
      active: true,
      name,
      password: passwordHash,
      passwordHash,
    },
    create: {
      email,
      name,
      password: passwordHash,
      passwordHash,
      role: "SUPER_ADMIN",
      active: true,
    },
  });

  console.log(`[Seed Admin] Admin account ready!`, {
    id: admin.id,
    email: admin.email,
    role: admin.role,
  });
}

seedAdminUser()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("[Seed Admin Error]", err);
    process.exit(1);
  });
