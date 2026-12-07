import { Link } from "react-router-dom";
import { Container } from "@/components/ui/Container";
import { Icon } from "@/components/ui/Icon";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Reveal, StaggeredReveal } from "@/components/ui/Reveal";
import { promoCards } from "@/locales/fr";

export function PromoCards() {
  return (
    <section className="bg-ivory pb-20 sm:pb-28" aria-label="Collections à la une">
      <Container className="relative">
        <Reveal className="mb-12 text-center sm:max-w-2xl sm:mx-auto lg:mb-16">
          <SectionHeading eyebrow="Nos univers" title="Créez une atmosphère qui vous ressemble." />
        </Reveal>
        <StaggeredReveal as="ul" className="grid gap-5 md:grid-cols-3 lg:gap-7" staggerDelay={150}>
          {promoCards.map((card) => (
            <li key={card.title}>
              <Link
                to={card.to}
                className="group relative block w-full h-full aspect-none overflow-hidden bg-transparent"
              >
                <img
                  src={card.image}
                  alt=""
                  loading="lazy"
                  className="w-full h-full object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-105"
                />
                <div
                  className="absolute inset-0 bg-gradient-to-t from-brown/90 via-brown/60 to-transparent opacity-90 transition-opacity duration-500 group-hover:opacity-100"
                />
                <div
                  className="absolute inset-0 flex flex-col items-start justify-end px-6 py-6 text-sm z-10"
                >
                  <p className="text-[11px] font-medium uppercase tracking-[0.3em] text-gold">{card.eyebrow}</p>
                  <h3 className="mt-2 font-serif text-4xl leading-none sm:text-[2.6rem] [color:#ffffff] drop-shadow-[0_2px_4px_rgba(0,0,0,0.6)]">{card.title}</h3>
                  <span className="mt-6 inline-flex items-center gap-2 border-b border-gold-deep pb-1 text-[12px] font-medium uppercase tracking-[0.18em] text-gold-deep transition-all group-hover:gap-4 group-hover:text-gold">
                    {card.cta}
                    <Icon name="arrow_right_alt" className="text-[22px] text-gold-deep" />
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </StaggeredReveal>
      </Container>
    </section>
  );
}