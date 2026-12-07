import { BenefitsBar } from "@/components/home/BenefitsBar";
import { CategoryArches } from "@/components/home/CategoryArches";
import { EditorialBanner } from "@/components/home/EditorialBanner";
import { FeaturedProducts } from "@/components/home/FeaturedProducts";
import { HeroSection } from "@/components/home/HeroSection";
import { NewsletterSection } from "@/components/home/NewsletterSection";
import { PartnerLogos } from "@/components/home/PartnerLogos";
import { PromoCards } from "@/components/home/PromoCards";
import { SplashScreen } from "@/components/home/SplashScreen";
import { Testimonials } from "@/components/home/Testimonials";
import { Reveal } from "@/components/ui/Reveal";

export default function HomePage() {
  return (
    <>
      <SplashScreen />
      <HeroSection />
      <Reveal><BenefitsBar /></Reveal>
      <Reveal><CategoryArches /></Reveal>
      <Reveal><PromoCards /></Reveal>
      <Reveal><FeaturedProducts /></Reveal>
      <Reveal><EditorialBanner /></Reveal>
      <Reveal><PartnerLogos /></Reveal>
      <Reveal><Testimonials /></Reveal>
      <Reveal><NewsletterSection /></Reveal>
    </>
  );
}
