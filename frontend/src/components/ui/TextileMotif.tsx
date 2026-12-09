import { useId } from "react";
import { cn } from "@/utils/cn";

/**
 * Tuile du motif. Dimensions et pas des diagonales sont multiples l'un de
 * l'autre : le raccord entre deux tuiles est donc invisible.
 */
const MOTIF_TILE = 240;
const MOTIF_STEP = 60;

/** Décalages des diagonales, de part et d'autre de la tuile : les traits qui
 *  sortent du cadre réapparaissent au bord opposé, sans couture. */
const MOTIF_OFFSETS = Array.from(
  { length: 17 },
  (_, index) => -MOTIF_TILE + index * MOTIF_STEP,
);

/** Losanges dorés posés aux croisements de la trame, en quinconce. */
const MOTIF_DIAMONDS = [
  [60, 60],
  [180, 60],
  [60, 180],
  [180, 180],
] as const;

interface TextileMotifProps {
  /**
   * `ivory` : trame champagne sur fond ivoire (splash).
   * `champagne` : fils ivoire et losanges dorés sur fond champagne
   * (sections de la page d'accueil).
   */
  variant?: "ivory" | "champagne";
  className?: string;
}

/**
 * Motif textile de la maison : trame de diagonales croisées et losanges
 * dorés, inspiré du tissu de référence.
 *
 * Le motif reste volontairement très discret et n'utilise que les teintes de
 * la charte (ivoire, champagne, or), en variations d'opacité. Il est décoratif
 * et purement en arrière-plan : `pointer-events-none` et `aria-hidden`.
 */
export function TextileMotif({ variant = "ivory", className }: TextileMotifProps) {
  // `useId` génère un identifiant unique par instance : plusieurs motifs
  // peuvent cohabiter sur une même page sans que leurs <pattern> se confondent.
  const patternId = `textile-motif-${useId().replace(/:/g, "")}`;
  const onChampagne = variant === "champagne";

  return (
    <div
      className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}
      aria-hidden="true"
    >
      <svg className="motif-drift absolute inset-0 h-full w-full" focusable="false">
        <defs>
          <pattern
            id={patternId}
            width={MOTIF_TILE}
            height={MOTIF_TILE}
            patternUnits="userSpaceOnUse"
          >
            {/* Trame : deux familles de diagonales croisées. */}
            <g
              className={onChampagne ? "stroke-ivory" : "stroke-champagne"}
              strokeWidth={1}
              opacity={onChampagne ? 0.7 : 0.9}
              fill="none"
            >
              {MOTIF_OFFSETS.map((offset) => (
                <line
                  key={`montante-${offset}`}
                  x1={0}
                  y1={offset}
                  x2={MOTIF_TILE}
                  y2={offset + MOTIF_TILE}
                />
              ))}
              {MOTIF_OFFSETS.map((offset) => (
                <line
                  key={`descendante-${offset}`}
                  x1={0}
                  y1={offset}
                  x2={MOTIF_TILE}
                  y2={offset - MOTIF_TILE}
                />
              ))}
            </g>

            {/* Losanges dorés : un clin d'œil à l'or du logo, très estompé. */}
            <g
              className={onChampagne ? "stroke-gold-deep" : "stroke-gold"}
              strokeWidth={1}
              opacity={onChampagne ? 0.32 : 0.25}
              fill="none"
            >
              {MOTIF_DIAMONDS.map(([x, y]) => (
                <path
                  key={`losange-${x}-${y}`}
                  d={`M${x} ${y - 16}L${x + 16} ${y}L${x} ${y + 16}L${x - 16} ${y}Z`}
                />
              ))}
            </g>
            <g className="stroke-gold-deep" strokeWidth={1} opacity={0.18} fill="none">
              {MOTIF_DIAMONDS.map(([x, y]) => (
                <path
                  key={`losange-interne-${x}-${y}`}
                  d={`M${x} ${y - 8}L${x + 8} ${y}L${x} ${y + 8}L${x - 8} ${y}Z`}
                />
              ))}
            </g>
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${patternId})`} />
      </svg>
    </div>
  );
}
