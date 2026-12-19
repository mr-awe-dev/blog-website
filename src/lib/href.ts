const allowedProtocols = new Set(["http:", "https:", "mailto:", "tel:"]);

export function isSafeHref(href: string | null | undefined): href is string {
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

export function isInternalHref(href: string): boolean {
  return /^\/(?![/\\])/.test(href);
}

export interface ResolvedHref {
  href: string;
  internal: boolean;
}

export function resolveHref(
  href: string | null | undefined,
): ResolvedHref {
  if (!isSafeHref(href)) return { href: "#", internal: false };
  return { href, internal: isInternalHref(href) };
}
