import {
  QikinkInvalidCredentialsError,
  QikinkMalformedResponseError,
  QikinkRateLimitError,
  QikinkUnavailableError,
} from "./qikink-errors";

class QikinkRateLimiter {
  private timestamps: number[] = [];
  private readonly maxRequests = 30;
  private readonly windowMs = 60 * 1000;

  checkAndRecord(): void {
    const now = Date.now();
    this.timestamps = this.timestamps.filter((ts) => now - ts < this.windowMs);

    if (this.timestamps.length >= this.maxRequests) {
      const oldestMs = this.timestamps[0];
      const waitSeconds = Math.ceil((this.windowMs - (now - oldestMs)) / 1000);
      throw new QikinkRateLimitError(
        `Qikink API rate limit reached (30 requests/min). Please try again in ${waitSeconds} seconds.`
      );
    }

    this.timestamps.push(now);
  }

  reset(): void {
    this.timestamps = [];
  }
}

export const qikinkRateLimiter = new QikinkRateLimiter();

interface TokenCache {
  accessToken: string;
  expiresAt: number;
  clientId: string;
  baseUrl: string;
}

let cachedToken: TokenCache | null = null;

export function clearQikinkTokenCache(): void {
  cachedToken = null;
}

export function getCachedTokenInfo(): { isCached: boolean; remainingSeconds: number } {
  if (!cachedToken) return { isCached: false, remainingSeconds: 0 };
  const remainingSeconds = Math.max(0, Math.round((cachedToken.expiresAt - Date.now()) / 1000));
  return { isCached: remainingSeconds > 0, remainingSeconds };
}

export async function getQikinkSandboxToken(forceRefresh = false): Promise<string> {
  const sandboxBaseUrl = process.env.QIKINK_SANDBOX_URL || "https://sandbox.qikink.com";
  return getQikinkToken({ baseUrl: sandboxBaseUrl, mode: "sandbox", forceRefresh });
}

export function getQikinkLiveConfig() {
  if (process.env.QIKINK_MODE !== "live" || process.env.QIKINK_LIVE_ENABLED !== "true") {
    throw new QikinkInvalidCredentialsError("Qikink live mode requires QIKINK_MODE=live and QIKINK_LIVE_ENABLED=true.");
  }
  const baseUrl = process.env.QIKINK_API_URL?.trim();
  if (!baseUrl || !baseUrl.startsWith("https://")) {
    throw new QikinkInvalidCredentialsError("QIKINK_API_URL must be an explicit HTTPS URL in live mode.");
  }
  if (!process.env.QIKINK_CLIENT_ID || !process.env.QIKINK_CLIENT_SECRET) {
    throw new QikinkInvalidCredentialsError("Qikink live credentials are incomplete.");
  }
  return { baseUrl };
}

export async function getQikinkLiveToken(forceRefresh = false): Promise<string> {
  const { baseUrl } = getQikinkLiveConfig();
  return getQikinkToken({ baseUrl, mode: "live", forceRefresh });
}

async function getQikinkToken({ baseUrl, mode, forceRefresh }: { baseUrl: string; mode: "sandbox" | "live"; forceRefresh: boolean }): Promise<string> {
  const clientId = process.env.QIKINK_CLIENT_ID;
  const clientSecret = process.env.QIKINK_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    throw new QikinkInvalidCredentialsError(
      "Qikink credentials missing. Ensure QIKINK_CLIENT_ID and QIKINK_CLIENT_SECRET environment variables are configured."
    );
  }

  const now = Date.now();
  const maskedId = clientId.length > 4 ? `${clientId.substring(0, 4)}***` : "***";

  // Reuse cached token if valid and not force-refreshed
  if (
    !forceRefresh &&
    cachedToken &&
    cachedToken.clientId === clientId &&
    cachedToken.baseUrl === baseUrl &&
    now < cachedToken.expiresAt
  ) {
    const remainingSeconds = Math.round((cachedToken.expiresAt - now) / 1000);
    console.log(
      `[Qikink Auth] Reusing cached ${mode} access token for ClientId: ${maskedId} (valid for ${remainingSeconds}s)`
    );
    return cachedToken.accessToken;
  }

  // Check rate limit before issuing request
  qikinkRateLimiter.checkAndRecord();

  const tokenEndpoint = `${baseUrl.replace(/\/+$/, "")}/api/token`;

  console.log(`[Qikink Auth] Requesting new ${mode} access token from ${tokenEndpoint} for ClientId: ${maskedId}`);

  let response: Response;
  try {
    const bodyParams = new URLSearchParams();
    bodyParams.append("ClientId", clientId);
    bodyParams.append("client_secret", clientSecret);

    response = await fetch(tokenEndpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: bodyParams.toString(),
    });
  } catch (err: unknown) {
    const errMessage = err instanceof Error ? err.message : String(err);
    console.error(`[Qikink Sandbox Auth Error] Network connection failed: ${errMessage}`);
    throw new QikinkUnavailableError("Failed to connect to Qikink Sandbox authentication server.");
  }

  if (response.status === 401 || response.status === 403) {
    console.error(`[Qikink Sandbox Auth Error] Authentication failed with HTTP ${response.status}`);
    throw new QikinkInvalidCredentialsError("Invalid Qikink ClientId or ClientSecret.");
  }

  if (response.status === 429) {
    console.error("[Qikink Sandbox Auth Error] Rate limit 429 received from Qikink server.");
    throw new QikinkRateLimitError();
  }

  if (!response.ok) {
    console.error(`[Qikink Sandbox Auth Error] Server returned HTTP status ${response.status}`);
    throw new QikinkUnavailableError(`Qikink auth service returned error (${response.status}).`);
  }

  let data: Record<string, unknown>;
  try {
    data = (await response.json()) as Record<string, unknown>;
  } catch {
    console.error("[Qikink Sandbox Auth Error] Response body is not valid JSON.");
    throw new QikinkMalformedResponseError("Qikink token response was not valid JSON.");
  }

  // Support case variations: Accesstoken, accesstoken, access_token
  const token =
    (data.Accesstoken as string) ||
    (data.accesstoken as string) ||
    (data.access_token as string);

  const expiresInRaw = data.expires_in ?? data.expiresIn ?? 3600;
  const expiresIn = typeof expiresInRaw === "number" ? expiresInRaw : Number(expiresInRaw) || 3600;

  if (!token || typeof token !== "string") {
    console.error("[Qikink Sandbox Auth Error] Token missing in response payload.");
    throw new QikinkMalformedResponseError("Qikink response missing 'Accesstoken' field.");
  }

  // Buffer: refresh 5 minutes (300 seconds) before actual expiry
  const bufferMs = 300 * 1000;
  const validityMs = Math.max((expiresIn * 1000) - bufferMs, 60 * 1000);

  cachedToken = {
    accessToken: token,
    expiresAt: now + validityMs,
    clientId,
    baseUrl,
  };

  console.log(
    `[Qikink Auth] Retrieved ${mode} access token for ClientId: ${maskedId}. Expires in ${expiresIn}s`
  );

  return token;
}
