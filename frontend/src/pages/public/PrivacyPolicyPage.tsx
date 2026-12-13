import { Link } from "react-router-dom";
import { PageHero } from "@/components/layout/PageHero";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { ROUTES } from "@/utils/constants";

function LegalSection({ number, title, children }: { number: string; title: string; children: React.ReactNode }) {
  return (
    <section className="border-b border-gold/30 py-10 first:pt-0 last:border-0">
      <h2 className="mb-5 flex items-baseline gap-4 font-serif text-2xl font-bold text-brown sm:text-3xl">
        <span className="text-base text-gold-deep">{number}</span>
        {title}
      </h2>
      <div className="space-y-4 text-[15px] leading-[1.85] text-brown/80 sm:text-base">{children}</div>
    </section>
  );
}

export default function PrivacyPolicyPage() {
  return (
    <>
      <PageHero
        eyebrow="Nos Politiques"
        title="Politique de Confidentialité."
        description="Protection des données à caractère personnel conformément à la loi sénégalaise n° 2008-12 du 25 janvier 2008."
        crumb="Politique de Confidentialité"
      />

      <section className="bg-ivory py-14 sm:py-20">
        <Container className="max-w-4xl">
          <div className="mb-10 border border-gold/40 bg-champagne/40 p-6 text-sm leading-relaxed text-brown/80">
            <p className="font-medium text-brown">Cadre réglementaire applicable</p>
            <p className="mt-1">
              La présente politique est établie conformément à la <strong>Loi n° 2008-12 du 25 janvier 2008</strong> portant sur la protection des données à caractère personnel au Sénégal, sous le contrôle de la Commission de Protection des Données Personnelles (CDP).
            </p>
          </div>

          <LegalSection number="01" title="Identité du responsable du traitement.">
            <p>
              Les données à caractère personnel collectées sur le site <strong>MOLAABI</strong> sont traitées sous la responsabilité de :
            </p>
            <ul className="list-disc space-y-1.5 pl-5">
              <li><strong>Dénomination commerciale :</strong> MOLAABI — Parfums &amp; Encens</li>
              <li><strong>Identifiants légaux :</strong> informations à confirmer auprès de l'exploitant avant publication définitive.</li>
              <li><strong>Contact :</strong> contact@molaabi.com</li>
              <li><strong>Adresse du showroom :</strong> Liberté 6 Extension, Dakar, Sénégal</li>
              <li><strong>Téléphone :</strong> (+221) 77 592 38 76</li>
              <li><strong>Adresse e-mail :</strong> contact@molaabi.com</li>
            </ul>
          </LegalSection>

          <LegalSection number="02" title="Données personnelles collectées.">
            <p>
              Dans le cadre de l'utilisation de la boutique en ligne et du passage de commandes, MOLAABI collecte uniquement les données strictement nécessaires :
            </p>
            <ul className="list-disc space-y-1.5 pl-5">
              <li><strong>Données d'identification :</strong> prénom, nom.</li>
              <li><strong>Données de contact :</strong> numéro de téléphone, adresse e-mail (facultative lors de la commande, obligatoire pour la lettre d'information ou le formulaire de contact).</li>
              <li><strong>Données de livraison :</strong> zone de livraison, ville, adresse postale complète et instructions de livraison.</li>
              <li><strong>Données de commande :</strong> produits sélectionnés, quantités, montants, mode de paiement choisi et historique des commandes.</li>
              <li><strong>Données techniques locales :</strong> panier d'achat et préférences de session enregistrés localement dans votre navigateur.</li>
            </ul>
          </LegalSection>

          <LegalSection number="03" title="Finalités de la collecte et du traitement.">
            <p>Vos données personnelles sont collectées pour les finalités déterminées, explicites et légitimes suivantes :</p>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>Traitement, validation, préparation et suivi de vos commandes.</li>
              <li>Organisation de la livraison à Dakar.</li>
              <li>Gestion de la relation client, des demandes de renseignements et des réclamations.</li>
              <li>Envoi de la lettre d'information (offres privées et nouveautés), uniquement si vous y avez consenti. Le formulaire actuel est une démonstration : aucune adresse n'est enregistrée.</li>
              <li>Respect des obligations légales, comptables et fiscales applicables au Sénégal.</li>
            </ul>
          </LegalSection>

          <LegalSection number="04" title="Gestion des commandes et des paiements.">
            <p>
              Lors de la validation d'une commande, le règlement peut s'effectuer par <strong>Wave</strong>, <strong>Orange Money</strong> ou <strong>paiement à la livraison</strong>, selon les moyens activés dans la boutique. Aucun paiement réel n'est traité par le site dans sa version de démonstration.
            </p>
            <p>
              MOLAABI ne collecte ni ne conserve de données bancaires sur le site.
            </p>
          </LegalSection>

          <LegalSection number="05" title="Destinataires, prestataires et transferts hors Sénégal.">
            <p>
              Vos données sont destinées aux services internes de MOLAABI habilités à gérer les commandes et la relation client. Elles peuvent être transmises, dans la stricte limite de leurs missions, à nos prestataires de livraison et opérateurs de paiement mobile.
            </p>
            <p>
              <strong>Notification WhatsApp des commandes.</strong> Pour être informée immédiatement de chaque commande, la maison utilise un service de notification WhatsApp (CallMeBot). Le numéro de commande, votre nom, votre téléphone, votre adresse de livraison et le détail des articles lui sont transmis à cette seule fin. Ce prestataire est établi hors du Sénégal ; le transfert est limité aux données strictement nécessaires à l'envoi du message.
            </p>
            <p>
              MOLAABI s'engage à ne jamais vendre, louer ou céder vos données personnelles à des tiers à des fins commerciales. En cas d'hébergement ou de recours à un prestataire technique situé hors du Sénégal, tout transfert de données est encadré conformément aux dispositions de la Loi n° 2008-12 et aux autorisations requises auprès de la CDP. Les hébergeurs et prestataires utilisés seront précisés dans la présente section avant mise en production.
            </p>
          </LegalSection>

          <LegalSection number="06" title="Sécurité et confidentialité.">
            <p>
              MOLAABI met en œuvre des mesures techniques et organisationnelles appropriées afin de protéger vos données personnelles contre la perte, l'altération, la divulgation ou l'accès non autorisé, conformément aux exigences de sécurité prévues par la législation sénégalaise.
            </p>
          </LegalSection>

          <LegalSection number="07" title="Cookies et technologies de suivi.">
            <p>
              Le site utilise le stockage local du navigateur (<code>localStorage</code>) pour assurer le bon fonctionnement technique du panier d'achat et mémoriser vos préférences de navigation. Le récapitulatif de vos commandes (nom, téléphone, adresse, articles) est conservé dans le stockage de session (<code>sessionStorage</code>), effacé à la fermeture de l'onglet, afin que vous puissiez consulter et imprimer votre reçu après la commande ; ces données restent sur votre appareil. Le jeton d'accès de l'espace administrateur n'est jamais stocké dans le navigateur : la session utilise un cookie httpOnly de rafraîchissement.
            </p>
            <p>
              Aucun cookie publicitaire ou traceur tiers intrusif n'est utilisé sans votre consentement préalable.
            </p>
          </LegalSection>

          <LegalSection number="08" title="Durée de conservation des données.">
            <p>
              Vos données personnelles sont conservées pendant la durée nécessaire à l'accomplissement des finalités pour lesquelles elles ont été collectées, augmentée des délais légaux de conservation applicables en matière commerciale et comptable au Sénégal.
            </p>
          </LegalSection>

          <LegalSection number="09" title="Vos droits et modalités d'exercice.">
            <p>
              Conformément à la Loi n° 2008-12 du 25 janvier 2008, vous disposez des droits suivants sur vos données personnelles :
            </p>
            <ul className="list-disc space-y-1.5 pl-5">
              <li><strong>Droit d'accès et d'interrogation :</strong> obtenir la confirmation que vos données sont traitées et en recevoir communication.</li>
              <li><strong>Droit de rectification :</strong> demander la correction de données inexactes ou incomplètes.</li>
              <li><strong>Droit d'opposition :</strong> vous opposer, pour des motifs légitimes, au traitement de vos données ou à leur utilisation à des fins de prospection.</li>
              <li><strong>Droit de suppression :</strong> demander l'effacement de vos données dans les conditions prévues par la loi.</li>
            </ul>
            <p>
              Pour exercer ces droits ou pour toute question relative à la protection de vos données, vous pouvez nous contacter à l'adresse <a href="mailto:contact@molaabi.com" className="text-gold-deep underline underline-offset-4 hover:text-brown">contact@molaabi.com</a>, par téléphone au <strong>(+221) 77 592 38 76</strong>, ou directement au Showroom — Liberté 6 Extension, Dakar.
            </p>
          </LegalSection>

          <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-gold/30 pt-8">
            <Button to={ROUTES.shop} variant="secondary">
              Retour à la boutique
            </Button>
            <Link to={ROUTES.terms} className="text-sm font-medium text-gold-deep underline underline-offset-4 hover:text-brown">
              Consulter les Conditions Générales de Vente →
            </Link>
          </div>
        </Container>
      </section>
    </>
  );
}
