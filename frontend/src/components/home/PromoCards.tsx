import { Link } from "react-router-dom";
import { Container } from "@/components/ui/Container";
import { Icon } from "@/components/ui/Icon";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { promoCards } from "@/locales/fr";

export function PromoCards() {
  return (
    <section className="bg-ivory pb-20 sm:pb-28" aria-label="Collections à la une">
      <Container>
        <div className="mb-12 text-center sm:max-w-2xl sm:mx-auto lg:mb-16">
          <SectionHeading eyebrow="Nos univers" title="Des sillages pour chaque instant" />
        </div>
        <ul className="grid gap-5 md:grid-cols-3 lg:gap-7">
          {promoCards.map((card) => (
            <li key={card.title}>
              <Link to={card.to} className="group relative block aspect-[4/5] overflow-hidden bg-brown sm:aspect-[5/6] md:aspect-[3/4] lg:aspect-[4/5]">
                <img
                  src={card.image}
                  alt=""
                  loading="lazy"
                  className="absolute inset-0 size-full object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-brown/90 via-brown/25 to-transparent" />
                <div className="absolute inset-4 border border-gold/0 transition-colors duration-500 group-hover:border-gold/70" />
                <div className="absolute inset-x-0 bottom-0 p-7 text-ivory sm:p-9">
                  <p className="text-[11px] font-medium uppercase tracking-[0.3em] text-gold">{card.eyebrow}</p>
                  <h3 className="mt-2 font-serif text-4xl leading-none sm:text-[2.6rem]">{card.title}</h3>
                  <span className="mt-6 inline-flex items-center gap-2 border-b border-gold pb-1 text-[12px] font-medium uppercase tracking-[0.18em] transition-all group-hover:gap-4 group-hover:text-gold">
                    {card.cta}
                    <Icon name="arrow_right_alt" className="text-[22px]" />
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
