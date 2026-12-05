import { Container } from "@/components/ui/Container";
import { Icon } from "@/components/ui/Icon";
import { benefits } from "@/locales/fr";

export function BenefitsBar() {
  return (
    <section aria-label="Nos engagements" className="border-y border-gold/30 bg-champagne">
      <Container>
        <ul className="grid grid-cols-2 lg:grid-cols-4 lg:divide-x lg:divide-gold/40">
          {benefits.map((b, i) => (
            <li
              key={b.title}
              className={`flex flex-col items-center gap-4 px-4 py-8 text-center sm:flex-row sm:text-left lg:justify-center lg:px-8 ${i < 2 ? "border-b border-gold/30 lg:border-b-0" : ""} ${i % 2 === 0 ? "border-r border-gold/30 lg:border-r-0" : ""}`}
            >
              <Icon name={b.icon} className="shrink-0 text-gold-deep" style={{ fontSize: "48px" }} weight={200} />
              <div>
                <p className="text-[13px] font-medium uppercase tracking-[0.14em] text-brown">{b.title}</p>
                <p className="mt-1 hidden text-[13px] leading-snug text-brown/70 sm:block">{b.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
