/**
 * In-memory per-IP rate limiter for failed login attempts.
 *
 * Sliding-window counter: tracks timestamps of failures within WINDOW_MS.
 * Blocks once failures >= MAX until the oldest failure ages out of the window.
 *
 * Caveat: Lambda instances do not share memory, so this enforces per-instance
 * limiting. For a low-traffic admin endpoint this is sufficient; for higher
 * traffic, swap for a DynamoDB-backed atomic counter.
 */

const WINDOW_MS = parseInt(process.env.RATE_LIMIT_WINDOW_MS ?? "900000", 10); // 15 min
const MAX = parseInt(process.env.RATE_LIMIT_MAX ?? "5", 10); // 5 attempts

interface AttemptRecord {
  failures: number[];
}

const store = new Map<string, AttemptRecord>();

export const rateLimiter = {
  /**
   * Check whether the IP is currently blocked. Does NOT record a failure.
   * Returns retryAfterSec = seconds until the oldest failure exits the window.
   */
  check(ip: string): { blocked: boolean; retryAfterSec: number } {
    const now = Date.now();
    const rec = prune(store.get(ip), now);
    store.set(ip, rec);
    if (rec.failures.length >= MAX) {
      const oldest = rec.failures[0];
      const retryAfterSec = Math.max(1, Math.ceil((WINDOW_MS - (now - oldest)) / 1000));
      return { blocked: true, retryAfterSec };
    }
    return { blocked: false, retryAfterSec: 0 };
  },

  /** Record a failed login attempt for the given IP. */
  recordFailure(ip: string): void {
    const now = Date.now();
    const rec = prune(store.get(ip), now);
    rec.failures.push(now);
    store.set(ip, rec);
  },

  /** Clear the failure history for an IP (called on successful login). */
  reset(ip: string): void {
    store.delete(ip);
  },

  /** Test/diagnostics helper. */
  _state(): Record<string, number> {
    const out: Record<string, number> = {};
    for (const [ip, rec] of store.entries()) {
      out[ip] = rec.failures.length;
    }
    return out;
  },
};

function prune(rec: AttemptRecord | undefined, now: number): AttemptRecord {
  const failures = (rec?.failures ?? []).filter((t) => now - t < WINDOW_MS);
  return { failures };
}
