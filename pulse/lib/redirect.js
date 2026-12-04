export function safeNextPath(value, fallback = "/dashboard") {
  if (
    typeof value !== "string" ||
    !value.startsWith("/") ||
    value.startsWith("//") ||
    value.includes("\\") ||
    /[\u0000-\u001f]/.test(value)
  ) {
    return fallback;
  }

  const target = new URL(value, "http://pulse.local");
  if (target.origin !== "http://pulse.local") return fallback;
  return `${target.pathname}${target.search}${target.hash}`;
}
