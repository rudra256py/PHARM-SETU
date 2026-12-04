// lib/ratelimit.ts - tiny in-memory sliding-window limiter with a hard memory cap.
// IMPORTANT: on serverless hosts (Vercel) every instance has its own memory, so this only slows down casual abuse.
// For real protection add Vercel WAF rate-limit rules or Upstash Ratelimit in front of /api/decode and /api/verify.
const buckets = new Map<string, number[]>();
const MAX_KEYS = 5000;

// The first X-Forwarded-For entry is written by the client and can be faked; the last one is added by the platform proxy.
export function clientIp(req: Request): string {
  const h = req.headers;
  return h.get("x-real-ip")?.trim() || h.get("x-forwarded-for")?.split(",").pop()?.trim() || "anon";
}

/** true = request allowed, false = over the limit. */
export function allow(key: string, max: number, windowMs: number, now = Date.now()): boolean {
  const recent = (buckets.get(key) ?? []).filter((t) => now - t < windowMs);
  const ok = recent.length < max;
  if (ok) recent.push(now);
  buckets.delete(key); // re-insert so the Map stays in least-recently-used order
  buckets.set(key, recent);
  if (buckets.size > MAX_KEYS) {
    const oldest = buckets.keys().next().value;
    if (oldest !== undefined) buckets.delete(oldest);
  }
  return ok;
}
