import { useEffect, useState, type FormEvent } from "react";
import { AdminCard } from "@/components/ui/AdminCard";
import { Button } from "@/components/ui/Button";
import { TextArea, TextInput } from "@/components/ui/FormField";
import { Icon } from "@/components/ui/Icon";
import { PageHeader } from "@/components/ui/PageHeader";
import { Switch } from "@/components/ui/Switch";
import { useToast } from "@/components/ui/Toast";
import { useSettings } from "@/hooks/useSettings";
import type { ShopSettings } from "@/types/dashboard";
import type { PaymentMethod } from "@/types/order";
import { PAYMENT_METHOD_ICONS, PAYMENT_METHOD_LABELS } from "@/utils/constants";
import { fileToDataUrl, isEmail } from "@/utils/helpers";

type FormState = Omit<ShopSettings, "deliveryFee" | "freeDeliveryThreshold"> & {
  deliveryFee: string;
  freeDeliveryThreshold: string;
};

type ErrorKey = "shopName" | "tagline" | "email" | "deliveryFee" | "freeDeliveryThreshold" | "payments";

const toForm = (settings: ShopSettings): FormState => ({
  ...settings,
  deliveryFee: String(settings.deliveryFee),
  freeDeliveryThreshold: String(settings.freeDeliveryThreshold),
});

export default function SettingsPage() {
  const { settings, update, loading: loadingSettings } = useSettings();
  const toast = useToast();
  const [form, setForm] = useState<FormState>(() => toForm(settings));
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<ErrorKey, string>>>({});

  // Les paramètres arrivent de l'API : on ne doit jamais écraser le serveur
  // avec les valeurs par défaut du store local avant la fin du chargement.
  useEffect(() => {
    if (!loadingSettings) setForm(toForm(settings));
  }, [settings, loadingSettings]);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((f) => ({ ...f, [key]: value }));
  const dirty = JSON.stringify(form) !== JSON.stringify(toForm(settings));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const err: Partial<Record<ErrorKey, string>> = {};
    const shopName = form.shopName.trim();
    if (shopName.length < 2 || shopName.length > 120) err.shopName = "Le nom doit contenir entre 2 et 120 caractères.";
    if (form.tagline.length > 200) err.tagline = "La signature ne doit pas dépasser 200 caractères.";
    if (!isEmail(form.email)) err.email = "Adresse e-mail invalide.";
    // Number("") vaut 0 : un champ vide est donc explicitement refusé.
    const threshold = form.freeDeliveryThreshold.trim();
    if (threshold === "" || !Number.isFinite(Number(threshold)) || Number(threshold) < 0) err.freeDeliveryThreshold = "Seuil invalide.";
    if (!Object.values(form.paymentMethods).some(Boolean)) err.payments = "Activez au moins un moyen de paiement.";
    setErrors(err);
    if (Object.keys(err).length) return toast({ title: "Veuillez corriger le formulaire", icon: "error" });

    setSaving(true);
    try {
      // `deliveryFee` n'est plus modifiable : le tarif dépend de la zone.
      await update({ ...form, deliveryFee: settings.deliveryFee, freeDeliveryThreshold: Number(threshold) });
      toast({ title: "Paramètres enregistrés", description: "Les modifications sont visibles dans la boutique." });
    } catch (error) {
      toast({
        title: "Enregistrement impossible",
        description: error instanceof Error ? error.message : "Les paramètres n'ont pas pu être enregistrés.",
        icon: "error",
      });
    } finally {
      setSaving(false);
    }
  };

  const pickLogo = async (file?: File) => {
    if (!file) return;
    try {
      set("logoUrl", await fileToDataUrl(file, 400, 40));
    } catch {
      toast({ title: "Logo invalide", icon: "error" });
    }
  };

  return (
    <form onSubmit={submit} noValidate>
      <PageHeader
        title="Paramètres"
        description="Informations générales de la boutique, livraison et moyens de paiement."
        actions={
          <Button type="submit" shape="pill" icon="save" loading={saving} disabled={saving || loadingSettings || !dirty}>
            Enregistrer
          </Button>
        }
      />

      <div className="grid gap-5 xl:grid-cols-2">
        <AdminCard title="Identité de la boutique" icon="storefront">
          <div className="space-y-5">
            <TextInput variant="admin" label="Nom de la boutique" value={form.shopName} error={errors.shopName} onChange={(e) => set("shopName", e.target.value)} />
            <TextInput variant="admin" label="Signature" value={form.tagline} error={errors.tagline} onChange={(e) => set("tagline", e.target.value)} />
            <div>
              <p className="mb-2 text-[13px] font-semibold">Logo</p>
              <div className="flex flex-wrap items-center gap-4">
                <div className="flex h-20 w-32 items-center justify-center overflow-hidden rounded-2xl border border-gold/40 bg-champagne/50">
                  {form.logoUrl ? <img src={form.logoUrl} alt="Logo" className="max-h-full max-w-full object-contain" /> : <span className="font-serif text-lg tracking-[0.2em]">{form.shopName}</span>}
                </div>
                <div className="flex flex-wrap gap-2">
                  <input id="logo-upload" type="file" accept="image/*" className="sr-only" onChange={(e) => pickLogo(e.target.files?.[0])} />
                  <Button variant="secondary" shape="pill" size="sm" icon="upload" onClick={() => document.getElementById("logo-upload")?.click()}>Importer</Button>
                  {form.logoUrl && <Button variant="ghost" shape="pill" size="sm" icon="delete" onClick={() => set("logoUrl", "")}>Retirer</Button>}
                </div>
              </div>
            </div>
          </div>
        </AdminCard>

        <AdminCard title="Coordonnées" icon="contact_phone">
          <div className="grid gap-5 sm:grid-cols-2">
            <TextInput variant="admin" label="E-mail" type="email" value={form.email} error={errors.email} onChange={(e) => set("email", e.target.value)} />
            <TextInput variant="admin" label="Téléphone" value={form.phone} maxLength={60} onChange={(e) => set("phone", e.target.value)} />
            <TextInput variant="admin" label="WhatsApp" value={form.whatsapp} maxLength={40} onChange={(e) => set("whatsapp", e.target.value)} />
            <TextInput variant="admin" label="Horaires" value={form.openingHours} maxLength={300} onChange={(e) => set("openingHours", e.target.value)} />
            <TextInput variant="admin" label="Adresse" value={form.address} maxLength={200} onChange={(e) => set("address", e.target.value)} />
            <TextInput variant="admin" label="Ville / pays" value={form.city} maxLength={120} onChange={(e) => set("city", e.target.value)} />
          </div>
        </AdminCard>

        <AdminCard title="Réseaux sociaux" icon="share">
          <div className="space-y-5">
            <TextInput variant="admin" label="Instagram" type="url" value={form.instagram} maxLength={300} onChange={(e) => set("instagram", e.target.value)} />
            <TextInput variant="admin" label="Facebook" type="url" value={form.facebook} maxLength={300} onChange={(e) => set("facebook", e.target.value)} />
            <TextInput variant="admin" label="TikTok" type="url" value={form.tiktok} maxLength={300} onChange={(e) => set("tiktok", e.target.value)} />
          </div>
        </AdminCard>

        <AdminCard title="Livraison" icon="local_shipping">
          <div className="space-y-5">
            {/* Le tarif de livraison n'est plus saisi ici : il dépend de la
                ZONE du client (voir la grille des zones). Le champ « frais de
                livraison » n'était lu par aucun calcul de commande. */}
            <p className="rounded-xl border border-gold/30 bg-champagne/40 p-3 text-[13px] leading-relaxed text-brown/70">
              Les frais de livraison sont fixés par zone (de 1 000 à 5 000 FCFA) dans la grille de livraison,
              et rappelés sur la page des conditions générales de vente.
            </p>
            <TextInput variant="admin" label="Livraison offerte dès (FCFA)" type="number" min={0} value={form.freeDeliveryThreshold} error={errors.freeDeliveryThreshold} onChange={(e) => set("freeDeliveryThreshold", e.target.value)} />
            <TextArea variant="admin" label="Informations de livraison" rows={4} maxLength={1000} value={form.deliveryInfo} onChange={(e) => set("deliveryInfo", e.target.value)} />
          </div>
        </AdminCard>

        <AdminCard title="Moyens de paiement" subtitle="Proposés au moment de la commande" icon="payments" className="xl:col-span-2">
          <ul className="grid gap-3 md:grid-cols-3">
            {(Object.keys(form.paymentMethods) as PaymentMethod[]).map((m) => (
              <li key={m} className="flex items-center gap-4 rounded-3xl border border-gold/30 bg-champagne/40 p-4">
                <span className="flex size-11 items-center justify-center rounded-full bg-ivory text-gold-deep"><Icon name={PAYMENT_METHOD_ICONS[m]} /></span>
                <span className="flex-1 text-sm font-bold">{PAYMENT_METHOD_LABELS[m]}</span>
                <Switch label={PAYMENT_METHOD_LABELS[m]} checked={form.paymentMethods[m]} onChange={(v) => set("paymentMethods", { ...form.paymentMethods, [m]: v })} />
              </li>
            ))}
          </ul>
          {errors.payments && <p role="alert" className="mt-3 text-xs font-semibold">{errors.payments}</p>}
          <p className="mt-4 rounded-xl border border-gold/40 bg-champagne/50 p-3 text-[13px] leading-relaxed text-brown/75">
            Aucun prestataire de paiement n'est connecté au site : un règlement Wave ou Orange Money
            n'est jamais encaissé automatiquement. N'activez ces moyens que si vous confirmez et
            encaissez les paiements vous-même (le back-office ne permet pas de les marquer « payés »,
            par conception). Le paiement à la livraison reste le seul flux entièrement pris en charge.
          </p>
        </AdminCard>
      </div>
    </form>
  );
}
