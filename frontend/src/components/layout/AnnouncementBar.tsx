import { useSettings } from "@/hooks/useSettings";
import { Icon } from "@/components/ui/Icon";

export function AnnouncementBar() {
  const { settings } = useSettings();
  const threshold = settings.freeDeliveryThreshold;

  return (
    <div className="overflow-hidden bg-brown text-ivory" role="region" aria-label="Annonce">
      <div className="mx-auto flex h-10 max-w-[1320px] items-center justify-center px-2 sm:px-8 lg:px-12">
        <p className="flex items-center justify-center gap-2.5 whitespace-nowrap text-center text-[9px] font-light uppercase tracking-[0.02em] sm:text-xs sm:tracking-[0.16em]">
          <Icon name="local_shipping" className="hidden text-[16px] text-gold sm:inline-block" />
          Livraison offerte à partir de {threshold.toLocaleString("fr-FR")} FCFA d'achat
        </p>
      </div>
    </div>
  );
}
