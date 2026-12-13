import { BenefitsBar } from "@/components/home/BenefitsBar";
import { CategoryArches } from "@/components/home/CategoryArches";
import { CustomCoffretSection } from "@/components/home/CustomCoffretSection";
import { EditorialBanner } from "@/components/home/EditorialBanner";
import { FeaturedProducts } from "@/components/home/FeaturedProducts";
import { HeroSection } from "@/components/home/HeroSection";
import { NewsletterSection } from "@/components/home/NewsletterSection";
import { PartnerLogos } from "@/components/home/PartnerLogos";
import { PromoCards } from "@/components/home/PromoCards";
import { SocialSection } from "@/components/home/SocialSection";
import { SplashScreen } from "@/components/home/SplashScreen";
import { OlfactoryUniverseSection } from "@/components/home/OlfactoryUniverseSection";

export default function HomePage() {
  return (
    <>
      <SplashScreen />
      <HeroSection />
      <BenefitsBar />
      <CategoryArches />
      <PromoCards />
      <FeaturedProducts />
      <CustomCoffretSection />
      <EditorialBanner />
      <OlfactoryUniverseSection />
      <PartnerLogos />
      <SocialSection />
      <NewsletterSection />
    </>
  );
}
