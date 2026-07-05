import bcrypt from "bcryptjs";
import jwt, { type JwtPayload } from "jsonwebtoken";

/**
 * Auth module for the protected admin stats endpoint.
 *
 * - bcrypt (>=12 rounds) password verification with constant-time username compare
 *   and timing-equalized bcrypt on wrong username (prevents username enumeration).
 * - JWT session tokens (HS256) with configurable TTL (default 30 min).
 * - HTTP-only + Secure + SameSite=Strict cookies.
 * - Sliding-window session refresh on each successful API call.
 */

const JWT_SECRET = process.env.JWT_SECRET ?? "";
const SESSION_TTL_MS = parseInt(process.env.SESSION_TTL_MS ?? "1800000", 10);
const COOKIE_DOMAIN = process.env.COOKIE_DOMAIN ?? "";
const JWT_ALG = "HS256" as const;

// Dummy hash used to equalize timing when the username is wrong, so an
// attacker cannot enumerate usernames by observing response latency.
// The $2b$12$ prefix + 53 chars of filler is a valid bcrypt salt shape
// that bcrypt.compare will still process (~250ms) before returning false.
const DUMMY_HASH = "$2b$12$" + "x".repeat(53);

if (!JWT_SECRET) {
  // Fail fast at cold start rather than silently signing with an empty key.
  // In local sandbox this is a no-op warning; in Lambda the first request
  // that calls createSession/verifySession will throw.
  console.warn("[auth] JWT_SECRET is not set — session sign/verify will fail.");
}

export interface SessionPayload {
  sub: string;
  iat: number;
  exp: number;
}

/**
 * Verify admin credentials.
 *
 * Uses constant-time username comparison to prevent timing attacks, and
 * always runs bcrypt (against a dummy hash on username mismatch) so the
 * response time does not leak whether the username exists.
 */
export async function verifyPassword(username: string, password: string): Promise<boolean> {
  const expectedUser = process.env.ADMIN_USERNAME ?? "";
  const userMatch = safeEqualString(username, expectedUser);
  if (!userMatch) {
    // Burn ~250ms so the response time matches a real password check.
    await bcrypt.compare(password, DUMMY_HASH).catch(() => false);
    return false;
  }
  const hash = process.env.ADMIN_PASSWORD_HASH ?? "";
  if (!hash || !hash.startsWith("$2")) {
    // No hash configured — do not allow login.
    return false;
  }
  return bcrypt.compare(password, hash);
}

/**
 * Create a signed JWT session token and the Set-Cookie header value.
 */
export function createSession(username: string): { token: string; cookie: string } {
  if (!JWT_SECRET) throw new Error("JWT_SECRET is not configured");
  const now = Date.now();
  const token = jwt.sign(
    { sub: username } satisfies Partial<SessionPayload>,
    JWT_SECRET,
    {
      algorithm: JWT_ALG,
      expiresIn: Math.floor(SESSION_TTL_MS / 1000),
    },
  );
  const cookie = buildCookie("session", token, SESSION_TTL_MS / 1000);
  return { token, cookie };
}

/**
 * Verify a session token. Returns the payload if valid & unexpired, else null.
 */
export function verifySession(token: string): SessionPayload | null {
  if (!JWT_SECRET || !token) return null;
  try {
    const payload = jwt.verify(token, JWT_SECRET, {
      algorithms: [JWT_ALG],
    }) as JwtPayload & Partial<SessionPayload>;
    if (typeof payload.exp !== "number") return null;
    if (payload.exp * 1000 < Date.now()) return null;
    if (typeof payload.sub !== "string") return null;
    return { sub: payload.sub, iat: payload.iat ?? 0, exp: payload.exp };
  } catch {
    return null;
  }
}

/**
 * Refresh a valid session: re-sign with a new expiry, returning a fresh
 * Set-Cookie header. Used for sliding-window expiration on /api/admin/stats.
 * Returns null if the input token is invalid/expired.
 */
export function refreshSession(token: string): { token: string; cookie: string } | null {
  const session = verifySession(token);
  if (!session) return null;
  return createSession(session.sub);
}

/**
 * Build a cookie header value that clears the session (Max-Age=0).
 */
export function clearSession(): string {
  return buildCookie("session", "", 0);
}

// ── internal helpers ────────────────────────────────────────────────

function buildCookie(name: string, value: string, maxAgeSec: number): string {
  const parts = [
    `${name}=${encodeURIComponent(value)}`,
    "Path=/",
    `Max-Age=${Math.floor(maxAgeSec)}`,
    "HttpOnly",
    "Secure",
    "SameSite=Strict",
  ];
  if (COOKIE_DOMAIN) parts.push(`Domain=${COOKIE_DOMAIN}`);
  return parts.join("; ");
}

/**
 * Constant-time string comparison to prevent timing-based username enumeration.
 * Returns true iff the strings are equal AND of equal length.
 */
function safeEqualString(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}
