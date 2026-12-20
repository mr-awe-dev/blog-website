import { useEffect, useRef, useState, type ReactNode } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { authClient } from "../lib/auth-client";
import {
  AdminUnauthorizedError,
  ApiRequestError,
  adminFetch,
} from "../lib/api";

type AdminCheck = "checking" | "admin" | "forbidden" | "error";

function LoadingScreen() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-page">
      <div className="flex items-center gap-3 text-sm text-ink-secondary">
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-brand border-t-transparent" />
        Memuat...
      </div>
    </div>
  );
}

function ForbiddenScreen({ onSignOut }: { onSignOut: () => void }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-page p-4">
      <div className="w-full max-w-md rounded-2xl border border-line bg-surface p-8 text-center shadow-card">
        <h1 className="text-lg font-semibold text-ink">
          Akun ini bukan admin
        </h1>
        <p className="mt-2 text-sm text-ink-secondary">
          Akun Anda tidak memiliki akses ke dashboard admin. Hubungi
          administrator bila Anda merasa ini sebuah kesalahan.
        </p>
        <button
          type="button"
          onClick={onSignOut}
          className="mt-6 rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-strong"
        >
          Keluar
        </button>
      </div>
    </div>
  );
}

function ErrorScreen({ onSignOut }: { onSignOut: () => void }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-page p-4">
      <div className="w-full max-w-md rounded-2xl border border-line bg-surface p-8 text-center shadow-card">
        <h1 className="text-lg font-semibold text-ink">
          Gagal memeriksa akses admin
        </h1>
        <p className="mt-2 text-sm text-ink-secondary">
          Terjadi kesalahan saat menghubungi server. Periksa koneksi Anda lalu
          coba lagi.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-strong"
          >
            Coba lagi
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="rounded-lg border border-line px-4 py-2 text-sm font-medium text-ink-secondary transition-colors hover:bg-surface-muted"
          >
            Keluar
          </button>
        </div>
      </div>
    </div>
  );
}

export default function AdminGuard({ children }: { children: ReactNode }) {
  const { data: sessionData, isPending } = authClient.useSession();
  const hasSession = Boolean(sessionData?.session);
  const sessionKey = sessionData?.session?.id ?? "";
  const [check, setCheck] = useState<AdminCheck>("checking");
  const navigate = useNavigate();
  const location = useLocation();
  const pathnameRef = useRef(location.pathname);
  pathnameRef.current = location.pathname;
  const navigateRef = useRef(navigate);
  navigateRef.current = navigate;

  useEffect(() => {
    if (!hasSession) return;
    let active = true;
    setCheck("checking");
    adminFetch<{ userId: string }>("/api/admin/me")
      .then(() => {
        if (active) setCheck("admin");
      })
      .catch((error: unknown) => {
        if (!active) return;
        if (error instanceof AdminUnauthorizedError) {
          navigateRef.current("/admin/login", {
            replace: true,
            state: { sessionExpired: true, from: pathnameRef.current },
          });
          return;
        }
        if (error instanceof ApiRequestError && error.status === 403) {
          setCheck("forbidden");
          return;
        }
        setCheck("error");
      });
    return () => {
      active = false;
    };
  }, [hasSession, sessionKey]);

  async function handleSignOut() {
    await authClient.signOut();
    navigate("/admin/login", { replace: true });
  }

  if (isPending) return <LoadingScreen />;
  if (!hasSession) return <Navigate to="/admin/login" replace />;
  if (check === "forbidden") return <ForbiddenScreen onSignOut={handleSignOut} />;
  if (check === "error") return <ErrorScreen onSignOut={handleSignOut} />;
  if (check !== "admin") return <LoadingScreen />;
  return <>{children}</>;
}
