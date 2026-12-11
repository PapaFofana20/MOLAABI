import { useRef, useState, type TouchEvent } from "react";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/utils/cn";
import { productFrame, productFrameActive } from "./productFrame";

interface ProductGalleryProps {
  images: string[];
  name: string;
}

/** Distance horizontale minimale (px) pour valider un balayage. */
const SWIPE_THRESHOLD = 40;

export function ProductGallery({ images, name }: ProductGalleryProps) {
  const [active, setActive] = useState(0);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const list = images.length ? images : [""];
  const current = Math.min(active, list.length - 1);
  const go = (dir: number) =>
    setActive((value) => {
      const index = Math.min(value, list.length - 1);
      return (index + dir + list.length) % list.length;
    });
  // Sans vignettes, la colonne de 88 px resterait vide et l'image serait
  // écrasée dans le coin au lieu d'occuper toute la largeur disponible.
  const hasThumbs = list.length > 1;

  const onTouchStart = (event: TouchEvent<HTMLDivElement>) => {
    if (!hasThumbs) return;
    const touch = event.touches[0];
    touchStart.current = { x: touch.clientX, y: touch.clientY };
  };

  const onTouchEnd = (event: TouchEvent<HTMLDivElement>) => {
    const start = touchStart.current;
    touchStart.current = null;
    if (!start || !hasThumbs) return;
    const touch = event.changedTouches[0];
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    // Balayage horizontal franc uniquement : un geste vertical doit continuer
    // à faire défiler la page normalement sur mobile.
    if (Math.abs(dx) < SWIPE_THRESHOLD || Math.abs(dx) <= Math.abs(dy)) return;
    go(dx < 0 ? 1 : -1);
  };

  return (
    <div className={cn("grid min-w-0 gap-4", hasThumbs && "lg:grid-cols-[88px_1fr]")}>
      <div
        className={cn(
          "relative aspect-[4/5] touch-pan-y overflow-hidden",
          productFrame,
          hasThumbs && "order-1 lg:order-2",
        )}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        {list[current] && (
          <img
            key={list[current]}
            src={list[current]}
            alt={`${name} — vue ${current + 1}`}
            draggable={false}
            className="size-full animate-fade-in select-none object-cover"
          />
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
            {/* Repère discret sur mobile : indique qu'il existe plusieurs vues
                et où l'on se trouve dans le carrousel. */}
            <span className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-brown/70 px-3 py-1 text-[11px] font-medium tabular-nums tracking-wide text-ivory lg:hidden">
              {current + 1} / {list.length}
            </span>
          </>
        )}
      </div>
      {hasThumbs && (
        // Mobile : bande de vignettes défilable horizontalement, sans élargir
        // la page (c'était la cause du débordement avec beaucoup de coloris).
        // Le pt-1 lève le haut des vignettes sous le bord de la zone
        // défilante : sans lui, le liseré doré de la vignette active (et le
        // focus visible) était rogné. Le mt-2 écarte la bande de l'image.
        <div className="no-scrollbar order-2 -mx-5 mt-2 flex gap-3 overflow-x-auto px-5 pb-1 pt-1 sm:mx-0 sm:px-0 lg:order-1 lg:mt-0 lg:flex-col lg:overflow-visible lg:pb-0 lg:pt-0">
          {list.map((src, i) => (
            <button
              key={`${src}-${i}`}
              type="button"
              onClick={() => setActive(i)}
              aria-label={`Afficher l'image ${i + 1}`}
              aria-current={i === current}
              className={cn(
                "aspect-square w-20 shrink-0 overflow-hidden bg-champagne ring-offset-2 ring-offset-paper transition-all lg:w-full",
                i === current ? productFrameActive : cn(productFrame, "opacity-70 hover:opacity-100"),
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
