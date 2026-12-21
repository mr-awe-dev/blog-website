import { useId, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Eye, EyeOff, Lock, LogIn, Mail } from "lucide-react";
import { authClient } from "../../lib/auth-client";

const fieldClass =
  "h-12 w-full rounded-xl border border-line bg-surface-muted pl-11 pr-3.5 text-sm text-ink outline-none transition-colors placeholder:text-ink-muted focus:border-brand focus:ring-2 focus:ring-brand-soft";

function BrandMark({ className }: { className?: string }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient
          id={`${id}-right`}
          x1="24"
          y1="26"
          x2="41"
          y2="8"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#059669" />
          <stop offset="1" stopColor="#34D399" />
        </linearGradient>
        <linearGradient
          id={`${id}-left`}
          x1="24"
          y1="32"
          x2="12"
          y2="20"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#10B981" />
          <stop offset="1" stopColor="#047857" />
        </linearGradient>
        <linearGradient
          id={`${id}-stem`}
          x1="24"
          y1="42"
          x2="24"
          y2="24"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#065F46" />
          <stop offset="1" stopColor="#10B981" />
        </linearGradient>
      </defs>
      <path
        d="M24 42V26"
        stroke={`url(#${id}-stem)`}
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M24 27C24 17 30.5 8.5 41 8c0 10.5-7.5 19-17 19Z"
        fill={`url(#${id}-right)`}
      />
      <path
        d="M24 33c0-7-5-12.5-12.5-12.5C11.5 27.5 17 33 24 33Z"
        fill={`url(#${id}-left)`}
      />
      <path
        d="M25.5 26.5 35 16.5"
        stroke="#0B1418"
        strokeWidth="1.4"
        strokeLinecap="round"
        opacity="0.45"
      />
    </svg>
  );
}

function LoginBackdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_70%_60%_at_85%_10%,rgba(16,185,129,0.10),transparent_65%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_50%_40%_at_10%_90%,rgba(5,150,105,0.08),transparent_70%)]" />

      <svg
        className="absolute inset-0 h-full w-full"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMax slice"
        fill="none"
      >
        <g fill="#0F2A23" opacity="0.55">
          <path d="M-80 860C-70 700 40 570 210 540c-10 170-110 300-290 320Z" />
          <path
            d="M120 940c-20-150 70-270 220-300 20 150-70 270-220 300Z"
            opacity="0.7"
          />
          <path d="M1440 90c-30-120-120-200-250-220 20 130 110 210 250 220Z" />
          <path
            d="M1440 330c-10-80-70-140-160-160 12 90 70 150 160 160Z"
            opacity="0.6"
          />
          <path
            d="M820 940c20-120 110-190 230-200-20 120-110 190-230 200Z"
            opacity="0.5"
          />
        </g>

        <g stroke="#10B981" strokeWidth="1.2">
          <path
            d="M0 780C240 740 420 810 660 780s420-70 660-30 320 60 320 60"
            opacity="0.10"
          />
          <path
            d="M0 820C220 786 440 848 680 818s430-64 760-16"
            opacity="0.08"
          />
          <path
            d="M0 858C260 830 460 886 700 856s440-52 740-12"
            opacity="0.07"
          />
          <path
            d="M0 894C300 870 520 914 760 888s460-40 680-10"
            opacity="0.05"
          />
        </g>
      </svg>
    </div>
  );
}

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const sessionExpired = Boolean(
    (location.state as { sessionExpired?: boolean } | null)?.sessionExpired,
  );

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      const { error: signInError } = await authClient.signIn.email({
        email,
        password,
      });
      if (signInError) {
        setError(signInError.message ?? "Gagal masuk. Coba lagi.");
        return;
      }
      const { data: session } = await authClient.getSession();
      if (session) authClient.hydrateSession(session);
      const from = (location.state as { from?: string } | null)?.from;
      navigate(from && from.startsWith("/admin") ? from : "/admin", {
        replace: true,
      });
    } catch {
      setError("Terjadi kesalahan. Periksa koneksi Anda lalu coba lagi.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="login-shell relative flex min-h-dvh flex-col overflow-hidden bg-page text-ink">
      <LoginBackdrop />

      <div className="relative mx-auto flex w-full max-w-[1280px] flex-1 flex-col xl:flex-row">
        <div className="relative flex flex-1 flex-col px-5 pb-2 pt-6 sm:px-10 sm:pt-10 xl:justify-between xl:px-16 xl:py-14">
          <div className="flex items-center gap-3">
            <BrandMark className="h-10 w-10 sm:h-12 sm:w-12" />
            <div>
              <p className="text-lg font-semibold leading-tight tracking-tight">
                AgroB-CMS
              </p>
              <p className="text-xs text-ink-secondary">Panel Admin</p>
            </div>
          </div>

          <div className="hidden max-w-xl py-12 xl:block">
            <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-brand-ink">
              Agricultural Content Management
            </p>
            <p className="mt-6 text-[36px] font-semibold leading-[1.12] tracking-tight text-ink">
              Kelola konten pertanian Anda dengan tenang dan teratur.
            </p>
            <p className="mt-5 max-w-md text-[15px] leading-relaxed text-ink-secondary">
              Satu panel untuk artikel, halaman, media, dan identitas website
              Agrob.
            </p>
          </div>

          <p className="hidden text-xs text-ink-muted xl:block">
            © 2025 AgroB-CMS. All rights reserved.
          </p>
        </div>

        <div className="relative flex flex-1 items-center justify-center px-4 pb-8 pt-4 sm:px-8 sm:pb-12 sm:pt-6 xl:flex-none xl:px-20 xl:py-14">
          <div className="w-full max-w-[460px]">
            <div className="rounded-2xl border border-line bg-surface p-6 shadow-card sm:p-8 xl:p-10">
              <h1 className="text-2xl font-semibold tracking-tight text-ink">
                Login Admin
              </h1>
              <p className="mt-1.5 text-sm text-ink-secondary">
                Silakan masuk dengan akun Anda.
              </p>

              {sessionExpired && (
                <p
                  role="status"
                  className="mt-5 rounded-lg border border-accent-orange-line bg-accent-orange-soft px-4 py-3 text-sm text-ink"
                >
                  Sesi berakhir, silakan masuk lagi
                </p>
              )}

              {error && (
                <p
                  role="alert"
                  className="mt-5 rounded-lg border border-danger-line bg-danger-soft px-4 py-3 text-sm text-danger"
                >
                  {error}
                </p>
              )}

              <form
                onSubmit={handleSubmit}
                className="mt-6 space-y-4 sm:space-y-5"
              >
                <div>
                  <label
                    htmlFor="login-email"
                    className="mb-2 block text-sm font-medium text-ink"
                  >
                    Email
                  </label>
                  <div className="relative">
                    <Mail
                      className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-ink-muted"
                      aria-hidden="true"
                    />
                    <input
                      id="login-email"
                      type="email"
                      autoComplete="email"
                      required
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      className={fieldClass}
                      placeholder="nama@email.com"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="login-password"
                    className="mb-2 block text-sm font-medium text-ink"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <Lock
                      className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-ink-muted"
                      aria-hidden="true"
                    />
                    <input
                      id="login-password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      required
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      className={`${fieldClass} pr-12`}
                      placeholder="••••••••"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((shown) => !shown)}
                      aria-label={
                        showPassword
                          ? "Sembunyikan password"
                          : "Tampilkan password"
                      }
                      aria-pressed={showPassword}
                      className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-surface hover:text-ink"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand text-sm font-semibold text-white transition-colors hover:bg-brand-strong active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSubmitting ? (
                    <>
                      <span
                        className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"
                        aria-hidden="true"
                      />
                      Memproses...
                    </>
                  ) : (
                    <>
                      <LogIn className="h-4 w-4" aria-hidden="true" />
                      Masuk
                    </>
                  )}
                </button>
              </form>
            </div>

            <p className="mt-6 text-center text-sm text-ink-secondary">
              Pertama kali di sini?{" "}
              <Link
                to="/admin/setup"
                className="font-medium text-brand-ink underline-offset-2 hover:underline"
              >
                Buat akun admin →
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
