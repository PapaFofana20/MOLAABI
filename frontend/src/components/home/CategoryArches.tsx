import { Link } from "react-router-dom";
import { Container } from "@/components/ui/Container";
import { collections } from "@/data/collections";
import { ROUTES } from "@/utils/constants";
import { Reveal, StaggeredReveal } from "@/components/ui/Reveal";

/**
 * Les trois arches de la page d'accueil : Senteurs, Accessoires et Coffrets.
 *
 * Chaque arche mène à la page de la collection, où ses sous-catégories sont
 * détaillées. Les données viennent de `data/collections.ts`, partagées avec
 * cette page afin de garder une seule source de vérité.
 */
export function CategoryArches() {
  return (
    <section className="bg-ivory py-20 sm:py-28" aria-labelledby="categories-title">
      <Container>
        <Reveal id="categories-title">
          <div className="mb-12 text-center sm:max-w-2xl sm:mx-auto lg:mb-16">
            <p className="mb-5 flex items-center justify-center gap-4 text-[11px] font-medium uppercase tracking-[0.32em] text-gold-deep">
              <span className="h-px w-10 bg-gold-deep/70" />
              Nos sélections
              <span className="h-px w-10 bg-gold-deep/70" />
            </p>
            <div className="mb-4">
              <h2 className="font-serif text-[2.6rem] font-normal leading-[0.98] text-brown sm:text-[3.2rem] lg:text-[3.6rem]">
                Le charme de l'authenticité, la beauté du geste.
              </h2>
            </div>
          </div>
        </Reveal>
        <StaggeredReveal as="ul" className="mt-14 grid grid-cols-1 gap-y-14 sm:grid-cols-3 sm:gap-x-8 lg:gap-x-14" staggerDelay={150}>
          {collections.map((collection) => (
            <li key={collection.slug}>
              <Link to={ROUTES.collection(collection.slug)} className="block text-center transition-none">
                <div className="relative aspect-[3/4] overflow-hidden rounded-t-full bg-champagne ring-1 ring-gold/40">
                  <img
                    src={collection.image}
                    alt=""
                    loading="lazy"
                    className="size-full object-cover"
                    style={
                      collection.imageScale || collection.imagePosition
                        ? {
                            ...(collection.imageScale ? { transform: `scale(${collection.imageScale})` } : {}),
                            ...(collection.imagePosition ? { objectPosition: collection.imagePosition } : {}),
                          }
                        : undefined
                    }
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-brown/25 via-transparent to-transparent" />
                </div>
                <h3 className="mt-6 font-serif text-3xl leading-tight text-brown sm:text-4xl">{collection.title}</h3>
                <p className="mt-2 text-sm uppercase tracking-[0.2em] text-gold-deep">{collection.tagline}</p>
              </Link>
            </li>
          ))}
        </StaggeredReveal>
      </Container>
    </section>
  );
}
