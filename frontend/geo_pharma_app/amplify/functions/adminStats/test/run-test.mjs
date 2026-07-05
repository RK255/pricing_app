/**
 * Local functional test for the adminStats function.
 * Exercises: bcrypt verify, JWT sign/verify, rate limiter, cookie parsing,
 *            /login (ok + bad pwd + rate limit), /verify, /stats (auth + 401), /logout.
 *
 * Run with: node --experimental-vm-modules ... or tsx.
 * Sets env vars in-process so no external config needed.
 */
import assert from "node:assert/strict";

// Set required env BEFORE importing the modules that read process.env at load.
const TMP_SECRET = "test-secret-64-char-hex-replacement-for-functional-test-only-xxxxx";
process.env.JWT_SECRET = TMP_SECRET;
process.env.ADMIN_USERNAME = "geo_admin";
process.env.ADMIN_PASSWORD_HASH = await (async () => {
  const bcrypt = await import("bcryptjs");
  return bcrypt.default.hashSync("correct-horse-battery-staple", 12);
})();
process.env.SESSION_TTL_MS = "1800000";
process.env.RATE_LIMIT_MAX = "3"; // lower for faster test
process.env.RATE_LIMIT_WINDOW_MS = "900000";
process.env.CORS_ORIGIN = "";
process.env.COOKIE_DOMAIN = "";
process.env.LAMBDA_TASK_ROOT = process.cwd();

const { verifyPassword, createSession, verifySession, refreshSession, clearSession } =
  await import("../dist/auth.js");
const { rateLimiter } = await import("../dist/rateLimiter.js");
const { handler } = await import("../dist/handler.js");

let pass = 0;
let fail = 0;
function ok(name, cond, extra = "") {
  if (cond) {
    pass++;
    console.log(`  PASS  ${name}`);
  } else {
    fail++;
    console.log(`  FAIL  ${name}  ${extra}`);
  }
}

// ── auth.ts unit checks ─────────────────────────────────────────────
console.log("\n[1] auth.ts — verifyPassword");
ok("correct password accepted", await verifyPassword("geo_admin", "correct-horse-battery-staple"));
ok("wrong password rejected", !(await verifyPassword("geo_admin", "WRONG")));
ok("wrong username rejected", !(await verifyPassword("nobody", "correct-horse-battery-staple")));
ok("empty username rejected", !(await verifyPassword("", "anything")));

console.log("\n[2] auth.ts — createSession / verifySession");
const { token, cookie } = createSession("geo_admin");
ok("token is a string", typeof token === "string" && token.split(".").length === 3);
ok("cookie has HttpOnly", cookie.includes("HttpOnly"));
ok("cookie has Secure", cookie.includes("Secure"));
ok("cookie has SameSite=Strict", cookie.includes("SameSite=Strict"));
ok("cookie has Max-Age=1800", cookie.includes("Max-Age=1800"));
ok("verifySession returns sub", verifySession(token)?.sub === "geo_admin");
ok("verifySession rejects garbage", verifySession("not.a.jwt") === null);
ok("verifySession rejects empty", verifySession("") === null);

console.log("\n[3] auth.ts — refreshSession");
const refreshed = refreshSession(token);
// JWT exp is second-resolution, so a refresh within the same second may
// produce a byte-identical token — that's correct, not a bug. What matters
// is that the refreshed token is valid and carries the same subject.
ok("refresh returns valid token", !!refreshed && typeof refreshed.token === "string");
ok("refreshed token verifies", verifySession(refreshed.token)?.sub === "geo_admin");
ok("refreshed cookie has HttpOnly+Secure", refreshed.cookie.includes("HttpOnly") && refreshed.cookie.includes("Secure"));
ok("refresh rejects bad token", refreshSession("garbage") === null);

console.log("\n[4] auth.ts — clearSession");
const cleared = clearSession();
ok("clear cookie has Max-Age=0", cleared.includes("Max-Age=0"));
ok("clear cookie has HttpOnly", cleared.includes("HttpOnly"));

// ── rateLimiter.ts ──────────────────────────────────────────────────
console.log("\n[5] rateLimiter.ts — sliding window");
rateLimiter.reset("1.2.3.4");
ok("initially not blocked", !rateLimiter.check("1.2.3.4").blocked);
rateLimiter.recordFailure("1.2.3.4");
rateLimiter.recordFailure("1.2.3.4");
ok("2 failures not blocked (max=3)", !rateLimiter.check("1.2.3.4").blocked);
rateLimiter.recordFailure("1.2.3.4");
const blocked = rateLimiter.check("1.2.3.4");
ok("3 failures blocked", blocked.blocked);
ok("Retry-After > 0", blocked.retryAfterSec > 0);
rateLimiter.reset("1.2.3.4");
ok("reset clears history", !rateLimiter.check("1.2.3.4").blocked);
ok("different IP independent", !rateLimiter.check("5.6.7.8").blocked);

// ── handler.ts — end-to-end via simulated Lambda events ─────────────
console.log("\n[6] handler.ts — POST /api/auth/login (good creds)");
const loginEvent = {
  rawPath: "/api/auth/login",
  requestContext: { http: { method: "POST", sourceIp: "9.9.9.9" } },
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ username: "geo_admin", password: "correct-horse-battery-staple" }),
};
const loginRes = await handler(loginEvent);
ok("login 200", loginRes.statusCode === 200, `got ${loginRes.statusCode}`);
ok("login sets Set-Cookie", !!loginRes.headers?.["Set-Cookie"]);
const sessionCookie = loginRes.headers?.["Set-Cookie"];
ok("login body ok=true", loginRes.body === JSON.stringify({ ok: true }));
ok("login no-store cache", loginRes.headers?.["Cache-Control"] === "no-store");

console.log("\n[7] handler.ts — POST /api/auth/login (bad creds)");
rateLimiter.reset("9.9.9.9");
const badLoginRes = await handler({
  rawPath: "/api/auth/login",
  requestContext: { http: { method: "POST", sourceIp: "9.9.9.9" } },
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ username: "geo_admin", password: "WRONG" }),
});
ok("bad login 401", badLoginRes.statusCode === 401);
ok("bad login error message", JSON.parse(badLoginRes.body).error === "Invalid credentials.");

console.log("\n[8] handler.ts — rate limit after 3 failures");
rateLimiter.reset("9.9.9.9");
for (let i = 0; i < 3; i++) {
  await handler({
    rawPath: "/api/auth/login",
    requestContext: { http: { method: "POST", sourceIp: "9.9.9.9" } },
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ username: "geo_admin", password: "WRONG" }),
  });
}
const rateRes = await handler({
  rawPath: "/api/auth/login",
  requestContext: { http: { method: "POST", sourceIp: "9.9.9.9" } },
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ username: "geo_admin", password: "WRONG" }),
});
ok("4th attempt 429", rateRes.statusCode === 429, `got ${rateRes.statusCode}`);
ok("429 has Retry-After header", !!rateRes.headers?.["Retry-After"]);
ok("429 Retry-After is number > 0", Number(rateRes.headers?.["Retry-After"]) > 0);
rateLimiter.reset("9.9.9.9");

console.log("\n[9] handler.ts — GET /api/auth/verify");
const verifyNoCookie = await handler({
  rawPath: "/api/auth/verify",
  requestContext: { http: { method: "GET", sourceIp: "9.9.9.9" } },
  headers: {},
});
ok("verify no cookie → authenticated=false", JSON.parse(verifyNoCookie.body).authenticated === false);
const verifyWithCookie = await handler({
  rawPath: "/api/auth/verify",
  requestContext: { http: { method: "GET", sourceIp: "9.9.9.9" } },
  headers: { cookie: sessionCookie },
});
ok("verify with cookie → authenticated=true", JSON.parse(verifyWithCookie.body).authenticated === true);

console.log("\n[10] handler.ts — GET /api/admin/stats");
const statsNoAuth = await handler({
  rawPath: "/api/admin/stats",
  requestContext: { http: { method: "GET", sourceIp: "9.9.9.9" } },
  headers: {},
});
ok("stats no auth → 401", statsNoAuth.statusCode === 401, `got ${statsNoAuth.statusCode}`);
ok("stats 401 body has error", JSON.parse(statsNoAuth.body).error === "Unauthorized.");

const statsAuthed = await handler({
  rawPath: "/api/admin/stats",
  requestContext: { http: { method: "GET", sourceIp: "9.9.9.9" } },
  headers: { cookie: sessionCookie },
});
ok("stats authed → 200", statsAuthed.statusCode === 200, `got ${statsAuthed.statusCode}`);
ok("stats authed → no-store cache", statsAuthed.headers?.["Cache-Control"] === "no-store");
ok("stats authed → Set-Cookie refreshed", !!statsAuthed.headers?.["Set-Cookie"]);
const statsJson = JSON.parse(statsAuthed.body);
ok("stats body is real JSON object", typeof statsJson === "object" && statsJson !== null);
ok("stats body has summary", !!statsJson.summary && typeof statsJson.summary === "object");
ok("stats body has us_entities", statsJson.summary.us_entities === 27937, `got ${statsJson.summary.us_entities}`);

console.log("\n[11] handler.ts — POST /api/auth/logout");
const logoutRes = await handler({
  rawPath: "/api/auth/logout",
  requestContext: { http: { method: "POST", sourceIp: "9.9.9.9" } },
  headers: {},
});
ok("logout 200", logoutRes.statusCode === 200);
ok("logout Set-Cookie Max-Age=0", (logoutRes.headers?.["Set-Cookie"] ?? "").includes("Max-Age=0"));

console.log("\n[12] handler.ts — unknown route → 404");
const notFound = await handler({
  rawPath: "/api/unknown",
  requestContext: { http: { method: "GET", sourceIp: "9.9.9.9" } },
  headers: {},
});
ok("unknown → 404", notFound.statusCode === 404);

console.log("\n[13] handler.ts — OPTIONS preflight → 204");
const preflight = await handler({
  rawPath: "/api/auth/login",
  requestContext: { http: { method: "OPTIONS", sourceIp: "9.9.9.9" } },
  headers: { origin: "https://example.com" },
});
ok("preflight 204", preflight.statusCode === 204);
ok("preflight has ACA-Credentials", preflight.headers?.["Access-Control-Allow-Credentials"] === "true");

// ── summary ─────────────────────────────────────────────────────────
console.log(`\n──────────────────────────────────────────────`);
console.log(`RESULT: ${pass} passed, ${fail} failed`);
console.log(`──────────────────────────────────────────────`);
if (fail > 0) process.exit(1);
