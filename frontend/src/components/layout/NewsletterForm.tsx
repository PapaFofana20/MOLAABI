import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { useSettings } from "@/hooks/useSettings";
import { cn } from "@/utils/cn";
import { isEmail, wait } from "@/utils/helpers";

interface NewsletterFormProps {
  tone?: "light" | "dark";
  className?: string;
}

export function NewsletterForm({ tone = "light", className }: NewsletterFormProps) {
  const { settings } = useSettings();
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const dark = tone === "dark";

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!isEmail(email)) return setStatus("error");
    setStatus("loading");
    // Aucun service d'envoi n'est branché : on ouvre le client de messagerie
    // avec la demande pré-remplie, pour que l'inscription existe réellement.
    const mailto = `mailto:${settings.email}?subject=${encodeURIComponent("Inscription à la newsletter MOLAABI")}&body=${encodeURIComponent(`Merci de m'inscrire à la newsletter : ${email.trim()}`)}`;
    await wait(250);
    window.location.href = mailto;
    setStatus("success");
    setEmail("");
  };

  if (status === "success") {
    return (
      <div className={cn("flex items-center gap-3 border px-5 py-4", dark ? "border-gold/50 text-ivory" : "border-gold-deep/50 text-brown", className)} role="status">
        <Icon name="check_circle" filled className="text-gold" />
        <p className="text-sm">
          Votre logiciel de messagerie s'est ouvert avec la demande d'inscription. Envoyez-la pour être
          ajouté à la liste. Sinon, écrivez directement à {settings.email}.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className={className}>
      <div className="flex flex-col gap-3 sm:flex-row">
        <label htmlFor={`nl-${tone}`} className="sr-only">Adresse e-mail</label>
        <input
          id={`nl-${tone}`}
          type="email"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (status === "error") setStatus("idle");
          }}
          placeholder="Votre adresse e-mail"
          aria-invalid={status === "error"}
          className={cn(
            "min-w-0 flex-1 border px-5 py-3.5 text-[16px] outline-none transition-colors focus:border-gold-deep lg:text-sm",
            dark ? "border-gold/40 bg-transparent text-ivory placeholder:text-ivory/45" : "border-gold/60 bg-ivory text-brown",
          )}
        />
        <Button type="submit" variant={dark ? "primary" : "dark"} loading={status === "loading"}>
          S'abonner
        </Button>
      </div>
      {status === "error" && (
        <p role="alert" className={cn("mt-2 flex items-center gap-1.5 text-xs font-medium", dark ? "text-gold" : "text-brown")}>
          <Icon name="error" filled className="text-[16px] text-gold-deep" /> Merci de saisir une adresse e-mail valide.
        </p>
      )}
    </form>
  );
}
