import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { ChevronDown, House, LogOut, Mail, Menu } from "lucide-react";
import ThemeSwitcher from "../components/ThemeSwitcher";
import { findSection } from "./nav-items";

interface AdminTopbarProps {
  email: string;
  onSignOut(): void;
  onOpenSidebar(): void;
}

export default function AdminTopbar({
  email,
  onSignOut,
  onOpenSidebar,
}: AdminTopbarProps) {
  const section = findSection(useLocation().pathname);
  const [isUserMenuOpen, setUserMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const userButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isUserMenuOpen) return;

    function handlePointerDown(event: PointerEvent) {
      if (!userMenuRef.current?.contains(event.target as Node)) {
        setUserMenuOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setUserMenuOpen(false);
        userButtonRef.current?.focus();
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isUserMenuOpen]);

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-line bg-page px-4 sm:px-6 lg:px-8">
      <button
        type="button"
        onClick={onOpenSidebar}
        aria-label="Buka menu"
        className="flex h-9 w-9 items-center justify-center rounded-lg border border-line text-ink-secondary transition-colors hover:bg-surface-muted lg:hidden"
      >
        <Menu className="h-5 w-5" aria-hidden="true" />
      </button>

      <nav aria-label="Breadcrumb" className="min-w-0 flex-1">
        <ol className="flex items-center gap-2 text-sm">
          <li className="hidden items-center text-ink-muted sm:flex">
            <House className="h-4 w-4" aria-hidden="true" />
            <span className="sr-only">Beranda</span>
          </li>
          <li aria-hidden="true" className="hidden text-ink-muted sm:block">
            /
          </li>
          <li className="truncate font-medium text-ink">{section.label}</li>
        </ol>
      </nav>

      <div className="flex items-center gap-2 sm:gap-3">
        <ThemeSwitcher />

        <span
          aria-hidden="true"
          className="hidden h-6 border-l border-line sm:block"
        />

        <div ref={userMenuRef} className="relative">
          <button
            ref={userButtonRef}
            type="button"
            aria-label="Menu pengguna"
            aria-haspopup="menu"
            aria-expanded={isUserMenuOpen}
            onClick={() => setUserMenuOpen((open) => !open)}
            className="flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1.5 text-sm text-ink-secondary transition-colors hover:bg-surface-muted"
          >
            <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="hidden max-w-[160px] truncate sm:block sm:max-w-[220px]">
              {email}
            </span>
            <ChevronDown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          </button>

          {isUserMenuOpen && (
            <div
              role="menu"
              aria-label="Akun pengguna"
              className="absolute right-0 z-50 mt-2 w-56 overflow-hidden rounded-xl border border-line bg-surface p-1 shadow-card"
            >
              <p className="truncate px-3 py-2 text-xs text-ink-muted">
                {email}
              </p>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setUserMenuOpen(false);
                  onSignOut();
                }}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-ink-secondary transition-colors hover:bg-surface-muted"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                Keluar
              </button>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onSignOut}
          className="flex items-center gap-2 rounded-full border border-line bg-surface px-3.5 py-1.5 text-sm font-medium text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink"
        >
          Keluar
          <LogOut className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </header>
  );
}
