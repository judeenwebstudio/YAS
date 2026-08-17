import { db } from "@/lib/db";
import { hashPassword, randomToken, tokenHash } from "@/lib/security";
import { sendEmailVerificationEmail, sendPasswordChangedEmail, sendPasswordResetEmail } from "@/lib/email";

const RESET_TTL_MS = 60 * 60 * 1000;
const VERIFY_TTL_MS = 24 * 60 * 60 * 1000;

export function isStrongCustomerPassword(value: string) {
  return value.length >= 10 && /[a-z]/.test(value) && /[A-Z]/.test(value) && /\d/.test(value);
}

async function issueToken(customerId: string, type: "PASSWORD_RESET" | "EMAIL_VERIFICATION", ttlMs: number) {
  const token = randomToken();
  const now = new Date();
  await db.$transaction([
    db.customerAuthToken.updateMany({
      where: { customerId, type, usedAt: null },
      data: { usedAt: now },
    }),
    db.customerAuthToken.create({
      data: { customerId, type, tokenHash: tokenHash(token), expiresAt: new Date(now.getTime() + ttlMs) },
    }),
  ]);
  return token;
}

async function tokenRecentlyIssued(customerId: string, type: "PASSWORD_RESET" | "EMAIL_VERIFICATION") {
  return Boolean(await db.customerAuthToken.findFirst({
    where: { customerId, type, createdAt: { gt: new Date(Date.now() - 5 * 60_000) } },
    select: { id: true },
  }));
}

export async function requestPasswordReset(email: string) {
  const normalizedEmail = email.trim().toLowerCase();
  const customer = await db.customer.findUnique({ where: { email: normalizedEmail } });
  if (!customer) return;
  if (await tokenRecentlyIssued(customer.id, "PASSWORD_RESET")) return;
  const token = await issueToken(customer.id, "PASSWORD_RESET", RESET_TTL_MS);
  await sendPasswordResetEmail(customer.email, token);
}

export async function resetCustomerPassword(token: string, password: string) {
  if (!token || !isStrongCustomerPassword(password)) return { ok: false as const, reason: "invalid" as const };
  const hash = tokenHash(token);
  const record = await db.customerAuthToken.findUnique({ where: { tokenHash: hash } });
  if (!record || record.type !== "PASSWORD_RESET" || record.usedAt || record.expiresAt <= new Date()) {
    return { ok: false as const, reason: "invalid" as const };
  }

  const passwordHash = await hashPassword(password);
  try {
    await db.$transaction(async (tx) => {
      const consumed = await tx.customerAuthToken.updateMany({
        where: { id: record.id, usedAt: null, expiresAt: { gt: new Date() } },
        data: { usedAt: new Date() },
      });
      if (consumed.count !== 1) throw new Error("TOKEN_ALREADY_USED");
      await tx.customer.update({
        where: { id: record.customerId },
        data: { password: passwordHash, sessionVersion: { increment: 1 } },
      });
      await tx.customerAuthToken.updateMany({
        where: { customerId: record.customerId, type: "PASSWORD_RESET", usedAt: null },
        data: { usedAt: new Date() },
      });
    });
  } catch {
    return { ok: false as const, reason: "invalid" as const };
  }

  const customer = await db.customer.findUnique({ where: { id: record.customerId }, select: { email: true } });
  if (customer) await sendPasswordChangedEmail(customer.email);
  return { ok: true as const };
}

export async function sendCustomerVerification(customerId: string) {
  const customer = await db.customer.findUnique({ where: { id: customerId } });
  if (!customer || customer.emailVerifiedAt) return;
  if (await tokenRecentlyIssued(customer.id, "EMAIL_VERIFICATION")) return;
  const token = await issueToken(customer.id, "EMAIL_VERIFICATION", VERIFY_TTL_MS);
  await sendEmailVerificationEmail(customer.email, token);
}

export async function verifyCustomerEmail(token: string) {
  if (!token) return { ok: false as const };
  const record = await db.customerAuthToken.findUnique({ where: { tokenHash: tokenHash(token) } });
  if (!record || record.type !== "EMAIL_VERIFICATION" || record.usedAt || record.expiresAt <= new Date()) {
    return { ok: false as const };
  }

  try {
    await db.$transaction(async (tx) => {
      const consumed = await tx.customerAuthToken.updateMany({
        where: { id: record.id, usedAt: null, expiresAt: { gt: new Date() } },
        data: { usedAt: new Date() },
      });
      if (consumed.count !== 1) throw new Error("TOKEN_ALREADY_USED");
      await tx.customer.update({ where: { id: record.customerId }, data: { emailVerifiedAt: new Date() } });
      await tx.customerAuthToken.updateMany({
        where: { customerId: record.customerId, type: "EMAIL_VERIFICATION", usedAt: null },
        data: { usedAt: new Date() },
      });
    });
    return { ok: true as const };
  } catch {
    return { ok: false as const };
  }
}
