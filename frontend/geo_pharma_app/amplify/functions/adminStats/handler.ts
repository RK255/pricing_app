import type { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from "aws-lambda";
import { verifyPassword, createSession, verifySession, clearSession, refreshSession } from "./auth.js";
import { rateLimiter } from "./rateLimiter.js";

/**
 * Unified Amplify Function handler for the protected admin stats API.
 *
 * Routes:
 *   POST /api/auth/login   — verify credentials, set session cookie
 *   POST /api/auth/logout  — clear session cookie
 *   GET  /api/auth/verify  — check if current session is valid (for route guard)
 *   GET  /api/admin/stats  — return completeness_stats.json (auth required)
 *
 * Security:
 *   - bcrypt (12 rounds) password verification, constant-time username compare
 *   - JWT session tokens (HS256, 30-min expiry) in HTTP-only + Secure + SameSite=Strict cookies
 *   - Per-IP rate limiting (5 failed attempts / 15 min) with Retry-After header
 *   - Stats file read from a private server-side location (never in public/)
 *   - Cache-Control: no-store on all sensitive responses
 */
export const handler = async (
  event: APIGatewayProxyEventV2,
): Promise<APIGatewayProxyResultV2> => {
  const { rawPath, requestContext, headers, body, cookies } = event;
  const httpMethod = requestContext?.http?.method ?? "";
  const path = rawPath ?? "";

  // Client IP: trust X-Forwarded-For first entry, fall back to source IP.
  const xff = headers?.["x-forwarded-for"] ?? headers?.["X-Forwarded-For"] ?? "";
  const clientIp =
    (typeof xff === "string" ? xff.split(",")[0] : "")?.trim() ||
    requestContext?.http?.sourceIp ||
    "unknown";

  const origin = headers?.origin ?? headers?.Origin ?? "";

  // ── CORS + base headers ───────────────────────────────────────────
  const corsOrigin = process.env.CORS_ORIGIN ?? "";
  // If CORS_ORIGIN is unset, reflect the request origin (same-origin proxy case).
  const allowOrigin = corsOrigin || (origin ? String(origin) : "");
  const baseHeaders: Record<string, string> = {
    "Access-Control-Allow-Credentials": "true",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Vary": "Origin",
  };
  if (allowOrigin) baseHeaders["Access-Control-Allow-Origin"] = allowOrigin;

  // Preflight
  if (httpMethod === "OPTIONS") {
    return { statusCode: 204, headers: baseHeaders };
  }

  try {
    // ── POST /api/auth/login ─────────────────────────────────────────
    if (path === "/api/auth/login" && httpMethod === "POST") {
      const rate = rateLimiter.check(clientIp);
      if (rate.blocked) {
        return {
          statusCode: 429,
          headers: {
            ...baseHeaders,
            "Content-Type": "application/json",
            "Retry-After": String(rate.retryAfterSec),
            "Cache-Control": "no-store",
          },
          body: JSON.stringify({
            error: `Too many attempts. Try again in ${rate.retryAfterSec}s.`,
          }),
        };
      }

      let parsed: { username?: string; password?: string } = {};
      try {
        parsed = JSON.parse(body ?? "{}");
      } catch {
        return json(400, { error: "Invalid JSON body." }, baseHeaders);
      }
      const { username, password } = parsed;
      if (!username || !password) {
        return json(400, { error: "Username and password required." }, baseHeaders);
      }

      const valid = await verifyPassword(username, password);
      if (!valid) {
        rateLimiter.recordFailure(clientIp);
        return json(401, { error: "Invalid credentials." }, baseHeaders);
      }

      rateLimiter.reset(clientIp);
      const { cookie } = createSession(username);
      return {
        statusCode: 200,
        headers: {
          ...baseHeaders,
          "Content-Type": "application/json",
          "Set-Cookie": cookie,
          "Cache-Control": "no-store",
        },
        body: JSON.stringify({ ok: true }),
      };
    }

    // ── POST /api/auth/logout ────────────────────────────────────────
    if (path === "/api/auth/logout" && httpMethod === "POST") {
      const cookie = clearSession();
      return {
        statusCode: 200,
        headers: {
          ...baseHeaders,
          "Content-Type": "application/json",
          "Set-Cookie": cookie,
          "Cache-Control": "no-store",
        },
        body: JSON.stringify({ ok: true }),
      };
    }

    // ── GET /api/auth/verify ─────────────────────────────────────────
    if (path === "/api/auth/verify" && httpMethod === "GET") {
      const cookieHeader = headerVal(headers, "cookie");
      const token = cookieHeader
        ? parseCookies(cookieHeader).session
        : cookies?.find((c) => c.startsWith("session="))?.split("=").slice(1).join("=");
      const session = token ? verifySession(token) : null;
      return json(200, { authenticated: !!session }, baseHeaders);
    }

    // ── GET /api/admin/stats ─────────────────────────────────────────
    if (path === "/api/admin/stats" && httpMethod === "GET") {
      const cookieHeader = headerVal(headers, "cookie");
      const token = cookieHeader
        ? parseCookies(cookieHeader).session
        : cookies?.find((c) => c.startsWith("session="))?.split("=").slice(1).join("=");
      const session = token ? verifySession(token) : null;
      if (!session) {
        return json(401, { error: "Unauthorized." }, baseHeaders);
      }

      const stats = await loadPrivateStats();

      // Sliding expiration: refresh the session cookie on each successful stats fetch.
      const refreshed = token ? refreshSession(token) : null;
      const responseHeaders: Record<string, string> = {
        ...baseHeaders,
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
      };
      if (refreshed) responseHeaders["Set-Cookie"] = refreshed.cookie;

      return {
        statusCode: 200,
        headers: responseHeaders,
        body: stats,
      };
    }

    return json(404, { error: "Not found." }, baseHeaders);
  } catch (err) {
    console.error("adminStats handler error:", err);
    return json(500, { error: "Internal error." }, baseHeaders);
  }
};

// ── helpers ──────────────────────────────────────────────────────────

function json(
  status: number,
  bodyObj: unknown,
  headers: Record<string, string>,
): APIGatewayProxyResultV2 {
  return {
    statusCode: status,
    headers: { ...headers, "Content-Type": "application/json", "Cache-Control": "no-store" },
    body: JSON.stringify(bodyObj),
  };
}

/** Case-insensitive header lookup (API Gateway lowercases, but be safe). */
function headerVal(
  headers: APIGatewayProxyEventV2["headers"],
  name: string,
): string | undefined {
  if (!headers) return undefined;
  const lower = name.toLowerCase();
  for (const [k, v] of Object.entries(headers)) {
    if (k.toLowerCase() === lower) return typeof v === "string" ? v : undefined;
  }
  return undefined;
}

function parseCookies(header: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const part of header.split(";")) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const k = trimmed.slice(0, eq).trim();
    const v = trimmed.slice(eq + 1).trim();
    try {
      out[decodeURIComponent(k)] = decodeURIComponent(v);
    } catch {
      out[k] = v;
    }
  }
  return out;
}

/**
 * Load completeness_stats.json from a private, non-public location.
 *
 * In Lambda, the file is bundled at build time relative to the function's
 * task root. We check several candidate paths to remain robust across
 * local sandbox and deployed Lambda environments:
 *   1. <TASK_ROOT>/data/completeness_stats.json   (Amplify bundles it here)
 *   2. <TASK_ROOT>/functions/adminStats/data/completeness_stats.json
 *   3. ./data/completeness_stats.json              (relative to handler)
 *   4. /opt/data/completeness_stats.json           (Lambda layer fallback)
 */
async function loadPrivateStats(): Promise<string> {
  const fs = await import("node:fs/promises");
  const nodePath = await import("node:path");
  const file = "completeness_stats.json";
  const taskRoot = process.env.LAMBDA_TASK_ROOT ?? process.cwd();
  const candidates = [
    nodePath.join(taskRoot, "data", file),
    nodePath.join(taskRoot, "functions", "adminStats", "data", file),
    nodePath.join(process.cwd(), "data", file),
    nodePath.join(process.cwd(), "functions", "adminStats", "data", file),
    nodePath.join("/opt", "data", file),
  ];

  for (const p of candidates) {
    try {
      return await fs.readFile(p, "utf-8");
    } catch {
      // try next candidate
    }
  }
  throw new Error(
    `completeness_stats.json not found in any candidate location: ${candidates.join(", ")}`,
  );
}
