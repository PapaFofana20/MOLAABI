import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { OrderSummary } from "@/components/cart/OrderSummary";
import { CheckoutForm, type CheckoutErrors, type CheckoutFormValues } from "@/components/checkout/CheckoutForm";
import { CheckoutSteps } from "@/components/checkout/CheckoutSteps";
import { PageHero } from "@/components/layout/PageHero";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { EmptyState } from "@/components/ui/EmptyState";
import { Icon } from "@/components/ui/Icon";
import { useToast } from "@/components/ui/Toast";
import { useCart } from "@/hooks/useCart";
import { useOrders } from "@/hooks/useOrders";
import { useProducts } from "@/hooks/useProducts";
import { useSettings } from "@/hooks/useSettings";
import { ApiError } from "@/services/api";
import type { PaymentMethod } from "@/types/order";
import { ROUTES } from "@/utils/constants";
import { findZoneById } from "@/utils/deliveryZones";
import { isPhone, uid } from "@/utils/helpers";
import { rememberPendingConfirmation, takePendingConfirmation } from "@/utils/orderFlow";
import { buildOrderWhatsAppUrl } from "@/utils/whatsapp";

const FORM_ID = "checkout-form";

/**
 * WhatsApp n'existe comme application que sur mobile ; sur ordinateur,
 * `wa.me` ouvre WhatsApp Web dans un onglet. Sert uniquement à choisir la
 * stratégie d'ouverture, jamais à bloquer la commande.
 */
function isMobileDevice(): boolean {
  return /Android|iPhone|iPad|iPod|Windows Phone/i.test(navigator.userAgent);
}

const initial: CheckoutFormValues = {
  firstName: "",
  lastName: "",
  phone: "",
  region: "",
  city: "",
  address: "",
  paymentMethod: "wave",
  website: "",
};

const FORM_KEYS: (keyof CheckoutFormValues)[] = [
  "firstName", "lastName", "phone", "region", "city", "address", "paymentMethod", "website",
];

function validate(v: CheckoutFormValues, available: PaymentMethod[]): CheckoutErrors {
  const e: CheckoutErrors = {};
  if (v.firstName.trim().length < 2) e.firstName = "Veuillez renseigner votre prénom.";
  else if (v.firstName.trim().length > 80) e.firstName = "80 caractères maximum.";
  if (v.lastName.trim().length < 2) e.lastName = "Veuillez renseigner votre nom.";
  else if (v.lastName.trim().length > 80) e.lastName = "80 caractères maximum.";
  if (!isPhone(v.phone)) e.phone = "Numéro de téléphone invalide (9 à 15 chiffres).";
  if (!v.region) e.region = "Sélectionnez votre zone de livraison.";
  else if (!findZoneById(v.region)) e.region = "Zone de livraison inconnue.";
  if (v.city.trim().length < 2) e.city = "Indiquez votre ville ou commune.";
  else if (v.city.trim().length > 80) e.city = "80 caractères maximum.";
  if (v.address.trim().length < 5) e.address = "Indiquez une adresse de livraison précise.";
  else if (v.address.trim().length > 300) e.address = "300 caractères maximum.";
  if (!available.includes(v.paymentMethod)) e.paymentMethod = "Choisissez un moyen de paiement.";
  return e;
}

/** Transforme les `details` du backend ({ field, message }) en erreurs de formulaire. */
function backendErrors(error: unknown): CheckoutErrors {
  const details = error instanceof ApiError && Array.isArray(error.details) ? error.details : null;
  const e: CheckoutErrors = {};
  if (!details) return e;
  for (const item of details) {
    if (!item || typeof item !== "object") continue;
    const { field, message } = item as { field?: unknown; message?: unknown };
    if (typeof message !== "string") continue;
    const name = typeof field === "string" ? field.split(".").pop() ?? "" : "";
    if (FORM_KEYS.includes(name as keyof CheckoutFormValues)) {
      e[name as keyof CheckoutFormValues] = message;
    } else {
      e.form = e.form ? `${e.form} ${message}` : message;
    }
  }
  return e;
}

export default function CheckoutPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const cart = useCart();
  const { create } = useOrders();
  const { settings } = useSettings();
  const { loading: productsLoading } = useProducts();
  const [values, setValues] = useState<CheckoutFormValues>(initial);
  const [errors, setErrors] = useState<CheckoutErrors>({});
  const [submitting, setSubmitting] = useState(false);
  // Généré une fois par tentative de commande : un double-clic ou un retry
  // réseau rejoue la même clé et ne crée pas de commande en double.
  const [idempotencyKey] = useState(() => `order_${uid("k")}`);

  // Retour du détour WhatsApp : la commande vient d'être passée, on affiche sa
  // confirmation (animation + reçu) une seule fois. `pageshow` couvre le retour
  // arrière / bfcache, `visibilitychange` le retour depuis l'application mobile.
  useEffect(() => {
    const resume = () => {
      const pending = takePendingConfirmation();
      if (pending) navigate(ROUTES.confirmation(pending), { replace: true });
    };
    const onVisibility = () => {
      if (document.visibilityState === "visible") resume();
    };
    resume();
    window.addEventListener("pageshow", resume);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("pageshow", resume);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [navigate]);

  const available = (Object.keys(settings.paymentMethods) as PaymentMethod[]).filter((m) => settings.paymentMethods[m]);
  const method = available.includes(values.paymentMethod) ? values.paymentMethod : available[0];

  // Frais de livraison : tarif de la zone choisie, offert au-delà du seuil.
  // Tant qu'aucune zone n'est sélectionnée, `shipping` reste indéfini : le
  // récapitulatif n'affiche pas de montant provisoire (auparavant il montrait
  // le tarif par défaut de 3 000 FCFA, ce qui laissait croire à un prix final).
  const selectedZone = findZoneById(values.region);
  // Même règle que le backend : un seuil à 0 signifie « pas de livraison
  // offerte », pas « livraison gratuite pour tous ».
  const hasFreeThreshold = settings.freeDeliveryThreshold > 0;
  const shipping = selectedZone
    ? cart.lines.length === 0 || (hasFreeThreshold && cart.subtotal >= settings.freeDeliveryThreshold)
      ? 0
      : selectedZone.fee
    : undefined;
  const total = shipping === undefined ? undefined : cart.subtotal + shipping;
  const remainingForFreeShipping = Math.max(0, settings.freeDeliveryThreshold - cart.subtotal);

  const handleChange = <K extends keyof CheckoutFormValues>(key: K, value: CheckoutFormValues[K]) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const handleSubmit = async () => {
    if (submitting) return;
    if (!method || available.length === 0) {
      toast({ title: "Paiement indisponible", description: "Contactez la maison pour finaliser votre commande.", icon: "error" });
      return;
    }
    const current = { ...values, paymentMethod: method };
    const found = validate(current, available);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      toast({ title: "Veuillez corriger le formulaire", description: "Certains champs sont incomplets ou invalides.", icon: "error" });
      const first = document.querySelector<HTMLElement>("[aria-invalid='true']");
      first?.scrollIntoView({ behavior: "smooth", block: "center" });
      first?.focus({ preventScroll: true });
      return;
    }
    setSubmitting(true);
    // Onglet WhatsApp pré-ouvert sur ordinateur : un `window.open` après un
    // `await` serait bloqué par le navigateur. Sur mobile, WhatsApp s'ouvre
    // dans l'onglet courant.
    const mobile = isMobileDevice();
    const waTab = mobile ? null : window.open("", "_blank");
    try {
      const order = await create(
        {
          customer: {
            firstName: current.firstName.trim(),
            lastName: current.lastName.trim(),
            phone: current.phone.trim(),
          },
          delivery: {
            region: current.region,
            city: current.city.trim(),
            address: current.address.trim(),
          },
          paymentMethod: current.paymentMethod,
          website: current.website,
        },
        cart.lines.map((l) => ({ productId: l.product.id, quantity: l.quantity })) as Parameters<typeof create>[1],
        idempotencyKey,
      );
      cart.clear();
      // La commande est déjà enregistrée côté serveur : WhatsApp ne sert qu'à
      // prévenir le gérant. Aucun client ne doit y être obligé.
      const whatsappUrl = buildOrderWhatsAppUrl(order);
      if (whatsappUrl && waTab) {
        // Ordinateur : WhatsApp s'ouvre à côté, le site affiche la confirmation.
        // Un client sans WhatsApp ferme l'onglet : sa commande est enregistrée
        // et son reçu reste téléchargeable.
        try {
          waTab.location.href = whatsappUrl;
        } catch {
          // Onglet devenu inaccessible : la commande reste valide, on continue.
          waTab.close();
        }
        navigate(ROUTES.confirmation(order.number), { replace: true });
        return;
      }
      if (whatsappUrl && mobile) {
        // Mobile : redirection directe ; la confirmation s'affichera au retour.
        rememberPendingConfirmation(order.number);
        window.location.assign(whatsappUrl);
        return;
      }
      waTab?.close();
      navigate(ROUTES.confirmation(order.number), { replace: true });
    } catch (error) {
      // L'onglet WhatsApp pré-ouvert ne doit pas rester vide en cas d'échec.
      waTab?.close();
      const mapped = backendErrors(error);
      if (Object.keys(mapped).length) setErrors(mapped);
      toast({
        title: "Commande non enregistrée",
        description: Object.keys(mapped).length
          ? "Veuillez corriger les champs signalés."
          : error instanceof Error ? error.message : "Votre commande n'a pas pu être enregistrée. Réessayez.",
        icon: "error",
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (productsLoading && cart.lines.length === 0 && !submitting) {
    return (
      <Container className="py-24">
        <p role="status" className="text-center text-sm text-brown/60">Chargement de votre panier…</p>
      </Container>
    );
  }

  if (cart.lines.length === 0 && !submitting) {
    return (
      <Container className="py-24">
        <EmptyState
          icon="shopping_bag"
          title="Votre panier est vide"
          description="Ajoutez des produits à votre panier avant de passer commande."
          action={<Button to={ROUTES.shop} size="lg">Découvrir la boutique</Button>}
        />
      </Container>
    );
  }

  return (
    <>
      <PageHero crumb="Commande" eyebrow="Finalisation" title="Passer commande.">
        <CheckoutSteps current={1} />
      </PageHero>
      <section className="bg-ivory py-12 sm:py-16">
        <Container className="grid gap-12 lg:grid-cols-[1fr_420px] lg:gap-16">
          <div>
            {available.length === 0 && (
              <p role="alert" className="error-banner mb-6 rounded-xl p-4 text-sm">
                Aucun moyen de paiement n'est actuellement disponible. Contactez la maison pour passer commande.
              </p>
            )}
            <CheckoutForm
              id={FORM_ID}
              values={{ ...values, paymentMethod: method ?? "cash_on_delivery" }}
              errors={errors}
              availableMethods={available}
              onChange={handleChange}
              onSubmit={handleSubmit}
            />
          </div>
          <div className="lg:sticky lg:top-28 lg:self-start">
            <OrderSummary
              title="Votre commande"
              showItems
              lines={cart.lines}
              subtotal={cart.subtotal}
              shipping={shipping}
              total={total}
              remainingForFreeShipping={remainingForFreeShipping}
            >
              <Button type="submit" form={FORM_ID} size="lg" fullWidth loading={submitting} iconRight="arrow_forward">
                Passer ma commande
              </Button>
              <Button to={ROUTES.cart} variant="ghost" fullWidth icon="arrow_back">Modifier le panier</Button>
              <p className="flex items-start gap-2 pt-1 text-xs leading-relaxed text-brown/60">
                <Icon name="verified_user" className="text-[18px] text-gold-deep" />
                En confirmant, vous acceptez nos conditions générales de vente. Aucun compte n'est créé.
              </p>
            </OrderSummary>
          </div>
        </Container>
      </section>
    </>
  );
}
