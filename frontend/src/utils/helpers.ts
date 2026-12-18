import type { Category } from "@/types/product";

export const wait = (ms = 350) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export function slugify(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    // Même borne que le backend (productSchema.slug) : un nom très long ne
    // doit pas produire un slug rejeté en 400 à l'enregistrement.
    .slice(0, 120)
    .replace(/-+$/g, "");
}

export function uid(prefix: string): string {
  // crypto.randomUUID quand il est disponible : les clés d'idempotence et les
  // slugs de repli ne doivent pas dépendre d'un PRNG prévisible.
  const random =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID().replace(/-/g, "")
      : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}_${random}`;
}

export function digits(value: string): string {
  return value.replace(/\D/g, "");
}

export const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim());

/** Téléphone sénégalais ou international : mêmes règles que le backend. */
export const isPhone = (value: string) => {
  const phone = value.trim();
  const count = digits(phone).length;
  return /^\+?[0-9\s().-]{9,20}$/.test(phone) && count >= 9 && count <= 15;
};

/** Résout un identifiant de catégorie depuis le store, avec repli sans filtre. */
export function findCategoryId(categories: Pick<Category, "id" | "name">[], ...keys: string[]): string | undefined {
  for (const key of keys) {
    const normalized = slugify(key);
    const found = categories.find(
      (c) => c.id === key || slugify(c.id) === normalized || slugify(c.name) === normalized,
    );
    if (found) return found.id;
  }
  return undefined;
}

const JPEG_QUALITIES = [0.82, 0.68, 0.55, 0.42, 0.3];

/**
 * Prépare une image importée en data-URL JPEG.
 *
 * Les zones transparentes sont composées sur du **blanc**. Sans fond
 * explicite, l'encodage JPEG les remplirait de noir — l'écueil constaté sur
 * les visuels produits détourés. La qualité est réduite jusqu'à obtenir une
 * charge utile inférieure à `targetKb`, avec réduction des dimensions en
 * dernier recours.
 */
export function fileToDataUrl(file: File, maxSize = 900, targetKb = 40): Promise<string> {
  const maxBytes = targetKb * 1024;
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Lecture du fichier impossible"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Image invalide"));
      img.onload = () => {
        const ratio = Math.min(1, maxSize / Math.max(img.width, img.height));
        let width = Math.max(1, Math.round(img.width * ratio));
        let height = Math.max(1, Math.round(img.height * ratio));
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d");
        if (!ctx) return reject(new Error("Canvas indisponible"));

        const encode = (quality: number): string => {
          canvas.width = width;
          canvas.height = height;
          // Fond blanc explicite : les pixels transparents ne deviennent
          // jamais noirs à l'encodage JPEG.
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, width, height);
          ctx.drawImage(img, 0, 0, width, height);
          return canvas.toDataURL("image/jpeg", quality);
        };
        const fits = (data: string) => data.length <= maxBytes;

        for (const quality of JPEG_QUALITIES) {
          const data = encode(quality);
          if (fits(data)) return resolve(data);
        }
        // Qualité minimale atteinte : on réduit alors progressivement la taille.
        for (const scale of [0.8, 0.64, 0.5, 0.4]) {
          width = Math.max(1, Math.round(width * scale));
          height = Math.max(1, Math.round(height * scale));
          for (const quality of JPEG_QUALITIES) {
            const data = encode(quality);
            if (fits(data)) return resolve(data);
          }
        }
        reject(new Error("Image trop volumineuse (40 Ko maximum)"));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

/* Verrouillage du scroll partagé entre superpositions imbriquées : un compteur
   évite qu'une fermeture ne rétablisse le scroll alors qu'une autre couche
   (modale dans un menu, recherche dans le splash, ...) est encore ouverte. */
let scrollLockCount = 0;
let previousOverflow = "";

export function lockBodyScroll(): void {
  if (scrollLockCount === 0) {
    previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
  }
  scrollLockCount += 1;
}

export function unlockBodyScroll(): void {
  if (scrollLockCount === 0) return;
  scrollLockCount -= 1;
  if (scrollLockCount === 0) document.body.style.overflow = previousOverflow;
}
