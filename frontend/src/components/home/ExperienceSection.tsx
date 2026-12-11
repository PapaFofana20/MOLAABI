import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Icon } from "@/components/ui/Icon";
import { Reveal, StaggeredReveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { useSettings } from "@/hooks/useSettings";
import { DELIVERY_ZONES } from "@/utils/deliveryZones";
import { formatCurrency } from "@/utils/formatCurrency";
import { ROUTES } from "@/utils/constants";

/**
 * L'expérience MOLAABI : le parcours de commande raconté en trois gestes.
 *
 * Cette section remplace le carrousel « Nos engagements » : plutôt que de
 * lister des promesses, elle raconte concrètement le parcours client —
 * composer, confirmer, recevoir — avec les paramètres réels de la boutique
 * (téléphone, horaires, quartiers desservis, seuil de livraison offerte).
 * Aucun témoignage inventé : tout ce qui est affiché est vérifiable.
 */
export function ExperienceSection() {
  const { settings } = useSettings();

  const zoneCount = DELIVERY_ZONES.length;
  const freeFrom = formatCurrency(settings.freeDeliveryThreshold);

  const steps = [
    {
      icon: "shopping_bag",
      title: "Composez votre sélection",
      text: "Parcourez la boutique, choisissez vos créations et ajoutez-les au panier. Envie d'offrir ? À partir de deux produits, composez un coffret sur mesure.",
    },
    {
      icon: "call",
      title: "Confirmez en un appel",
      text: `Aucun compte à créer : votre commande est confirmée par téléphone au ${settings.phone}, du ${settings.openingHours}.`,
    },
    {
      icon: "local_shipping",
      title: "Recevez sous 24 heures",
      text: `Votre commande vous parvient à Dakar sous 24 h, dans ${zoneCount} quartiers desservis — livraison offerte dès ${freeFrom} d'achat.`,
    },
  ];

  return (
    <section className="bg-paper py-20 sm:py-28" aria-labelledby="experience-title">
      <Container>
        <Reveal id="experience-title">
          <SectionHeading
            eyebrow="L'expérience MOLAABI"
            title="Votre commande, en trois gestes."
            description="Pas de formulaire, pas de compte à créer : un parcours simple, pensé comme un rituel, de la sélection à la livraison."
          />
        </Reveal>

        {/* Parcours : trois gestes reliés par un fil doré pointillé, orné de
            losanges — clin d'œil au motif textile de la maison. Le fil n'est
            dessiné qu'à partir de « sm » ; sur mobile, chaque geste se lit
            de haut en bas. */}
        <StaggeredReveal as="ol" className="relative mt-16 grid gap-y-14 sm:grid-cols-3 lg:mt-20" staggerDelay={150}>
          <div aria-hidden="true" className="absolute left-[16.7%] right-[16.7%] top-7 hidden h-0 sm:block">
            <div className="border-t border-dashed border-gold/60" />
            <span className="absolute left-1/4 top-0 size-2 -translate-x-1/2 -translate-y-1/2 rotate-45 border border-gold-deep/60 bg-paper" />
            <span className="absolute left-3/4 top-0 size-2 -translate-x-1/2 -translate-y-1/2 rotate-45 border border-gold-deep/60 bg-paper" />
          </div>

          {steps.map((step, index) => (
            <li key={step.title} className="relative flex flex-col items-center px-2 text-center sm:px-6">
              <div className="relative z-10 flex size-14 items-center justify-center rounded-full border border-gold bg-paper text-gold-deep">
                <Icon name={step.icon} weight={200} className="text-[24px]" />
              </div>
              <p aria-hidden="true" className="mt-6 font-serif text-sm italic text-gold-deep/80">
                Geste {String(index + 1).padStart(2, "0")}
              </p>
              <h3 className="mt-2 text-[12px] font-semibold uppercase tracking-[0.26em] text-brown">
                {step.title}
              </h3>
              <p className="mt-3 max-w-[19rem] text-sm leading-relaxed text-brown/65">{step.text}</p>
            </li>
          ))}
        </StaggeredReveal>

        {/* Appel à l'action : la boutique, ou le téléphone pour qui préfère
            une voix. Le numéro provient des réglages réels de la maison. */}
        <Reveal className="mt-16 flex flex-col items-center gap-5" delay={150}>
          <Button
            to={ROUTES.shop}
            variant="dark"
            size="lg"
            iconRight="arrow_forward"
            className="hover:bg-gold hover:text-brown"
          >
            Commencer ma sélection
          </Button>
          <p className="text-sm text-brown/60">
            Une question ? Appelez-nous au{" "}
            <a
              href={`tel:${settings.phone.replace(/\s+/g, "")}`}
              className="font-medium text-brown underline decoration-gold/60 underline-offset-4 transition-colors hover:text-gold-deep"
            >
              {settings.phone}
            </a>
            , du {settings.openingHours}.
          </p>
        </Reveal>
      </Container>
    </section>
  );
}
