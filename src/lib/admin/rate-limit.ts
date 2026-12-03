/**
 * Login rate limiting.
 *
 * In memory, per instance: good enough to stop a script hammering the form, and
 * honestly limited (a cold start clears it, and each instance counts alone). The
 * plan's note says the same thing; a shared store is a later step if /admin ever
 * faces real traffic.
 */
const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 5;

const attempts = new Map<string, { count: number; first: number }>();

export function tooManyAttempts(ip: string, now = Date.now()): boolean {
  const entry = attempts.get(ip);
  if (!entry) return false;
  if (now - entry.first > WINDOW_MS) {
    attempts.delete(ip);
    return false;
  }
  return entry.count >= MAX_ATTEMPTS;
}

export function recordFailure(ip: string, now = Date.now()): void {
  const entry = attempts.get(ip);
  if (!entry || now - entry.first > WINDOW_MS) {
    attempts.set(ip, { count: 1, first: now });
    return;
  }
  entry.count += 1;
}

export function clearFailures(ip: string): void {
  attempts.delete(ip);
}
