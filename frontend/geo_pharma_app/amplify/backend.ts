import { defineBackend } from '@aws-amplify/backend';
import { function as amplifiedFunction } from '@aws-amplify/backend/function';

/**
 * Amplify Gen 2 backend definition for the Geo Pharma admin panel.
 *
 * Auth is implemented custom (bcrypt + JWT + HTTP-only cookie) inside the
 * `admin-auth` function — no Cognito is used, hence `auth: undefined`.
 *
 * The single `adminStats` function handles four routes by path:
 *   POST /api/auth/login    — verify credentials, set session cookie
 *   POST /api/auth/logout   — clear session cookie
 *   GET  /api/auth/verify   — check current session validity
 *   GET  /api/admin/stats   — return completeness_stats.json (auth required)
 *
 * Keeping all auth endpoints in one function means one cold start, shared
 * in-memory rate-limiter state, and one copy of the bcrypt/JWT deps.
 *
 * The stats file (`completeness_stats.json`) is bundled with the function at
 * `amplify/functions/adminStats/data/` — it is NOT in `public/`, so it is
 * never served as a static, world-readable asset. The only way to reach it
 * is through the authenticated `GET /api/admin/stats` endpoint.
 *
 * A rewrite rule proxies `/api/*` from the Amplify hosting CDN to this
 * function URL (configured below and/or in Amplify Console → Rewrites).
 */
const adminStatsFunction = amplifiedFunction('adminStats', {
  entry: './functions/adminStats/handler.ts',
  runtime: 20,            // Node 20
  memoryMB: 256,
  timeoutSeconds: 10,
});

defineBackend({
  auth: undefined,         // Custom auth — no Cognito needed
  functions: [adminStatsFunction],
});

// Rewrite: /api/* → adminStats function URL.
// This makes `fetch('/api/auth/login')` and `fetch('/api/admin/stats')` from
// the browser resolve to the function instead of the SPA's index.html.
// (If the Gen 2 `addRewrite` API is unavailable in your CLI version, configure
//  the equivalent rule in Amplify Console → App settings → Rewrites & redirects:
//  Source: /api/<*>  Target: https://<function-url>/api/<*>  Type: 200 (proxy).)
adminStatsFunction.addRewrite({
  source: '/api/<*>',
  target: '/api/<*>',
});
