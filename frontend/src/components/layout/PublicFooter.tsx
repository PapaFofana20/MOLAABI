import { useState } from "react";
import { Link } from "react-router-dom";
import { Container } from "@/components/ui/Container";
import { Icon } from "@/components/ui/Icon";
import { Logo } from "@/components/ui/Logo";
import { SocialIcon } from "@/components/ui/SocialIcon";
import { Reveal, StaggeredReveal } from "@/components/ui/Reveal";
import { useSettings } from "@/hooks/useSettings";
import { type InfoModalKey } from "@/locales/fr";
import { ROUTES } from "@/utils/constants";
import { InfoModal } from "./InfoModal";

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
            {/* Sur mobile, le logo occupe 55vh (≈350 px) : trop imposant, et
                aligné à gauche. Il est réduit et centré ; l'échelle d'origine
                reprend à partir de lg, où la colonne dédiée l'accueille. */}
            <Reveal className="flex justify-center lg:block lg:pl-1">
              <Logo tone="light" size="xl" className="[&>img]:h-40 sm:[&>img]:h-56 lg:[&>img]:h-[clamp(12rem,55vh,22rem)]" />
            </Reveal>
          </div>

          <div className="lg:col-span-8">
            {/* La grille doit être portée par le conteneur de stagger lui-même :
                c'est lui qui contient directement les 4 blocs à placer
                (4 × lg:col-span-3 = 2 lignes de 2 colonnes sur 6 pistes). */}
            <StaggeredReveal
              as="div"
              staggerDelay={120}
              className="space-y-10 lg:grid lg:grid-cols-6 lg:gap-x-8 lg:gap-y-10 lg:space-y-0"
            >
              <nav aria-label="Navigation du pied de page" className="lg:col-span-3">
                <h3 className={headingClass}>Navigation</h3>
                <ul className="space-y-3">
                  <li><Link to={ROUTES.home} className={linkClass}>Accueil</Link></li>
                  <li><Link to={ROUTES.shop} className={linkClass}>Boutique</Link></li>
                  <li><Link to={ROUTES.about} className={linkClass}>A Propos</Link></li>
                  <li><Link to={ROUTES.contact} className={linkClass}>Contact</Link></li>
                </ul>
              </nav>

              <div className="border-t border-gold/20 pt-10 lg:border-t-0 lg:pt-0 lg:col-span-3">
                <h3 className={headingClass}>Showroom &amp; Contact</h3>
                <ul className="space-y-3 text-sm text-ivory/75">
                  <li className="flex gap-2.5"><Icon name="location_on" className="shrink-0 text-[20px] text-gold" />{settings.address}, {settings.city}</li>
                  <li className="flex gap-2.5"><Icon name="call" className="shrink-0 text-[20px] text-gold" /><a href={`tel:${settings.phone.replace(/[^\d+]/g, "")}`} className="transition-colors hover:text-gold">Tel : {settings.phone}</a></li>
                  <li className="flex gap-2.5"><Icon name="mail" className="shrink-0 text-[20px] text-gold" /><a href={`mailto:${settings.email}`} className="transition-colors hover:text-gold">{settings.email}</a></li>
                </ul>

                {/* Les réseaux et le WhatsApp sont saisissables dans les
                    paramètres : ils étaient enregistrés mais jamais affichés. */}
                {(settings.instagram || settings.facebook || settings.tiktok || settings.whatsapp) && (
                  <ul className="mt-4 flex items-center gap-2.5">
                    {settings.whatsapp && (
                      <li>
                        <a
                          href={`https://wa.me/${settings.whatsapp.replace(/[^\d]/g, "")}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label="Nous écrire sur WhatsApp"
                          className="flex size-9 items-center justify-center rounded-full border border-gold/40 text-gold transition-colors hover:bg-gold hover:text-brown"
                        >
                          <SocialIcon network="whatsapp" className="size-4" />
                        </a>
                      </li>
                    )}
                    {settings.instagram && (
                      <li>
                        <a href={settings.instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="flex size-9 items-center justify-center rounded-full border border-gold/40 text-gold transition-colors hover:bg-gold hover:text-brown">
                          <SocialIcon network="instagram" className="size-4" />
                        </a>
                      </li>
                    )}
                    {settings.facebook && (
                      <li>
                        <a href={settings.facebook} target="_blank" rel="noopener noreferrer" aria-label="Facebook" className="flex size-9 items-center justify-center rounded-full border border-gold/40 text-gold transition-colors hover:bg-gold hover:text-brown">
                          <SocialIcon network="facebook" className="size-4" />
                        </a>
                      </li>
                    )}
                    {settings.tiktok && (
                      <li>
                        <a href={settings.tiktok} target="_blank" rel="noopener noreferrer" aria-label="TikTok" className="flex size-9 items-center justify-center rounded-full border border-gold/40 text-gold transition-colors hover:bg-gold hover:text-brown">
                          <SocialIcon network="tiktok" className="size-4" />
                        </a>
                      </li>
                    )}
                  </ul>
                )}
              </div>

              <div className="border-t border-gold/20 pt-10 lg:border-t-0 lg:pt-0 lg:col-span-3">
                <h3 className={headingClass}>Nos Horaires</h3>
                <Reveal className="mt-3 space-y-1 text-sm leading-relaxed text-ivory/90" delay={60} blur={false}>
                  {settings.openingHours.split(" · ").map((slot, i) => (
                    <p key={i}>{slot}</p>
                  ))}
                </Reveal>
              </div>

              <div className="border-t border-gold/20 pt-10 lg:border-t-0 lg:pt-0 lg:col-span-3">
                <h3 className={headingClass}>Nos Politiques</h3>
                <Reveal className="mt-3 space-y-3" delay={60} blur={false}>
                  <Link to={ROUTES.privacy} className={`${linkClass} block`}>Politique de Confidentialité</Link>
                  <Link to={ROUTES.terms} className={`${linkClass} block`}>Conditions Générales de Vente</Link>
                </Reveal>
              </div>
            </StaggeredReveal>
          </div>
        </div>

        <div className="mt-16 pt-10 border-t border-gold/20">
          {/* rootMargin="0px" : ce bloc est le dernier de la page. Avec la marge
              par défaut (-6%), il tombait dans la zone exclue du viewport et ne
              pouvait jamais être révélé (butée de défilement atteinte). */}
          <Reveal delay={180} blur={false} rootMargin="0px">
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-8">
              <p className="text-xs text-ivory/60">
                © {new Date().getFullYear()} {settings.shopName} — {settings.tagline}. Tous droits réservés.
              </p>
              <div className="flex items-center gap-1.5">
                <span className="font-serif text-[13px] font-bold tracking-[0.1em] text-ivory/70 leading-none">By</span>
                <img
                  src="/images/BluePixel-logo.png"
                  alt="Blue Pixel"
                  className="h-7 w-auto opacity-80 hover:opacity-100 transition-opacity duration-300"
                />
              </div>
            </div>
          </Reveal>
        </div>
      </Container>
      <InfoModal active={modal} onClose={() => setModal(null)} />
    </footer>
  );
}
