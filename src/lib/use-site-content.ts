import { useEffect, useState } from "react";
import type { PublicSiteContent } from "../../shared/types";
import { defaultSiteContent } from "../content/defaults";
import { apiGet } from "./api";

export interface SiteContentState {
  content: PublicSiteContent;
  isLoading: boolean;
  isFallback: boolean;
}

function isEmptyContent(
  content: PublicSiteContent | null | undefined,
): boolean {
  return !content || Object.keys(content).length === 0;
}

export function useSiteContent(): SiteContentState {
  const [state, setState] = useState<SiteContentState>({
    content: defaultSiteContent,
    isLoading: true,
    isFallback: false,
  });

  useEffect(() => {
    let active = true;

    apiGet<PublicSiteContent>("/api/public/site")
      .then((content) => {
        if (!active) return;
        if (isEmptyContent(content)) {
          setState({
            content: defaultSiteContent,
            isLoading: false,
            isFallback: true,
          });
        } else {
          setState({ content, isLoading: false, isFallback: false });
        }
      })
      .catch(() => {
        if (active) {
          setState({
            content: defaultSiteContent,
            isLoading: false,
            isFallback: true,
          });
        }
      });

    return () => {
      active = false;
    };
  }, []);

  return state;
}
