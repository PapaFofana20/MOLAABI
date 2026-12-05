import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { Container } from "@/components/ui/Container";
import { Icon } from "@/components/ui/Icon";
import { ROUTES } from "@/utils/constants";

interface PageHeroProps {
  eyebrow: string;
  title: ReactNode;
  description?: string;
  crumb: string;
  children?: ReactNode;
}

/** En-tête éditorial des pages publiques secondaires. */
export function PageHero({ eyebrow, title, description, crumb, children }: PageHeroProps) {
  return (
    <section className="border-b border-gold/30 bg-champagne/60">
      <Container className="py-14 sm:py-20">
        <nav aria-label="Fil d'Ariane" className="mb-8 flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-brown/60">
          <Link to={ROUTES.home} className="hover:text-gold-deep">Accueil</Link>
          <Icon name="chevron_right" className="text-[16px] text-gold" />
          <span className="text-brown">{crumb}</span>
        </nav>
        <p className="mb-4 flex items-center gap-4 text-[11px] font-medium uppercase tracking-[0.32em] text-gold-deep">
          <span className="h-px w-10 bg-gold-deep/70" />
          {eyebrow}
        </p>
        <h1 className="max-w-3xl font-serif text-5xl leading-[1.02] text-brown sm:text-6xl lg:text-7xl">{title}</h1>
        {description && <p className="mt-6 max-w-xl text-base leading-relaxed text-brown/75 sm:text-lg">{description}</p>}
        {children}
      </Container>
    </section>
  );
}
