import { useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/utils/cn";

interface ProductGalleryProps {
  images: string[];
  name: string;
}

export function ProductGallery({ images, name }: ProductGalleryProps) {
  const [active, setActive] = useState(0);
  const list = images.length ? images : [""];
  const current = Math.min(active, list.length - 1);
  const go = (dir: number) => setActive((current + dir + list.length) % list.length);
  // Sans vignettes, la colonne de 88 px resterait vide et l'image serait
  // écrasée dans le coin au lieu d'occuper toute la largeur disponible.
  const hasThumbs = list.length > 1;

  return (
    <div className={cn("grid gap-4", hasThumbs && "lg:grid-cols-[88px_1fr]")}>
      <div className={cn("relative aspect-[4/5] overflow-hidden bg-champagne", hasThumbs && "order-1 lg:order-2")}>
        {list[current] && (
          <img key={list[current]} src={list[current]} alt={`${name} — vue ${current + 1}`} className="size-full animate-fade-in object-cover" />
        )}
        {hasThumbs && (
          <>
            <button
              type="button"
              onClick={() => go(-1)}
              aria-label="Image précédente"
              className="absolute left-3 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-ivory/90 text-brown transition-colors hover:bg-gold-deep hover:text-ivory"
            >
              <Icon name="chevron_left" />
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              aria-label="Image suivante"
              className="absolute right-3 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-ivory/90 text-brown transition-colors hover:bg-gold-deep hover:text-ivory"
            >
              <Icon name="chevron_right" />
            </button>
          </>
        )}
      </div>
      {hasThumbs && (
        <div className="order-2 flex gap-3 lg:order-1 lg:flex-col">
          {list.map((src, i) => (
            <button
              key={`${src}-${i}`}
              type="button"
              onClick={() => setActive(i)}
              aria-label={`Afficher l'image ${i + 1}`}
              aria-current={i === current}
              className={cn(
                "aspect-square w-20 overflow-hidden bg-champagne ring-offset-2 ring-offset-ivory transition-all lg:w-full",
                i === current ? "ring-1 ring-gold-deep" : "opacity-70 hover:opacity-100",
              )}
            >
              <img src={src} alt="" loading="lazy" className="size-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
