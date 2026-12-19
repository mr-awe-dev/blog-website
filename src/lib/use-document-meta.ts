import { useEffect } from "react";

export interface DocumentMetaOptions {
  title?: string;
  description?: string;
  ogImage?: string | null;
}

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

export function useDocumentMeta({
  title,
  description,
  ogImage,
}: DocumentMetaOptions): void {
  useEffect(() => {
    if (title) {
      document.title = title;
    }
    if (description) {
      setMetaTag("name", "description", description);
    }
    if (ogImage) {
      setMetaTag("property", "og:image", ogImage);
    }
  }, [title, description, ogImage]);
}
