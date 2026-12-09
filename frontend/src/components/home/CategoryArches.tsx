import { Link } from "react-router-dom";
import { IMAGES } from "@/assets/images";
import { Container } from "@/components/ui/Container";
import { ROUTES } from "@/utils/constants";
import { Reveal, StaggeredReveal } from "@/components/ui/Reveal";
import { useStore } from "@/hooks/useStore";
import { categoryStore } from "@/services/productService";
import { findCategoryId } from "@/utils/helpers";

// Sélections éditoriales fixes de la maison : seules les futures catégories
// sont résolues dynamiquement (repli vers la boutique entière si introuvable).
const selections = [
  {
    title: "Senteurs",
    tagline: "Parfums & encens",
    image: IMAGES.collections.senteurs,
    category: "encens",
    // Le flacon est entouré de beaucoup d'espace dans le cliché d'origine.
    // On le recadre (object-position rapproché du sujet) plutôt que de
    // simplement agrandir l'image, sinon le bouchon sort du cadre et la base
    // est coupée par l'arche.
    imageScale: 1.18,
    imagePosition: "50% 42%",
  },
  {
    title: "Accessoires",
    tagline: "Encensoirs & objets",
    image: IMAGES.collections.accessoires,
    category: "encensoirs",
  },
  {
    title: "Coffrets",
    tagline: "À offrir",
    image: IMAGES.collections.coffrets,
    category: "coffrets",
  },
];

export function CategoryArches() {
  const categories = useStore(categoryStore);
  const hrefFor = (...keys: string[]) => {
    const id = findCategoryId(categories, ...keys);
    return id ? `${ROUTES.shop}?categorie=${encodeURIComponent(id)}` : ROUTES.shop;
  };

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
          {selections.map((selection) => (
            <li key={selection.title}>
              <Link to={hrefFor(selection.category, selection.title)} className="block text-center transition-none">
                <div className="relative aspect-[3/4] overflow-hidden rounded-t-full bg-champagne ring-1 ring-gold/40">
                  <img
                    src={selection.image}
                    alt=""
                    loading="lazy"
                    className="size-full object-cover"
                    style={
                      selection.imageScale || selection.imagePosition
                        ? {
                            ...(selection.imageScale ? { transform: `scale(${selection.imageScale})` } : {}),
                            ...(selection.imagePosition ? { objectPosition: selection.imagePosition } : {}),
                          }
                        : undefined
                    }
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-brown/25 via-transparent to-transparent" />
                </div>
                <h3 className="mt-6 font-serif text-3xl leading-tight text-brown sm:text-4xl">{selection.title}</h3>
                <p className="mt-2 text-sm uppercase tracking-[0.2em] text-gold-deep">{selection.tagline}</p>
              </Link>
            </li>
          ))}
        </StaggeredReveal>
      </Container>
    </section>
  );
}