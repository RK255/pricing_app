import { useEffect, useState, useCallback, type FormEvent } from "react";
import { Navigate, useNavigate, useLocation } from "react-router";
import { Lock, User, Eye, EyeOff, AlertCircle, Loader2, ShieldAlert } from "lucide-react";
import { Header } from "./Header";
import { Button } from "./ui/button";

// ════════════════════════════════════════════════════════════════════════════
// AdminLogin — /admin/login
// ════════════════════════════════════════════════════════════════════════════
// Self-contained login page for the Geo Pharma admin panel.
//
// Matches the architecture in /tmp/admin_panel/auth_architecture_spec.md:
//   • POST /api/auth/login  — verify credentials, server sets HTTP-only cookie
//   • GET  /api/auth/verify — check whether the current session is valid
//   • On success  → redirect to /admin
//   • If already authenticated on mount → redirect to /admin
//   • Rate-limit warning surfaces after 4 failed attempts (the server enforces
//     the real 5/15-min limit and returns 429 on the 5th failure; we show a
//     client-side warning starting at attempt 4 so the user is warned before
//     the hard lockout kicks in).
//
// The session token lives in an HTTP-only cookie set by the server, so JS can
// never read it. We only track an `isAuthenticated` boolean here.
// ════════════════════════════════════════════════════════════════════════════

const RATE_LIMIT_WARN_THRESHOLD = 4; // warn the user at/after this many failures

type AuthState =
  | { status: "checking" }          // initial /verify call in flight
  | { status: "anonymous" }         // not authenticated, show the form
  | { status: "authenticated" };    // authenticated → will redirect

interface LoginResult {
  ok: boolean;
  error?: string;
  status?: number;
}

async function checkAuth(): Promise<boolean> {
  try {
    const r = await fetch("/api/auth/verify", { credentials: "include" });
    if (!r.ok) return false;
    const d = (await r.json()) as { authenticated?: boolean };
    return d.authenticated === true;
  } catch {
    return false;
  }
}

async function submitLogin(username: string, password: string): Promise<LoginResult> {
  try {
    const r = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ username, password }),
    });

    if (r.status === 429) {
      const d = (await r.json().catch(() => ({}))) as { error?: string };
      return { ok: false, status: 429, error: d.error ?? "Too many attempts. Please wait and try again." };
    }

    if (!r.ok) {
      const d = (await r.json().catch(() => ({}))) as { error?: string };
      return { ok: false, status: r.status, error: d.error ?? "Invalid credentials." };
    }

    return { ok: true };
  } catch {
    return { ok: false, error: "Network error. Please check your connection and try again." };
  }
}

export function AdminLogin() {
  const navigate = useNavigate();
  const location = useLocation();

  // Where to send the user after a successful login. ProtectedRoute stores the
  // originally-requested path in location.state.from; fall back to /admin.
  const from =
    (location.state as { from?: { pathname?: string } } | null)?.from?.pathname ?? "/admin";

  const [authState, setAuthState] = useState<AuthState>({ status: "checking" });

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [failedAttempts, setFailedAttempts] = useState(0);

  // On mount: check whether the user already has a valid session.
  // If so, bounce them straight to /admin (reverse guard).
  const verify = useCallback(async () => {
    const authed = await checkAuth();
    setAuthState(authed ? { status: "authenticated" } : { status: "anonymous" });
  }, []);

  useEffect(() => {
    void verify();
  }, [verify]);

  // Already logged in → redirect to /admin.
  if (authState.status === "authenticated") {
    return <Navigate to="/admin" replace />;
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);
    setSubmitting(true);

    const result = await submitLogin(username.trim(), password);

    if (result.ok) {
      setSubmitting(false);
      navigate(from, { replace: true });
      return;
    }

    setSubmitting(false);
    setError(result.error ?? "Login failed.");

    // Track failures client-side so we can warn before the server's hard limit.
    if (result.status === 429) {
      // Server already locked us out — pin the counter at/above the threshold.
      setFailedAttempts((n) => Math.max(n + 1, RATE_LIMIT_WARN_THRESHOLD));
    } else {
      setFailedAttempts((n) => n + 1);
    }

    // Clear the password field on failure but keep the username for convenience.
    setPassword("");
  };

  const showRateLimitWarning = failedAttempts >= RATE_LIMIT_WARN_THRESHOLD;

  // While the initial /verify check is in flight, render a minimal loading
  // state using the same dark tokens as the rest of the app.
  if (authState.status === "checking") {
    return (
      <div className="min-h-screen bg-white dark:bg-[#05050f] flex items-center justify-center">
        <div className="h-8 w-8 border-2 border-gray-300 dark:border-gray-700 border-t-cyan-400 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white dark:bg-[#05050f]">
      <Header />
      <main className="flex items-center justify-center px-4 py-16">
        <div className="w-full max-w-md">
          <div className="bg-gray-50 dark:bg-[#0a0a14] border border-gray-200 dark:border-gray-800 rounded-2xl p-8 shadow-lg shadow-black/10 dark:shadow-black/20">
            {/* Lock icon + title */}
            <div className="flex flex-col items-center mb-6">
              <div className="w-12 h-12 rounded-full bg-cyan-500/10 flex items-center justify-center mb-3">
                <Lock className="w-6 h-6 text-cyan-400" />
              </div>
              <h1 className="text-xl font-bold text-gray-900 dark:text-white">Admin Login</h1>
              <p className="text-xs text-gray-500 mt-1">Geo Pharma admin access</p>
            </div>

            {/* Error banner */}
            {error && (
              <div className="mb-4 flex items-start gap-2 rounded-lg bg-red-500/10 border border-red-500/30 px-3 py-2">
                <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                <span className="text-sm text-red-400">{error}</span>
              </div>
            )}

            {/* Rate-limit warning — appears after 4 failed attempts */}
            {showRateLimitWarning && (
              <div className="mb-4 flex items-start gap-2 rounded-lg bg-amber-500/10 border border-amber-500/30 px-3 py-2">
                <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <span className="text-sm text-amber-400">
                  Multiple failed attempts detected. For security, continued failures will
                  temporarily lock this IP out. Please verify your credentials carefully.
                </span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Username */}
              <div>
                <label
                  htmlFor="admin-login-username"
                  className="block text-xs text-gray-500 uppercase tracking-wider mb-1.5"
                >
                  Username
                </label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                  <input
                    id="admin-login-username"
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    disabled={submitting}
                    autoComplete="username"
                    autoFocus
                    required
                    className="w-full rounded-lg bg-white dark:bg-white/5 border border-gray-200 dark:border-gray-800 pl-10 pr-3 py-2.5 text-sm text-gray-900 dark:text-white placeholder-gray-500 focus:border-cyan-400 focus:outline-none focus:ring-1 focus:ring-cyan-400 transition-colors disabled:opacity-60"
                    placeholder="admin"
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <label
                  htmlFor="admin-login-password"
                  className="block text-xs text-gray-500 uppercase tracking-wider mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                  <input
                    id="admin-login-password"
                    type={showPwd ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={submitting}
                    autoComplete="current-password"
                    required
                    className="w-full rounded-lg bg-white dark:bg-white/5 border border-gray-200 dark:border-gray-800 pl-10 pr-10 py-2.5 text-sm text-gray-900 dark:text-white placeholder-gray-500 focus:border-cyan-400 focus:outline-none focus:ring-1 focus:ring-cyan-400 transition-colors disabled:opacity-60"
                    placeholder="••••••••"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPwd((s) => !s)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-300 dark:hover:text-gray-200 transition-colors"
                    tabIndex={-1}
                    aria-label={showPwd ? "Hide password" : "Show password"}
                  >
                    {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Submit — uses the shared Button component with a cyan accent override */}
              <Button
                type="submit"
                disabled={submitting || !username || !password}
                className="w-full rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 disabled:cursor-not-allowed text-white font-medium py-2.5 h-auto text-sm transition-colors"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Signing in…
                  </>
                ) : (
                  "Sign In"
                )}
              </Button>
            </form>
          </div>

          <p className="text-center text-xs text-gray-600 dark:text-gray-500 mt-4">
            Protected · Access restricted to authorized administrators
          </p>
        </div>
      </main>
    </div>
  );
}

export default AdminLogin;
