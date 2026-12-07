import { useState, type FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/hooks/useAuth";
import { ROUTES } from "@/utils/constants";

const inputClass =
  "w-full rounded-xl border bg-ivory px-4 py-2.5 text-[13px] font-medium text-brown transition-colors duration-200 hover:border-gold-deep focus:border-gold-deep focus:outline-none focus:ring-1 focus:ring-gold-deep";

/** Petit soleil doré, repris du bandeau de l'image de référence. */
function SunburstMark() {
  const rays = Array.from({ length: 12 }, (_, i) => {
    const angle = (i * Math.PI) / 6;
    return (
      <line
        key={i}
        x1={12 + Math.cos(angle) * 4.5}
        y1={12 + Math.sin(angle) * 4.5}
        x2={12 + Math.cos(angle) * 10.5}
        y2={12 + Math.sin(angle) * 10.5}
      />
    );
  });

  return (
    <svg viewBox="0 0 24 24" className="size-8 text-gold" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
      {rays}
    </svg>
  );
}

/** Icônes SVG locales : aucune dépendance à une police d'icônes externe. */
function EyeIcon({ off = false }: { off?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2.4 12s3.6-6 9.6-6 9.6 6 9.6 6-3.6 6-9.6 6-9.6-6-9.6-6Z" />
      <circle cx="12" cy="12" r="2.7" />
      {off && <path d="M4 20 20 4" />}
    </svg>
  );
}

function ArrowBackIcon() {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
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
    <div className="flex min-h-dvh items-center justify-center bg-brown px-3 py-3 font-admin text-brown sm:px-6 sm:py-4">
      <main className="w-full max-w-[1080px]">
        <div className="overflow-hidden rounded-[24px] bg-ivory shadow-[0_35px_90px_-40px_rgba(0,0,0,0.65)] sm:rounded-[30px]">
          <div className="grid min-w-0 p-2.5 sm:p-3 lg:grid-cols-[45%_55%] lg:min-h-[min(660px,calc(100dvh-48px))]">
            {/* Panneau visuel : palette MOLAABI, lumière dorée en bas à gauche */}
            <section className="login-art relative hidden flex-col justify-between overflow-hidden rounded-[20px] p-8 sm:rounded-[24px] lg:flex lg:p-10">
              <div className="relative z-10">
                <span aria-hidden="true" className="flex size-9 items-center justify-center rounded-full border border-gold/60 text-[17px] leading-none text-gold">
                  ✦
                </span>
              </div>

              <div className="relative z-10 max-w-[23rem]">
                <p className="text-[11px] font-semibold uppercase tracking-[0.32em] text-gold">
                  L&apos;univers MOLAABI
                </p>
                <h2 className="mt-4 text-[clamp(2rem,3.1vw,3.15rem)] font-medium leading-[1.08] tracking-[-0.02em] text-ivory">
                  L&apos;élégance
                  <br />
                  se construit
                  <br />
                  dans le détail.
                </h2>
              </div>
            </section>

            {/* Formulaire */}
            <section className="flex min-w-0 items-center justify-center px-5 py-6 sm:px-10 sm:py-8 lg:px-16">
              <div className="w-full max-w-[380px]">
                <SunburstMark />

                <h1 className="mt-4 text-[34px] font-medium leading-tight tracking-[-0.03em] text-brown sm:text-[38px]">
                  Connexion
                </h1>
                <p className="mt-2 text-[13px] leading-relaxed text-brown/60">
                  Bienvenue dans l&apos;espace administrateur MOLAABI.
                </p>

                <div className="my-5 h-px w-full bg-gold/40 lg:my-7" aria-hidden="true" />

                <form onSubmit={submit} noValidate className="space-y-3 lg:space-y-4">
                  {error && (
                    <p role="alert" className="rounded-lg border border-gold/50 bg-champagne/70 px-4 py-2.5 text-[12px] font-semibold text-brown">
                      {error}
                    </p>
                  )}

                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="admin-email" className="text-[12px] font-medium text-brown/65">
                      Adresse e-mail
                    </label>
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
                      <p id="admin-email-error" role="alert" className="text-[11px] font-semibold text-brown">
                        {fieldErrors.identifier}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-col gap-2">
                    <label htmlFor="admin-password" className="text-[12px] font-medium text-brown/65">
                      Mot de passe
                    </label>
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
                      <p id="admin-password-error" role="alert" className="text-[11px] font-semibold text-brown">
                        {fieldErrors.password}
                      </p>
                    )}
                  </div>

                  <Button
                    type="submit"
                    shape="square"
                    size="md"
                    fullWidth
                    disabled={!identifier.trim() || !password || loading}
                    className="rounded-xl normal-case tracking-normal bg-gold text-brown hover:bg-gold-deep hover:text-ivory !py-3.5 text-[13px] font-semibold"
                  >
                    {loading && (
                      <span aria-hidden="true" className="size-[16px] shrink-0 animate-spin rounded-full border-2 border-brown/30 border-t-brown" />
                    )}
                    Se connecter
                  </Button>
                </form>

                <p className="mt-5 text-center text-[12px] text-brown/60">
                  <Link to={ROUTES.home} className="inline-flex items-center gap-1.5 transition-colors hover:text-gold-deep">
                    <ArrowBackIcon />
                    Retour à la boutique
                  </Link>
                </p>
              </div>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
