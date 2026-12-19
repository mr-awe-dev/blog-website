import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { authClient } from "../lib/auth-client";

interface AdminMenu {
  to: string;
  label: string;
  end?: boolean;
}

const MENU: AdminMenu[] = [
  { to: "/admin", label: "Dashboard", end: true },
  { to: "/admin/website", label: "Website" },
  { to: "/admin/navigation", label: "Navigasi" },
  { to: "/admin/hero", label: "Hero" },
  { to: "/admin/articles", label: "Artikel" },
  { to: "/admin/pages", label: "Halaman" },
  { to: "/admin/faq", label: "FAQ" },
  { to: "/admin/footer", label: "Footer" },
  { to: "/admin/media", label: "Media" },
  { to: "/admin/settings", label: "Pengaturan" },
];

function currentSection(pathname: string): AdminMenu {
  const match = MENU.filter(
    (item) => pathname === item.to || pathname.startsWith(`${item.to}/`),
  ).sort((a, b) => b.to.length - a.to.length)[0];
  return match ?? MENU[0];
}

export default function AdminLayout() {
  const [isSidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { data: session } = authClient.useSession();
  const email = session?.user?.email ?? "";
  const section = currentSection(location.pathname);

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  async function handleSignOut() {
    await authClient.signOut();
    navigate("/admin/login", { replace: true });
  }

  const navLinks = MENU.map((item) => (
    <NavLink
      key={item.to}
      to={item.to}
      end={item.end}
      className={({ isActive }) =>
        `flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
          isActive
            ? "bg-emerald-50 text-emerald-700"
            : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
        }`
      }
    >
      {({ isActive }) => (
        <>
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              isActive ? "bg-emerald-500" : "bg-slate-300"
            }`}
          />
          {item.label}
        </>
      )}
    </NavLink>
  ));

  return (
    <div className="min-h-screen bg-slate-100">
      {isSidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        aria-label="Menu admin"
        className={`fixed inset-y-0 left-0 z-40 flex w-64 transform flex-col border-r border-slate-200 bg-white transition-transform duration-200 lg:translate-x-0 ${
          isSidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-16 items-center gap-3 border-b border-slate-200 px-5">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-600 text-sm font-bold text-white">
            A
          </span>
          <div>
            <p className="text-sm font-semibold text-slate-900">AgroB CMS</p>
            <p className="text-xs text-slate-500">Panel Admin</p>
          </div>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto p-3">{navLinks}</nav>
        <div className="border-t border-slate-200 p-3">
          <a
            href="/"
            className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            Lihat Website
          </a>
        </div>
      </aside>

      <div className="flex min-h-screen flex-col lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-slate-200 bg-white/80 px-4 backdrop-blur sm:px-6">
          <button
            type="button"
            onClick={() => setSidebarOpen((open) => !open)}
            aria-label="Buka menu"
            aria-expanded={isSidebarOpen}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 lg:hidden"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              className="h-5 w-5"
            >
              <path strokeLinecap="round" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>

          <nav aria-label="Breadcrumb" className="min-w-0 flex-1">
            <ol className="flex items-center gap-2 text-sm">
              <li className="text-slate-400">Admin</li>
              <li aria-hidden="true" className="text-slate-300">
                /
              </li>
              <li className="truncate font-medium text-slate-900">
                {section.label}
              </li>
            </ol>
          </nav>

          <div className="flex items-center gap-3">
            <span className="hidden max-w-[200px] truncate text-sm text-slate-500 sm:block">
              {email}
            </span>
            <button
              type="button"
              onClick={handleSignOut}
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100"
            >
              Keluar
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
