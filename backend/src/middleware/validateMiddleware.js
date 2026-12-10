import { z } from "zod";

/** Valide et remplace le corps par la version parsée (les clés inconnues sont supprimées). */
export function validate(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      return res.status(400).json({
        error: "Données invalides",
        details: result.error.issues.map((issue) => ({
          field: issue.path.join(".") || "(corps)",
          message: issue.message,
        })),
      });
    }
    req.body = result.data;
    return next();
  };
}

const phone = z
  .string()
  .trim()
  .regex(/^\+?[0-9\s().-]{9,20}$/, "Numéro de téléphone invalide")
  .refine((v) => v.replace(/\D/g, "").length >= 9 && v.replace(/\D/g, "").length <= 15, "Numéro de téléphone invalide");

/**
 * Accepte les URLs HTTP(S) et les data URLs (base64) compressées pour les uploads locaux.
 *
 * Plafond choisi pour rester sous la limite de corps de requête (2 Mo dans
 * app.js) : 12 images × 120 000 caractères ≈ 1,4 Mo, contre 8,4 Mo avec
 * l'ancienne limite de 700 000, qui produisait un 413 illisible côté client.
 */
export const imageUrlSchema = z
  .string()
  .max(120_000, "Image trop volumineuse")
  .refine(
    (v) => /^https?:\/\//.test(v) || /^data:image\/[a-z]+;base64,/.test(v),
    "L'image doit être une URL (http/https) ou une data URL base64",
  );

/** Limite de taille d'une image isolée (logo, bannière) : data URL compressée côté client. */
const SINGLE_IMAGE_MAX = 400_000;

/**
 * Image isolée. Construite à partir de la même règle qu'`imageUrlSchema`, mais
 * avec son propre plafond : chaîner `.max()` sur le schéma exporté laissait la
 * borne de 120 000 s'appliquer, ce qui rendait `SINGLE_IMAGE_MAX` inopérant.
 */
const singleImageSchema = z
  .string()
  .max(SINGLE_IMAGE_MAX, "Image trop volumineuse")
  .refine(
    (v) => /^https?:\/\//.test(v) || /^data:image\/[a-z]+;base64,/.test(v),
    "L'image doit être une URL (http/https) ou une data URL base64",
  );

export const productSchema = z.object({
  name: z.string().trim().min(2, "Le nom doit contenir au moins 2 caractères").max(160),
  // Optionnel : généré côté serveur depuis le nom s'il est absent (voir products.routes.js).
  // 120 caractères : même limite que la regex de lecture (validateParams.js).
  slug: z.string().trim().min(2).max(120).optional(),
  // `nullable` : permet d'EFFACER un champ facultatif depuis le formulaire.
  // Le client envoyait `undefined`, supprimé par JSON.stringify, et l'ancienne
  // valeur restait en base.
  shortDescription: z.string().trim().max(400).nullable().optional(),
  description: z.string().trim().max(20000).nullable().optional(),
  price: z.number().positive().finite(),
  salePrice: z.number().nonnegative().finite().nullable().optional(),
  categoryId: z.string().min(1),
  stock: z.number().int().nonnegative().optional(),
  sku: z
    .string()
    .max(80)
    .nullable()
    .optional()
    .refine((v) => v == null || v === "" || v.length >= 3, "La référence doit contenir au moins 3 caractères"),
  images: z.array(imageUrlSchema).min(1, "Au moins une image requise").max(12),
  status: z.enum(["draft", "published", "archived"]).optional(),
  isNew: z.boolean().optional(),
  isBestSeller: z.boolean().optional(),
  volume: z.string().max(40).nullable().optional(),
  notes: z.array(z.string().max(160)).max(20).nullable().optional(),
});

/** Schéma de création de commande (les prix sont recalculés côté serveur). */
export const orderSchema = z.object({
  customer: z.object({
    firstName: z.string().trim().min(2).max(80),
    lastName: z.string().trim().min(2).max(80),
    phone,
    email: z.string().email().nullable().optional(),
  }),
  delivery: z.object({
    region: z.string().min(1).max(80),
    city: z.string().trim().min(2).max(80),
    address: z.string().trim().min(5).max(300),
    instructions: z.string().max(500).nullable().optional(),
  }),
  paymentMethod: z.enum(["wave", "orange_money", "cash_on_delivery"]),
  items: z
    .array(
      z.object({
        // UUID uniquement : products.routes.js interroge la colonne uuid via
        // .in("id", …). Un slug y provoquerait 22P02 (500) au lieu d'un 400.
        productId: z
          .string()
          .regex(
            /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
            "Identifiant de produit invalide",
          ),
        quantity: z.number().int().positive().max(99),
      }),
    )
    .min(1, "Au moins un article est requis")
    .max(50),
  // Champ « pot de miel » invisible : un robot le remplit, un humain jamais.
  // Refusé explicitement dans orders.routes.js.
  website: z.string().max(200).optional(),
});

export const orderStatusSchema = z
  .object({
    status: z.enum(["new", "pending", "confirmed", "preparing", "shipping", "delivered", "cancelled"]).optional(),
    paymentStatus: z.enum(["paid", "pending", "failed", "refunded"]).optional(),
  })
  .strict()
  .refine((value) => value.status !== undefined || value.paymentStatus !== undefined, "Aucune mise à jour fournie");

export const categorySchema = z.object({
  name: z.string().trim().min(2).max(120),
  slug: z.string().trim().min(2).max(120),
  tagline: z.string().max(200).nullable().optional(),
  description: z.string().max(4000).nullable().optional(),
  // Le frontend envoie une data URL compressée (voir fileToDataUrl) :
  // une limite de 500 caractères rendait tout upload impossible.
  image: singleImageSchema.nullable().optional(),
});

const WEAK_PASSWORDS = new Set([
  "password",
  "password1",
  "motdepasse",
  "azerty1234",
  "1234567890",
  "0123456789",
  "qwertyuiop",
  "administrateur",
  "molaabi2025",
  "molaabi2026",
]);

/** Mot de passe : longueur minimale et refus des évidences (mot de passe commun, répétition). */
const strongPassword = z
  .string()
  .min(10, "Le mot de passe doit contenir au moins 10 caractères")
  .max(128)
  .refine((v) => new Set(v).size >= 4, "Le mot de passe est trop répétitif")
  .refine((v) => !WEAK_PASSWORDS.has(v.toLowerCase()), "Ce mot de passe est trop courant");

export const adminUserSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(160),
  password: strongPassword,
  name: z.string().trim().min(2).max(100),
  role: z.enum(["admin", "adg", "manager"]).default("admin"),
});

/**
 * Lien social affiché dans le pied de page. Seuls http(s) sont acceptés : une
 * valeur `javascript:…` enregistrée en base deviendrait un vecteur d'injection
 * dans le href du site public.
 */
const socialUrl = z
  .string()
  .max(300)
  .refine((v) => v === "" || /^https?:\/\/[^\s]+$/i.test(v), "Le lien doit commencer par http(s)://");

export const settingsSchema = z.object({
  shopName: z.string().trim().min(2).max(120).optional(),
  tagline: z.string().max(200).optional(),
  // Le logo est une data URL compressée côté client (~54 000 caractères) :
  // la limite précédente de 500 caractères faisait échouer tout upload en 400.
  logoUrl: singleImageSchema.optional(),
  email: z.string().email().optional(),
  phone: z.string().max(60).optional(),
  whatsapp: z.string().max(40).optional(),
  address: z.string().max(200).optional(),
  city: z.string().max(120).optional(),
  openingHours: z.string().max(300).optional(),
  instagram: socialUrl.optional(),
  facebook: socialUrl.optional(),
  tiktok: socialUrl.optional(),
  deliveryFee: z.number().nonnegative().finite().optional(),
  freeDeliveryThreshold: z.number().nonnegative().finite().optional(),
  deliveryInfo: z.string().max(1000).optional(),
  paymentMethods: z
    .object({
      wave: z.boolean(),
      orange_money: z.boolean(),
      cash_on_delivery: z.boolean(),
    })
    .refine((methods) => Object.values(methods).some(Boolean), "Au moins un moyen de paiement doit rester actif")
    .optional(),
});

// Le refresh token est normalement porté par un cookie httpOnly : le corps
// peut donc être vide. Le champ reste accepté pour compatibilité.
export const refreshSchema = z.object({
  refreshToken: z.string().min(10).optional(),
});
