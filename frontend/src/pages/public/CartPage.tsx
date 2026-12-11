import { useState } from "react";
import { CartLineItem } from "@/components/cart/CartLineItem";
import { OrderSummary } from "@/components/cart/OrderSummary";
import { PageHero } from "@/components/layout/PageHero";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { EmptyState } from "@/components/ui/EmptyState";
import { Modal } from "@/components/ui/Modal";
import { useCart } from "@/hooks/useCart";
import { useProducts } from "@/hooks/useProducts";
import { ROUTES } from "@/utils/constants";

export default function CartPage() {
  const cart = useCart();
  const { loading } = useProducts();
  const [confirmClear, setConfirmClear] = useState(false);

  return (
    <>
      <PageHero crumb="Panier" eyebrow="Votre sélection" title="Mon panier" description={cart.count > 0 ? `${cart.count} article${cart.count > 1 ? "s" : ""} dans votre panier.` : undefined} />
      <section className="bg-ivory py-12 sm:py-16">
        <Container>
          {loading && cart.lines.length === 0 ? (
            <p role="status" className="py-16 text-center text-sm text-brown/60">Chargement de votre panier…</p>
          ) : cart.lines.length === 0 ? (
            <EmptyState
              icon="shopping_bag"
              title="Votre panier est vide"
              description="Laissez-vous inspirer : découvrez nos parfums, encens et coffrets, et composez votre sélection."
              action={<Button to={ROUTES.shop} size="lg">Découvrir la boutique</Button>}
            />
          ) : (
            <div className="grid gap-10 lg:grid-cols-[1fr_400px] lg:gap-14">
              <div>
                <ul className="divide-y divide-gold/30 border-y border-gold/40">
                  {cart.lines.map((line) => (
                    <CartLineItem key={line.product.id} line={line} onQuantityChange={cart.setQuantity} onRemove={cart.removeItem} />
                  ))}
                </ul>
                <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
                  <Button to={ROUTES.shop} variant="ghost" icon="arrow_back" className="!px-0">Continuer mes achats</Button>
                  <button type="button" onClick={() => setConfirmClear(true)} className="text-[13px] text-brown/70 underline underline-offset-4 hover:text-gold-deep">
                    Vider le panier
                  </button>
                </div>
              </div>
              <div className="lg:sticky lg:top-28 lg:self-start">
                <OrderSummary
                  lines={cart.lines}
                  subtotal={cart.subtotal}
                  // Les frais dépendent de la zone de livraison, connue seulement
                  // à l'étape suivante : on ne montre aucun montant provisoire.
                  remainingForFreeShipping={cart.remainingForFreeShipping}
                >
                  <Button to={ROUTES.checkout} size="lg" fullWidth iconRight="arrow_forward">Passer commande</Button>
                  <Button to={ROUTES.shop} variant="secondary" fullWidth>Continuer mes achats</Button>
                  <p className="pt-2 text-center text-xs text-brown/60">Aucun compte requis — commandez en quelques instants.</p>
                </OrderSummary>
              </div>
            </div>
          )}
        </Container>
      </section>

      <Modal
        open={confirmClear}
        onClose={() => setConfirmClear(false)}
        title="Vider le panier ?"
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirmClear(false)}>Annuler</Button>
            <Button
              onClick={() => {
                cart.clear();
                setConfirmClear(false);
              }}
            >
              Vider
            </Button>
          </>
        }
      >
        <p>Tous les articles seront retirés de votre panier.</p>
      </Modal>
    </>
  );
}
