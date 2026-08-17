import { stdin, stdout } from "node:process";
import { PrismaClient } from "@prisma/client";
import { hashPassword, verifyPassword } from "../src/lib/security";

const prisma = new PrismaClient();

function getEmailArgument() {
  const index = process.argv.indexOf("--email");
  return index >= 0 ? process.argv[index + 1]?.trim().toLowerCase() : undefined;
}

function validatePassword(password: string) {
  return password.length >= 10
    && /[A-Z]/.test(password)
    && /[a-z]/.test(password)
    && /\d/.test(password)
    && /[^A-Za-z0-9]/.test(password);
}

async function readHidden(prompt: string): Promise<string> {
  if (!stdin.isTTY || typeof stdin.setRawMode !== "function") {
    throw new Error("Interactive terminal required. Use the one-time YAS_ADMIN_NEW_PASSWORD process variable for non-interactive execution.");
  }

  stdout.write(prompt);
  stdin.setRawMode(true);
  stdin.resume();
  stdin.setEncoding("utf8");

  return new Promise((resolve, reject) => {
    let value = "";
    const cleanup = () => {
      stdin.off("data", onData);
      stdin.setRawMode(false);
      stdin.pause();
      stdout.write("\n");
    };
    const onData = (chunk: string) => {
      for (const character of chunk) {
        if (character === "\r" || character === "\n") {
          cleanup();
          resolve(value);
          return;
        }
        if (character === "\u0003") {
          cleanup();
          reject(new Error("Password reset cancelled."));
          return;
        }
        if (character === "\u007f" || character === "\b") {
          value = value.slice(0, -1);
          continue;
        }
        value += character;
      }
    };
    stdin.on("data", onData);
  });
}

async function main() {
  const email = getEmailArgument();
  if (!email) throw new Error("Usage: npm run admin:reset-password -- --email admin@example.com");

  const admin = await prisma.adminUser.findUnique({
    where: { email },
    select: { id: true },
  });
  if (!admin) throw new Error("Admin password reset failed: account not found.");

  const suppliedPassword = process.env.YAS_ADMIN_NEW_PASSWORD;
  const password = suppliedPassword ?? await readHidden("New admin password: ");
  const confirmation = suppliedPassword ?? await readHidden("Confirm new admin password: ");

  if (password !== confirmation) throw new Error("Admin password reset failed: passwords do not match.");
  if (!validatePassword(password)) {
    throw new Error("Admin password reset failed: use 10+ characters with uppercase, lowercase, number, and special character.");
  }

  const passwordHash = await hashPassword(password);
  const updated = await prisma.adminUser.update({
    where: { id: admin.id },
    data: { passwordHash },
    select: { passwordHash: true },
  });
  if (!updated.passwordHash || !(await verifyPassword(password, updated.passwordHash))) {
    throw new Error("Admin password reset failed: verification did not pass.");
  }

  console.log("Admin password reset completed successfully.");
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : "Admin password reset failed.");
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
