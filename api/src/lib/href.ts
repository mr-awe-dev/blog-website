const allowedProtocols = new Set(["http:", "https:", "mailto:", "tel:"]);

export function isSafeHref(href: string): boolean {
  if (!href) return false;
  if (href.startsWith("//")) return false;
  if (href.startsWith("/\\")) return false;
  if (href.startsWith("/")) return true;
  try {
    return allowedProtocols.has(new URL(href).protocol);
  } catch {
    return false;
  }
}
