import { createHash } from "node:crypto";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

type EnvMap = Record<string, string>;

function readEnvFile(name: string): EnvMap {
  const path = resolve(process.cwd(), name);
  if (!existsSync(path)) return {};

  return Object.fromEntries(
    readFileSync(path, "utf8")
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line && !line.startsWith("#") && line.includes("="))
      .map((line) => {
        const separator = line.indexOf("=");
        const key = line.slice(0, separator).trim();
        const value = line.slice(separator + 1).trim().replace(/^(['"])(.*)\1$/, "$2");
        return [key, value];
      }),
  );
}

function fingerprint(value?: string) {
  return value ? createHash("sha256").update(value).digest("hex") : null;
}

async function databaseIdentity(url: string) {
  const client = new PrismaClient({ datasources: { db: { url } } });
  try {
    const rows = await client.$queryRaw<Array<{ database: string; schema: string }>>`
      SELECT current_database() AS database, current_schema() AS schema
    `;
    return fingerprint(`${rows[0]?.database ?? ""}:${rows[0]?.schema ?? ""}:${url}`);
  } finally {
    await client.$disconnect();
  }
}

async function main() {
  const base = readEnvFile(".env");
  const development = readEnvFile(".env.development");
  const local = readEnvFile(".env.local");
  const shellDatabaseUrl = process.env.DATABASE_URL;

  // Next development precedence: shell > .env.local > .env.development > .env.
  const runtimeDatabaseUrl = shellDatabaseUrl || local.DATABASE_URL || development.DATABASE_URL || base.DATABASE_URL;
  // Prisma CLI in this project loads the root .env unless the shell overrides it.
  const prismaDatabaseUrl = shellDatabaseUrl || base.DATABASE_URL;
  if (!runtimeDatabaseUrl || !prismaDatabaseUrl) throw new Error("DATABASE_URL is not configured.");

  const sources = [
    ["shell", shellDatabaseUrl],
    [".env.local", local.DATABASE_URL],
    [".env.development", development.DATABASE_URL],
    [".env", base.DATABASE_URL],
  ].filter((entry): entry is [string, string] => Boolean(entry[1]));
  const distinctConfiguredDatabases = new Set(sources.map(([, value]) => fingerprint(value)));
  const runtimeIdentity = await databaseIdentity(runtimeDatabaseUrl);
  const prismaIdentity = await databaseIdentity(prismaDatabaseUrl);
  const sameDatabase = runtimeIdentity === prismaIdentity;

  const runtimeEnv = { ...base, ...development, ...local, ...process.env };
  const intendedEmail = runtimeEnv.ADMIN_EMAIL?.trim().toLowerCase();
  const intendedPassword = runtimeEnv.ADMIN_PASSWORD;
  const runtimeClient = new PrismaClient({ datasources: { db: { url: runtimeDatabaseUrl } } });
  try {
    const admins = await runtimeClient.adminUser.findMany({
      select: { email: true, role: true, active: true, passwordHash: true, password: true },
      orderBy: { email: "asc" },
    });
    const intendedAdmin = intendedEmail
      ? admins.find((admin) => admin.email.trim().toLowerCase() === intendedEmail)
      : undefined;
    const storedHash = intendedAdmin?.passwordHash || intendedAdmin?.password || "";
    const passwordMatches = Boolean(intendedPassword && storedHash && (await bcrypt.compare(intendedPassword, storedHash)));

    const localhost = {
      reachable: false,
      validLoginAccepted: false,
      sessionCookieCreated: false,
      dashboardLoaded: false,
      logoutWorked: false,
      wrongPasswordRejected: false,
    };

    if (intendedEmail && intendedPassword) {
      try {
        const login = await fetch("http://localhost:3000/api/auth/admin", {
          method: "POST",
          headers: { "content-type": "application/json", "x-forwarded-for": "admin-audit-valid" },
          body: JSON.stringify({ email: `  ${intendedEmail.toUpperCase()}  `, password: intendedPassword }),
          redirect: "manual",
        });
        localhost.reachable = true;
        localhost.validLoginAccepted = login.ok;
        const cookie = login.headers.get("set-cookie")?.split(";", 1)[0] ?? "";
        localhost.sessionCookieCreated = Boolean(cookie);

        if (cookie) {
          const dashboard = await fetch("http://localhost:3000/admin", {
            headers: { cookie },
            redirect: "manual",
          });
          localhost.dashboardLoaded = dashboard.ok;

          const logout = await fetch("http://localhost:3000/api/auth/admin/logout", {
            method: "POST",
            headers: { cookie },
            redirect: "manual",
          });
          localhost.logoutWorked = logout.status === 303 && Boolean(logout.headers.get("set-cookie"));
        }

        const wrongPassword = await fetch("http://localhost:3000/api/auth/admin", {
          method: "POST",
          headers: { "content-type": "application/json", "x-forwarded-for": "admin-audit-invalid" },
          body: JSON.stringify({ email: intendedEmail, password: `${intendedPassword}-incorrect` }),
        });
        const wrongBody = await wrongPassword.json().catch(() => ({})) as { error?: string };
        localhost.wrongPasswordRejected = wrongPassword.status === 401 && wrongBody.error === "Invalid email or password";
      } catch {
        // A stopped or unreachable local server is reported as a boolean only.
      }
    }

    console.log(JSON.stringify({
      runtimeDatabaseSource: shellDatabaseUrl
        ? "shell"
        : local.DATABASE_URL
          ? ".env.local"
          : development.DATABASE_URL
            ? ".env.development"
            : ".env",
      prismaDatabaseSource: shellDatabaseUrl ? "shell" : ".env",
      sameDatabase,
      environmentConflictFound: distinctConfiguredDatabases.size > 1 || !sameDatabase,
      intendedEmailConfigured: Boolean(intendedEmail),
      adminAccountExists: Boolean(intendedAdmin),
      storedAdminEmail: intendedAdmin?.email ?? null,
      role: intendedAdmin?.role ?? null,
      active: intendedAdmin?.active ?? null,
      passwordHashPresent: Boolean(storedHash),
      intendedPasswordConfigured: Boolean(intendedPassword),
      passwordMatchesStoredHash: passwordMatches,
      localhost,
      admins: admins.map(({ email, role, active }) => ({ email, role, active })),
    }, null, 2));
  } finally {
    await runtimeClient.$disconnect();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : "Admin authentication audit failed.");
  process.exitCode = 1;
});
