import { Link } from "react-router-dom";
import { PageHero } from "@/components/layout/PageHero";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { useSettings } from "@/hooks/useSettings";
import { ROUTES } from "@/utils/constants";
import { DELIVERY_ZONES } from "@/utils/deliveryZones";

function LegalSection({ number, title, children }: { number: string; title: string; children: React.ReactNode }) {
  return (
    <section className="border-b border-gold/30 py-10 first:pt-0 last:border-0">
      <h2 className="mb-5 flex items-baseline gap-4 font-serif text-2xl text-brown sm:text-3xl">
        <span className="text-base text-gold-deep">{number}</span>
        {title}
      </h2>
      <div className="space-y-4 text-[15px] leading-[1.85] text-brown/80 sm:text-base">{children}</div>
    </section>
  );
}

export default function TermsOfSalePage() {
  const { settings } = useSettings();
  const minFee = Math.min(...DELIVERY_ZONES.map((zone) => zone.fee));
  const maxFee = Math.max(...DELIVERY_ZONES.map((zone) => zone.fee));

  return (
    <>
      <PageHero
        eyebrow="Nos Politiques"
        title="Conditions Générales de Vente."
        description="Conditions contractuelles applicables aux achats effectués sur la boutique en ligne MOLAABI, conformément au droit sénégalais."
        crumb="Conditions Générales de Vente"
      />

      <section className="bg-ivory py-14 sm:py-20">
        <Container className="max-w-4xl">
          <div className="mb-10 border border-gold/40 bg-champagne/40 p-6 text-sm leading-relaxed text-brown/80">
            <p className="font-medium text-brown">Cadre juridique applicable</p>
            <p className="mt-1">
              Les présentes Conditions Générales de Vente (CGV) sont régies par le droit sénégalais, notamment la <strong>Loi n° 2008-08 du 25 janvier 2008</strong> sur les transactions électroniques, le <strong>Décret n° 2008-718 du 30 juin 2008</strong> relatif au commerce électronique, ainsi que les textes applicables à la protection du consommateur et aux prix au Sénégal.
            </p>
          </div>

          <LegalSection number="01" title="Identification du vendeur">
            <p>La boutique en ligne est exploitée par :</p>
            <ul className="list-disc space-y-1.5 pl-5">
              <li><strong>Enseigne :</strong> MOLAABI — Parfums &amp; Encens</li>
              <li><strong>Identifiants légaux :</strong> informations à confirmer auprès de l'exploitant avant publication définitive.</li>
              <li><strong>Showroom :</strong> Liberté 6 Extension, Dakar, Sénégal</li>
              <li><strong>Téléphone :</strong> (+221) 77 592 38 76</li>
              <li><strong>E-mail :</strong> contact@molaabi.com</li>
              <li><strong>Horaires d'ouverture :</strong> Mardi au Jeudi 11h - 18h, Vendredi 15h - 18h, Samedi 11h - 18h (fermé Dimanche et Lundi).</li>
            </ul>
          </LegalSection>

          <LegalSection number="02" title="Champ d'application">
            <p>
              Les présentes CGV s'appliquent à toute commande passée sur le site MOLAABI par tout client résidant au Sénégal. Toute commande implique l'acceptation pleine et entière des présentes conditions, disponibles à tout moment sur le site.
            </p>
          </LegalSection>

          <LegalSection number="03" title="Produits et disponibilité">
            <p>
              MOLAABI commercialise des parfums, encens, diffuseurs, bougies et coffrets. Les produits sont présentés avec le plus grand soin (photographies, descriptions, contenances). Les offres sont valables dans la limite des stocks disponibles. En cas d'indisponibilité imprévue après passation de commande, le client est informé dans les plus brefs délais afin de convenir d'un échange ou d'une annulation.
            </p>
          </LegalSection>

          <LegalSection number="04" title="Prix et modalités de tarification">
            <p>
              Les prix des produits sont indiqués en <strong>Francs CFA (FCFA)</strong>, toutes taxes comprises [À préciser selon le régime fiscal applicable]. Les frais de livraison sont indiqués séparément avant la validation finale de la commande. MOLAABI se réserve le droit de modifier ses prix à tout moment, tout produit étant facturé sur la base du tarif en vigueur au moment de la validation de la commande.
            </p>
          </LegalSection>

          <LegalSection number="05" title="Processus de commande et validation">
            <p>Pour passer commande, le client :</p>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>Sélectionne ses produits et les ajoute à son panier ;</li>
              <li>Renseigne ses coordonnées complètes et son adresse de livraison ;</li>
              <li>Choisit son mode de paiement ;</li>
              <li>Vérifie le récapitulatif et valide sa commande.</li>
            </ul>
            <p>
              Un numéro de commande est attribué dès la validation. La commande est confirmée par nos équipes après vérification de la disponibilité et, le cas échéant, réception du paiement.
            </p>
          </LegalSection>

          <LegalSection number="06" title="Moyens de paiement et sécurité">
            <p>Le règlement des commandes s'effectue selon les moyens activés dans la boutique :</p>
            <ul className="list-disc space-y-1.5 pl-5">
              <li><strong>Paiement à la livraison</strong> (en espèces à la réception du colis)</li>
              <li><strong>Wave</strong> et <strong>Orange Money</strong> (paiement mobile)</li>
            </ul>
            <p>Dans la version de démonstration du site, aucun paiement réel n'est traité.</p>
            <p>
              MOLAABI se réserve le droit de suspendre toute commande en cas d'incident ou de suspicion de fraude.
            </p>
          </LegalSection>

          <LegalSection number="07" title="Livraison : zones, délais et frais">
            <p>MOLAABI assure la livraison sur l'ensemble du territoire sénégalais :</p>
            <ul className="list-disc space-y-1.5 pl-5">
              <li><strong>Dakar :</strong> délai indicatif de 24 à 48 heures ouvrées.</li>
              <li><strong>Autres régions du Sénégal :</strong> délai indicatif de 3 à 5 jours ouvrés.</li>
            </ul>
            {/* La grille est générée depuis la source de vérité des tarifs :
                un montant écrit en dur finissait par contredire la somme
                réellement facturée dans le tunnel de commande. */}
            <p>
              <strong>Frais de livraison :</strong> calculés selon la zone choisie, de{" "}
              {minFee.toLocaleString("fr-FR")} à {maxFee.toLocaleString("fr-FR")} FCFA. Le montant exact est
              affiché avant la validation de la commande. La livraison est offerte à partir de{" "}
              {settings.freeDeliveryThreshold.toLocaleString("fr-FR")} FCFA d'achat.
            </p>
            <div className="overflow-x-auto">
              <table className="mt-2 w-full min-w-[320px] border-collapse text-[14px]">
                <caption className="sr-only">Grille des frais de livraison par zone</caption>
                <thead>
                  <tr className="border-b border-gold/40 text-left text-brown/70">
                    <th scope="col" className="py-2 pr-4 font-semibold">Zone</th>
                    <th scope="col" className="py-2 font-semibold">Quartiers desservis</th>
                    <th scope="col" className="py-2 text-right font-semibold">Frais</th>
                  </tr>
                </thead>
                <tbody>
                  {DELIVERY_ZONES.map((zone) => (
                    <tr key={zone.id} className="border-b border-gold/20 align-top">
                      <td className="py-2 pr-4 whitespace-nowrap">{zone.label}</td>
                      <td className="py-2 pr-4 text-brown/70">{zone.areas.join(", ")}</td>
                      <td className="py-2 text-right whitespace-nowrap tabular-nums">
                        {zone.fee.toLocaleString("fr-FR")} FCFA
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p>
              À la réception, le client est invité à vérifier l'état du colis et la conformité des produits livrés.
            </p>
          </LegalSection>

          <LegalSection number="08" title="Retours, échanges et remboursements">
            <p>
              Les retours et échanges sont examinés au cas par cas par notre service client. Pour des raisons d'hygiène, les produits ouverts ou descellés (parfums et encens) ne peuvent en principe pas être repris. Tout produit endommagé ou non conforme doit être signalé dans les plus brefs délais, avec photos à l'appui, afin de convenir d'une solution (remplacement ou remboursement) avec le service client.
            </p>
          </LegalSection>

          <LegalSection number="09" title="Garanties légales et réclamations">
            <p>
              Les produits commercialisés bénéficient des garanties légales prévues par le droit sénégalais contre les défauts de conformité et les vices cachés. Toute réclamation doit être adressée à notre service client par e-mail à <a href="mailto:contact@molaabi.com" className="text-gold-deep underline underline-offset-4 hover:text-brown">contact@molaabi.com</a> ou par téléphone au <strong>(+221) 77 592 38 76</strong>.
            </p>
          </LegalSection>

          <LegalSection number="10" title="Responsabilité et force majeure">
            <p>
              La responsabilité de MOLAABI ne saurait être engagée en cas d'inexécution ou de retard dû à un cas de force majeure tel que défini par la législation sénégalaise, ou à une faute imputable au client (coordonnées erronées, absence lors de la livraison).
            </p>
          </LegalSection>

          <LegalSection number="11" title="Propriété intellectuelle">
            <p>
              Tous les éléments du site (textes, photographies, visuels, logos, marques) sont la propriété exclusive de MOLAABI ou font l'objet d'une autorisation d'utilisation. Toute reproduction ou utilisation sans autorisation préalable est interdite.
            </p>
          </LegalSection>

          <LegalSection number="12" title="Droit applicable et règlement des litiges">
            <p>
              Les présentes CGV sont soumises au droit sénégalais. En cas de différend, les parties s'efforceront de trouver une solution amiable. À défaut d'accord, les juridictions compétentes de Dakar (Sénégal) seront seules compétentes.
            </p>
          </LegalSection>

          <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-gold/30 pt-8">
            <Button to={ROUTES.shop} variant="secondary">
              Retour à la boutique
            </Button>
            <Link to={ROUTES.privacy} className="text-sm font-medium text-gold-deep underline underline-offset-4 hover:text-brown">
              Consulter la Politique de Confidentialité →
            </Link>
          </div>
        </Container>
      </section>
    </>
  );
}
