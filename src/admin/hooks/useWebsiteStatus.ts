import { useEffect, useState } from "react";
import { API_BASE } from "../../lib/api";

export type WebsiteStatus = "checking" | "online" | "offline";

const TIMEOUT_MS = 5000;

export function useWebsiteStatus(): WebsiteStatus {
  const [status, setStatus] = useState<WebsiteStatus>("checking");

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    let active = true;

    fetch(`${API_BASE}/api/health`, { signal: controller.signal })
      .then((response) => {
        if (active) setStatus(response.ok ? "online" : "offline");
      })
      .catch(() => {
        if (active) setStatus("offline");
      })
      .finally(() => clearTimeout(timer));

    return () => {
      active = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, []);

  return status;
}
