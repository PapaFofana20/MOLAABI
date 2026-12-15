import { Fragment } from "react";
import { useSettings } from "@/hooks/useSettings";
import { Icon } from "@/components/ui/Icon";

/** Une occurrence du message, camion doré compris (visible sur tous les écrans). */
function AnnouncementMessage({ threshold }: { threshold: number }) {
  return (
    <p className="flex shrink-0 items-center gap-2.5 whitespace-nowrap px-4 text-xs font-light uppercase tracking-[0.02em]">
      <Icon name="local_shipping" className="text-[16px] text-gold" />
      Livraison offerte à partir de {threshold.toLocaleString("fr-FR")} FCFA d&apos;achat
    </p>
  );
}

/** Petit losange doré entre deux messages.
 *  `rotate-45` sur un carré : un glyphe de texte dépendrait de la police. */
function Separator() {
  return <span aria-hidden="true" className="size-1 shrink-0 rotate-45 bg-gold/70" />;
}

/** Nombre de messages par groupe : le groupe doit dépasser la largeur d'un
 *  écran large (1920 px), sinon un vide apparaît en fin de boucle. */
const REPEATS = 6;

export function AnnouncementBar() {
  const { settings } = useSettings();
  const threshold = settings.freeDeliveryThreshold;

  // Seuil 0 = livraison offerte désactivée côté backend : ne pas annoncer
  // une gratuité qui n'existe pas.
  if (threshold <= 0) return null;

  return (
    <div className="overflow-hidden bg-brown text-ivory" role="region" aria-label="Annonce">
      {/* Lu une seule fois par les lecteurs d'écran : la bande visuelle est
          décorative et répète le message pour un défilement sans couture. */}
      <p className="sr-only">
        Livraison offerte à partir de {threshold.toLocaleString("fr-FR")} FCFA d&apos;achat
      </p>

      {/* Préférence « réduire les animations » : message fixe, centré. */}
      <div aria-hidden="true" className="hidden h-10 items-center justify-center motion-reduce:flex">
        <AnnouncementMessage threshold={threshold} />
      </div>

      {/* Bande défilante : deux groupes identiques, une translation de -50 %
          vaut exactement un groupe, donc la boucle est invisible. Pause au
          survol pour laisser lire un message. */}
      <div
        aria-hidden="true"
        className="flex h-10 w-max animate-marquee items-center hover:[animation-play-state:paused] motion-reduce:hidden"
      >
        {[0, 1].map((group) => (
          <div key={group} className="flex shrink-0 items-center">
            {Array.from({ length: REPEATS }).map((_, index) => (
              <Fragment key={index}>
                <AnnouncementMessage threshold={threshold} />
                <Separator />
              </Fragment>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
