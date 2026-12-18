import { randomUUID } from "node:crypto";
import { Router } from "express";
import { dbFail } from "../data/dbError.js";
import { supabase } from "../data/store.js";
import { mapProduct, toProductRow } from "../mappers/index.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { isUuid, isValidProductId } from "../middleware/validateParams.js";
import { validate, productSchema } from "../middleware/validateMiddleware.js";
import { paginationFrom } from "../utils/pagination.js";
import { slugify } from "../utils/slugify.js";

/** Routes publiques : lecture des seuls produits publiés. */
export const publicProductsRoutes = Router();

publicProductsRoutes.get(
  "/",
  asyncHandler(async (req, res) => {
    const { limit, offset } = paginationFrom(req.query);
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .eq("status", "published")
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1);
    if (error) {
      console.error("[Products] Query failed:", error.code, error.message);
      return res.status(500).json({ error: "Impossible de charger les produits." });
    }
    res.json((data || []).map(mapProduct));
  }),
);

publicProductsRoutes.get(
  "/:id",
  asyncHandler(async (req, res) => {
    const id = req.params.id;
    if (!isValidProductId(id)) return res.status(400).json({ error: "Identifiant invalide" });
    let query = supabase.from("products").select("*").eq("status", "published");
    query = isUuid(id) ? query.eq("id", id) : query.eq("slug", id);
    const { data, error } = await query.limit(1).maybeSingle();
    if (error || !data) return res.status(404).json({ error: "Produit introuvable" });
    res.json(mapProduct(data));
  }),
);

/** Liste administrative : tous les statuts, protégée dans app.js. */
export const adminProductsListRoutes = Router();

adminProductsListRoutes.get(
  "/",
  asyncHandler(async (req, res) => {
    const { limit, offset } = paginationFrom(req.query);
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1);
    if (error) {
      console.error("[Products] Query failed:", error.code, error.message);
      return res.status(500).json({ error: "Impossible de charger les produits." });
    }
    res.json((data || []).map(mapProduct));
  }),
);

/**
 * Détail administratif d'un produit (tous statuts).
 * Nécessaire à la prévisualisation d'un brouillon dans un nouvel onglet :
 * la route publique ne renvoie que les produits publiés.
 */
adminProductsListRoutes.get(
  "/:id",
  asyncHandler(async (req, res) => {
    const id = req.params.id;
    if (!isValidProductId(id)) return res.status(400).json({ error: "Identifiant invalide" });
    const column = isUuid(id) ? "id" : "slug";
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .eq(column, id)
      .limit(1)
      .maybeSingle();
    if (error || !data) return res.status(404).json({ error: "Produit introuvable" });
    res.json(mapProduct(data));
  }),
);

/** Routes d'administration : protégées par authenticateToken + requireRole dans app.js. */
export const adminProductsRoutes = Router();

adminProductsRoutes.post(
  "/",
  validate(productSchema),
  asyncHandler(async (req, res) => {
    // Slug : fourni par le client, sinon dérivé du nom, toujours normalisé.
    // Un slug libre (accents, espaces, « _ ») serait introuvable par la route
    // publique GET /api/products/:id, qui n'accepte que [a-z0-9-]. La contrainte
    // UNIQUE de la table reste le filet de sécurité (409 explicite ci-dessous).
    let slug = slugify(req.body.slug || req.body.name) || `produit-${randomUUID().slice(0, 8)}`;
    const { data: existing } = await supabase.from("products").select("id").eq("slug", slug).maybeSingle();
    // 113 + « - » + 6 = 120 : le slug suffixé reste sous la borne lue par la route publique.
    if (existing) slug = `${slug.slice(0, 113)}-${randomUUID().slice(0, 6)}`;

    const row = {
      ...toProductRow({ ...req.body, slug }),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    const { data, error } = await supabase.from("products").insert(row).select().single();
    if (error) return dbFail(res, error, "Impossible de créer le produit.", {
      conflictMessage: "Un produit avec ce slug ou ce SKU existe déjà.",
      invalidMessage: "La catégorie sélectionnée n'existe pas.",
    });
    res.status(201).json(mapProduct(data));
  }),
);

adminProductsRoutes.put(
  "/:id",
  validate(productSchema.partial()),
  asyncHandler(async (req, res) => {
    const id = req.params.id;
    if (!isValidProductId(id)) return res.status(400).json({ error: "Identifiant invalide" });
    const column = isUuid(id) ? "id" : "slug";
    const patch = { ...toProductRow(req.body, true), updated_at: new Date().toISOString() };
    // Même normalisation qu'à la création : un slug modifié doit rester
    // adressable par la route publique.
    if (patch.slug !== undefined) {
      patch.slug = slugify(patch.slug);
      if (!patch.slug) return res.status(400).json({ error: "Slug invalide" });
    }
    const { data, error } = await supabase
      .from("products")
      .update(patch)
      .eq(column, id)
      .select()
      .maybeSingle();
    if (error) {
      // Une violation d'unicité (slug ou SKU déjà pris) n'est PAS un 404 :
      // l'ancien `error || !data → 404` masquait la cause réelle.
      if (error.code === "PGRST116") return res.status(404).json({ error: "Produit introuvable" });
      return dbFail(res, error, "Impossible de mettre à jour le produit.", {
        conflictMessage: "Un produit avec ce slug ou ce SKU existe déjà.",
        invalidMessage: "La catégorie sélectionnée n'existe pas.",
      });
    }
    if (!data) return res.status(404).json({ error: "Produit introuvable" });
    res.json(mapProduct(data));
  }),
);

adminProductsRoutes.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    const id = req.params.id;
    if (!isValidProductId(id)) return res.status(400).json({ error: "Identifiant invalide" });
    const column = isUuid(id) ? "id" : "slug";
    const { data: deleted, error } = await supabase
      .from("products")
      .delete()
      .eq(column, id)
      .select("id");
    if (error) return dbFail(res, error, "Impossible de supprimer le produit.");
    // Un DELETE silencieux renvoyait 204 même quand rien n'avait été supprimé.
    if (!deleted?.length) return res.status(404).json({ error: "Produit introuvable" });
    res.status(204).end();
  }),
);
