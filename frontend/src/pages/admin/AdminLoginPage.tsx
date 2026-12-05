import { useState, type FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/Button";
import { Field, TextInput } from "@/components/ui/FormField";
import { Logo } from "@/components/ui/Logo";
import { useAuth } from "@/hooks/useAuth";
import { ROUTES } from "@/utils/constants";
import { isEmail } from "@/utils/helpers";

export default function AdminLoginPage() {
  const { isAuthenticated, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? ROUTES.admin.dashboard;

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [forgot, setForgot] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [resetState, setResetState] = useState<"idle" | "sending" | "sent" | "error">("idle");

  if (isAuthenticated) return <Navigate to={ROUTES.admin.dashboard} replace />;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!identifier.trim() || !password) return setError("Renseignez votre identifiant et votre mot de passe.");
    setError("");
    setLoading(true);
    try {
      await login(identifier, password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Connexion impossible.");
      setLoading(false);
    }
  };

  const sendReset = async () => {
    if (!isEmail(resetEmail)) return setResetState("error");
    setResetState("sending");
    await new Promise((r) => setTimeout(r, 900));
    setResetState("sent");
  };

  return (
    <div className="min-h-screen bg-ivory font-admin text-brown">
      <div className="flex items-center justify-center min-h-screen px-5 sm:px-10 py-12">
        <div className="w-full max-w-md space-y-8">
          {/* Logo centré */}
          <div className="flex justify-center">
            <Logo tone="dark" size="lg" to={null} className="mx-auto" />
          </div>

          {/* Formulaire blanc */}
          <form onSubmit={submit} noValidate className="rounded-3xl border border-gold/20 bg-white p-10 shadow-card space-y-6">
            <h1 className="text-center font-serif text-3xl text-brown">Connexion</h1>
            <p className="text-center text-[13px] text-brown/60">Accédez à votre tableau de bord.</p>

            {error && (
              <p role="alert" className="rounded-xl bg-champagne px-4 py-3 text-[13px] font-semibold text-brown">
                {error}
              </p>
            )}

            <div className="space-y-4">
              <TextInput
                variant="admin"
                label="E-mail"
                autoComplete="username"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="admin@molaabi.com"
              />
              <Field variant="admin" label="Mot de passe" htmlFor="admin-password">
                <div className="relative">
                  <input
                    id="admin-password"
                    type={show ? "text" : "password"}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-gold/55 bg-ivory py-3 pl-4 text-sm font-medium text-brown transition-colors hover:border-gold-deep/70 focus:border-gold-deep focus:outline-none focus:ring-1 focus:ring-gold-deep"
                  />
                  <button
                    type="button"
                    onClick={() => setShow((s) => !s)}
                    aria-label={show ? "Masquer le mot de passe" : "Afficher le mot de passe"}
                    aria-pressed={show}
                    className="absolute right-3 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-full text-gold-deep hover:bg-champagne"
                  >
                    <span className="text-[16px]">{show ? "🙈" : "👁️"}</span>
                  </button>
                </div>
              </Field>
            </div>

            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => { setForgot(true); setResetState("idle"); }}
                className="text-[12px] font-semibold text-gold-deep underline-offset-4 hover:underline"
              >
                Mot de passe oublié ?
              </button>
              <Button type="submit" shape="pill" size="lg" fullWidth loading={loading}>
                Se connecter
              </Button>
            </div>

            <div className="mt-8 rounded-xl border border-dashed border-gold bg-champagne/40 p-5 text-[12px]">
              <p className="font-bold text-brown">Accès de démonstration</p>
              <p className="mt-1 text-brown/60">Identifiants de test configurés côté serveur.</p>
            </div>
          </form>

          <p className="text-center text-[12px] text-brown/60">
            <Link to={ROUTES.home} className="inline-flex items-center gap-1.5 hover:text-gold-deep">
              Retour à la boutique
            </Link>
          </p>
        </div>
      </div>

      <div className="fixed inset-y-0 right-0 w-[1px] h-full bg-gold/20 pointer-events-none" />

      {/* Modal mot de passe oublié */}
      <div
        className={forgot ? "fixed inset-0 z-50 flex items-center justify-center bg-brown/60 backdrop-blur-sm" : "hidden"}
        onClick={() => setForgot(false)}
      >
        <div
          className="bg-white rounded-3xl p-8 w-full max-w-md shadow-lift"
          onClick={(e) => e.stopPropagation()}
        >
          <h2 className="mb-6 font-serif text-2xl text-brown">Mot de passe oublié</h2>
          <p className="mb-6 text-[13px] text-brown/70">
            Nous vous enverrons un lien de réinitialisation (simulation).
          </p>
          {resetState === "sent" ? (
            <>
              <p className="mb-6 rounded-lg bg-champagne px-4 py-3 text-[13px] font-medium text-brown">
                Si cette adresse correspond à un compte administrateur, un e-mail de réinitialisation vient d'être envoyé.
              </p>
              <Button shape="pill" onClick={() => setForgot(false)}>Fermer</Button>
            </>
          ) : (
            <>
              <TextInput
                variant="admin"
                label="Adresse e-mail"
                type="email"
                value={resetEmail}
                onChange={(e) => { setResetEmail(e.target.value); setResetState("idle"); }}
                error={resetState === "error" ? "Adresse e-mail invalide." : undefined}
              />
              <div className="mt-6 flex gap-3">
                <Button variant="secondary" shape="pill" onClick={() => setForgot(false)}>
                  Annuler
                </Button>
                <Button shape="pill" loading={resetState === "sending"} onClick={sendReset}>
                  Envoyer le lien
                </Button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
