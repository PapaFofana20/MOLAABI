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

/** Accepte les URLs HTTP(S) et les data URLs (base64) pour les uploads locaux. */
const imageUrlSchema = z.string().refine(
  (v) => /^https?:\/\//.test(v) || /^data:image\/[a-z]+;base64,/.test(v),
  "L'image doit être une URL (http/https) ou une data URL base64",
);

export const productSchema = z.object({
  name: z.string().trim().min(2, "Le nom doit contenir au moins 2 caractères").max(160),
  // Optionnel : généré côté serveur depuis le nom s'il est absent (voir products.routes.js).
  slug: z.string().trim().min(2).max(160).optional(),
  shortDescription: z.string().trim().min(5).max(400),
  description: z.string().trim().min(20).max(20000),
  price: z.number().positive().finite(),
  salePrice: z.number().nonnegative().finite().nullable().optional(),
  categoryId: z.string().min(1),
  stock: z.number().int().nonnegative(),
  sku: z.string().min(3).max(80),
  images: z.array(imageUrlSchema).min(1, "Au moins une image requise").max(12),
  status: z.enum(["draft", "published", "archived"]),
  isNew: z.boolean().optional(),
  isBestSeller: z.boolean().optional(),
  volume: z.string().max(40).nullable().optional(),
  notes: z.array(z.string().max(160)).max(20).optional(),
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
        productId: z.string().min(1).max(80),
        quantity: z.number().int().positive().max(99),
      }),
    )
    .min(1, "Au moins un article est requis")
    .max(50),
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
  image: z.string().max(500).nullable().optional(),
});

export const adminUserSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(160),
  password: z.string().min(10, "Le mot de passe doit contenir au moins 10 caractères").max(128),
  name: z.string().trim().min(2).max(100),
  role: z.enum(["admin", "adg", "manager"]).default("admin"),
});

export const settingsSchema = z.object({
  shopName: z.string().trim().min(2).max(120).optional(),
  tagline: z.string().max(200).optional(),
  logoUrl: z.string().max(500).optional(),
  email: z.string().email().optional(),
  phone: z.string().max(60).optional(),
  whatsapp: z.string().max(40).optional(),
  address: z.string().max(200).optional(),
  city: z.string().max(120).optional(),
  openingHours: z.string().max(300).optional(),
  instagram: z.string().max(300).optional(),
  facebook: z.string().max(300).optional(),
  tiktok: z.string().max(300).optional(),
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

export const refreshSchema = z.object({
  refreshToken: z.string().min(10),
});
