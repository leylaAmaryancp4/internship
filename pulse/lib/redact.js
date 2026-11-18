export function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function redactText(text, names = []) {
  if (!text) return "";
  let out = String(text);
  out = out.replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[email]");
  out = out.replace(/\+?\d[\d\s().-]{7,}\d/g, "[phone]");

  const parts = names
    .flatMap((name) => String(name).split(/\s+/))
    .map((part) => part.trim())
    .filter((part) => part.length > 2)
    .sort((a, b) => b.length - a.length);

  const seen = new Set();
  for (const part of parts) {
    const key = part.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out = out.replace(new RegExp(`\\b${escapeRegExp(part)}\\b`, "gi"), "[name]");
  }

  return out;
}

export function stripPlaceholders(text) {
  return String(text || "").replace(/\[(email|phone|name)\]/gi, " ");
}
