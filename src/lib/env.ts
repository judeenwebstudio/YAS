import { z } from "zod";

const schema = z.object({
  DATABASE_URL: z.string().url().or(z.string().startsWith("postgresql://")).optional(),
  AUTH_SECRET: z.string().min(32).optional(),
  RAZORPAY_KEY_ID: z.string().optional(),
  RAZORPAY_KEY_SECRET: z.string().optional(),
  RAZORPAY_WEBHOOK_SECRET: z.string().optional(),
  QIKINK_MODE: z.enum(["mock", "sandbox", "live"]).default("mock"),
  QIKINK_API_URL: z.string().optional(),
  QIKINK_SANDBOX_URL: z.string().optional(),
  QIKINK_CLIENT_ID: z.string().optional(),
  QIKINK_CLIENT_SECRET: z.string().optional(),
  QIKINK_LIVE_ENABLED: z.enum(["true", "false"]).default("false"),
  CLOUDINARY_CLOUD_NAME: z.string().optional(),
  CLOUDINARY_API_KEY: z.string().optional(),
  CLOUDINARY_API_SECRET: z.string().optional(),
  NEXT_PUBLIC_SITE_URL: z.string().url().optional(),
  RESEND_API_KEY: z.string().optional(),
  EMAIL_FROM: z.string().optional(),
  GETPRINTX_ENABLED: z.enum(["true", "false"]).default("false"),
  GETPRINTX_MODE: z.enum(["mock", "sandbox", "live"]).default("mock"),
  GETPRINTX_API_URL: z.string().optional(),
  GETPRINTX_API_KEY: z.string().optional(),
  GETPRINTX_WEBHOOK_SECRET: z.string().optional(),
});

export const env = schema.parse(process.env);

export function validateProductionEnvironment(environment: NodeJS.ProcessEnv = process.env) {
  const strictProduction = environment.VERCEL_ENV === "production" || environment.YAS_VALIDATE_PRODUCTION_ENV === "true";
  if (!strictProduction) return { valid: true, missing: [] as string[] };
  const required = ["DATABASE_URL", "AUTH_SECRET", "NEXT_PUBLIC_SITE_URL"];
  if (environment.GETPRINTX_ENABLED === "true") {
    if (!environment.GETPRINTX_API_URL?.trim()) required.push("GETPRINTX_API_URL");
    if (!environment.GETPRINTX_API_KEY?.trim()) required.push("GETPRINTX_API_KEY");
  }
  const missing = required.filter((name) => !environment[name]?.trim());
  if ((environment.AUTH_SECRET?.length || 0) < 32) missing.push("AUTH_SECRET (minimum 32 characters)");
  if (environment.NEXT_PUBLIC_SITE_URL) {
    try {
      const url = new URL(environment.NEXT_PUBLIC_SITE_URL);
      if (url.protocol !== "https:" || ["localhost", "127.0.0.1"].includes(url.hostname)) missing.push("NEXT_PUBLIC_SITE_URL (public HTTPS origin required)");
    } catch { missing.push("NEXT_PUBLIC_SITE_URL (valid URL required)"); }
  }
  if (missing.length) throw new Error(`Production environment validation failed: ${[...new Set(missing)].join(", ")}`);
  return { valid: true, missing: [] as string[] };
}
