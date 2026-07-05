# adminStats — Protected Admin Stats API (Amplify Gen 2 Function)

Serves `completeness_stats.json` behind bcrypt + JWT authentication.

## Routes

| Method | Path               | Auth     | Purpose                          |
|--------|--------------------|----------|----------------------------------|
| POST   | /api/auth/login    | none     | Verify credentials, set cookie   |
| POST   | /api/auth/logout   | cookie   | Clear session cookie             |
| GET    | /api/auth/verify   | cookie   | Check session validity           |
| GET    | /api/admin/stats   | cookie   | Return completeness_stats.json   |
| OPTIONS| /api/*             | none     | CORS preflight (204)             |

## Security

- **bcrypt** (>=12 rounds) password verification, constant-time username compare
- **JWT** (HS256, 30-min expiry) session tokens
- **HTTP-only + Secure + SameSite=Strict** cookies
- **Per-IP rate limiting**: 5 failed logins / 15 min → 429 + Retry-After
- **Sliding expiration**: each `/stats` call reissues a fresh cookie
- **Cache-Control: no-store** on all sensitive responses
- Stats file lives in `data/` (server-side, bundled into the Lambda) — NOT in `public/`

## Files

```
adminStats/
├── handler.ts        # Unified Lambda handler (routes by path+method)
├── auth.ts           # bcrypt verify, JWT sign/verify, cookie builder
├── rateLimiter.ts    # In-memory sliding-window IP limiter
├── data/
│   └── completeness_stats.json   # Private stats file (NOT in public/)
├── test/
│   └── run-test.mjs  # Functional test (48 assertions)
├── package.json
├── tsconfig.json
├── .env.example      # Documents required env vars (no real values)
└── .gitignore
```

## Environment variables

See `.env.example`. Set in Amplify Console → Environment variables (or `amplify/.env` for sandbox):

| Variable              | Required | Example                          |
|-----------------------|----------|----------------------------------|
| ADMIN_USERNAME        | yes      | geo_admin                        |
| ADMIN_PASSWORD_HASH   | yes      | $2b$12$... (bcrypt, 12 rounds)   |
| JWT_SECRET            | yes      | 64-char hex (openssl rand -hex 32)|
| SESSION_TTL_MS        | no       | 1800000 (30 min, default)        |
| RATE_LIMIT_MAX        | no       | 5 (default)                      |
| RATE_LIMIT_WINDOW_MS  | no       | 900000 (15 min, default)         |
| COOKIE_DOMAIN         | no       | .your-amplify-domain.amplifyapp.com |
| CORS_ORIGIN           | no       | https://main.dXXX.amplifyapp.com |

### Generate the bcrypt hash

```bash
node -e "const bcrypt=require('bcryptjs');console.log(bcrypt.hashSync('YOUR_PASSWORD',12))"
```

### Generate the JWT secret

```bash
openssl rand -hex 32
```

## Local test

```bash
cd amplify/functions/adminStats
npm install
npx tsc -p tsconfig.json     # build to dist/
node test/run-test.mjs        # 48 assertions, exit 0 on pass
```

The test sets all env vars in-process (including a real bcrypt hash) and
exercises: password verify, JWT sign/verify/refresh, cookie attributes,
rate limiting (429 + Retry-After), login/logout/verify/stats endpoints,
401 on unauthenticated stats, CORS preflight, and that the real
`completeness_stats.json` is served when authenticated.

## Deploy notes

1. Amplify Console → Environment variables: set all 8 vars above.
2. Amplify Console → Rewrites & redirects:
   `Source: /api/<*>` → `Target: https://<function-url>/api/<*>` → `Type: 200 (proxy)`
3. The stats file is bundled at build time under `data/` relative to the
   function handler. `loadPrivateStats()` checks several candidate paths
   (`LAMBDA_TASK_ROOT/data`, `cwd/data`, `/opt/data`) for robustness.

## Limitations

- In-memory rate limiter is per-Lambda-instance (sufficient for low-traffic
  admin). For higher traffic, swap for DynamoDB-backed atomic counter.
- Single admin user (env-var credentials). JWT `sub` already supports
  multi-user if a user table is added later.
- `SameSite=Strict` blocks cross-site top-level navigations — acceptable for
  an admin panel; add a double-submit CSRF token if cross-site POST is needed.
