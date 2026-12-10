import { useState } from "react";
import { Container } from "@/components/ui/Container";
import { Icon } from "@/components/ui/Icon";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { useSettings } from "@/hooks/useSettings";
import { DELIVERY_ZONES } from "@/utils/deliveryZones";

/**
 * Engagements de la maison.
 *
 * Cette section affichait auparavant cinq témoignages clients inventés
 * (prénoms, quartiers) accompagnés d'une note de 5 étoiles codée en dur :
 * une preuve sociale fabriquée. Elle présente désormais des engagements
 * vérifiables, construits à partir des paramètres réels de la boutique.
 */
export function Testimonials() {
  const { settings } = useSettings();
  const [index, setIndex] = useState(0);

  const zoneCount = DELIVERY_ZONES.length;
  const minFee = Math.min(...DELIVERY_ZONES.map((zone) => zone.fee));
  const maxFee = Math.max(...DELIVERY_ZONES.map((zone) => zone.fee));

  const commitments = [
    {
      icon: "local_shipping",
      title: "Livraison suivie",
      quote: `Dakar sous 24 à 48 h, régions sous 5 jours. ${zoneCount} zones desservies, de ${minFee.toLocaleString("fr-FR")} à ${maxFee.toLocaleString("fr-FR")} FCFA.`,
    },
    {
      icon: "verified_user",
      title: "Sans compte, sans surprise",
      quote: `Aucun compte à créer : votre commande est confirmée par téléphone, et la livraison est offerte dès ${settings.freeDeliveryThreshold.toLocaleString("fr-FR")} FCFA d'achat.`,
    },
    {
      icon: "storefront",
      title: "Une maison, un contact",
      quote: `Un interlocuteur unique : ${settings.phone}, du ${settings.openingHours}. Showroom ${settings.address}, ${settings.city}.`,
    },
  ];

  const current = commitments[index];
  const go = (dir: number) => setIndex((i) => (i + dir + commitments.length) % commitments.length);

  const arrow =
    "flex size-12 shrink-0 items-center justify-center rounded-full border border-brown/70 text-brown transition-colors hover:bg-brown hover:text-ivory";

  return (
    <section className="bg-paper py-20 sm:py-28" aria-labelledby="testimonials-title">
      <Container>
        <Reveal id="testimonials-title">
          <SectionHeading eyebrow="NOS ENGAGEMENTS" title="Ce que nous garantissons, concrètement." />
        </Reveal>
        <Reveal className="mx-auto mt-14 flex max-w-4xl items-center gap-3 sm:gap-8" delay={120}>
          <button type="button" className={arrow} onClick={() => go(-1)} aria-label="Engagement précédent">
            <Icon name="arrow_back" className="text-[22px]" />
          </button>
          <figure key={index} className="flex flex-1 animate-fade-in flex-col items-center gap-6 text-center sm:flex-row sm:text-left">
            <div className="flex size-24 shrink-0 items-center justify-center rounded-full border border-gold bg-champagne text-gold-deep sm:size-32">
              <Icon name={current.icon} weight={200} className="text-[44px] sm:text-[56px]" />
            </div>
            <div>
              <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.28em] text-gold-deep">
                {current.title}
              </p>
              <blockquote className="font-serif text-2xl italic leading-snug text-brown sm:text-[1.75rem]">
                {current.quote}
              </blockquote>
            </div>
          </figure>
          <button type="button" className={arrow} onClick={() => go(1)} aria-label="Engagement suivant">
            <Icon name="arrow_forward" className="text-[22px]" />
          </button>
        </Reveal>
        <Reveal className="mt-8 flex justify-center gap-2" delay={220} aria-hidden="true">
          {commitments.map((_, i) => (
            <span key={i} className={`h-px transition-all ${i === index ? "w-10 bg-gold-deep" : "w-5 bg-gold/60"}`} />
          ))}
        </Reveal>
      </Container>
    </section>
  );
}
