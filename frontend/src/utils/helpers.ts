import type { Category } from "@/types/product";

export const wait = (ms = 350) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export function slugify(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function uid(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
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
/** Qualités testées pour les images avec transparence (WebP alpha). */
const ALPHA_QUALITIES = [0.92, 0.85, 0.75, 0.65, 0.55];
/** Poids maximal (data URL) d'une image transparente, sous la limite backend. */
const TRANSPARENT_TARGET_KB = 110;

/** Détecte si le navigateur sait encoder du WebP (avec canal alpha). */
let webpEncodingSupport: boolean | null = null;
function supportsWebpEncoding(): boolean {
  if (webpEncodingSupport === null) {
    const canvas = document.createElement("canvas");
    canvas.width = 1;
    canvas.height = 1;
    webpEncodingSupport = canvas.toDataURL("image/webp").startsWith("data:image/webp");
  }
  return webpEncodingSupport;
}

/**
 * Détecte la présence réelle de pixels transparents.
 * Un canal alpha présent mais entièrement opaque ne doit pas empêcher la
 * compression JPEG.
 */
function hasTransparentPixels(img: HTMLImageElement): boolean {
  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return false;
  ctx.clearRect(0, 0, size, size);
  ctx.drawImage(img, 0, 0, size, size);
  const { data } = ctx.getImageData(0, 0, size, size);
  for (let i = 3; i < data.length; i += 4) {
    if (data[i] < 250) return true;
  }
  return false;
}

/**
 * Prépare une image importée en data-URL.
 *
 * Les photos opaques restent compressées en JPEG. Les images avec de la
 * transparence (PNG de produits) sont conservées telles quelles lorsqu'elles
 * tiennent dans la limite, sinon ré-encodées en WebP alpha (ou PNG en dernier
 * recours). Le fond transparent ne doit jamais être remplacé par du noir.
 */
export function fileToDataUrl(file: File, maxSize = 900, targetKb = 40): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Lecture du fichier impossible"));
    reader.onload = () => {
      const original = String(reader.result);
      const img = new Image();
      img.onerror = () => reject(new Error("Image invalide"));
      img.onload = () => {
        const ratio = Math.min(1, maxSize / Math.max(img.width, img.height));
        let width = Math.max(1, Math.round(img.width * ratio));
        let height = Math.max(1, Math.round(img.height * ratio));

        const transparent = hasTransparentPixels(img);
        // Les images transparentes disposent d'un plafond plus large : sans
        // compression avec perte, un PNG conserve son canal alpha.
        const maxBytes = (transparent ? Math.max(targetKb, TRANSPARENT_TARGET_KB) : targetKb) * 1024;

        // Fichier déjà conforme (dimensions et poids) : on conserve les octets
        // d'origine, sans ré-encodage ni perte de qualité.
        if (transparent && ratio === 1 && original.length <= maxBytes) {
          return resolve(original);
        }

        const mime = transparent
          ? supportsWebpEncoding()
            ? "image/webp"
            : "image/png"
          : "image/jpeg";
        // Pour le PNG, la qualité est ignorée : une seule tentative par taille.
        const qualities = mime === "image/png" ? [1] : transparent ? ALPHA_QUALITIES : JPEG_QUALITIES;

        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d");
        if (!ctx) return reject(new Error("Canvas indisponible"));

        const encode = (quality: number): string => {
          canvas.width = width;
          canvas.height = height;
          ctx.clearRect(0, 0, width, height);
          ctx.drawImage(img, 0, 0, width, height);
          return canvas.toDataURL(mime, quality);
        };
        const fits = (data: string) => data.length <= maxBytes;

        for (const quality of qualities) {
          const data = encode(quality);
          if (fits(data)) return resolve(data);
        }
        // Qualité minimale atteinte : on réduit alors progressivement la taille.
        for (const scale of [0.8, 0.64, 0.5, 0.4, 0.32, 0.25]) {
          width = Math.max(1, Math.round(width * scale));
          height = Math.max(1, Math.round(height * scale));
          for (const quality of qualities) {
            const data = encode(quality);
            if (fits(data)) return resolve(data);
          }
        }
        reject(new Error(`Image trop volumineuse (${Math.round(maxBytes / 1024)} Ko maximum après compression)`));
      };
      img.src = original;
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
