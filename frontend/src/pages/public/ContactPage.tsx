import { ContactForm } from "@/components/layout/ContactForm";
import { PageHero } from "@/components/layout/PageHero";
import { Container } from "@/components/ui/Container";
import { Icon } from "@/components/ui/Icon";
import { Reveal, StaggeredReveal } from "@/components/ui/Reveal";
import { SocialIcon } from "@/components/ui/SocialIcon";
import { useSettings } from "@/hooks/useSettings";

/** N'autorise que des URL http(s) bien formées ; empêche javascript:/data: et les domaines arbitraires injectés. */
function safeHttpUrl(value: string): string | undefined {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : undefined;
  } catch {
    return undefined;
  }
}

export default function ContactPage() {
  const { settings } = useSettings();
  const infos = [
    { icon: "call", label: "Téléphone", value: settings.phone, href: `tel:${settings.phone.replace(/[^\d+]/g, "")}` },
    { icon: "mail", label: "E-mail", value: settings.email, href: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(settings.email) ? `mailto:${settings.email}` : undefined },
    { icon: "location_on", label: "Boutique", value: `${settings.address}, ${settings.city}` },
    { icon: "schedule", label: "Horaires", value: settings.openingHours },
  ];

  return (
    <>
      <PageHero
        crumb="Contact"
        eyebrow="Service client"
        title="Chaque échange commence ici."
        description="Une question, un conseil olfactif ou une demande de cadeau ? Notre équipe vous répond avec plaisir."
        animated
      />
      <section className="bg-ivory py-14 sm:py-20">
        <Container className="grid gap-14 lg:grid-cols-[1.4fr_1fr] lg:gap-20">
          <StaggeredReveal as="div" className="space-y-6" staggerDelay={100}>
            <h2 className="mb-8 font-serif text-4xl text-brown">Écrivez-nous.</h2>
            <ContactForm />
          </StaggeredReveal>

          <Reveal as="aside" className="space-y-8" direction="right" delay={100} blur={false} aria-label="Informations de contact">
            <StaggeredReveal as="ul" className="space-y-6 border border-gold/40 bg-champagne/60 p-7 sm:p-9" staggerDelay={80}>
              {infos.map((i) => (
                <li key={i.label} className="flex gap-4">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-ivory text-gold-deep">
                    <Icon name={i.icon} className="text-[22px]" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[11px] uppercase tracking-[0.24em] text-brown/60">{i.label}</p>
                    {i.href ? (
                      <a href={i.href} className="break-words text-[15px] text-brown hover:text-gold-deep">{i.value}</a>
                    ) : (
                      <p className="text-[15px] text-brown">{i.value}</p>
                    )}
                  </div>
                </li>
              ))}
            </StaggeredReveal>

            <StaggeredReveal as="div" className="bg-brown p-7 text-ivory sm:p-9 space-y-5" staggerDelay={100}>
              <h3 className="font-serif text-3xl">Service client</h3>
              <ul className="space-y-3 text-sm text-ivory/80">
                <li className="flex gap-3"><Icon name="support_agent" className="text-[20px] text-gold" />Réponse sous 24 heures ouvrées</li>
                <li className="flex gap-3"><Icon name="local_shipping" className="text-[20px] text-gold" />Suivi de livraison par téléphone</li>
                <li className="flex gap-3"><Icon name="auto_awesome" className="text-[20px] text-gold" />Conseils olfactifs personnalisés</li>
              </ul>
              <div>
                <p className="mt-7 text-[11px] uppercase tracking-[0.26em] text-gold">Suivez-nous</p>
                <div className="mt-3 flex gap-3">
                  {[
                    { n: "instagram" as const, href: safeHttpUrl(settings.instagram), l: "Instagram" },
                    { n: "facebook" as const, href: safeHttpUrl(settings.facebook), l: "Facebook" },
                    { n: "tiktok" as const, href: safeHttpUrl(settings.tiktok), l: "TikTok" },
                    { n: "whatsapp" as const, href: safeHttpUrl(`https://wa.me/${settings.whatsapp.replace(/\D/g, "")}`), l: "WhatsApp" },
                  ]
                    .filter((s): s is { n: "instagram" | "facebook" | "tiktok" | "whatsapp"; href: string; l: string } => Boolean(s.href))
                    .map((s) => (
                    <a key={s.l} href={s.href} target="_blank" rel="noopener noreferrer" aria-label={s.l} className="flex size-11 items-center justify-center rounded-full border border-gold/60 text-gold transition-colors hover:bg-gold hover:text-brown">
                      <SocialIcon network={s.n} />
                    </a>
                  ))}
                </div>
              </div>
            </StaggeredReveal>
          </Reveal>
        </Container>
      </section>
    </>
  );
}
