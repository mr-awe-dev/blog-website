import {
  useWebsiteStatus,
  type WebsiteStatus,
} from "../hooks/useWebsiteStatus";

const STATUS_LABEL: Record<WebsiteStatus, string> = {
  checking: "Memeriksa...",
  online: "Website Online",
  offline: "Website Offline",
};

const STATUS_DOT: Record<WebsiteStatus, string> = {
  checking: "bg-ink-muted",
  online: "bg-accent-success",
  offline: "bg-red-500",
};

export default function AdminFooter() {
  const status = useWebsiteStatus();

  return (
    <footer className="border-t border-line px-4 py-4 text-xs text-ink-muted sm:px-6 lg:px-8">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <p>© 2025 AgroB-CMS. All rights reserved.</p>
        <p className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className={`h-2 w-2 rounded-full ${STATUS_DOT[status]}`}
          />
          {STATUS_LABEL[status]}
        </p>
      </div>
    </footer>
  );
}
