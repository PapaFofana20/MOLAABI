import { Container } from "@/components/ui/Container";
import { Icon } from "@/components/ui/Icon";
import { NewsletterForm } from "@/components/layout/NewsletterForm";
import { StaggeredReveal } from "@/components/ui/Reveal";
import { TextileMotif } from "@/components/ui/TextileMotif";

export function NewsletterSection() {
  return (
    <section
      className="relative overflow-hidden border-t border-gold/30 bg-champagne py-20 sm:py-24"
      aria-labelledby="newsletter-title"
    >
      {/* Même motif textile que le splash, adapté au fond champagne : fils
          ivoire et losanges dorés, toujours dans la charte. Il reste derrière
          le contenu (z-10 sur le Container). */}
      <TextileMotif variant="champagne" />

      <Container className="relative z-10">
        <StaggeredReveal as="div" className="mx-auto max-w-2xl text-center" staggerDelay={110}>
          <Icon name="mail" weight={200} className="mb-5 text-gold-deep" style={{ fontSize: "80px" }} />
          <h2 id="newsletter-title" className="font-serif text-4xl text-brown sm:text-5xl">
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