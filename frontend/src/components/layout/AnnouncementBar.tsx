import { useSettings } from "@/hooks/useSettings";
import { Icon } from "@/components/ui/Icon";

export function AnnouncementBar() {
  const { settings } = useSettings();
  const threshold = settings.freeDeliveryThreshold;

  return (
    <div className="bg-brown text-ivory" role="region" aria-label="Annonce">
      <div className="mx-auto flex h-10 max-w-[1320px] items-center justify-center px-5 sm:px-8 lg:px-12">
        <p className="flex items-center justify-center gap-2.5 text-center text-[11px] font-light uppercase tracking-[0.16em] sm:text-xs">
          <Icon name="local_shipping" className="hidden text-[16px] text-gold sm:inline-block" />
          Livraison offerte à partir de {threshold.toLocaleString("fr-FR")} FCFA d'achat
        </p>
      </div>
    </div>
  );
}
