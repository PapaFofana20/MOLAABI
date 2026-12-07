import { useState, type FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/FormField";
import { Logo } from "@/components/ui/Logo";
import { useAuth } from "@/hooks/useAuth";
import { ROUTES } from "@/utils/constants";

const inputClass =
  "w-full rounded-2xl border bg-ivory px-4 py-3 text-sm font-medium text-brown transition-colors duration-200 hover:border-gold-deep/70 focus:border-gold-deep focus:outline-none focus:ring-1 focus:ring-gold-deep";

const errorClass = "text-xs font-semibold text-brown";

/** Icônes SVG locales : aucune dépendance à une police d'icônes externe. */
function EyeIcon({ off = false }: { off?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2.4 12s3.6-6 9.6-6 9.6 6 9.6 6-3.6 6-9.6 6-9.6-6-9.6-6Z" />
      <circle cx="12" cy="12" r="2.7" />
      {off && <path d="M4 20 20 4" />}
    </svg>
  );
}

function ArrowBackIcon() {
  return (
    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M19 12H5" />
      <path d="m11 6-6 6 6 6" />
    </svg>
  );
}

export default function AdminLoginPage() {
  const { isAuthenticated, checking, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? ROUTES.admin.dashboard;

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{ identifier?: string; password?: string }>({});
  const [loading, setLoading] = useState(false);

  if (checking) return null;
  if (isAuthenticated) return <Navigate to={ROUTES.admin.dashboard} replace />;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const nextErrors = {
      identifier: identifier.trim() ? undefined : "Renseignez votre adresse e-mail.",
      password: password ? undefined : "Renseignez votre mot de passe.",
    };
    setFieldErrors(nextErrors);
    setError("");
    if (nextErrors.identifier || nextErrors.password) return;

    setLoading(true);
    try {
      await login(identifier, password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Connexion impossible.");
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-champagne/25 px-4 py-10 font-admin text-brown sm:px-8 lg:py-14">
      <main className="w-full max-w-[1180px]">
        <div className="overflow-hidden rounded-[28px] bg-ivory shadow-[0_35px_90px_-45px_rgba(59,48,40,0.45)] sm:rounded-[36px]">
          <div className="grid min-w-0 md:grid-cols-[42%_58%] lg:grid-cols-[46%_54%]">
            {/* Panneau visuel — composition abstraite dans la palette MOLAABI */}
            <section className="login-art relative m-2.5 flex min-h-[230px] flex-col justify-between overflow-hidden rounded-[22px] p-7 sm:m-3 sm:min-h-[270px] sm:rounded-[28px] sm:p-9 lg:m-3.5 lg:min-h-[640px] lg:p-11">
              <div className="relative z-10">
                <span
                  aria-hidden="true"
                  className="flex size-9 items-center justify-center rounded-full border border-gold/60 text-[17px] leading-none text-gold-deep sm:size-10"
                >
                  ✦
                </span>
              </div>

              <div className="relative z-10 max-w-[22rem]">
                <p className="text-[10px] font-semibold uppercase tracking-[0.32em] text-gold-deep sm:text-[11px]">
                  L&apos;univers MOLAABI
                </p>
                <h2 className="mt-3 font-serif text-[clamp(1.75rem,3.2vw,3rem)] font-normal leading-[1.12] text-brown">
                  Chaque détail compte. Chaque création raconte une histoire.
                </h2>
              </div>
            </section>

            {/* Panneau de connexion */}
            <section className="flex min-w-0 items-center justify-center px-6 py-12 sm:px-10 lg:px-14 xl:px-20">
              <div className="w-full max-w-[400px]">
                <div className="flex justify-center">
                  <Logo tone="dark" size="lg" to={null} />
                </div>

                <h1 className="mt-10 text-center font-serif text-[2rem] font-normal leading-tight text-brown sm:text-[2.4rem]">
                  Connexion administrateur
                </h1>
                <p className="mx-auto mt-4 max-w-[22rem] text-center text-[13px] leading-relaxed text-brown/60">
                  Retrouvez votre espace de gestion et pilotez votre activité en toute simplicité.
                </p>

                <form onSubmit={submit} noValidate className="mt-9 space-y-5">
                  {error && (
                    <p role="alert" className="rounded-xl border border-gold/40 bg-champagne px-4 py-3 text-[13px] font-semibold text-brown">
                      {error}
                    </p>
                  )}

                  <Field variant="admin" label="Adresse e-mail" htmlFor="admin-email">
                    <input
                      id="admin-email"
                      type="email"
                      autoComplete="username"
                      value={identifier}
                      onChange={(e) => {
                        setIdentifier(e.target.value);
                        setFieldErrors((prev) => ({ ...prev, identifier: undefined }));
                      }}
                      placeholder="admin@molaabi.com"
                      aria-invalid={!!fieldErrors.identifier}
                      aria-describedby={fieldErrors.identifier ? "admin-email-error" : undefined}
                      className={`${inputClass} ${fieldErrors.identifier ? "border-brown ring-1 ring-brown" : "border-gold/55"}`}
                    />
                    {fieldErrors.identifier && (
                      <p id="admin-email-error" role="alert" className={errorClass}>{fieldErrors.identifier}</p>
                    )}
                  </Field>

                  <Field variant="admin" label="Mot de passe" htmlFor="admin-password">
                    <div className="relative">
                      <input
                        id="admin-password"
                        type={show ? "text" : "password"}
                        autoComplete="current-password"
                        value={password}
                        onChange={(e) => {
                          setPassword(e.target.value);
                          setFieldErrors((prev) => ({ ...prev, password: undefined }));
                        }}
                        placeholder="••••••••"
                        aria-invalid={!!fieldErrors.password}
                        aria-describedby={fieldErrors.password ? "admin-password-error" : undefined}
                        className={`${inputClass} pr-12 ${fieldErrors.password ? "border-brown ring-1 ring-brown" : "border-gold/55"}`}
                      />
                      <button
                        type="button"
                        onClick={() => setShow((s) => !s)}
                        aria-label={show ? "Masquer le mot de passe" : "Afficher le mot de passe"}
                        aria-pressed={show}
                        className="absolute right-2.5 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-full text-gold-deep transition-colors hover:bg-champagne"
                      >
                        <EyeIcon off={show} />
                      </button>
                    </div>
                    {fieldErrors.password && (
                      <p id="admin-password-error" role="alert" className={errorClass}>{fieldErrors.password}</p>
                    )}
                  </Field>

                  <Button
                    type="submit"
                    shape="pill"
                    size="lg"
                    fullWidth
                    disabled={!identifier.trim() || !password || loading}
                    className="!py-3.5 text-[13px]"
                  >
                    {loading && (
                      <span
                        aria-hidden="true"
                        className="size-[17px] shrink-0 animate-spin rounded-full border-2 border-ivory/40 border-t-ivory"
                      />
                    )}
                    Se connecter
                  </Button>
                </form>
              </div>
            </section>
          </div>
        </div>

        <p className="mt-7 text-center text-[12px] text-brown/60">
          <Link to={ROUTES.home} className="inline-flex items-center gap-1.5 transition-colors hover:text-gold-deep">
            <ArrowBackIcon />
            Retour à la boutique
          </Link>
        </p>
      </main>
    </div>
  );
}
