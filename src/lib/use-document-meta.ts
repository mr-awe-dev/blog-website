import { useEffect, useId } from "react";

export interface DocumentMetaOptions {
  title?: string;
  description?: string;
  ogImage?: string | null;
  faviconUrl?: string | null;
}

interface MetaEntry {
  priority: number;
  options: DocumentMetaOptions;
}

const entries = new Map<string, MetaEntry>();

function setMetaTag(
  attribute: "name" | "property",
  key: string,
  content: string,
): void {
  let element = document.head.querySelector<HTMLMetaElement>(
    `meta[${attribute}="${key}"]`,
  );
  if (!element) {
    element = document.createElement("meta");
    element.setAttribute(attribute, key);
    document.head.appendChild(element);
  }
  element.setAttribute("content", content);
}

function setFavicon(url: string): void {
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="icon"]');
  if (!link) {
    link = document.createElement("link");
    link.setAttribute("rel", "icon");
    document.head.appendChild(link);
  }
  link.setAttribute("href", url);
}

function applyMeta({
  title,
  description,
  ogImage,
  faviconUrl,
}: DocumentMetaOptions): void {
  if (title) {
    document.title = title;
  }
  if (description) {
    setMetaTag("name", "description", description);
  }
  if (ogImage) {
    setMetaTag("property", "og:image", ogImage);
  }
  if (faviconUrl) {
    setFavicon(faviconUrl);
  }
}

function applyHighestPriority(): void {
  let best: MetaEntry | undefined;
  for (const entry of entries.values()) {
    if (!best || entry.priority >= best.priority) {
      best = entry;
    }
  }
  if (best) {
    applyMeta(best.options);
  }
}

export function useDocumentMeta(
  { title, description, ogImage, faviconUrl }: DocumentMetaOptions,
  priority = 0,
): void {
  const id = useId();

  useEffect(() => {
    entries.set(id, {
      priority,
      options: { title, description, ogImage, faviconUrl },
    });
    applyHighestPriority();
    return () => {
      entries.delete(id);
      applyHighestPriority();
    };
  }, [id, priority, title, description, ogImage, faviconUrl]);
}
