import { IMAGES } from "@/assets/images";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Icon } from "@/components/ui/Icon";
import { ROUTES } from "@/utils/constants";

const pillars = [
  { icon: "park", label: "Matières naturelles" },
  { icon: "pan_tool", label: "Fait main" },
  { icon: "auto_awesome", label: "Éditions limitées" },
];

export function EditorialBanner() {
  return (
    <section className="relative isolate overflow-hidden bg-brown text-ivory" aria-labelledby="editorial-title">
      <img
        src={IMAGES.editorialHome}
        alt=""
        loading="lazy"
        className="absolute inset-y-0 right-0 -z-10 h-full w-full object-cover object-[70%_center] opacity-60 lg:w-[68%] lg:opacity-100"
      />
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-brown via-brown/85 to-brown/30 lg:via-brown/60 lg:to-transparent" />
      <Container className="relative py-24 sm:py-32 lg:py-40">
        <div className="max-w-xl">
          <p className="mb-5 flex items-center gap-4 text-[11px] font-medium uppercase tracking-[0.32em] text-gold">
            <span className="h-px w-10 bg-gold" />
            Ressentir le luxe
          </p>
          <h2 id="editorial-title" className="font-serif text-5xl leading-[1.02] sm:text-6xl lg:text-7xl">
            Laissez votre sillage <em className="font-light text-gold">raconter</em> votre histoire
          </h2>
          <p className="mt-7 max-w-md text-base leading-relaxed text-ivory/75">
            Dans notre atelier, chaque résine est choisie à la main et chaque accord patiemment affiné. Une invitation à ralentir, à respirer, à laisser la fumée et l'ambre faire le reste.
          </p>
          <ul className="mt-10 flex flex-wrap gap-x-8 gap-y-4">
            {pillars.map((p) => (
              <li key={p.label} className="flex items-center gap-2.5 text-sm text-ivory/85">
                <Icon name={p.icon} className="text-[22px] text-gold" />
                {p.label}
              </li>
            ))}
          </ul>
          <div className="mt-10 flex flex-wrap gap-4">
            <Button to={ROUTES.about} variant="light" size="lg" iconRight="arrow_forward">
              Découvrir l'univers
            </Button>
            <Button to={`${ROUTES.shop}?categorie=encens`} variant="outlineLight" size="lg">
              Nos encens
            </Button>
          </div>
        </div>
      </Container>
    </section>
  );
}
