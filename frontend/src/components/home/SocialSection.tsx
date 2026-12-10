import { Container } from "@/components/ui/Container";
import { Reveal, StaggeredReveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { SocialIcon, type SocialNetwork } from "@/components/ui/SocialIcon";
import { useSettings } from "@/hooks/useSettings";

interface SocialLink {
  network: SocialNetwork;
  name: string;
  href: string;
}

/**
 * Réseaux sociaux de la maison.
 *
 * Ils n'étaient qu'une rangée d'icônes dans le pied de page, faciles à
 * manquer. Cette section leur donne un titre, un texte d'invitation et le logo
 * officiel de chaque réseau, avec son nom en dessous — sans cadre ni pastille,
 * pour rester dans l'épure de la charte.
 */
export function SocialSection() {
  const { settings } = useSettings();

  const links: SocialLink[] = [];
  if (settings.instagram) {
    links.push({ network: "instagram", name: "Instagram", href: settings.instagram });
  }
  // Ordre voulu : Instagram, TikTok au centre, Facebook.
  if (settings.tiktok) {
    links.push({ network: "tiktok", name: "TikTok", href: settings.tiktok });
  }
  if (settings.facebook) {
    links.push({ network: "facebook", name: "Facebook", href: settings.facebook });
  }

  if (links.length === 0) return null;

  return (
    <section className="border-t border-gold/25 bg-ivory py-20 sm:py-24" aria-labelledby="social-title">
      <Container>
        <Reveal id="social-title">
          <SectionHeading
            eyebrow="Réseaux sociaux"
            title="Suivez-nous sur nos réseaux sociaux."
            description="Nos nouvelles créations, les coulisses du showroom et nos rituels du quotidien : rejoignez la communauté MOLAABI et partagez avec nous vos instants parfumés."
          />
        </Reveal>

        <StaggeredReveal
          as="ul"
          className="mt-14 flex flex-wrap items-start justify-center gap-x-10 gap-y-12 sm:gap-x-24"
          staggerDelay={120}
        >
          {links.map((link) => (
            <li key={link.network}>
              <a
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${link.name} (nouvel onglet)`}
                className="group flex flex-col items-center gap-4 text-gold-deep transition-colors duration-300 hover:text-brown"
              >
                <SocialIcon
                  network={link.network}
                  className="size-9 transition-colors duration-300 sm:size-11 lg:size-16"
                />
                <span className="font-serif text-xl leading-none transition-colors duration-300 sm:text-2xl">
                  {link.name}
                </span>
              </a>
            </li>
          ))}
        </StaggeredReveal>
      </Container>
    </section>
  );
}
