import { useEffect, useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { authClient } from "../../lib/auth-client";
import { adminFetch, apiGet } from "../../lib/api";

type SetupStatus = "loading" | "required" | "not-required" | "error";

export default function SetupPage() {
  const [status, setStatus] = useState<SetupStatus>("loading");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [needsBootstrapRetry, setNeedsBootstrapRetry] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    apiGet<{ setupRequired: boolean }>("/api/admin/bootstrap-status")
      .then((data) => {
        if (!active) return;
        setStatus(data.setupRequired ? "required" : "not-required");
      })
      .catch(() => {
        if (active) setStatus("error");
      });
    return () => {
      active = false;
    };
  }, []);

  async function signInExistingAccount(): Promise<string | null> {
    const { error: signInError } = await authClient.signIn.email({
      email,
      password,
    });
    if (signInError) {
      return (
        signInError.message ??
        "Akun sudah ada, tetapi gagal masuk. Periksa email dan password."
      );
    }
    const { data: session } = await authClient.getSession();
    if (session) authClient.hydrateSession(session);
    return null;
  }

  async function promoteToAdmin() {
    await adminFetch<{ promoted: boolean }>("/api/admin/bootstrap", {
      method: "POST",
    });
    navigate("/admin", { replace: true });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setNeedsBootstrapRetry(false);
    if (password.length < 8) {
      setError("Password minimal 8 karakter.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Konfirmasi password tidak cocok.");
      return;
    }
    setIsSubmitting(true);
    try {
      const { error: signUpError } = await authClient.signUp.email({
        email,
        password,
        name,
      });
      if (signUpError) {
        const signInMessage = await signInExistingAccount();
        if (signInMessage) {
          setError(signInMessage);
          return;
        }
      }
      await promoteToAdmin();
    } catch (setupError) {
      setNeedsBootstrapRetry(true);
      setError(
        setupError instanceof Error
          ? setupError.message
          : "Gagal menyiapkan akun admin. Coba lagi.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleRetryBootstrap() {
    if (isSubmitting) return;
    setError(null);
    setIsSubmitting(true);
    try {
      const signInMessage = await signInExistingAccount();
      if (signInMessage) {
        setError(signInMessage);
        return;
      }
      await promoteToAdmin();
    } catch (retryError) {
      setError(
        retryError instanceof Error
          ? retryError.message
          : "Gagal menyiapkan akun admin. Coba lagi.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  if (status === "not-required") return <Navigate to="/admin/login" replace />;

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-600 text-lg font-bold text-white">
            A
          </span>
          <h1 className="mt-4 text-2xl font-semibold text-slate-900">
            Siapkan Admin AgroB
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Buat akun admin pertama untuk mulai mengelola konten.
          </p>
        </div>

        <div className="glass rounded-2xl p-6 sm:p-8">
          {status === "loading" && (
            <div className="flex items-center justify-center gap-3 py-10 text-sm text-slate-500">
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-emerald-500 border-t-transparent" />
              Memeriksa status setup...
            </div>
          )}

          {status === "error" && (
            <div className="py-6 text-center">
              <p className="text-sm text-red-600">
                Gagal memeriksa status setup. Periksa koneksi Anda lalu coba
                lagi.
              </p>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="mt-4 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-emerald-700"
              >
                Coba lagi
              </button>
            </div>
          )}

          {status === "required" && (
            <>
              {error && (
                <div
                  role="alert"
                  className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600"
                >
                  <p>{error}</p>
                  {needsBootstrapRetry && (
                    <button
                      type="button"
                      onClick={() => void handleRetryBootstrap()}
                      disabled={isSubmitting}
                      className="mt-3 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      Coba lagi
                    </button>
                  )}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="setup-name"
                    className="mb-1 block text-sm font-medium text-slate-700"
                  >
                    Nama
                  </label>
                  <input
                    id="setup-name"
                    type="text"
                    required
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition-colors focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                    placeholder="Nama lengkap"
                  />
                </div>

                <div>
                  <label
                    htmlFor="setup-email"
                    className="mb-1 block text-sm font-medium text-slate-700"
                  >
                    Email
                  </label>
                  <input
                    id="setup-email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition-colors focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                    placeholder="nama@email.com"
                  />
                </div>

                <div>
                  <label
                    htmlFor="setup-password"
                    className="mb-1 block text-sm font-medium text-slate-700"
                  >
                    Password
                  </label>
                  <input
                    id="setup-password"
                    type="password"
                    autoComplete="new-password"
                    required
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition-colors focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                    placeholder="Minimal 8 karakter"
                  />
                </div>

                <div>
                  <label
                    htmlFor="setup-confirm-password"
                    className="mb-1 block text-sm font-medium text-slate-700"
                  >
                    Konfirmasi Password
                  </label>
                  <input
                    id="setup-confirm-password"
                    type="password"
                    autoComplete="new-password"
                    required
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition-colors focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                    placeholder="Ulangi password"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSubmitting ? "Menyiapkan..." : "Buat Akun Admin"}
                </button>
              </form>
            </>
          )}
        </div>

        <p className="mt-6 text-center text-sm text-slate-500">
          Sudah punya akun?{" "}
          <Link
            to="/admin/login"
            className="font-medium text-emerald-600 hover:text-emerald-700"
          >
            Masuk
          </Link>
        </p>
      </div>
    </div>
  );
}
