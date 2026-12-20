import { useEffect, useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { Leaf } from "lucide-react";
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
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-page p-4">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_60%_50%_at_100%_0%,var(--color-brand-wash),transparent_70%)]"
      />
      <div className="relative w-full max-w-md">
        <div className="mb-8 text-center">
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-brand text-white">
            <Leaf className="h-6 w-6" aria-hidden="true" />
          </span>
          <h1 className="mt-4 text-[28px] font-semibold leading-tight tracking-tight text-ink">
            Siapkan Admin AgroB
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Buat akun admin pertama untuk mulai mengelola konten.
          </p>
        </div>

        <div className="rounded-2xl border border-line bg-surface p-6 shadow-card sm:p-8">
          {status === "loading" && (
            <div className="flex items-center justify-center gap-3 py-10 text-sm text-ink-secondary">
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-brand border-t-transparent" />
              Memeriksa status setup...
            </div>
          )}

          {status === "error" && (
            <div className="py-6 text-center">
              <p className="text-sm text-danger">
                Gagal memeriksa status setup. Periksa koneksi Anda lalu coba
                lagi.
              </p>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="mt-4 rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-strong"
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
                  className="mb-4 rounded-lg border border-danger-line bg-danger-soft px-4 py-3 text-sm text-danger"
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
                    className="mb-1 block text-sm font-medium text-ink"
                  >
                    Nama
                  </label>
                  <input
                    id="setup-name"
                    type="text"
                    required
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink outline-none transition-colors focus:border-brand focus:ring-2 focus:ring-brand-soft"
                    placeholder="Nama lengkap"
                  />
                </div>

                <div>
                  <label
                    htmlFor="setup-email"
                    className="mb-1 block text-sm font-medium text-ink"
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
                    className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink outline-none transition-colors focus:border-brand focus:ring-2 focus:ring-brand-soft"
                    placeholder="nama@email.com"
                  />
                </div>

                <div>
                  <label
                    htmlFor="setup-password"
                    className="mb-1 block text-sm font-medium text-ink"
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
                    className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink outline-none transition-colors focus:border-brand focus:ring-2 focus:ring-brand-soft"
                    placeholder="Minimal 8 karakter"
                  />
                </div>

                <div>
                  <label
                    htmlFor="setup-confirm-password"
                    className="mb-1 block text-sm font-medium text-ink"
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
                    className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink outline-none transition-colors focus:border-brand focus:ring-2 focus:ring-brand-soft"
                    placeholder="Ulangi password"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full rounded-lg bg-brand px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-brand-strong disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSubmitting ? "Menyiapkan..." : "Buat Akun Admin"}
                </button>
              </form>
            </>
          )}
        </div>

        <p className="mt-6 text-center text-sm text-ink-secondary">
          Sudah punya akun?{" "}
          <Link
            to="/admin/login"
            className="font-medium text-brand-ink hover:text-brand-ink"
          >
            Masuk
          </Link>
        </p>
      </div>
    </div>
  );
}
