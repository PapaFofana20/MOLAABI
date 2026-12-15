import { useEffect, useRef } from "react";

/**
 * Confettis maison, palette officielle MOLAABI uniquement.
 * Une seule salve discrète (≈30 particules) émise depuis la coche de
 * confirmation, puis fondu et arrêt automatique. Aucun mouvement si
 * l'utilisateur préfère réduire les animations.
 */

const COLORS = ["#DCAF1B", "#B89012", "#E8DDCC", "#3b3028", "#F7F3EA"];
const PARTICLE_COUNT = 30;
const DURATION_MS = 2600;

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rotation: number;
  rotationSpeed: number;
  color: string;
  opacity: number;
}

export function Confetti({ originY = 0.26 }: { originY?: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;
    ctx.scale(dpr, dpr);

    const originX = window.innerWidth / 2;
    const y = window.innerHeight * originY;

    // Dispersion légère : éventail doux vers le haut, vitesses modérées.
    const particles: Particle[] = Array.from({ length: PARTICLE_COUNT }, () => {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.6;
      const speed = 3 + Math.random() * 4;
      return {
        x: originX + (Math.random() - 0.5) * 30,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 4 + Math.random() * 5,
        rotation: Math.random() * Math.PI,
        rotationSpeed: (Math.random() - 0.5) * 0.2,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        opacity: 0.55 + Math.random() * 0.35,
      };
    });

    const start = performance.now();
    let raf = 0;

    const frame = (now: number) => {
      const elapsed = now - start;
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

      if (elapsed < DURATION_MS) {
        for (const p of particles) {
          p.vy += 0.08; // gravité faible
          p.vx *= 0.99;
          p.vy *= 0.995;
          p.x += p.vx;
          p.y += p.vy;
          p.rotation += p.rotationSpeed;
          // fondu progressif sur la fin de vie
          const life = 1 - elapsed / DURATION_MS;
          ctx.save();
          ctx.globalAlpha = Math.max(0, Math.min(p.opacity, life * 1.6));
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
          ctx.restore();
        }
        raf = requestAnimationFrame(frame);
      }
    };

    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [originY]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[90] size-full"
    />
  );
}
