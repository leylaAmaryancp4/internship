const attempts = new Map();

export function rateLimit(key, limit, windowMs) {
  const now = Date.now();
  const entry = attempts.get(key) || [];
  const recent = entry.filter((time) => now - time < windowMs);
  if (recent.length >= limit) {
    attempts.set(key, recent);
    return false;
  }
  recent.push(now);
  attempts.set(key, recent);
  return true;
}
