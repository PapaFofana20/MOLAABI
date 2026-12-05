import { useState } from "react";
import { Link } from "react-router-dom";
import { Container } from "@/components/ui/Container";
import { Icon } from "@/components/ui/Icon";
import { Logo } from "@/components/ui/Logo";
import { useSettings } from "@/hooks/useSettings";
import { type InfoModalKey } from "@/locales/fr";
import { ROUTES } from "@/utils/constants";
import { InfoModal } from "./InfoModal";
import { NewsletterForm } from "./NewsletterForm";

const headingClass = "mb-5 text-[11px] font-medium uppercase tracking-[0.28em] text-gold";
const linkClass = "text-sm text-ivory/75 transition-colors hover:text-gold";

export function PublicFooter() {
  const { settings } = useSettings();
  const [modal, setModal] = useState<InfoModalKey | null>(null);

  return (
    <footer className="relative overflow-hidden bg-brown text-ivory">
      <Icon
        name="spa"
        weight={100}
        className="pointer-events-none absolute -bottom-10 -left-8 text-[260px] text-gold/10"
      />
      <Container className="relative pb-8 pt-16 lg:pt-20">
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <Logo tone="light" size="lg" />
          </div>

          <div className="grid grid-cols-2 gap-10 sm:grid-cols-3 lg:col-span-8">
            <nav aria-label="Navigation du pied de page">
              <h3 className={headingClass}>Navigation</h3>
              <ul className="space-y-3">
                <li><Link to={ROUTES.home} className={linkClass}>Accueil</Link></li>
                <li><Link to={ROUTES.shop} className={linkClass}>Boutique</Link></li>
                <li><Link to={ROUTES.about} className={linkClass}>A Propos</Link></li>
                <li><Link to={ROUTES.contact} className={linkClass}>Contact</Link></li>
              </ul>
            </nav>
            <div>
              <h3 className={headingClass}>Showroom &amp; Contact</h3>
              <ul className="space-y-3 text-sm text-ivory/75">
                <li className="flex gap-2.5"><Icon name="location_on" className="shrink-0 text-[20px] text-gold" />Showroom - Liberté 6 Extension</li>
                <li className="flex gap-2.5"><Icon name="call" className="shrink-0 text-[20px] text-gold" /><a href="tel:+221775923876" className="transition-colors hover:text-gold">Tel : (+221) 77 592 38 76</a></li>
                <li className="flex gap-2.5"><Icon name="mail" className="shrink-0 text-[20px] text-gold" /><a href="mailto:contact@molaabi.com" className="transition-colors hover:text-gold">contact@molaabi.com</a></li>
              </ul>
            </div>
            <div className="col-span-2 sm:col-span-1">
              <h3 className={headingClass}>Horaires</h3>
              <ul className="space-y-2.5 text-sm text-ivory/75">
                <li>Dimanche et Lundi fermé</li>
                <li>Mardi au Jeudi 11h - 18h</li>
                <li>Vendredi 15h - 18h</li>
                <li>Samedi 11h - 18h</li>
              </ul>
            </div>
            <div className="col-span-2 sm:col-span-3 border-t border-gold/20 pt-8">
              <h3 className={headingClass}>Nos Politiques</h3>
              <ul className="space-y-3">
                <li><Link to={ROUTES.privacy} className={linkClass}>Politique de Confidentialité</Link></li>
                <li><Link to={ROUTES.terms} className={linkClass}>Conditions Générales de Vente</Link></li>
                <li><Link to={ROUTES.admin.login} className={linkClass}>Espace administrateur</Link></li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-14 grid gap-6 border-y border-gold/25 py-8 lg:grid-cols-[1fr_1.2fr] lg:items-center lg:gap-16">
          <div>
            <h3 className="font-serif text-2xl text-ivory">Lettre de la maison</h3>
            <p className="mt-1 text-sm text-ivory/65">Offres privées, nouveautés et conseils olfactifs.</p>
          </div>
          <NewsletterForm tone="dark" />
        </div>

        <div className="mt-8 flex justify-start text-left text-xs text-ivory/60">
          <p>© {new Date().getFullYear()} {settings.shopName} — {settings.tagline}. Tous droits réservés.</p>
        </div>
      </Container>
      <InfoModal active={modal} onClose={() => setModal(null)} />
    </footer>
  );
}
