import { useEffect, useRef } from "react";
import { NavLink } from "react-router-dom";
import { ExternalLink, Globe, Leaf } from "lucide-react";
import { ADMIN_MENU } from "./nav-items";

interface AdminSidebarProps {
  isOpen: boolean;
  onClose(): void;
}

export default function AdminSidebar({ isOpen, onClose }: AdminSidebarProps) {
  const asideRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    const previous = document.activeElement as HTMLElement | null;
    asideRef.current?.querySelector<HTMLElement>("a, button")?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
      previous?.focus();
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  return (
    <>
      {isOpen && (
        <button
          type="button"
          aria-label="Tutup menu"
          onClick={onClose}
          className="fixed inset-0 z-30 bg-black/40 lg:hidden"
        />
      )}

      <aside
        ref={asideRef}
        aria-label="Sidebar admin"
        className={`fixed inset-y-0 left-0 z-40 flex w-[260px] transform flex-col overflow-hidden border-r border-line bg-sidebar transition-transform duration-200 lg:translate-x-0 ${
          isOpen
            ? "translate-x-0"
            : "invisible -translate-x-full lg:visible lg:translate-x-0"
        }`}
      >
        <div className="flex items-center gap-3 px-5 pb-5 pt-6">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand text-white">
            <Leaf className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-[15px] font-semibold leading-tight text-ink">
              AgroB-CMS
            </p>
            <p className="text-xs text-ink-muted">Panel Admin</p>
          </div>
        </div>

        <div className="mx-5 border-t border-line" />

        <nav
          aria-label="Menu admin"
          className="flex-1 space-y-1.5 overflow-y-auto px-3 py-4"
        >
          {ADMIN_MENU.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-brand-soft text-brand-ink"
                    : "text-ink-secondary hover:bg-surface-muted hover:text-ink"
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    className="h-[18px] w-[18px] shrink-0"
                    strokeWidth={isActive ? 2 : 1.8}
                    aria-hidden="true"
                  />
                  <span>{label}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="p-3">
          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2.5 rounded-2xl border border-line bg-surface-muted px-3.5 py-3 text-sm font-medium text-ink-secondary transition-colors hover:bg-surface hover:text-ink"
          >
            <Globe className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="flex-1">Lihat Website</span>
            <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          </a>
        </div>
      </aside>
    </>
  );
}
