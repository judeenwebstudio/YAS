const DEVELOPMENT_SITE_URL = "http://localhost:3000";

export function getSiteUrl(environment: NodeJS.ProcessEnv = process.env) {
  const strictProduction = environment.VERCEL_ENV === "production" || environment.YAS_VALIDATE_PRODUCTION_ENV === "true";
  const configured = environment.NEXT_PUBLIC_SITE_URL?.trim();
  if (!configured) {
    if (strictProduction) throw new Error("NEXT_PUBLIC_SITE_URL is required in production.");
    return new URL(DEVELOPMENT_SITE_URL);
  }
  const url = new URL(configured);
  if (!/^https?:$/.test(url.protocol)) throw new Error("NEXT_PUBLIC_SITE_URL must use http or https.");
  if (strictProduction && (url.hostname === "localhost" || url.hostname === "127.0.0.1")) {
    throw new Error("NEXT_PUBLIC_SITE_URL cannot use localhost in production.");
  }
  return new URL(url.origin);
}

export function absoluteUrl(path = "/", environment: NodeJS.ProcessEnv = process.env) {
  return new URL(path, getSiteUrl(environment)).toString();
}
