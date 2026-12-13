import type { ReactNode } from "react";
import { TextArea, TextInput } from "@/components/ui/FormField";
import { Select } from "@/components/ui/Select";
import type { PaymentMethod } from "@/types/order";
import { DELIVERY_ZONES, findZoneById } from "@/utils/deliveryZones";
import { PaymentMethodPicker } from "./PaymentMethodPicker";

export interface CheckoutFormValues {
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  region: string;
  city: string;
  address: string;
  instructions: string;
  paymentMethod: PaymentMethod;
  /** Champ piège invisible anti-robot (doit rester vide). */
  website: string;
}

export type CheckoutErrors = Partial<Record<keyof CheckoutFormValues, string>> & {
  /** Erreur globale renvoyée par le backend (details non rattachés à un champ). */
  form?: string;
};

interface CheckoutFormProps {
  id: string;
  values: CheckoutFormValues;
  errors: CheckoutErrors;
  availableMethods: PaymentMethod[];
  onChange: <K extends keyof CheckoutFormValues>(key: K, value: CheckoutFormValues[K]) => void;
  onSubmit: () => void;
}

function Section({ number, title, children }: { number: string; title: string; children: ReactNode }) {
  return (
    <section className="border-b border-gold/30 pb-10 last:border-0">
      <h2 className="mb-7 flex items-baseline gap-4 font-serif text-3xl font-bold text-brown sm:text-4xl">
        <span className="text-lg text-gold-deep">{number}</span>
        {title}
      </h2>
      {children}
    </section>
  );
}

export function CheckoutForm({ id, values, errors, availableMethods, onChange, onSubmit }: CheckoutFormProps) {
  const selectedZone = findZoneById(values.region);

  return (
    <form
      id={id}
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
      className="space-y-10"
    >
      {errors.form && <p role="alert" className="error-banner rounded-xl p-3 text-sm font-semibold">{errors.form}</p>}

      {/* Piège anti-robot : hors écran et hors du parcours clavier. Un humain
          ne le voit ni ne le remplit ; le backend rejette toute valeur. */}
      <div aria-hidden="true" className="absolute left-[-9999px] top-auto h-px w-px overflow-hidden">
        <label htmlFor={`${id}-website`}>Site web</label>
        <input
          id={`${id}-website`}
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={values.website}
          onChange={(e) => onChange("website", e.target.value)}
        />
      </div>
      <Section number="01" title="Vos coordonnées">
        <div className="grid gap-5 sm:grid-cols-2">
          <TextInput label="Prénom" name="firstName" autoComplete="given-name" maxLength={80} value={values.firstName} error={errors.firstName} onChange={(e) => onChange("firstName", e.target.value)} />
          <TextInput label="Nom" name="lastName" autoComplete="family-name" maxLength={80} value={values.lastName} error={errors.lastName} onChange={(e) => onChange("lastName", e.target.value)} />
          <TextInput label="Téléphone" name="phone" type="tel" inputMode="tel" autoComplete="tel" maxLength={20} placeholder="+221 77 000 00 00" value={values.phone} error={errors.phone} onChange={(e) => onChange("phone", e.target.value)} />
          <TextInput label="Adresse e-mail" name="email" type="email" autoComplete="email" maxLength={160} optional placeholder="vous@exemple.com" value={values.email} error={errors.email} onChange={(e) => onChange("email", e.target.value)} />
        </div>
      </Section>

      <Section number="02" title="Livraison">
        <div className="grid gap-5 sm:grid-cols-2">
          <Select
            label="Zone de livraison"
            name="region"
            value={values.region}
            error={errors.region}
            onChange={(value) => onChange("region", value)}
            placeholder="Sélectionner une zone"
            options={DELIVERY_ZONES.map((zone) => ({
              value: zone.id,
              label: `${zone.label} — ${zone.fee.toLocaleString("fr-FR")} FCFA`,
              // Tous les quartiers de la zone, sans troncature : le client doit
              // pouvoir se reconnaître d'un coup d'œil.
              description: zone.areas.join(" · "),
            }))}
          />
          <TextInput label="Ville ou commune" name="city" autoComplete="address-level2" maxLength={80} value={values.city} error={errors.city} onChange={(e) => onChange("city", e.target.value)} />
          <TextInput fieldClassName="sm:col-span-2" label="Adresse de livraison" name="address" autoComplete="street-address" maxLength={300} placeholder="Quartier, rue, repère…" value={values.address} error={errors.address} onChange={(e) => onChange("address", e.target.value)} />
          <TextArea fieldClassName="sm:col-span-2" label="Instructions de livraison" name="instructions" optional rows={3} maxLength={500} className="min-h-24" placeholder="Étage, code d'accès, horaire souhaité…" value={values.instructions} error={errors.instructions} onChange={(e) => onChange("instructions", e.target.value)} />
        </div>
        {/* Rappel des quartiers couverts par la zone choisie : évite les erreurs
            de saisie et les appels au service client pour se situer. */}
        {selectedZone && (
          <div className="mt-5 rounded-xl border border-gold/40 bg-champagne/40 p-4">
            <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-gold-deep">
              {selectedZone.label} — quartiers desservis
            </p>
            <p className="mt-2 text-sm leading-relaxed text-brown/75">{selectedZone.areas.join(" · ")}</p>
          </div>
        )}
      </Section>

      <Section number="03" title="Paiement">
        <PaymentMethodPicker value={values.paymentMethod} available={availableMethods} onChange={(m) => onChange("paymentMethod", m)} />
        {errors.paymentMethod && <p role="alert" className="mt-3 text-xs font-semibold text-brown">{errors.paymentMethod}</p>}
        <p className="mt-4 text-[13px] leading-relaxed text-brown/60">
          {/* Aucun prestataire de paiement n'est branché : ne jamais laisser
              croire à un débit en ligne. */}
          {values.paymentMethod === "cash_on_delivery"
            ? "Vous réglerez votre commande à la livraison. Aucun paiement n'est demandé en ligne."
            : "Aucun débit n'a lieu sur le site : notre équipe vous transmet les instructions de paiement par téléphone ou WhatsApp après confirmation de la commande."}
        </p>
      </Section>
    </form>
  );
}
