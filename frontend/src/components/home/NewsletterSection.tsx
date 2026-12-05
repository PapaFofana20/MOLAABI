import { Container } from "@/components/ui/Container";
import { Icon } from "@/components/ui/Icon";
import { NewsletterForm } from "@/components/layout/NewsletterForm";

export function NewsletterSection() {
  return (
    <section className="border-t border-gold/30 bg-champagne py-20 sm:py-24" aria-labelledby="newsletter-title">
      <Container>
        <div className="mx-auto max-w-2xl text-center">
          <Icon name="mail" weight={200} className="mb-5 text-gold-deep" style={{ fontSize: "52px" }} />
          <h2 id="newsletter-title" className="font-serif text-4xl text-brown sm:text-5xl">
            Rejoignez le cercle de la maison
          </h2>
          <p className="mx-auto mt-4 max-w-md text-base text-brown/75">
            Recevez en avant-première nos nouveautés, nos offres privées et nos conseils olfactifs.
          </p>
          <NewsletterForm className="mx-auto mt-8 max-w-xl text-left" />
        </div>
      </Container>
    </section>
  );
}
