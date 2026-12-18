import { createHash, randomBytes } from "node:crypto";
import { Router } from "express";
import rateLimit from "express-rate-limit";
import { hasColumn, hasTable } from "../data/schemaCaps.js";
import { zoneFee } from "../data/deliveryZones.js";
import { supabase } from "../data/store.js";
import { mapOrder, toOrderItemRow, toOrderRow } from "../mappers/index.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { authenticateToken, requireAdminRole } from "../middleware/authMiddleware.js";
import { isValidOrderId, isUuid } from "../middleware/validateParams.js";
import { validate, orderSchema, orderStatusSchema } from "../middleware/validateMiddleware.js";
import { notifyNewOrder } from "../services/orderNotifications.js";
import { paginationFrom } from "../utils/pagination.js";

const router = Router();

const orderLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Trop de commandes. Réessayez plus tard." },
});

const IDEMPOTENCY_TTL_MS = 24 * 60 * 60 * 1000;
// Bail court de la réservation : si le processus meurt en cours de création,
// la clé redevient disponible au bout de 2 minutes au lieu de rester bloquée 24 h.
const IDEMPOTENCY_LEASE_MS = 2 * 60 * 1000;

/** Clé d'idempotence fournie par le client (en-tête ou corps), normalisée. */
function idempotencyKeyFrom(req) {
  const raw = req.get("Idempotency-Key");
  if (typeof raw !== "string") return null;
  const key = raw.trim();
  // Bornes larges mais strictes : évite d'écrire des clés arbitrairement longues.
  return key.length >= 8 && key.length <= 200 ? key : null;
}

/** Sérialisation stable (clés triées) : deux corps équivalents ont le même hash. */
function stableStringify(value) {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(",")}]`;
  if (value && typeof value === "object") {
    return `{${Object.keys(value)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${stableStringify(value[key])}`)
      .join(",")}}`;
  }
  return JSON.stringify(value);
}

/** Empreinte du corps : une clé d'idempotence ne rejoue que la même requête. */
function requestFingerprint(body) {
  return createHash("sha256").update(stableStringify(body)).digest("hex");
}

/**
 * Rejoue la réponse d'une requête identique déjà traitée.
 * Retourne { replayed } si une réponse est en cache, { pending } si une autre
 * requête détient la clé, ou null si la clé est libre.
 */
async function lookupIdempotent(key) {
  const { data, error } = await supabase
    .from("idempotency_keys")
    .select("response, expires_at")
    .eq("key", key)
    .eq("scope", "orders")
    .maybeSingle();
  if (error || !data) return null;
  if (new Date(data.expires_at).getTime() <= Date.now()) return null;
  return data.response ? { replayed: data.response } : { pending: true };
}

/**
 * Réserve la clé (contrainte PRIMARY KEY). Le premier appelant obtient la
 * réservation ; les suivants voient 23505 et attendent la réponse.
 * Retourne true (réservée), false (déjà détenue), null (fonctionnalité absente).
 */
async function reserveIdempotent(key) {
  const insert = () =>
    supabase.from("idempotency_keys").insert({
      key,
      scope: "orders",
      response: null,
      expires_at: new Date(Date.now() + IDEMPOTENCY_LEASE_MS).toISOString(),
    });

  const { error } = await insert();
  if (!error) return true;
  if (error.code !== "23505") {
    console.error("[Orders] Idempotency reservation failed:", error.message);
    return null; // fonctionnalité indisponible : on continue sans idempotence
  }

  // Clé présente mais peut-être expirée : on la libère et on retente une fois.
  const { error: purgeError } = await supabase
    .from("idempotency_keys")
    .delete()
    .eq("key", key)
    .eq("scope", "orders")
    .lte("expires_at", new Date().toISOString());
  if (purgeError) return false;

  const { error: retryError } = await insert();
  return retryError ? false : true;
}

/** Enregistre la réponse finale sous la clé réservée (best effort). */
async function rememberIdempotent(key, status, body, requestHash) {
  const { error } = await supabase
    .from("idempotency_keys")
    .update({
      response: { status, body, requestHash },
      // La réponse est désormais durable : on repasse au TTL long.
      expires_at: new Date(Date.now() + IDEMPOTENCY_TTL_MS).toISOString(),
    })
    .eq("key", key)
    .eq("scope", "orders");
  if (error) console.error("[Orders] Idempotency persistence failed:", error.message);
}

/** Libère la clé quand la commande a échoué : un nouvel essai doit être possible. */
async function releaseIdempotent(key) {
  const { error } = await supabase
    .from("idempotency_keys")
    .delete()
    .eq("key", key)
    .eq("scope", "orders");
  if (error) console.error("[Orders] Idempotency release failed:", error.message);
}

/** Génère un numéro de commande unique et collision-résistant. */
function generateOrderNumber() {
  const ts = Date.now().toString(36).toUpperCase();
  const rand = randomBytes(4).toString("hex").toUpperCase();
  return `MOL-${ts}-${rand}`;
}

const ALLOWED_TRANSITIONS = {
  new: ["pending", "confirmed", "cancelled"],
  pending: ["confirmed", "cancelled"],
  confirmed: ["preparing", "cancelled"],
  preparing: ["shipping", "cancelled"],
  shipping: ["delivered"],
  delivered: [],
  cancelled: ["new"],
};

const effectivePrice = (product) => {
  const price = Number(product.price) || 0;
  const rawSale = product.sale_price == null ? null : Number(product.sale_price);
  // Un prix promotionnel à 0 est un produit gratuit valide.
  return rawSale !== null && Number.isFinite(rawSale) && rawSale >= 0 && rawSale < price ? rawSale : price;
};

/** Création publique d'une commande. Les prix sont toujours recalculés côté serveur. */
router.post("/", orderLimiter, validate(orderSchema), asyncHandler(async (req, res) => {
  const { customer, delivery, paymentMethod, items, website } = req.body;
  // Champ piège invisible pour l'utilisateur (rempli uniquement par les robots).
  // Réponse volontairement identique à une erreur de validation pour ne pas
  // guider l'automate.
  if (website) return res.status(400).json({ error: "Données invalides" });
  const ids = [...new Set(items.map((it) => it.productId))];

  // Idempotence : un double-clic ou un retry réseau renvoie la commande déjà
  // créée au lieu d'en créer une seconde et de décrémenter le stock deux fois.
  const idempotencyKey = idempotencyKeyFrom(req);
  // Empreinte calculée sur le corps validé (clés inconnues déjà retirées).
  const fingerprint = idempotencyKey ? requestFingerprint(req.body) : null;
  let idempotencyEnabled = false;
  if (idempotencyKey && (await hasTable("idempotency_keys"))) {
    const found = await lookupIdempotent(idempotencyKey);
    if (found?.replayed && typeof found.replayed.status === "number") {
      // Une clé ne doit jamais servir à récupérer la commande d'un autre
      // contenu : sans cette comparaison, un rejeu avec un panier différent
      // renvoyait la réponse mise en cache.
      if (found.replayed.requestHash !== fingerprint) {
        return res.status(409).json({
          error: "Clé d'idempotence déjà utilisée pour une autre requête.",
        });
      }
      res.setHeader("Idempotent-Replayed", "true");
      return res.status(found.replayed.status).json(found.replayed.body);
    }
    if (found?.pending) {
      return res.status(409).json({
        error: "Cette commande est en cours de traitement. Patientez avant de réessayer.",
      });
    }
    const reserved = await reserveIdempotent(idempotencyKey);
    // `false` : une requête concurrente détient la clé. Sans ce refus explicite,
    // les deux requêtes poursuivaient la création et produisaient un doublon
    // (fenêtre entre le SELECT ci-dessus et l'INSERT de réservation).
    if (reserved === false) {
      return res.status(409).json({
        error: "Cette commande est en cours de traitement. Patientez avant de réessayer.",
      });
    }
    idempotencyEnabled = reserved === true;
  }

  // Toute issue non-2xx libère la clé : un nouvel essai doit rester possible.
  const fail = async (status, body) => {
    if (idempotencyEnabled) await releaseIdempotent(idempotencyKey);
    return res.status(status).json(body);
  };

  const { data: products, error: productsError } = await supabase
    .from("products")
    .select("*")
    .in("id", ids);
  if (productsError) return fail(500, { error: "Impossible de valider les articles." });

  const byId = new Map((products || []).map((p) => [p.id, p]));
  const orderItems = [];
  let subtotal = 0;

  for (const item of items) {
    const product = byId.get(item.productId);
    if (!product || product.status !== "published") {
      return fail(400, { error: `Article indisponible : ${item.productId}` });
    }
    if (Number(product.stock) < item.quantity) {
      return fail(409, { error: `Stock insuffisant pour ${product.name}` });
    }
    const unitPrice = effectivePrice(product);
    subtotal += unitPrice * item.quantity;
    orderItems.push({
      product_id: product.id,
      category_id: product.category_id || null,
      name: product.name,
      quantity: item.quantity,
      unit_price: unitPrice,
      image: Array.isArray(product.images) ? product.images[0] || null : null,
    });
  }

  const { data: settings } = await supabase.from("settings").select("*").eq("id", 1).maybeSingle();
  let methods = settings?.payment_methods;
  if (typeof methods === "string") {
    try { methods = JSON.parse(methods); } catch { methods = null; }
  }
  if (methods && typeof methods === "object" && methods[paymentMethod] === false) {
    return fail(400, { error: "Ce moyen de paiement est actuellement désactivé." });
  }
  const threshold = Number(settings?.free_delivery_threshold) || 0;

  // Frais de livraison recalculés depuis la zone déclarée par le client.
  // Le montant n'est jamais lu depuis la requête : seule la zone compte.
  const declaredFee = zoneFee(delivery.region);
  if (declaredFee === null) {
    return fail(400, { error: "Zone de livraison inconnue." });
  }
  // Livraison offerte uniquement si un seuil est réellement configuré et
  // atteint. Sans ligne `settings`, on facture la zone : une table supprimée
  // ne doit pas rendre toutes les livraisons gratuites.
  const hasThreshold = Boolean(settings) && threshold > 0;
  const shippingFee = hasThreshold && subtotal >= threshold ? 0 : declaredFee;
  const total = subtotal + shippingFee;
  const now = new Date().toISOString();

  const row = toOrderRow({
    orderNumber: generateOrderNumber(),
    customerFirstName: customer.firstName,
    customerLastName: customer.lastName,
    customerPhone: customer.phone,
    customerEmail: customer.email,
    deliveryRegion: delivery.region,
    deliveryCity: delivery.city,
    deliveryAddress: delivery.address,
    deliveryInstructions: delivery.instructions,
    paymentMethod,
    paymentStatus: "pending",
    status: "new",
    subtotal,
    shippingFee,
    total,
    createdAt: now,
    updatedAt: now,
  });

  const { data: order, error: orderError } = await supabase.from("orders").insert(row).select().single();
  if (orderError) return fail(500, { error: "Impossible de créer la commande." });

  const itemRows = orderItems.map((it) => toOrderItemRow(it, order.id));
  if (!(await hasColumn("order_items", "category_id"))) {
    for (const row of itemRows) delete row.category_id;
  }
  const { error: itemsError } = await supabase
    .from("order_items")
    .insert(itemRows);
  if (itemsError) {
    await supabase.from("orders").delete().eq("id", order.id);
    return fail(500, { error: "Impossible d'enregistrer les articles." });
  }

  // Décrément atomique : la fonction SQL lève une exception et annule TOUS les
  // décréments dès qu'un article est en rupture (pas de stock partiel).
  const stockItems = items.map((it) => ({ product_id: it.productId, quantity: it.quantity }));
  const { data: failedItems, error: stockError } = await supabase.rpc("decrement_multiple_product_stock", {
    p_items: stockItems,
    p_updated_at: now,
  });

  // L'ancienne version de la fonction renvoyait les articles en échec sans
  // annuler les décréments : on gère les deux contrats tant que la migration
  // n'a pas été appliquée.
  const partialFailure = !stockError && Array.isArray(failedItems) && failedItems.length > 0;
  if (stockError || partialFailure) {
    console.error("[Orders] Stock decrement failed (rolling back):", stockError?.message || "articles en échec");
    if (partialFailure) {
      // Compense uniquement les décréments déjà appliqués par l'ancienne fonction.
      const failedIds = new Set(failedItems.map((f) => String(f?.product_id)));
      for (const item of items) {
        if (failedIds.has(String(item.productId))) continue;
        await supabase.rpc("restore_product_stock", {
          p_product_id: item.productId,
          p_quantity: item.quantity,
          p_updated_at: now,
        });
      }
    }
    await supabase.from("order_items").delete().eq("order_id", order.id);
    await supabase.from("orders").delete().eq("id", order.id);
    return fail(409, { error: "Stock insuffisant pour un article de la commande." });
  }

  const responseBody = mapOrder(order, orderItems);
  if (idempotencyEnabled) await rememberIdempotent(idempotencyKey, 201, responseBody, fingerprint);

  // Notification WhatsApp du gérant. Volontairement non bloquante et sans
  // influence sur le résultat : une panne du fournisseur ne doit jamais
  // empêcher un client de commander, ni retarder sa réponse.
  void notifyNewOrder(responseBody);

  return res.status(201).json(responseBody);
}));

/** Liste des commandes (administration). */
router.get(
  "/",
  authenticateToken,
  requireAdminRole,
  asyncHandler(async (req, res) => {
    const { limit, offset } = paginationFrom(req.query);
    const { data, error } = await supabase
      .from("orders")
      .select("*, order_items(*)")
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1);
    if (error) {
      console.error("[Orders] List failed:", error.code, error.message);
      return res.status(500).json({ error: "Impossible de charger les commandes." });
    }
    res.json(
      (data || []).map((row) => mapOrder(row, row.order_items || [])),
    );
  }),
);

/** Détail d'une commande (administration). */
router.get(
  "/:id",
  authenticateToken,
  requireAdminRole,
  asyncHandler(async (req, res) => {
    if (!isValidOrderId(req.params.id)) return res.status(400).json({ error: "Identifiant invalide" });
    const column = isUuid(req.params.id) ? "id" : "order_number";
    const { data, error } = await supabase
      .from("orders")
      .select("*, order_items(*)")
      .eq(column, req.params.id)
      .limit(1)
      .maybeSingle();
    if (error || !data) return res.status(404).json({ error: "Commande introuvable" });
    res.json(mapOrder(data, data.order_items || []));
  }),
);

/** Mise à jour du statut (administration) — champs strictement limités. */
router.patch(
  "/:id/status",
  authenticateToken,
  requireAdminRole,
  validate(orderStatusSchema),
  asyncHandler(async (req, res) => {
    if (!isValidOrderId(req.params.id)) return res.status(400).json({ error: "Identifiant invalide" });
    const column = isUuid(req.params.id) ? "id" : "order_number";
    const { data: order, error: fetchError } = await supabase
      .from("orders")
      .select("*")
      .eq(column, req.params.id)
      .limit(1)
      .maybeSingle();
    if (fetchError || !order) return res.status(404).json({ error: "Commande introuvable" });

    const patch = { updated_at: new Date().toISOString() };
    let stockDelta = 0; // >0 : restaurer, <0 : consommer
    let orderItems = [];

    if (req.body.status !== undefined && req.body.status !== order.status) {
      if (!ALLOWED_TRANSITIONS[order.status]?.includes(req.body.status)) {
        return res.status(400).json({ error: "Transition de statut non autorisée" });
      }
      patch.status = req.body.status;
      // Historique persistant (M-02) : chaque transition est tracée.
      // Si la colonne n'existe pas encore, on continue sans historique.
      if (await hasColumn("orders", "history")) {
        const history = Array.isArray(order.history) ? order.history : [];
        patch.history = [...history, { status: req.body.status, at: patch.updated_at }];
      }

      // Une lecture en échec ne doit jamais être confondue avec « commande sans
      // article » : sans ce garde-fou, une annulation ne restaurait aucun stock.
      const { data: items, error: itemsReadError } = await supabase
        .from("order_items")
        .select("*")
        .eq("order_id", order.id);
      if (itemsReadError) {
        console.error("[Orders] Cannot read items before status change:", itemsReadError.message);
        return res.status(500).json({ error: "Impossible de mettre à jour la commande." });
      }
      orderItems = items || [];

      if (req.body.status === "cancelled" && order.status !== "cancelled") {
        stockDelta = 1;
      } else if (order.status === "cancelled" && req.body.status !== "cancelled") {
        stockDelta = -1;
      }
    }

    if (req.body.paymentStatus !== undefined && req.body.paymentStatus !== order.payment_status) {
      if (
        req.body.paymentStatus === "paid" &&
        order.payment_method !== "cash_on_delivery"
      ) {
        return res.status(403).json({ error: "Le règlement doit être confirmé par le prestataire de paiement" });
      }
      patch.payment_status = req.body.paymentStatus;
    }

    // Verrou optimiste : la mise à jour n'aboutit que si le statut en base est
    // encore celui lu plus haut. Deux annulations concurrentes ne peuvent donc
    // pas restaurer le stock deux fois ; la seconde ne modifie aucune ligne.
    let query = supabase.from("orders").update(patch).eq("id", order.id);
    if (patch.status !== undefined) query = query.eq("status", order.status);
    const { data: updatedRows, error: updateError } = await query.select();

    if (updateError) return res.status(500).json({ error: "Impossible de mettre à jour la commande." });
    if (!updatedRows || updatedRows.length === 0) {
      return res.status(409).json({ error: "La commande a été modifiée entre-temps. Rechargez puis réessayez." });
    }
    const updated = updatedRows[0];

    // Mouvement de stock après la réservation atomique du changement de statut.
    if (stockDelta !== 0) {
      const moved = [];
      for (const item of orderItems) {
        const rpc = stockDelta > 0 ? "restore_product_stock" : "decrement_product_stock";
        const { data: ok, error: stockError } = await supabase.rpc(rpc, {
          p_product_id: item.product_id,
          p_quantity: item.quantity,
          p_updated_at: patch.updated_at,
        });
        if (stockError || (stockDelta < 0 && ok === false)) {
          // Rollback du mouvement partiel puis du statut : on revient à l'état initial.
          for (const done of moved) {
            const undo = stockDelta > 0 ? "decrement_product_stock" : "restore_product_stock";
            const { data: undoOk, error: undoError } = await supabase.rpc(undo, {
              p_product_id: done.product_id,
              p_quantity: done.quantity,
              p_updated_at: patch.updated_at,
            });
            // decrement_product_stock renvoie false SANS erreur si le stock est
            // insuffisant : sans ce test, un rollback raté passait inaperçu.
            if (undoError || undoOk === false) {
              console.error(
                "[Orders] Stock rollback failed:",
                done.product_id,
                undoError?.message ?? "stock insuffisant",
              );
            }
          }
          // Rollback du mouvement partiel puis du statut (et de l'historique).
          await supabase
            .from("orders")
            .update({
              status: order.status,
              // Le PATCH pouvait aussi changer le paiement : sans cette ligne,
              // un échec de stock laissait le statut de paiement modifié.
              payment_status: order.payment_status,
              ...(patch.history !== undefined ? { history: order.history ?? [] } : {}),
              updated_at: new Date().toISOString(),
            })
            .eq("id", order.id);
          console.error("[Orders] Stock move failed, status rolled back:", stockError?.message || "stock insuffisant");
          return stockDelta > 0
            ? res.status(500).json({ error: "Erreur lors de la restauration du stock." })
            : res.status(409).json({ error: "Impossible de réactiver la commande (stock insuffisant)" });
        }
        moved.push(item);
      }
    }

    const { data: freshItems } = await supabase.from("order_items").select("*").eq("order_id", order.id);
    res.json(mapOrder(updated, freshItems || []));
  }),
);

/**
 * Suppression définitive d'une commande (administration).
 *
 * Le stock est restitué sauf si la commande était déjà annulée (l'annulation
 * l'a déjà fait) ou livrée (la vente est acquise : supprimer la trace ne doit
 * pas réapprovisionner). Si la suppression échoue, les restitutions sont
 * compensées pour ne jamais gonfler le stock.
 */
router.delete(
  "/:id",
  authenticateToken,
  requireAdminRole,
  asyncHandler(async (req, res) => {
    if (!isValidOrderId(req.params.id)) return res.status(400).json({ error: "Identifiant invalide" });
    const column = isUuid(req.params.id) ? "id" : "order_number";
    const { data: order, error: fetchError } = await supabase
      .from("orders")
      .select("*")
      .eq(column, req.params.id)
      .limit(1)
      .maybeSingle();
    if (fetchError || !order) return res.status(404).json({ error: "Commande introuvable" });

    const { data: items, error: itemsError } = await supabase
      .from("order_items")
      .select("*")
      .eq("order_id", order.id);
    if (itemsError) {
      console.error("[Orders] Cannot read items before delete:", itemsError.message);
      return res.status(500).json({ error: "Impossible de lire les articles de la commande." });
    }

    const now = new Date().toISOString();
    const restoreStock = order.status !== "cancelled" && order.status !== "delivered";
    const restored = [];

    /** Annule les restitutions déjà faites (échec en cours de route). */
    const compensateStock = async () => {
      for (const done of restored) {
        const { data: undoOk, error: undoError } = await supabase.rpc("decrement_product_stock", {
          p_product_id: done.product_id,
          p_quantity: done.quantity,
          p_updated_at: now,
        });
        // false sans erreur = stock insuffisant : la compensation n'a pas eu lieu.
        if (undoError || undoOk === false) {
          console.error(
            "[Orders] Stock rollback failed:",
            done.product_id,
            undoError?.message ?? "stock insuffisant",
          );
        }
      }
    };

    // Restitution d'abord : elle est réversible tant que la commande existe.
    if (restoreStock) {
      for (const item of items || []) {
        const { error: stockError } = await supabase.rpc("restore_product_stock", {
          p_product_id: item.product_id,
          p_quantity: item.quantity,
          p_updated_at: now,
        });
        if (stockError) {
          await compensateStock();
          console.error("[Orders] Cannot restore stock before delete:", stockError.message);
          return res.status(500).json({ error: "Erreur lors de la restitution du stock." });
        }
        restored.push(item);
      }
    }

    // La commande d'abord : avec une FK en cascade les articles suivent. Sans
    // cascade (schéma initial non versionné), la FK bloque (23503) : on
    // supprime alors les articles puis on réessaie.
    const deleteOrder = () => supabase.from("orders").delete().eq("id", order.id).select("id");
    let { data: deleted, error: deleteError } = await deleteOrder();
    if (deleteError && deleteError.code === "23503") {
      await supabase.from("order_items").delete().eq("order_id", order.id);
      ({ data: deleted, error: deleteError } = await deleteOrder());
    }
    if (deleteError) {
      await compensateStock();
      console.error("[Orders] Delete failed:", deleteError.message);
      return res.status(500).json({ error: "Impossible de supprimer la commande." });
    }
    if (!deleted || deleted.length === 0) {
      await compensateStock();
      return res.status(404).json({ error: "Commande introuvable" });
    }
    // Nettoyage des articles restés orphelins si la base n'a ni FK ni cascade.
    await supabase.from("order_items").delete().eq("order_id", order.id);

    return res.status(204).end();
  }),
);

export default router;
