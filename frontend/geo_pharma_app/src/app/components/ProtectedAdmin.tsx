import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useRef,
  type ReactNode,
} from "react";
import { Navigate, useLocation, useNavigate } from "react-router";
import { Loader2 } from "lucide-react";

// ════════════════════════════════════════════════════════════════════════════
// ProtectedAdmin — session-guarded wrapper for the /admin route
// ════════════════════════════════════════════════════════════════════════════
//
// Responsibilities:
//   1. On mount, call GET /api/auth/verify (credentials: include) to verify the
//      HTTP-only session cookie. While the check is in flight, render a spinner.
//   2. If the session is invalid or absent, redirect to /admin/login (preserving
//      the intended destination for post-login redirect).
//   3. If valid, render children (AdminPanel) and expose a `logout` function via
//      context so descendants can trigger logout without prop-drilling.
//   4. Enforce a 30-minute inactivity timeout. A sliding timer is reset on user
//      activity (pointer/keyboard/scroll/touch). When it elapses, logout fires
//      automatically and the user is redirected to /admin/login.
//   5. `logout()` POSTs to /api/auth/logout (credentials: include) which tells
//      the server to clear the session cookie (Set-Cookie: Max-Age=0), then
//      clears local state and redirects.
//
// The token itself lives in an HttpOnly cookie and is never visible to JS; this
// component only tracks an `isAuthenticated` boolean. The server-side endpoint
// remains the authoritative gate — this wrapper is UX + defense-in-depth.

/** Endpoint that returns `{ authenticated: boolean }` for the current cookie. */
const AUTH_CHECK_URL = "/api/auth/verify";
/** Endpoint that clears the session cookie (server sets Max-Age=0). */
const AUTH_LOGOUT_URL = "/api/auth/logout";
/** Inactivity timeout before automatic logout (30 minutes). */
const INACTIVITY_TIMEOUT_MS = 30 * 60 * 1000;
/** Where to send unauthenticated admin visitors. */
const LOGIN_PATH = "/admin/login";
/** Where to send users after logout (or timeout). */
const LOGOUT_REDIRECT = "/admin/login";

// ─── Session context ─────────────────────────────────────────────────────────
// Exposed to children so AdminPanel's header can render a Logout button without
// receiving props. Children call `useAdminSession()` to access `logout`.

interface AdminSessionValue {
  /** Whether the current session is valid. False during/after logout. */
  isAuthenticated: boolean;
  /** True only during the initial mount verification call. */
  isChecking: boolean;
  /** POST /api/auth/logout, clear local state, redirect to login. */
  logout: () => Promise<void>;
}

const AdminSessionContext = createContext<AdminSessionValue | undefined>(undefined);

/**
 * Access the admin session provided by <ProtectedAdmin>.
 * Throws if used outside a <ProtectedAdmin> wrapper.
 */
export function useAdminSession(): AdminSessionValue {
  const ctx = useContext(AdminSessionContext);
  if (!ctx) {
    throw new Error("useAdminSession must be used within <ProtectedAdmin>");
  }
  return ctx;
}

// ─── Activity-tracking events ────────────────────────────────────────────────
// Any of these resets the inactivity timer. We use passive listeners so they
// never block scrolling or touch.
const ACTIVITY_EVENTS: Array<keyof WindowEventMap> = [
  "mousemove",
  "mousedown",
  "keydown",
  "scroll",
  "touchstart",
  "click",
];

// ─── Component ───────────────────────────────────────────────────────────────

interface ProtectedAdminProps {
  children: ReactNode;
}

export function ProtectedAdmin({ children }: ProtectedAdminProps) {
  const navigate = useNavigate();
  const location = useLocation();

  // `isChecking` is true only during the initial /api/auth/verify call on mount.
  const [isChecking, setIsChecking] = useState(true);
  // `isAuthenticated` is the verified session state. It starts false and is
  // set true only after the check endpoint confirms a valid session.
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  // Inactivity timer ref. Stored as a ref so activity listeners can reset it
  // without causing re-renders.
  const inactivityTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ── Logout ─────────────────────────────────────────────────────────────────
  // Calls the server to clear the cookie (the server sets Max-Age=0, HttpOnly,
  // etc.), clears local state, tears down the inactivity timer, and redirects.
  const logout = useCallback(async () => {
    // Tear down the inactivity timer first so no race fires during teardown.
    if (inactivityTimerRef.current) {
      clearTimeout(inactivityTimerRef.current);
      inactivityTimerRef.current = null;
    }
    // Clear local auth state immediately so the UI doesn't briefly show the
    // protected content while the network request is in flight.
    setIsAuthenticated(false);

    try {
      await fetch(AUTH_LOGOUT_URL, {
        method: "POST",
        credentials: "include",
        // No body needed — the server clears whatever cookie is present.
      });
    } catch {
      // Network failure during logout is non-fatal: we've already cleared
      // local state. The cookie will eventually expire on its own (Max-Age).
      // We still redirect so the user is not stuck on a stale admin view.
    } finally {
      navigate(LOGOUT_REDIRECT, { replace: true });
    }
  }, [navigate]);

  // ── Inactivity timer management ────────────────────────────────────────────
  // scheduleTimeout: (re)arm the 30-min timer. On fire, call logout.
  const scheduleTimeout = useCallback(() => {
    if (inactivityTimerRef.current) {
      clearTimeout(inactivityTimerRef.current);
    }
    inactivityTimerRef.current = setTimeout(() => {
      // Inactivity timeout reached — log out automatically.
      void logout();
    }, INACTIVITY_TIMEOUT_MS);
  }, [logout]);

  // ── Mount: verify session ──────────────────────────────────────────────────
  // Single check on mount. If the session is valid, we render children and arm
  // the inactivity timer. If not, we redirect to /admin/login.
  useEffect(() => {
    let cancelled = false;
    setIsChecking(true);

    fetch(AUTH_CHECK_URL, { credentials: "include" })
      .then((r) => {
        // A 401/403 means no session — treat as not authenticated.
        if (!r.ok) return { authenticated: false };
        return r.json().catch(() => ({ authenticated: false }));
      })
      .then((data: { authenticated?: boolean }) => {
        if (cancelled) return;
        const ok = data?.authenticated === true;
        setIsAuthenticated(ok);
        setIsChecking(false);
        if (ok) {
          scheduleTimeout();
        }
      })
      .catch(() => {
        if (cancelled) return;
        // Network error during check — fail closed (treat as unauthenticated).
        setIsAuthenticated(false);
        setIsChecking(false);
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Activity listeners: reset the inactivity timer ─────────────────────────
  // Only active when authenticated. Each user interaction re-arms the 30-min
  // timer, implementing sliding inactivity expiration on the client side.
  useEffect(() => {
    if (!isAuthenticated) return;

    // Re-arm on every activity event. Passive + non-capturing so we never
    // interfere with page performance.
    const resetOnActivity = () => scheduleTimeout();
    ACTIVITY_EVENTS.forEach((evt) =>
      window.addEventListener(evt, resetOnActivity, { passive: true }),
    );

    // Also re-arm when the tab regains focus or visibility (returning from
    // background) so backgrounded tabs don't silently expire mid-use.
    const resetOnFocus = () => scheduleTimeout();
    window.addEventListener("focus", resetOnFocus);
    document.addEventListener("visibilitychange", resetOnFocus);

    return () => {
      ACTIVITY_EVENTS.forEach((evt) =>
        window.removeEventListener(evt, resetOnActivity),
      );
      window.removeEventListener("focus", resetOnFocus);
      document.removeEventListener("visibilitychange", resetOnFocus);
    };
  }, [isAuthenticated, scheduleTimeout]);

  // ── Cleanup timer on unmount ───────────────────────────────────────────────
  useEffect(() => {
    return () => {
      if (inactivityTimerRef.current) {
        clearTimeout(inactivityTimerRef.current);
        inactivityTimerRef.current = null;
      }
    };
  }, []);

  // ── Render ─────────────────────────────────────────────────────────────────

  // 1) Loading: initial session check in flight.
  if (isChecking) {
    return (
      <div className="min-h-screen bg-white dark:bg-[#05050f] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 text-cyan-400 animate-spin" />
          <p className="text-xs text-gray-500 dark:text-gray-400 tracking-wider uppercase">
            Verifying session…
          </p>
        </div>
      </div>
    );
  }

  // 2) Not authenticated: redirect to login, preserving intended destination.
  if (!isAuthenticated) {
    return (
      <Navigate
        to={LOGIN_PATH}
        state={{ from: location }}
        replace
      />
    );
  }

  // 3) Authenticated: provide session context to children and render them.
  return (
    <AdminSessionContext.Provider
      value={{ isAuthenticated, isChecking, logout }}
    >
      {children}
    </AdminSessionContext.Provider>
  );
}

export default ProtectedAdmin;
