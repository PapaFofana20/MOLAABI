import { IMAGES } from "@/assets/images";
import { ProductGrid } from "@/components/products/ProductGrid";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Icon } from "@/components/ui/Icon";
import { Reveal, StaggeredReveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { useProducts } from "@/hooks/useProducts";
import { useStore } from "@/hooks/useStore";
import { about } from "@/locales/fr";
import { categoryStore } from "@/services/productService";
import { cn } from "@/utils/cn";
import { ROUTES } from "@/utils/constants";
import { findCategoryId } from "@/utils/helpers";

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
      <Reveal className={cn("relative", reverse && "lg:order-2")} direction={reverse ? "right" : "left"} blur={false}>
        <div className="aspect-[4/5] overflow-hidden bg-champagne">
          <img src={image} alt={imageAlt} loading="lazy" className="size-full object-cover" />
        </div>
        <div className={cn("absolute -bottom-4 hidden h-2/3 w-2/3 border border-gold lg:block", reverse ? "-right-4" : "-left-4")} aria-hidden="true" style={{ zIndex: -1 }} />
      </Reveal>
      <Reveal className="lg:px-4" delay={120} blur={false}>
        <SectionHeading align="left" eyebrow={eyebrow} title={title} />
        <div className="mt-7 space-y-5 text-[17px] leading-[1.85] text-brown/80">{children}</div>
      </Reveal>
    </div>
  );
}

export default function AboutPage() {
  const { published } = useProducts();
  const categories = useStore(categoryStore);
  const incenseId = findCategoryId(categories, "encens");
  const incenseHref = incenseId ? `${ROUTES.shop}?categorie=${encodeURIComponent(incenseId)}` : ROUTES.shop;
  const picks = published.filter((p) => p.isBestSeller && p.stock > 0).slice(0, 4);

  return (
    <>
      {/* Introduction */}
      <section className="relative isolate overflow-hidden bg-brown text-ivory">
        <img src={IMAGES.aboutHero} alt="Flacons MOLAABI et encens sur des dalles de pierre baignées de lumière" className="absolute inset-0 -z-10 size-full object-cover object-[center_40%] opacity-70" fetchPriority="high" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-brown via-brown/50 to-brown/20" />
        <Container className="flex min-h-[500px] flex-col justify-end pb-12 pt-24 sm:min-h-[580px] sm:pb-16 sm:pt-28">
          <StaggeredReveal as="div" staggerDelay={130}>
            <p className="mb-5 flex items-center gap-4 text-[11px] font-medium uppercase tracking-[0.32em] text-gold">
              <span className="h-px w-10 bg-gold" />À propos
            </p>
            <h1 className="max-w-4xl font-serif text-5xl font-bold leading-[1] sm:text-7xl lg:text-8xl">
              Une histoire de senteurs et d'élégance.
            </h1>
          </StaggeredReveal>
        </Container>
      </section>

      {/* Marque */}
      <section className="bg-ivory py-20 sm:py-28">
        <Container>
          <Split eyebrow="La maison" title="Laissez la douceur s'inviter chez vous." image={IMAGES.aboutMaison} imageAlt="Trois huiles parfumées MOLAABI — Shalimar, Bideew et Velvet — sur la pierre et le lin" reverse>
            <StaggeredReveal as="div" className="space-y-5" staggerDelay={100}>
              <p className="text-gold-deep">
                NOTRE IDENTITÉ
              </p>
              <p>
                MOLAABI est née d'une envie : faire de chaque intérieur un espace où l'élégance, la douceur et les belles sensations se rencontrent. Nous croyons que l'atmosphère d'un lieu se construit autant par sa décoration que par les senteurs et les émotions qu'il procure.
              </p>
              <p>
                À travers notre univers, nous célébrons l'art de parfumer et de sublimer les espaces. Notre ambition est d'offrir bien plus que des produits : une véritable expérience sensorielle, pensée pour transformer les gestes du quotidien en instants précieux.
              </p>
              <Button to={ROUTES.shop} variant="secondary" iconRight="arrow_forward">Explorer la collection</Button>
            </StaggeredReveal>
          </Split>
        </Container>
      </section>

      {/* Philosophie */}
      <section className="bg-brown py-20 text-ivory sm:py-28" aria-labelledby="philosophy-title">
        <Container>
          <Reveal id="philosophy-title">
            <SectionHeading eyebrow="Notre philosophie" title="Créer avec intention, sublimer avec sens" tone="dark" />
          </Reveal>
          <StaggeredReveal as="ul" className="mt-16 grid gap-px bg-gold/30 md:grid-cols-3" staggerDelay={150}>
            {about.pillars.map((p) => (
              <li key={p.number} className="bg-brown p-8 sm:p-10">
                <span className="font-serif text-6xl font-light text-gold">{p.number}</span>
                <h3 className="mt-6 font-serif text-3xl">{p.title}</h3>
                <p className="mt-4 leading-relaxed text-ivory/70">{p.text}</p>
              </li>
            ))}
          </StaggeredReveal>
        </Container>
      </section>

      <section className="bg-paper py-20 sm:py-28" aria-labelledby="founder-title">
        <Container>
          <Split eyebrow="Inspiration" title="La vision MOLAABI." image={IMAGES.aboutLala} imageAlt="Photographie officielle de Lala Gaye">
            <StaggeredReveal as="div" className="space-y-5" staggerDelay={100}>
              <blockquote className="mt-7 font-serif text-[1.5rem] leading-relaxed text-brown/80 sm:text-xl sm:leading-[1.7]">
                « J’ai créé Molaabi avec une conviction : notre intérieur mérite plus qu’un simple parfum, il mérite une présence. En m’inspirant des rituels de mon enfance et de la richesse des matières premières africaines, j’ai imaginé des senteurs qui invitent à ralentir et à respirer.
                
                Molaabi est un hommage à toutes les femmes qui cherchent à transformer leur maison en un espace apaisant, délicat et enveloppant. C’est une invitation à habiter pleinement chaque instant, enveloppée dans la douceur d’un héritage réinventé. »
              </blockquote>
              <div className="mt-10 flex items-end gap-2">
                <span className="font-serif font-bold text-2xl text-brown">Lala Gaye</span>
                <span className="text-gold text-xs uppercase tracking-[0.3em]">Fondatrice MOLAABI</span>
              </div>
            </StaggeredReveal>
          </Split>
        </Container>
      </section>

      {/* Univers */}
      <section className="bg-champagne/55 py-20 sm:py-28">
        <Container className="space-y-24 sm:space-y-32">
          <Split eyebrow="L'univers des parfums" title="Des compositions qui laissent une trace." image={IMAGES.aboutParfums} imageAlt="Encens Snow Flakes de MOLAABI sur un piédestal de pierre, accompagné d'une rose blanche" reverse>
            <StaggeredReveal as="div" className="space-y-5" staggerDelay={100}>
              <p className="text-gold-deep">
                L'ART DES SENTEURS
              </p>
              <p>
                Une senteur a ce pouvoir unique de transformer une pièce, de créer une ambiance et de faire naître des émotions. Chez MOLAABI, nous faisons de cette dimension sensorielle le cœur de notre univers, notamment à travers nos MOLAABI Snow Flakes.
              </p>
              <p>
                Nous imaginons des expériences parfumées qui accompagnent vos moments de détente, vos instants de convivialité et votre quotidien. Parce qu'un intérieur ne se contente pas d'être beau : il doit aussi être agréable à vivre et à ressentir.
              </p>
              <ul className="space-y-3">
                {["Concentrations élevées pour une tenue durable", "Flacons en verre épais, finitions or", "Éditions en petites séries"].map((t) => (
                  <li key={t} className="flex gap-3"><Icon name="diamond" className="text-[22px] text-gold-deep" />{t}</li>
                ))}
              </ul>
            </StaggeredReveal>
          </Split>
          <Split eyebrow="L'art de l'encens" title="Un rituel pour ralentir." image={IMAGES.aboutEncens} imageAlt="Encensoir en céramique sombre sur un socle en marbre, entouré de fleurs séchées">
            <StaggeredReveal as="div" className="space-y-5" staggerDelay={100}>
              <p className="text-gold-deep">
                L'AUTHENTICITÉ ET LE RAFFINEMENT
              </p>
              <p>
                Chez MOLAABI, nous accordons une importance particulière aux matières, aux formes et à l'esthétique de chaque objet. Notre encensoir artisanal en terre cuite illustre cette volonté d'associer authenticité, caractère et raffinement dans un même univers.
              </p>
              <p>
                Nous aimons les objets qui racontent quelque chose et les détails qui font toute la différence. Notre vision est de faire coexister l'artisanat, l'élégance contemporaine et le plaisir des sens pour créer une expérience qui porte pleinement la signature MOLAABI.
              </p>
              <ul className="space-y-3">
                {["Résines naturelles, sans additifs", "Encensoirs façonnés par des artisans", "Coffrets rituels prêts à offrir"].map((t) => (
                  <li key={t} className="flex gap-3"><Icon name="local_fire_department" className="text-[22px] text-gold-deep" />{t}</li>
                ))}
              </ul>
              <Button to={incenseHref} variant="secondary" iconRight="arrow_forward">Découvrir les encens</Button>
            </StaggeredReveal>
          </Split>
        </Container>
      </section>

      {/* Sélection */}
      <section className="bg-paper py-20 sm:py-28" aria-labelledby="selection-title">
        <Container>
          <Reveal id="selection-title">
            <SectionHeading eyebrow="Notre sélection" title="De la matière à l'écrin." description="Chaque produit suit le même parcours exigeant avant de vous parvenir." />
          </Reveal>
          <StaggeredReveal as="ol" className="mt-14 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4" staggerDelay={100}>
            {about.steps.map((s, i) => (
              <li key={s.title} className="relative border-t border-gold-deep/50 pt-6">
                <span className="absolute -top-3 left-0 bg-paper pr-3 text-xs tracking-[0.2em] text-gold-deep">0{i + 1}</span>
                <Icon name={s.icon} className="text-[80px] text-gold-deep" weight={200} />
                <h3 className="mt-4 font-serif text-2xl font-bold text-brown">{s.title}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-brown/70">{s.text}</p>
              </li>
            ))}
          </StaggeredReveal>
          {picks.length > 0 && <ProductGrid products={picks} className="mt-20" staggered staggerDelay={100} />}
        </Container>
      </section>

      {/* Citation */}
      <section className="relative isolate overflow-hidden bg-brown py-24 text-center text-ivory sm:py-32">
        <img src={IMAGES.aboutQuote} alt="" loading="lazy" className="absolute inset-0 -z-10 size-full object-cover opacity-30" />
        <Container className="max-w-3xl">
          <StaggeredReveal as="div" className="space-y-5" staggerDelay={100}>
            <Icon name="format_quote" filled className="text-[48px] text-gold" />
            <p className="mt-4 font-serif text-3xl font-bold italic leading-snug sm:text-5xl lg:text-6xl">« Le plus beau des parfums est celui dont on se souvient sans qu'il ait besoin de s'annoncer. »</p>
            <p className="mt-6 text-xs uppercase tracking-[0.3em] text-gold">La maison MOLAABI</p>
            <div className="mt-10 flex flex-wrap justify-center gap-4">
              <Button to={ROUTES.shop} variant="light" size="lg">Découvrir la boutique</Button>
              <Button to={ROUTES.contact} variant="outlineLight" size="lg">Nous écrire</Button>
            </div>
          </StaggeredReveal>
        </Container>
      </section>
    </>
  );
}
