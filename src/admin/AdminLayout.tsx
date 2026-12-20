import { useEffect, useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { authClient } from "../lib/auth-client";
import AdminSidebar from "./layout/AdminSidebar";
import AdminTopbar from "./layout/AdminTopbar";
import AdminFooter from "./layout/AdminFooter";

export default function AdminLayout() {
  const [isSidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { data: session } = authClient.useSession();
  const email = session?.user?.email ?? "";

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  async function handleSignOut() {
    await authClient.signOut();
    navigate("/admin/login", { replace: true });
  }

  return (
    <div className="min-h-screen bg-page text-ink">
      <AdminSidebar
        isOpen={isSidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="flex min-h-screen flex-col lg:pl-[260px]">
        <AdminTopbar
          email={email}
          onSignOut={handleSignOut}
          onOpenSidebar={() => setSidebarOpen(true)}
        />

        <main className="relative flex-1 overflow-hidden px-4 py-6 sm:px-6 lg:px-8">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_60%_50%_at_100%_0%,var(--color-brand-wash),transparent_70%)]"
          />
          <div className="relative">
            <Outlet />
          </div>
        </main>

        <AdminFooter />
      </div>
    </div>
  );
}
