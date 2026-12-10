import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { TextArea, TextInput } from "@/components/ui/FormField";
import { Icon } from "@/components/ui/Icon";
import { Select } from "@/components/ui/Select";
import { contactReasons } from "@/locales/fr";
import { useSettings } from "@/hooks/useSettings";
import { isEmail, isPhone, wait } from "@/utils/helpers";

interface Values {
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
}

const empty: Values = { name: "", email: "", phone: "", subject: "", message: "" };

export function ContactForm() {
  const { settings } = useSettings();
  const [values, setValues] = useState<Values>(empty);
  const [errors, setErrors] = useState<Partial<Record<keyof Values, string>>>({});
  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");

  const set = (key: keyof Values, value: string) => {
    setValues((v) => ({ ...v, [key]: value }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const submit = async () => {
    const e: typeof errors = {};
    if (values.name.trim().length < 2) e.name = "Veuillez indiquer votre nom complet.";
    if (!isEmail(values.email)) e.email = "Adresse e-mail invalide.";
    if (values.phone.trim() && !isPhone(values.phone)) e.phone = "Numéro de téléphone invalide.";
    if (!values.subject) e.subject = "Choisissez un sujet.";
    if (values.message.trim().length < 10) e.message = "Votre message doit contenir au moins 10 caractères.";
    setErrors(e);
    if (Object.keys(e).length) return;

    setStatus("sending");
    // Aucun endpoint serveur : ouvrir le client de messagerie avec le message
    // pré-rempli. Le client contacte réellement la maison, au lieu de croire
    // avoir envoyé un message qui n'existait nulle part.
    const subject = `[${values.subject}] Contact boutique — ${values.name}`;
    const body = [
      `Nom : ${values.name}`,
      `E-mail : ${values.email}`,
      values.phone ? `Téléphone : ${values.phone}` : "",
      "",
      values.message,
    ]
      .filter(Boolean)
      .join("\n");
    const mailto = `mailto:${settings.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    await wait(300);
    window.location.href = mailto;
    setStatus("sent");
    setValues(empty);
  };

  if (status === "sent") {
    return (
      <div className="flex flex-col items-center border border-gold/50 bg-champagne/60 px-8 py-16 text-center" role="status">
        <div className="flex size-20 items-center justify-center rounded-full border border-gold bg-ivory">
          <Icon name="mark_email_read" className="text-[38px] text-gold-deep" />
        </div>
        <h3 className="mt-6 font-serif text-4xl text-brown">Votre message est prêt</h3>
        <p className="mt-3 max-w-sm text-brown/75">
          Votre logiciel de messagerie s'est ouvert avec le message pré-rempli. Envoyez-le pour nous joindre.
          S'il ne s'ouvre pas, écrivez-nous à <strong>{settings.email}</strong> ou appelez le {settings.phone}.
        </p>
        <Button variant="secondary" className="mt-8" onClick={() => setStatus("idle")}>Envoyer un autre message</Button>
      </div>
    );
  }

  return (
    <form
      noValidate
      onSubmit={(ev) => {
        ev.preventDefault();
        void submit();
      }}
      className="grid gap-5 sm:grid-cols-2"
    >
      <TextInput label="Nom complet" autoComplete="name" value={values.name} error={errors.name} onChange={(e) => set("name", e.target.value)} />
      <TextInput label="Adresse e-mail" type="email" autoComplete="email" value={values.email} error={errors.email} onChange={(e) => set("email", e.target.value)} />
      <TextInput label="Téléphone" type="tel" autoComplete="tel" optional placeholder="+221 77 000 00 00" value={values.phone} error={errors.phone} onChange={(e) => set("phone", e.target.value)} />
      <Select
        label="Sujet"
        value={values.subject}
        error={errors.subject}
        onChange={(value) => set("subject", value)}
        placeholder="Sélectionner un sujet"
        options={contactReasons.map((reason) => ({ value: reason, label: reason }))}
      />
      <TextArea fieldClassName="sm:col-span-2" label="Message" rows={6} placeholder="Comment pouvons-nous vous accompagner ?" value={values.message} error={errors.message} onChange={(e) => set("message", e.target.value)} />
      <div className="sm:col-span-2">
        <Button type="submit" size="lg" loading={status === "sending"} iconRight="send" className="w-full sm:w-auto">
          Envoyer le message
        </Button>
      </div>
    </form>
  );
}
