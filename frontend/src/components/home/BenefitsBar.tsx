import { Container } from "@/components/ui/Container";
import { Icon } from "@/components/ui/Icon";
import { StaggeredReveal } from "@/components/ui/Reveal";
import { benefits } from "@/locales/fr";

export function BenefitsBar() {
  return (
    <section aria-label="Nos engagements" className="border-y border-gold/30 bg-champagne">
      <Container>
        <StaggeredReveal as="ul" className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 gap-6 lg:divide lg:divide-gold/40" staggerDelay={100}>
          {benefits.map((b) => (
            <li
              key={b.title}
              className={`flex flex-col items-center gap-4 px-4 py-8 text-center sm:flex-row sm:text-left`}
            >
              <Icon name={b.icon} className="shrink-0 text-gold-deep" style={{ fontSize: "48px" }} weight={200} />
              <div>
                <p className="text-[13px] font-medium uppercase tracking-[0.14em] text-brown">{b.title}</p>
                <p className="mt-1 text-[13px] leading-snug text-brown/70 sm:block">{b.text}</p>
              </div>
            </li>
          ))}
        </StaggeredReveal>
      </Container>
    </section>
  );
}
