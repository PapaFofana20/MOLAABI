import { useState, type FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { IMAGES } from "@/assets/images";
import { Button } from "@/components/ui/Button";
import { Field, TextInput } from "@/components/ui/FormField";
import { Icon } from "@/components/ui/Icon";
import { Logo } from "@/components/ui/Logo";
import { Modal } from "@/components/ui/Modal";
import { useAuth } from "@/hooks/useAuth";
import { ROUTES } from "@/utils/constants";
import { isEmail, wait } from "@/utils/helpers";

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
    await wait(900);
    setResetState("sent");
  };

  return (
    <div className="grid min-h-screen bg-ivory font-admin text-brown lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-brown lg:block">
        <img src={IMAGES.editorial} alt="" className="absolute inset-0 size-full object-cover opacity-55" />
        <div className="absolute inset-0 bg-gradient-to-t from-brown via-brown/30 to-brown/40" />
        <div className="relative flex h-full flex-col justify-between p-14 text-ivory">
          <Logo tone="light" to={null} />
          <div>
            <p className="mb-4 text-[11px] font-bold uppercase tracking-[0.3em] text-gold">Espace administrateur</p>
            <h2 className="max-w-md font-serif text-6xl leading-[1.02]">Pilotez votre maison avec élégance.</h2>
            <p className="mt-5 max-w-sm text-ivory/70">Produits, commandes, stocks et statistiques réunis dans un seul espace.</p>
          </div>
        </div>
      </aside>

      <main className="flex items-center justify-center px-5 py-12 sm:px-10">
        <div className="w-full max-w-md">
          <div className="mb-10 lg:hidden"><Logo /></div>
          <div className="rounded-[2rem] border border-gold/30 bg-ivory p-7 shadow-card sm:p-10">
            <div className="flex size-14 items-center justify-center rounded-full bg-champagne text-gold-deep">
              <Icon name="lock" className="text-[28px]" />
            </div>
            <h1 className="mt-6 text-3xl font-extrabold tracking-tight">Connexion</h1>
            <p className="mt-1.5 text-sm text-brown/65">Accédez à votre tableau de bord.</p>

            <form onSubmit={submit} noValidate className="mt-8 space-y-5">
              <TextInput variant="admin" label="E-mail ou identifiant" autoComplete="username" value={identifier} onChange={(e) => setIdentifier(e.target.value)} placeholder="admin@molaabi.sn" />
              <Field variant="admin" label="Mot de passe" htmlFor="admin-password">
                <div className="relative">
                  <input
                    id="admin-password"
                    type={show ? "text" : "password"}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-2xl border border-gold/55 bg-ivory py-3 pl-4 pr-12 text-sm font-medium text-brown transition-colors hover:border-gold-deep/70 focus:border-gold-deep focus:outline-none focus:ring-1 focus:ring-gold-deep"
                  />
                  <button
                    type="button"
                    onClick={() => setShow((s) => !s)}
                    aria-label={show ? "Masquer le mot de passe" : "Afficher le mot de passe"}
                    aria-pressed={show}
                    className="absolute right-2 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-full text-gold-deep hover:bg-champagne"
                  >
                    <Icon name={show ? "visibility_off" : "visibility"} className="text-[20px]" />
                  </button>
                </div>
              </Field>

              {error && (
                <p role="alert" className="flex items-start gap-2 rounded-2xl bg-champagne px-4 py-3 text-[13px] font-semibold text-brown">
                  <Icon name="error" filled className="text-[18px] text-gold-deep" />
                  {error}
                </p>
              )}

              <div className="flex justify-end">
                <button type="button" onClick={() => { setForgot(true); setResetState("idle"); }} className="text-[13px] font-semibold text-gold-deep underline-offset-4 hover:underline">
                  Mot de passe oublié ?
                </button>
              </div>
              <Button type="submit" shape="pill" size="lg" fullWidth loading={loading}>Se connecter</Button>
            </form>

            <div className="mt-7 rounded-2xl border border-dashed border-gold bg-champagne/50 p-4 text-[13px]">
              <p className="font-bold">Accès de démonstration</p>
              <p className="mt-1 text-brown/70">Identifiants de test configurés côté serveur.</p>
            </div>
          </div>
          <p className="mt-6 text-center text-xs text-brown/60">
            <Link to={ROUTES.home} className="inline-flex items-center gap-1.5 hover:text-gold-deep"><Icon name="arrow_back" className="text-[16px]" />Retour à la boutique</Link>
          </p>
        </div>
      </main>

      <Modal
        tone="admin"
        size="sm"
        open={forgot}
        onClose={() => setForgot(false)}
        title="Mot de passe oublié"
        description="Nous vous enverrons un lien de réinitialisation (simulation)."
        footer={
          resetState === "sent" ? (
            <Button shape="pill" onClick={() => setForgot(false)}>Fermer</Button>
          ) : (
            <>
              <Button variant="secondary" shape="pill" onClick={() => setForgot(false)}>Annuler</Button>
              <Button shape="pill" loading={resetState === "sending"} onClick={sendReset}>Envoyer le lien</Button>
            </>
          )
        }
      >
        {resetState === "sent" ? (
          <p className="flex items-start gap-3"><Icon name="mark_email_read" className="text-[24px] text-gold-deep" />Si cette adresse correspond à un compte administrateur, un e-mail de réinitialisation vient d'être envoyé.</p>
        ) : (
          <TextInput variant="admin" label="Adresse e-mail" type="email" value={resetEmail} onChange={(e) => { setResetEmail(e.target.value); setResetState("idle"); }} error={resetState === "error" ? "Adresse e-mail invalide." : undefined} />
        )}
      </Modal>
    </div>
  );
}
