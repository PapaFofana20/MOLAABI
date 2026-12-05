import { z } from "zod";

/**
 * Middleware de validation du corps de requête avec un schéma Zod.
 * Sanitise et rejette les entrées non conformes avant qu'elles n'atteignent les contrôleurs.
 */
export function validate(schema) {
  return (req, res, next) => {
    try {
      req.body = schema.parse(req.body);
      next();
    } catch (err) {
      return res.status(400).json({ error: "Données invalides", details: err.errors });
    }
  };
}

/** Schéma de création/mise à jour d'un produit. */
export const productSchema = z.object({
  name: z.string().min(2, "Le nom doit contenir au moins 2 caractères"),
  slug: z.string().min(2, "Le slug doit contenir au moins 2 caractères"),
  shortDescription: z.string().min(5),
  description: z.string().min(20),
  price: z.number().positive(),
  salePrice: z.number().nonnegative().optional().nullable(),
  categoryId: z.string().min(1),
  stock: z.number().int().nonnegative(),
  sku: z.string().min(3),
  images: z.array(z.string().url()).min(1, "Au moins une image requise"),
  status: z.enum(["draft", "published", "archived"]),
  isNew: z.boolean().optional(),
  isBestSeller: z.boolean().optional(),
  volume: z.string().optional().nullable(),
  notes: z.array(z.string()).optional(),
});

/** Schéma de création de commande. */
export const orderSchema = z.object({
  customer: z.object({
    firstName: z.string().min(2),
    lastName: z.string().min(2),
    phone: z.string().min(9),
    email: z.string().email().optional().nullable(),
  }),
  delivery: z.object({
    region: z.string().min(1),
    city: z.string().min(2),
    address: z.string().min(5),
    instructions: z.string().optional().nullable(),
  }),
  paymentMethod: z.enum(["wave", "orange_money", "cash_on_delivery"]),
  items: z
    .array(
      z.object({
        productId: z.string(),
        name: z.string(),
        quantity: z.number().positive(),
        unitPrice: z.number().nonnegative(),
        image: z.string().optional().nullable(),
      })
    )
    .optional(),
});

/** Schéma de création d'une catégorie. */
export const categorySchema = z.object({
  name: z.string().min(2, "Le nom doit contenir au moins 2 caractères"),
  slug: z.string().min(2, "Le slug doit contenir au moins 2 caractères"),
  tagline: z.string().optional().nullable(),
  description: z.string().optional().nullable(),
  image: z.string().optional().nullable(),
});

/** Schéma de mise à jour des paramètres. */
export const settingsSchema = z.object({
  shopName: z.string().min(2).optional(),
  email: z.string().email().optional(),
  phone: z.string().min(9).optional(),
  deliveryFee: z.number().nonnegative().optional(),
  freeDeliveryThreshold: z.number().nonnegative().optional(),
  paymentMethods: z.record(z.boolean()).optional(),
});
