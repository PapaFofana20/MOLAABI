import { useState } from "react";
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
import { useSettings } from "@/hooks/useSettings";
import type { PaymentMethod } from "@/types/order";
import { ROUTES } from "@/utils/constants";
import { isEmail, isPhone } from "@/utils/helpers";

const FORM_ID = "checkout-form";

const initial: CheckoutFormValues = {
  firstName: "",
  lastName: "",
  phone: "",
  email: "",
  region: "",
  city: "",
  address: "",
  instructions: "",
  paymentMethod: "wave",
};

function validate(v: CheckoutFormValues, available: PaymentMethod[]): CheckoutErrors {
  const e: CheckoutErrors = {};
  if (v.firstName.trim().length < 2) e.firstName = "Veuillez renseigner votre prénom.";
  if (v.lastName.trim().length < 2) e.lastName = "Veuillez renseigner votre nom.";
  if (!isPhone(v.phone)) e.phone = "Numéro de téléphone invalide (9 chiffres minimum).";
  if (v.email.trim() && !isEmail(v.email)) e.email = "Adresse e-mail invalide.";
  if (!v.region) e.region = "Sélectionnez votre région.";
  if (v.city.trim().length < 2) e.city = "Indiquez votre ville ou commune.";
  if (v.address.trim().length < 5) e.address = "Indiquez une adresse de livraison précise.";
  if (!available.includes(v.paymentMethod)) e.paymentMethod = "Choisissez un moyen de paiement.";
  return e;
}

export default function CheckoutPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const cart = useCart();
  const { create } = useOrders();
  const { settings } = useSettings();
  const [values, setValues] = useState<CheckoutFormValues>(initial);
  const [errors, setErrors] = useState<CheckoutErrors>({});
  const [submitting, setSubmitting] = useState(false);

  const available = (Object.keys(settings.paymentMethods) as PaymentMethod[]).filter((m) => settings.paymentMethods[m]);
  const method = available.includes(values.paymentMethod) ? values.paymentMethod : available[0];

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
    try {
      const order = await create(
        {
          customer: {
            firstName: current.firstName.trim(),
            lastName: current.lastName.trim(),
            phone: current.phone.trim(),
            email: current.email.trim() || undefined,
          },
          delivery: {
            region: current.region,
            city: current.city.trim(),
            address: current.address.trim(),
            instructions: current.instructions.trim() || undefined,
          },
          paymentMethod: current.paymentMethod,
        },
        cart.lines.map((l) => ({
          productId: l.product.id,
          categoryId: l.product.categoryId,
          name: l.product.name,
          image: l.product.images[0],
          unitPrice: l.unitPrice,
          quantity: l.quantity,
        })),
        cart.shipping,
      );
      navigate(ROUTES.confirmation(order.number));
      cart.clear();
    } catch {
      toast({ title: "Une erreur est survenue", description: "Votre commande n'a pas pu être enregistrée. Réessayez.", icon: "error" });
      setSubmitting(false);
    }
  };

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
              <p role="alert" className="mb-6 rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-800">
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
              shipping={cart.shipping}
              total={cart.total}
              remainingForFreeShipping={cart.remainingForFreeShipping}
            >
              <Button type="submit" form={FORM_ID} size="lg" fullWidth loading={submitting} icon="lock">
                Confirmer la commande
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
