import { useState } from "react";
import { useParams } from "react-router-dom";
import { OrderWhatsAppButton } from "@/components/checkout/OrderWhatsAppButton";
import { CheckoutSteps } from "@/components/checkout/CheckoutSteps";
import { Button } from "@/components/ui/Button";
import { Confetti } from "@/components/ui/Confetti";
import { Container } from "@/components/ui/Container";
import { EmptyState } from "@/components/ui/EmptyState";
import { Icon } from "@/components/ui/Icon";
import { useOrders } from "@/hooks/useOrders";
import { useSettings } from "@/hooks/useSettings";
import { PAYMENT_METHOD_LABELS, ROUTES } from "@/utils/constants";
import { formatCurrency } from "@/utils/formatCurrency";
import { formatDateTime } from "@/utils/formatDate";
import { generateReceiptPdf } from "@/utils/receiptPdf";

export default function OrderConfirmationPage() {
  const { orderNumber = "" } = useParams();
  const { getByNumber } = useOrders();
  const { settings } = useSettings();
  const [downloading, setDownloading] = useState(false);
  const order = getByNumber(orderNumber);

  const downloadReceipt = async () => {
    if (!order || downloading) return;
    setDownloading(true);
    try {
      await generateReceiptPdf(order, settings);
    } finally {
      setDownloading(false);
    }
  };

  if (!order) {
    return (
      <Container className="py-24">
        <EmptyState
          icon="receipt_long"
          title="Commande introuvable"
          description="Nous ne retrouvons pas cette commande. Vérifiez le numéro ou contactez notre service client."
          action={<Button to={ROUTES.contact}>Contacter la maison</Button>}
        />
      </Container>
    );
  }

  return (
    <section className="bg-ivory py-14 sm:py-20">
      <Confetti />
      <Container className="max-w-4xl">
        <div className="flex flex-col items-center text-center">
          <div className="flex size-24 animate-pop items-center justify-center rounded-full border border-gold bg-champagne">
            <Icon name="check" className="text-[48px] text-gold-deep" weight={300} />
          </div>
          <p className="mt-8 animate-fade-up text-[11px] font-medium uppercase tracking-[0.32em] text-gold-deep" style={{ animationDelay: "0.15s" }}>
            Commande confirmée
          </p>
          <h1 className="mt-3 animate-fade-up font-serif text-5xl font-bold text-brown sm:text-6xl" style={{ animationDelay: "0.25s" }}>
            Votre commande a bien été reçue&nbsp;!
          </h1>
          <p className="mt-4 max-w-lg animate-fade-up text-brown/75" style={{ animationDelay: "0.35s" }}>
            Merci pour votre confiance, {order.customer.firstName}. Nous avons bien reçu votre commande et nous allons procéder à sa préparation. Notre équipe vous contactera très bientôt au {order.customer.phone} pour confirmer la livraison.
          </p>
          <div className="mt-8 animate-fade-up border border-gold-deep/60 bg-champagne/70 px-8 py-5" style={{ animationDelay: "0.45s" }}>
            <p className="text-[11px] uppercase tracking-[0.26em] text-brown/60">Numéro de commande</p>
            <p className="mt-1 font-serif text-3xl tracking-wider text-brown">{order.number}</p>
          </div>
          <div className="mt-10 w-full"><div className="flex justify-center"><CheckoutSteps current={2} /></div></div>
        </div>

        <div className="mt-14 grid gap-6 md:grid-cols-2">
          <div className="border border-gold/40 bg-champagne/50 p-7">
            <h2 className="mb-4 flex items-center gap-2 font-serif text-2xl text-brown"><Icon name="local_shipping" className="text-gold-deep" />Livraison</h2>
            <p className="text-[15px] leading-relaxed text-brown/85">
              {order.customer.firstName} {order.customer.lastName}<br />
              {order.delivery.address}<br />
              {order.delivery.city}, {order.delivery.region}
            </p>
            {order.delivery.instructions && <p className="mt-3 text-sm italic text-brown/65">« {order.delivery.instructions} »</p>}
          </div>
          <div className="border border-gold/40 bg-champagne/50 p-7">
            <h2 className="mb-4 flex items-center gap-2 font-serif text-2xl text-brown"><Icon name="payments" className="text-gold-deep" />Paiement</h2>
            <p className="text-[15px] text-brown/85">{PAYMENT_METHOD_LABELS[order.paymentMethod]}</p>
            <p className="mt-1 text-sm text-brown/65">
              {order.paymentMethod === "cash_on_delivery"
                ? "À régler à la livraison"
                : order.paymentStatus === "paid"
                  ? "Paiement reçu"
                  : "Instructions de paiement communiquées par l'équipe"}
            </p>
            <p className="mt-3 text-xs text-brown/55">Passée le {formatDateTime(order.createdAt)}</p>
          </div>
        </div>

        <div className="mt-6 border border-gold/40 p-7">
          <h2 className="mb-2 font-serif text-2xl text-brown">Récapitulatif</h2>
          <ul className="divide-y divide-gold/25">
            {order.items.map((it, index) => (
              <li key={`${it.productId}-${index}`} className="flex items-center gap-4 py-4">
                {it.image && <img src={it.image} alt="" className="size-16 bg-champagne object-cover" />}
                <div className="flex-1">
                  <p className="font-serif text-xl text-brown">{it.name}</p>
                  <p className="text-sm text-brown/60">{it.quantity} × {formatCurrency(it.unitPrice)}</p>
                </div>
                <p className="tabular-nums text-brown">{formatCurrency(it.unitPrice * it.quantity)}</p>
              </li>
            ))}
          </ul>
          <dl className="mt-3 space-y-2 border-t border-gold/40 pt-4 text-[15px]">
            <div className="flex justify-between"><dt className="text-brown/70">Sous-total</dt><dd className="tabular-nums">{formatCurrency(order.subtotal)}</dd></div>
            <div className="flex justify-between"><dt className="text-brown/70">Livraison</dt><dd className="tabular-nums">{order.shippingFee === 0 ? "Offerte" : formatCurrency(order.shippingFee)}</dd></div>
            <div className="flex items-baseline justify-between pt-2"><dt className="font-serif text-2xl">Total</dt><dd className="text-xl font-medium tabular-nums text-gold-deep">{formatCurrency(order.total)}</dd></div>
          </dl>
        </div>

        <div className="mt-10 flex flex-wrap justify-center gap-4">
          <OrderWhatsAppButton order={order} variant="dark" />
          <Button to={ROUTES.shop} size="lg" iconRight="arrow_forward">Continuer mes achats</Button>
          <Button icon="download" size="lg" loading={downloading} onClick={downloadReceipt}>Télécharger mon reçu</Button>
          <Button to={ROUTES.receipt(order.number)} variant="secondary" size="lg" icon="receipt_long">Voir mon reçu</Button>
          <Button to={ROUTES.home} variant="secondary" size="lg">Retour à l'accueil</Button>
        </div>

        {/* Rassurer les clients sans WhatsApp (surtout sur ordinateur) : la
            commande existe déjà côté serveur, l'envoi du message est optionnel. */}
        <p className="mt-6 text-center text-xs leading-relaxed text-brown/55">
          Votre commande est déjà enregistrée, avec ou sans WhatsApp. Nous vous contacterons au {order.customer.phone} pour confirmer la livraison.
        </p>
      </Container>
    </section>
  );
}
