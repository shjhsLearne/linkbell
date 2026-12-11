/**
 * Turns what a person typed into a safe http(s) URL, or null when it is not one.
 * Only http and https are allowed so a saved link can never run script when clicked.
 */
export function normalizeUrl(raw: string): string | null {
  const value = raw.trim();
  if (!value) return null;
  let candidate = value;
  if (!/^https?:\/\//i.test(value)) {
    if (value.includes("://") || /^(javascript|data|vbscript|mailto|tel|file|blob):/i.test(value)) {
      return null;
    }
    candidate = `https://${value}`;
  }
  try {
    const url = new URL(candidate);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    if (!url.hostname.includes(".") && url.hostname !== "localhost") return null;
    return url.toString();
  } catch {
    return null;
  }
}
