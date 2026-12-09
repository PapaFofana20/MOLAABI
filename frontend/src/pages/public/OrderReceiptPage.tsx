import { useState } from "react";
import { useParams } from "react-router-dom";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { EmptyState } from "@/components/ui/EmptyState";
import { Logo } from "@/components/ui/Logo";
import { useOrders } from "@/hooks/useOrders";
import { useSettings } from "@/hooks/useSettings";
import { generateReceiptPdf } from "@/utils/receiptPdf";
import {
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
  ROUTES,
} from "@/utils/constants";
import { formatCurrency } from "@/utils/formatCurrency";
import { formatDateTime } from "@/utils/formatDate";
import { cn } from "@/utils/cn";

/**
 * Reçu de commande consultable à l'écran, imprimable, avec téléchargement
 * PDF (jsPDF). Toutes les données proviennent de la commande enregistrée
 * dans le store local du client — aucun reçu d'un autre client n'est
 * accessible, et aucune donnée interne d'administration n'est affichée.
 */
export default function OrderReceiptPage() {
  const { orderNumber = "" } = useParams();
  const { getByNumber } = useOrders();
  const { settings } = useSettings();
  const [downloading, setDownloading] = useState(false);
  const order = getByNumber(orderNumber);

  if (!order) {
    return (
      <Container className="py-24">
        <EmptyState
          icon="receipt_long"
          title="Reçu introuvable"
          description="Nous ne retrouvons pas cette commande. Vérifiez le numéro ou contactez notre service client."
          action={<Button to={ROUTES.contact}>Contacter la maison</Button>}
        />
      </Container>
    );
  }

  const download = async () => {
    setDownloading(true);
    try {
      await generateReceiptPdf(order, settings);
    } finally {
      setDownloading(false);
    }
  };

  const shopLines = [
    `${settings.address}, ${settings.city}`.replace(/,\s*,/, ","),
    settings.phone,
    settings.email,
  ].filter(Boolean);

  return (
    <section className="bg-ivory py-14 sm:py-20 print:bg-white print:py-0">
      <Container className="max-w-3xl">
        <div className="no-print mb-10 flex flex-col items-center text-center">
          <p className="text-[11px] font-medium uppercase tracking-[0.32em] text-gold-deep">Reçu de commande</p>
          <h1 className="mt-3 font-serif text-4xl text-brown sm:text-5xl">{order.number}</h1>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button icon="download" loading={downloading} onClick={download}>
              Télécharger mon reçu
            </Button>
            <Button variant="secondary" icon="print" onClick={() => window.print()}>
              Imprimer
            </Button>
          </div>
        </div>

        {/* Reçu — seul bloc conservé à l'impression */}
        <article className="receipt-sheet border border-gold/40 bg-white shadow-soft print:border-0 print:shadow-none">
          <header className="flex flex-wrap items-start justify-between gap-6 border-b border-gold/40 px-8 py-8">
            <Logo to={null} size="md" />
            <div className="text-right text-sm leading-relaxed text-brown/75">
              <p className="font-serif text-2xl text-brown">{settings.shopName}</p>
              {shopLines.map((line) => (
                <p key={line}>{line}</p>
              ))}
            </div>
          </header>

          <div className="grid gap-6 px-8 py-8 sm:grid-cols-2">
            <div className="bg-champagne/60 p-5 print:bg-[#f7f3ea]">
              <p className="text-[11px] font-medium uppercase tracking-[0.26em] text-gold-deep">Client</p>
              <p className="mt-3 font-serif text-xl text-brown">
                {order.customer.firstName} {order.customer.lastName}
              </p>
              {order.customer.email && <p className="text-sm text-brown/75">{order.customer.email}</p>}
              <p className="text-sm text-brown/75">{order.customer.phone}</p>
            </div>
            <div className="bg-champagne/60 p-5 print:bg-[#f7f3ea]">
              <p className="text-[11px] font-medium uppercase tracking-[0.26em] text-gold-deep">Livraison</p>
              <p className="mt-3 text-sm leading-relaxed text-brown/85">
                {order.delivery.address}
                <br />
                {order.delivery.city}, {order.delivery.region}
              </p>
              {order.delivery.instructions && (
                <p className="mt-2 text-sm italic text-brown/65">« {order.delivery.instructions} »</p>
              )}
            </div>
          </div>

          <div className="px-8 pb-2">
            <dl className="flex flex-wrap gap-x-10 gap-y-2 text-sm text-brown/75">
              <div className="flex gap-2">
                <dt className="uppercase tracking-wider text-brown/55">Commande</dt>
                <dd>{formatDateTime(order.createdAt)}</dd>
              </div>
              <div className="flex gap-2">
                <dt className="uppercase tracking-wider text-brown/55">Statut</dt>
                <dd>{ORDER_STATUS_LABELS[order.status]}</dd>
              </div>
            </dl>
          </div>

          <div className="px-8 py-6">
            <table className="w-full text-[15px]">
              <thead>
                <tr className="bg-brown text-ivory print:text-white">
                  <th className="px-4 py-2.5 text-left text-xs font-medium uppercase tracking-wider">Produit</th>
                  <th className="px-2 py-2.5 text-center text-xs font-medium uppercase tracking-wider">Qté</th>
                  <th className="px-2 py-2.5 text-right text-xs font-medium uppercase tracking-wider">Prix unitaire</th>
                  <th className="px-4 py-2.5 text-right text-xs font-medium uppercase tracking-wider">Total</th>
                </tr>
              </thead>
              <tbody>
                {order.items.map((item, i) => (
                  <tr key={item.productId} className={cn(i % 2 === 0 ? "bg-ivory" : "bg-champagne/50")}>
                    <td className="flex items-center gap-3 px-4 py-3 text-brown">
                      {item.image && (
                        <img src={item.image} alt="" className="size-10 bg-champagne object-cover print:hidden" />
                      )}
                      {item.name}
                    </td>
                    <td className="px-2 py-3 text-center tabular-nums text-brown">{item.quantity}</td>
                    <td className="px-2 py-3 text-right tabular-nums text-brown">{formatCurrency(item.unitPrice)}</td>
                    <td className="px-4 py-3 text-right font-medium tabular-nums text-brown">
                      {formatCurrency(item.unitPrice * item.quantity)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <dl className="mt-4 ml-auto w-full max-w-xs space-y-2 border-t border-gold/40 pt-4 text-[15px]">
              <div className="flex justify-between text-brown/75">
                <dt>Sous-total</dt>
                <dd className="tabular-nums">{formatCurrency(order.subtotal)}</dd>
              </div>
              <div className="flex justify-between text-brown/75">
                <dt>Livraison</dt>
                <dd className="tabular-nums">{order.shippingFee === 0 ? "Offerte" : formatCurrency(order.shippingFee)}</dd>
              </div>
              <div className="flex items-baseline justify-between border-t border-gold/40 pt-3">
                <dt className="font-serif text-2xl text-brown">Total</dt>
                <dd className="text-xl font-medium tabular-nums text-gold-deep">{formatCurrency(order.total)}</dd>
              </div>
            </dl>
          </div>

          <div className="mx-8 mb-8 border border-gold/40 bg-champagne/60 px-5 py-4 print:bg-[#f7f3ea]">
            <p className="text-sm text-brown/85">
              <span className="uppercase tracking-wider text-brown/55">Paiement : </span>
              {PAYMENT_METHOD_LABELS[order.paymentMethod]}
            </p>
            <p className="mt-1 text-sm text-brown/85">
              <span className="uppercase tracking-wider text-brown/55">Statut du paiement : </span>
              {PAYMENT_STATUS_LABELS[order.paymentStatus]}
            </p>
            <p className="mt-1 text-sm text-brown/85">
              <span className="uppercase tracking-wider text-brown/55">Statut de la commande : </span>
              {ORDER_STATUS_LABELS[order.status]}
            </p>
          </div>

          <footer className="border-t border-gold/40 px-8 py-6 text-center">
            <p className="font-serif text-xl italic text-brown">Merci pour votre confiance.</p>
            <p className="mt-1 text-xs text-brown/60">
              {settings.shopName} — {shopLines.join(" · ")}
            </p>
          </footer>
        </article>

        <div className="no-print mt-8 flex justify-center">
          <Button variant="ghost" iconRight="arrow_forward" to={ROUTES.confirmation(order.number)}>
            Retour à la confirmation
          </Button>
        </div>
      </Container>
    </section>
  );
}
