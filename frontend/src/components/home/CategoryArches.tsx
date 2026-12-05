import { Link } from "react-router-dom";
import { IMAGES } from "@/assets/images";
import { Container } from "@/components/ui/Container";
import { ROUTES } from "@/utils/constants";

// Sélections éditoriales fixes de la maison : elles ne dépendent pas des
// catégories créées dans l'administration.
const selections = [
  {
    title: "Senteurs",
    tagline: "Parfums & encens",
    image: IMAGES.collections.senteurs,
    category: "encens",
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
  return (
    <section className="bg-ivory py-20 sm:py-28" aria-labelledby="categories-title">
      <Container>
        <div id="categories-title">
          <div className="mb-12 text-center sm:max-w-2xl sm:mx-auto lg:mb-16">
            <p className="mb-5 flex items-center justify-center gap-4 text-[11px] font-medium uppercase tracking-[0.32em] text-gold-deep">
              <span className="h-px w-10 bg-gold-deep/70" />
              Nos sélections
              <span className="h-px w-10 bg-gold-deep/70" />
            </p>
            <h2 className="font-serif text-[2.6rem] font-normal leading-[0.98] text-brown sm:text-[3.2rem] lg:text-[3.6rem]">
              Découvrez nos collections favorites du moment
            </h2>
          </div>
        </div>
        <ul className="mt-14 grid grid-cols-1 gap-y-14 sm:grid-cols-3 sm:gap-x-8 lg:gap-x-14">
          {selections.map((selection) => (
            <li key={selection.title}>
              <Link to={`${ROUTES.shop}?categorie=${selection.category}`} className="group block text-center">
                <div className="relative aspect-[3/4] overflow-hidden rounded-t-full bg-champagne ring-1 ring-gold/40 transition-shadow duration-500 group-hover:shadow-lift">
                  <img
                    src={selection.image}
                    alt=""
                    loading="lazy"
                    className="size-full object-cover transition-transform duration-700 group-hover:scale-110"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-brown/25 via-transparent to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
                </div>
                <h3 className="mt-6 font-serif text-3xl leading-tight text-brown sm:text-4xl group-hover:text-gold-deep">{selection.title}</h3>
                <p className="mt-2 text-sm uppercase tracking-[0.2em] text-gold-deep">{selection.tagline}</p>
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
