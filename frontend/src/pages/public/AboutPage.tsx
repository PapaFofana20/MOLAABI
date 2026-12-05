import { IMAGES } from "@/assets/images";
import { ProductGrid } from "@/components/products/ProductGrid";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Icon } from "@/components/ui/Icon";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { useProducts } from "@/hooks/useProducts";
import { about } from "@/locales/fr";
import { cn } from "@/utils/cn";
import { ROUTES } from "@/utils/constants";

interface SplitProps {
  eyebrow: string;
  title: string;
  image: string;
  imageAlt: string;
  reverse?: boolean;
  children: React.ReactNode;
}

function Split({ eyebrow, title, image, imageAlt, reverse, children }: SplitProps) {
  return (
    <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-20">
      <div className={cn("relative", reverse && "lg:order-2")}>
        <div className="aspect-[4/5] overflow-hidden bg-champagne">
          <img src={image} alt={imageAlt} loading="lazy" className="size-full object-cover" />
        </div>
        <div className={cn("absolute -bottom-4 hidden h-2/3 w-2/3 border border-gold lg:block", reverse ? "-right-4" : "-left-4")} aria-hidden="true" style={{ zIndex: -1 }} />
      </div>
      <div className="lg:px-4">
        <SectionHeading align="left" eyebrow={eyebrow} title={title} />
        <div className="mt-7 space-y-5 text-[17px] leading-[1.85] text-brown/80">{children}</div>
      </div>
    </div>
  );
}

export default function AboutPage() {
  const { published } = useProducts();
  const picks = published.filter((p) => p.isBestSeller && p.stock > 0).slice(0, 4);

  return (
    <>
      {/* Introduction */}
      <section className="relative isolate overflow-hidden bg-brown text-ivory">
        <img src={IMAGES.aboutHero} alt="Flacons MOLAABI et encens sur des dalles de pierre baignées de lumière" className="absolute inset-0 -z-10 size-full object-cover opacity-70" fetchPriority="high" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-brown via-brown/50 to-brown/20" />
        <Container className="flex min-h-[560px] flex-col justify-end pb-16 pt-40 sm:min-h-[680px] sm:pb-24">
          <p className="mb-5 flex items-center gap-4 text-[11px] font-medium uppercase tracking-[0.32em] text-gold">
            <span className="h-px w-10 bg-gold" />À propos
          </p>
          <h1 className="max-w-4xl font-serif text-5xl leading-[1] sm:text-7xl lg:text-8xl">
            Une maison née de la fumée <em className="font-light text-gold">et de l'ambre</em>
          </h1>
        </Container>
      </section>

      {/* Marque */}
      <section className="bg-ivory py-20 sm:py-28">
        <Container>
          <Split eyebrow="La maison" title="Le luxe, dans ce qu'il a de plus discret" image={IMAGES.aboutMaison} imageAlt="Trois huiles parfumées MOLAABI — Shalimar, Bideew et Velvet — sur la pierre et le lin">
            <p>
              MOLAABI est née à Dakar d'une conviction simple : un parfum ou un encens ne doit pas s'annoncer, il doit se ressentir. Un sillage qui s'installe, une fumée qui apaise, un objet qui raconte quelque chose de celui qui le choisit.
            </p>
            <p>
              Nous réunissons les plus belles matières — oud, oliban, santal, rose — et les confions à des parfumeurs et à des artisans qui partagent notre exigence du détail.
            </p>
            <Button to={ROUTES.shop} variant="secondary" iconRight="arrow_forward">Explorer la collection</Button>
          </Split>
        </Container>
      </section>

      {/* Philosophie */}
      <section className="bg-brown py-20 text-ivory sm:py-28" aria-labelledby="philosophy-title">
        <Container>
          <div id="philosophy-title">
            <SectionHeading tone="dark" eyebrow="Notre philosophie" title="Trois promesses, un seul sillage" />
          </div>
          <ul className="mt-16 grid gap-px bg-gold/30 md:grid-cols-3">
            {about.pillars.map((p) => (
              <li key={p.number} className="bg-brown p-8 sm:p-10">
                <span className="font-serif text-6xl font-light text-gold">{p.number}</span>
                <h3 className="mt-6 font-serif text-3xl">{p.title}</h3>
                <p className="mt-4 leading-relaxed text-ivory/70">{p.text}</p>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      {/* Univers */}
      <section className="bg-champagne/55 py-20 sm:py-28">
        <Container className="space-y-24 sm:space-y-32">
          <Split eyebrow="L'univers des parfums" title="Des compositions qui laissent une trace" image={IMAGES.aboutParfums} imageAlt="Encens Snow Flakes de MOLAABI sur un piédestal de pierre, accompagné d'une rose blanche">
            <p>
              Eaux de parfum et extraits sont composés autour d'un accord central, travaillé comme une pièce d'orfèvrerie. Floraux lumineux, boisés profonds, ambrés enveloppants : chaque famille a son caractère.
            </p>
            <ul className="space-y-3">
              {["Concentrations élevées pour une tenue durable", "Flacons en verre épais, finitions or", "Éditions en petites séries"].map((t) => (
                <li key={t} className="flex gap-3"><Icon name="diamond" className="text-[22px] text-gold-deep" />{t}</li>
              ))}
            </ul>
          </Split>
          <Split reverse eyebrow="L'art de l'encens" title="Un rituel pour ralentir" image={IMAGES.aboutEncens} imageAlt="Encensoir en céramique sombre sur un socle en marbre, entouré de fleurs séchées">
            <p>
              Résines brutes, bâtonnets roulés main, encensoirs en laiton ou en céramique : l'encens est un art du temps long. Nous le proposons dans sa forme la plus pure, pour transformer chaque pièce en refuge.
            </p>
            <ul className="space-y-3">
              {["Résines naturelles, sans additifs", "Encensoirs façonnés par des artisans", "Coffrets rituels prêts à offrir"].map((t) => (
                <li key={t} className="flex gap-3"><Icon name="local_fire_department" className="text-[22px] text-gold-deep" />{t}</li>
              ))}
            </ul>
            <Button to={`${ROUTES.shop}?categorie=encens`} variant="secondary" iconRight="arrow_forward">Découvrir les encens</Button>
          </Split>
        </Container>
      </section>

      {/* Sélection */}
      <section className="bg-ivory py-20 sm:py-28" aria-labelledby="selection-title">
        <Container>
          <div id="selection-title">
            <SectionHeading eyebrow="Notre sélection" title="De la matière à l'écrin" description="Chaque produit suit le même parcours exigeant avant de vous parvenir." />
          </div>
          <ol className="mt-14 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {about.steps.map((s, i) => (
              <li key={s.title} className="relative border-t border-gold-deep/50 pt-6">
                <span className="absolute -top-3 left-0 bg-ivory pr-3 text-xs tracking-[0.2em] text-gold-deep">0{i + 1}</span>
                <Icon name={s.icon} className="text-[32px] text-gold-deep" weight={200} />
                <h3 className="mt-4 font-serif text-2xl text-brown">{s.title}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-brown/70">{s.text}</p>
              </li>
            ))}
          </ol>
          {picks.length > 0 && <ProductGrid products={picks} className="mt-20" />}
        </Container>
      </section>

      {/* Citation */}
      <section className="relative isolate overflow-hidden bg-brown py-24 text-center text-ivory sm:py-32">
        <img src={IMAGES.aboutQuote} alt="" loading="lazy" className="absolute inset-0 -z-10 size-full object-cover opacity-30" />
        <Container className="max-w-3xl">
          <Icon name="format_quote" filled className="text-[48px] text-gold" />
          <p className="mt-4 font-serif text-3xl italic leading-snug sm:text-5xl">« Le plus beau des parfums est celui dont on se souvient sans qu'il ait besoin de s'annoncer. »</p>
          <p className="mt-6 text-xs uppercase tracking-[0.3em] text-gold">La maison MOLAABI</p>
          <div className="mt-10 flex flex-wrap justify-center gap-4">
            <Button to={ROUTES.shop} variant="light" size="lg">Découvrir la boutique</Button>
            <Button to={ROUTES.contact} variant="outlineLight" size="lg">Nous écrire</Button>
          </div>
        </Container>
      </section>
    </>
  );
}
