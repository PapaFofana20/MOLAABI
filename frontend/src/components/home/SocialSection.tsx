import { Container } from "@/components/ui/Container";
import { Icon } from "@/components/ui/Icon";
import { Reveal, StaggeredReveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { SocialIcon, type SocialNetwork } from "@/components/ui/SocialIcon";
import { useSettings } from "@/hooks/useSettings";

interface SocialLink {
  network: SocialNetwork;
  name: string;
  href: string;
}

/** Identifiant lisible déduit de l'URL du profil (ex. « @molaabi.co »). */
function profileHandle(url: string): string | null {
  try {
    const segment = new URL(url).pathname.split("/").filter(Boolean).pop();
    if (!segment) return null;
    const handle = decodeURIComponent(segment).replace(/^@/, "").trim();
    return handle ? `@${handle}` : null;
  } catch {
    return null;
  }
}

/**
 * N'accepte qu'une URL http(s).
 *
 * Défense en profondeur : le backend valide déjà les liens sociaux à
 * l'écriture, mais une valeur `javascript:…` héritée d'anciennes données ne
 * doit jamais atterrir dans le `href` d'un lien.
 */
function safeExternalUrl(value: string): string | null {
  try {
    const url = new URL(value.trim());
    return url.protocol === "http:" || url.protocol === "https:" ? url.href : null;
  } catch {
    return null;
  }
}

/**
 * Réseaux sociaux de la maison.
 *
 * Les profils sont présentés comme de petites cartes éditoriales : icône
 * cerclée, nom en serif et identifiant réel déduit de l'URL enregistrée.
 * Au survol, la carte s'inverse en brun profond, comme les boutons de la
 * maison. Aucun lien n'est affiché si les paramètres sont vides.
 */
export function SocialSection() {
  const { settings } = useSettings();

  const links: SocialLink[] = [];
  const instagram = safeExternalUrl(settings.instagram);
  const tiktok = safeExternalUrl(settings.tiktok);
  const facebook = safeExternalUrl(settings.facebook);
  if (instagram) {
    links.push({ network: "instagram", name: "Instagram", href: instagram });
  }
  // Ordre voulu : Instagram, TikTok au centre, Facebook.
  if (tiktok) {
    links.push({ network: "tiktok", name: "TikTok", href: tiktok });
  }
  if (facebook) {
    links.push({ network: "facebook", name: "Facebook", href: facebook });
  }

  if (links.length === 0) return null;

  return (
    <section className="border-t border-gold/25 bg-paper py-20 sm:py-24" aria-labelledby="social-title">
      <Container>
        <Reveal id="social-title">
          <SectionHeading
            eyebrow="Réseaux sociaux"
            title="Un peu de MOLAABI, chaque jour."
            description="Nos nouvelles créations, les coulisses du showroom et nos rituels du quotidien : rejoignez la communauté MOLAABI et partagez avec nous vos instants parfumés."
          />
        </Reveal>

        <StaggeredReveal as="ul" className="mx-auto mt-12 grid max-w-4xl gap-4 sm:grid-cols-3 sm:gap-5" staggerDelay={120}>
          {links.map((link) => {
            const handle = profileHandle(link.href);
            return (
              <li key={link.network}>
                <a
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${link.name} (nouvel onglet)`}
                  className="group relative flex h-full flex-col items-center justify-center gap-5 border border-gold/35 bg-champagne/30 px-6 py-9 text-center transition-colors duration-300 hover:border-gold-deep hover:bg-brown"
                >
                  <span className="flex size-20 items-center justify-center rounded-full border border-gold/40 bg-ivory text-gold-deep transition-colors duration-300 group-hover:border-gold group-hover:bg-gold group-hover:text-brown">
                    <SocialIcon network={link.network} className="size-10" />
                  </span>
                  <span className="min-w-0">
                    <span className="block font-serif text-[1.7rem] leading-none text-brown transition-colors duration-300 group-hover:text-ivory">
                      {link.name}
                    </span>
                    <span className="mt-2 block truncate text-[10.5px] font-medium uppercase tracking-[0.22em] text-brown/50 transition-colors duration-300 group-hover:text-ivory/65">
                      {handle ?? "Suivre la maison"}
                    </span>
                  </span>
                  <Icon
                    name="north_east"
                    className="absolute right-4 top-4 text-[18px] text-gold-deep transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-gold"
                  />
                </a>
              </li>
            );
          })}
        </StaggeredReveal>
      </Container>
    </section>
  );
}
