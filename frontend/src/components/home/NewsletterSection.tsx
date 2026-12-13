import { Container } from "@/components/ui/Container";
import { Logo } from "@/components/ui/Logo";
import { NewsletterForm } from "@/components/layout/NewsletterForm";
import { StaggeredReveal } from "@/components/ui/Reveal";

export function NewsletterSection() {
  return (
    <section
      className="relative overflow-hidden border-t border-gold/30 bg-champagne py-20 sm:py-24"
      aria-labelledby="newsletter-title"
    >
      {/* Motif d'arches du splash, repris ici en arrière-plan discret :
          même tuile vectorielle, simplement atténuée pour ne pas gêner
          la lecture. Il reste derrière le contenu (z-10 sur le Container). */}
      <div aria-hidden="true" className="splash-line pointer-events-none absolute opacity-30" />

      <Container className="relative z-10">
        <StaggeredReveal as="div" className="mx-auto max-w-2xl text-center" staggerDelay={110}>
          <Logo to={null} size="lg" className="mb-5" />
          <h2 id="newsletter-title" className="font-serif text-4xl font-bold text-brown sm:text-5xl">
            Entrez dans le cercle privilégié de MOLAABI.
          </h2>
          <p className="mx-auto mt-4 max-w-md text-base text-brown/75">
            Et si votre intérieur avait sa propre signature ? Laissez-vous séduire par notre univers et trouvez les créations qui feront de votre intérieur un espace à votre image.
          </p>
          <NewsletterForm className="mx-auto mt-8 max-w-xl text-left" />
        </StaggeredReveal>
      </Container>
    </section>
  );
}