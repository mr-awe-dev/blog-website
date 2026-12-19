import { useEffect, useState, type ReactNode } from "react";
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
    <div className="flex min-h-screen items-center justify-center bg-slate-50">
      <div className="flex items-center gap-3 text-sm text-slate-500">
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-emerald-500 border-t-transparent" />
        Memuat...
      </div>
    </div>
  );
}

function ForbiddenScreen({ onSignOut }: { onSignOut: () => void }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
      <div className="glass w-full max-w-md rounded-2xl p-8 text-center">
        <h1 className="text-lg font-semibold text-slate-900">
          Akun ini bukan admin
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          Akun Anda tidak memiliki akses ke dashboard admin. Hubungi
          administrator bila Anda merasa ini sebuah kesalahan.
        </p>
        <button
          type="button"
          onClick={onSignOut}
          className="mt-6 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-emerald-700"
        >
          Keluar
        </button>
      </div>
    </div>
  );
}

function ErrorScreen({ onSignOut }: { onSignOut: () => void }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
      <div className="glass w-full max-w-md rounded-2xl p-8 text-center">
        <h1 className="text-lg font-semibold text-slate-900">
          Gagal memeriksa akses admin
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          Terjadi kesalahan saat menghubungi server. Periksa koneksi Anda lalu
          coba lagi.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-emerald-700"
          >
            Coba lagi
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100"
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
          navigate("/admin/login", {
            replace: true,
            state: { sessionExpired: true, from: location.pathname },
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
  }, [hasSession, sessionKey, navigate, location.pathname]);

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
