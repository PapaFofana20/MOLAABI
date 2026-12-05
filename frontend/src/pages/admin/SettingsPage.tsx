import { useState, type FormEvent } from "react";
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

export default function SettingsPage() {
  const { settings, update } = useSettings();
  const toast = useToast();
  const [form, setForm] = useState<ShopSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<"shopName" | "email" | "deliveryFee" | "payments", string>>>({});

  const set = <K extends keyof ShopSettings>(key: K, value: ShopSettings[K]) => setForm((f) => ({ ...f, [key]: value }));
  const dirty = JSON.stringify(form) !== JSON.stringify(settings);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const err: typeof errors = {};
    if (form.shopName.trim().length < 2) err.shopName = "Le nom de la boutique est obligatoire.";
    if (!isEmail(form.email)) err.email = "Adresse e-mail invalide.";
    if (form.deliveryFee < 0 || Number.isNaN(form.deliveryFee)) err.deliveryFee = "Montant invalide.";
    if (!Object.values(form.paymentMethods).some(Boolean)) err.payments = "Activez au moins un moyen de paiement.";
    setErrors(err);
    if (Object.keys(err).length) return toast({ title: "Veuillez corriger le formulaire", icon: "error" });
    setSaving(true);
    await update(form);
    setSaving(false);
    toast({ title: "Paramètres enregistrés", description: "Les modifications sont visibles dans la boutique." });
  };

  const pickLogo = async (file?: File) => {
    if (!file) return;
    try {
      set("logoUrl", await fileToDataUrl(file, 400));
    } catch {
      toast({ title: "Logo invalide", icon: "error" });
    }
  };

  return (
    <form onSubmit={submit} noValidate>
      <PageHeader
        title="Paramètres"
        description="Informations générales de la boutique, livraison et moyens de paiement."
        actions={<Button type="submit" shape="pill" icon="save" loading={saving} disabled={!dirty}>Enregistrer</Button>}
      />

      <div className="grid gap-5 xl:grid-cols-2">
        <AdminCard title="Identité de la boutique" icon="storefront">
          <div className="space-y-5">
            <TextInput variant="admin" label="Nom de la boutique" value={form.shopName} error={errors.shopName} onChange={(e) => set("shopName", e.target.value)} />
            <TextInput variant="admin" label="Signature" value={form.tagline} onChange={(e) => set("tagline", e.target.value)} />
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
            <TextInput variant="admin" label="Téléphone" value={form.phone} onChange={(e) => set("phone", e.target.value)} />
            <TextInput variant="admin" label="WhatsApp" value={form.whatsapp} onChange={(e) => set("whatsapp", e.target.value)} />
            <TextInput variant="admin" label="Horaires" value={form.openingHours} onChange={(e) => set("openingHours", e.target.value)} />
            <TextInput variant="admin" label="Adresse" value={form.address} onChange={(e) => set("address", e.target.value)} />
            <TextInput variant="admin" label="Ville / pays" value={form.city} onChange={(e) => set("city", e.target.value)} />
          </div>
        </AdminCard>

        <AdminCard title="Réseaux sociaux" icon="share">
          <div className="space-y-5">
            <TextInput variant="admin" label="Instagram" type="url" value={form.instagram} onChange={(e) => set("instagram", e.target.value)} />
            <TextInput variant="admin" label="Facebook" type="url" value={form.facebook} onChange={(e) => set("facebook", e.target.value)} />
            <TextInput variant="admin" label="TikTok" type="url" value={form.tiktok} onChange={(e) => set("tiktok", e.target.value)} />
          </div>
        </AdminCard>

        <AdminCard title="Livraison" icon="local_shipping">
          <div className="space-y-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <TextInput variant="admin" label="Frais de livraison (FCFA)" type="number" min={0} value={form.deliveryFee} error={errors.deliveryFee} onChange={(e) => set("deliveryFee", Number(e.target.value))} />
              <TextInput variant="admin" label="Livraison offerte dès (FCFA)" type="number" min={0} value={form.freeDeliveryThreshold} onChange={(e) => set("freeDeliveryThreshold", Number(e.target.value))} />
            </div>
            <TextArea variant="admin" label="Informations de livraison" rows={4} value={form.deliveryInfo} onChange={(e) => set("deliveryInfo", e.target.value)} />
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
        </AdminCard>
      </div>
    </form>
  );
}
