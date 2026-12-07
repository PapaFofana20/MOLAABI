import { useState } from "react";
import { Container } from "@/components/ui/Container";
import { Icon } from "@/components/ui/Icon";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { testimonials } from "@/locales/fr";

export function Testimonials() {
  const [index, setIndex] = useState(0);
  const t = testimonials[index];
  const go = (dir: number) => setIndex((i) => (i + dir + testimonials.length) % testimonials.length);

  const arrow =
    "flex size-12 shrink-0 items-center justify-center rounded-full border border-brown/70 text-brown transition-colors hover:bg-brown hover:text-ivory";

  return (
    <section className="bg-ivory py-20 sm:py-28" aria-labelledby="testimonials-title">
      <Container>
        <Reveal id="testimonials-title">
          <SectionHeading eyebrow="VOS IMPRESSIONS" title="MOLAABI, au cœur de vos instants précieux." />
        </Reveal>
        <Reveal className="mx-auto mt-14 flex max-w-4xl items-center gap-3 sm:gap-8" delay={120}>
          <button type="button" className={arrow} onClick={() => go(-1)} aria-label="Avis précédent">
            <Icon name="arrow_back" className="text-[22px]" />
          </button>
          <figure key={index} className="flex flex-1 animate-fade-in flex-col items-center gap-6 text-center sm:flex-row sm:text-left">
            <div className="flex size-24 shrink-0 items-center justify-center rounded-full border border-gold bg-champagne font-serif text-4xl text-gold-deep sm:size-32 sm:text-5xl">
              {t.author.charAt(0)}
            </div>
            <div>
              <div className="mb-3 flex justify-center gap-1 text-gold-deep sm:justify-start" aria-label="5 étoiles sur 5">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Icon key={i} name="star" filled className="text-[20px]" />
                ))}
              </div>
              <blockquote className="font-serif text-2xl italic leading-snug text-brown sm:text-[1.75rem]">« {t.quote} »</blockquote>
              <figcaption className="mt-4 text-sm uppercase tracking-[0.2em] text-gold-deep">
                — {t.author} · {t.place}
              </figcaption>
            </div>
          </figure>
          <button type="button" className={arrow} onClick={() => go(1)} aria-label="Avis suivant">
            <Icon name="arrow_forward" className="text-[22px]" />
          </button>
        </Reveal>
        <Reveal className="mt-8 flex justify-center gap-2" delay={220} aria-hidden="true">
          {testimonials.map((_, i) => (
            <span key={i} className={`h-px transition-all ${i === index ? "w-10 bg-gold-deep" : "w-5 bg-gold/60"}`} />
          ))}
        </Reveal>
      </Container>
    </section>
  );
}