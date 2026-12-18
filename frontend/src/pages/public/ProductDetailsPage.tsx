import { useEffect, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { PriceTag } from "@/components/products/PriceTag";
import { ProductGallery } from "@/components/products/ProductGallery";
import { ProductGrid } from "@/components/products/ProductGrid";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { EmptyState } from "@/components/ui/EmptyState";
import { Icon } from "@/components/ui/Icon";
import { QuantitySelector } from "@/components/ui/QuantitySelector";
import { Skeleton } from "@/components/ui/Skeleton";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { useToast } from "@/components/ui/Toast";
import { useCart } from "@/hooks/useCart";
import { useProducts } from "@/hooks/useProducts";
import { useSettings } from "@/hooks/useSettings";
import { useStore } from "@/hooks/useStore";
import { authService } from "@/services/authService";
import { productService } from "@/services/productService";
import { ROUTES, MAX_ORDER_QUANTITY } from "@/utils/constants";

export default function ProductDetailsPage() {
  const { slug = "" } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  // Simple lecture du store : pas de tentative de restauration de session sur
  // une page publique (elle déclenchait un POST /refresh inutile par visite).
  const session = useStore(authService.store);
  const isAuthenticated = session !== null;
  const { getBySlug, categories, getRelated, loading } = useProducts();
  const { addItem } = useCart();
  const { settings } = useSettings();
  const [quantity, setQuantity] = useState(1);
  const [adminPreviewSlug, setAdminPreviewSlug] = useState<string | null>(null);
  const [searchParams] = useSearchParams();
  // Prévisualisation d'un brouillon ouverte dans un NOUVEL onglet depuis
  // l'administration : la session vit en mémoire, donc elle y est vide et seul
  // le cookie httpOnly subsiste. On ne tente la restauration que si le lien
  // porte explicitement ?preview=1, pour ne pas déclencher un POST /refresh
  // inutile à chaque visite publique.
  const previewRequested = searchParams.get("preview") === "1";
  const [previewChecked, setPreviewChecked] = useState(false);

  const product = getBySlug(slug);

  useEffect(() => {
    if (!previewRequested || isAuthenticated || previewChecked || product) return;
    let active = true;
    void authService.bootstrap().finally(() => {
      if (active) setPreviewChecked(true);
    });
    return () => {
      active = false;
    };
  }, [previewRequested, isAuthenticated, previewChecked, product]);

  // Prévisualisation admin : un brouillon ou un archivé n'est pas dans le
  // catalogue public. On récupère la fiche administrative une seule fois par
  // slug lorsqu'un admin ouvre un lien de prévisualisation dans un nouvel onglet.
  useEffect(() => {
    if (!isAuthenticated || product || !slug || adminPreviewSlug === slug) return;
    setAdminPreviewSlug(slug);
    void productService.fetchAdmin(slug);
  }, [isAuthenticated, product, adminPreviewSlug, slug]);
  const isPreview = !!product && product.status !== "published" && isAuthenticated;

  // Sur une visite à froid (cache vide, navigation privée, lien partagé), le
  // catalogue est encore en cours de chargement : sans ce garde-fou, une URL
  // produit valide affichait « Ce produit n'est pas disponible ».
  const previewPending = previewRequested && !isAuthenticated && !previewChecked && !product;
  if ((loading || previewPending) && !product) {
    return (
      <Container className="py-24">
        <div role="status" aria-live="polite" className="mx-auto max-w-xl space-y-4">
          <Skeleton className="h-10 w-2/3" />
          <Skeleton className="h-4 w-1/3" />
          <Skeleton className="h-64 w-full" />
        </div>
      </Container>
    );
  }

  if (!product || (product.status !== "published" && !isAuthenticated)) {
    return (
      <Container className="py-24">
        <EmptyState
          icon="inventory_2"
          title="Ce produit n'est pas disponible"
          description="Il a peut-être été retiré de la collection ou le lien est incorrect."
          action={<Button to={ROUTES.shop}>Retourner à la boutique</Button>}
        />
      </Container>
    );
  }

  const category = categories.find((c) => c.id === product.categoryId);
  const soldOut = product.stock <= 0;
  const related = getRelated(product, 4);

  const add = (redirect = false) => {
    const result = addItem(product, quantity);
    if (result === "unavailable") return toast({ title: "Produit indisponible", icon: "error" });
    if (result === "limit") toast({ title: "Stock maximal atteint", description: `Quantité limitée à ${product.stock}.`, icon: "info" });
    else toast({ title: "Ajouté au panier", description: `${quantity} × ${product.name}`, action: { label: "Voir", to: ROUTES.cart } });
    if (redirect) navigate(ROUTES.checkout);
  };

  return (
    <div className="bg-paper">
      {isPreview && (
        <div className="bg-gold-deep text-ivory">
          <Container className="flex items-center gap-3 py-3 text-sm">
            <Icon name="visibility" className="text-[20px]" />
            Aperçu administrateur — ce produit n'est pas visible par les clients (statut : {product.status === "draft" ? "brouillon" : "archivé"}).
          </Container>
        </div>
      )}

      <Container className="py-8 sm:py-12">
        <nav aria-label="Fil d'Ariane" className="mb-8 flex flex-wrap items-center gap-2 text-xs uppercase tracking-[0.16em] text-brown/60">
          <Link to={ROUTES.home} className="hover:text-gold-deep">Accueil</Link>
          <Icon name="chevron_right" className="text-[16px] text-gold" />
          <Link to={ROUTES.shop} className="hover:text-gold-deep">Boutique</Link>
          <Icon name="chevron_right" className="text-[16px] text-gold" />
          <span className="text-brown">{product.name}</span>
        </nav>

        <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
          <ProductGallery images={product.images} name={product.name} />

          <div className="lg:py-4">
            {category && (
              <Link to={`${ROUTES.shop}?categorie=${category.id}`} className="text-[11px] font-medium uppercase tracking-[0.3em] text-gold-deep hover:text-brown">
                {category.name}
              </Link>
            )}
            <h1 className="mt-3 font-serif text-5xl leading-[1.02] text-brown sm:text-6xl">{product.name}</h1>
            <div className="mt-5">
              <PriceTag product={product} size="lg" align="left" />
            </div>
            <p className="mt-6 text-lg leading-relaxed text-brown/80">{product.shortDescription}</p>

            {product.notes && product.notes.length > 0 && (
              <div className="mt-7">
                <p className="mb-3 text-[11px] font-medium uppercase tracking-[0.26em] text-brown/60">Notes & matières</p>
                <ul className="flex flex-wrap gap-2">
                  {product.notes.map((n, index) => (
                    <li key={`${n}-${index}`} className="border border-gold/60 px-3.5 py-1.5 text-sm text-brown">{n}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="mt-8 flex items-center gap-2.5 text-sm">
              <Icon name={soldOut ? "block" : "check_circle"} filled className="text-[20px] text-gold-deep" />
              <span className="font-medium text-brown">
                {soldOut ? "Actuellement épuisé" : "En stock — livraison sous 24 h"}
              </span>
            </div>

            <div className="mt-8 flex flex-col gap-4 border-t border-gold/30 pt-8 sm:flex-row sm:items-center">
              <QuantitySelector value={quantity} max={Math.min(MAX_ORDER_QUANTITY, Math.max(1, product.stock))} onChange={(v) => setQuantity(Math.max(1, v))} />
              <Button size="lg" icon="shopping_bag" className="flex-1" disabled={soldOut} onClick={() => add()}>
                Ajouter au panier
              </Button>
            </div>
            <Button variant="secondary" size="lg" fullWidth className="mt-3" disabled={soldOut} onClick={() => add(true)}>
              Commander maintenant
            </Button>

            <dl className="mt-10 grid grid-cols-2 gap-y-4 border-t border-gold/30 pt-8 text-sm">
              <dt className="text-brown/60">Référence</dt>
              <dd className="text-brown">{product.sku}</dd>
              {product.volume && (
                <>
                  <dt className="text-brown/60">Contenance</dt>
                  <dd className="text-brown">{product.volume}</dd>
                </>
              )}
              <dt className="text-brown/60">Catégorie</dt>
              <dd className="text-brown">{category?.name}</dd>
              <dt className="text-brown/60">Disponibilité</dt>
              <dd className="text-brown">{soldOut ? "Épuisé" : "En stock"}</dd>
            </dl>

            {/* Texte libre saisi dans les paramètres, jusqu'ici jamais affiché. */}
            {settings.deliveryInfo && (
              <p className="mt-6 border-t border-gold/30 pt-6 text-[13px] leading-relaxed text-brown/70">
                {settings.deliveryInfo}
              </p>
            )}

            <ul className="mt-8 grid gap-3 sm:grid-cols-3">
              {[
                { icon: "local_shipping", text: "Livraison soignée" },
                // « Paiement sécurisé » laissait croire à un paiement en ligne
                // effectif, alors qu'aucun prestataire n'est branché.
                { icon: "person_off", text: "Sans compte requis" },
                { icon: "redeem", text: "Écrin cadeau" },
              ].map((i) => (
                <li key={i.text} className="flex items-center gap-2.5 bg-champagne/60 px-4 py-3 text-[13px] text-brown">
                  <Icon name={i.icon} className="text-[20px] text-gold-deep" />
                  {i.text}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Container>

      <section className="bg-paper py-16 sm:py-24" aria-labelledby="description-title">
        <Container className="grid gap-10 lg:grid-cols-[1fr_2fr] lg:gap-20">
          <div id="description-title">
            <SectionHeading align="left" eyebrow="L'histoire" title="À propos de cette création" />
          </div>
          <p className="text-lg leading-[1.85] text-brown/85">{product.description}</p>
        </Container>
      </section>

      {related.length > 0 && (
        <section className="bg-paper py-16 sm:py-24" aria-labelledby="related-title">
          <Container>
            <div id="related-title">
              <SectionHeading eyebrow="Vous aimerez aussi" title="Produits similaires" />
            </div>
            <ProductGrid products={related} className="mt-12" />
          </Container>
        </section>
      )}
    </div>
  );
}
