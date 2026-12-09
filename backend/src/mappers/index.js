/**
 * Couche de normalisation entre la base (snake_case) et le contrat JSON
 * consommé par le frontend (camelCase). Toute réponse API passe par ici.
 */

const has = (obj, key) => Object.prototype.hasOwnProperty.call(obj ?? {}, key);
const asNumber = (value, fallback = 0) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
};
const asString = (value, fallback = "") => (typeof value === "string" ? value : fallback);
const asBool = (value, fallback = false) => (typeof value === "boolean" ? value : fallback);
const asArray = (value) => {
  if (Array.isArray(value)) return value;
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
};
const asDate = (value) => (typeof value === "string" && value ? value : new Date().toISOString());

const pick = (source, mapping, partial = false) => {
  const out = {};
  for (const [target, sourceKey] of Object.entries(mapping)) {
    if (partial ? has(source, target) : true) {
      out[sourceKey] = source[target];
    }
  }
  return out;
};

/* ---------------------------------- Produits --------------------------------- */

export function mapProduct(row = {}) {
  const price = asNumber(row.price);
  const salePrice = row.sale_price == null ? null : asNumber(row.sale_price);
  // salePrice >= 0 permet le prix promo à 0 (gratuit). On vérifie juste qu'il est < prix normal.
  const effectiveSalePrice = salePrice !== null && salePrice >= 0 && salePrice < price ? salePrice : null;
  return {
    id: asString(row.id),
    slug: asString(row.slug),
    name: asString(row.name),
    shortDescription: asString(row.short_description ?? row.shortDescription),
    description: asString(row.description),
    price,
    salePrice: effectiveSalePrice,
    categoryId: asString(row.category_id ?? row.categoryId),
    stock: Math.max(0, Math.floor(asNumber(row.stock))),
    sku: asString(row.sku),
    images: asArray(row.images).filter((v) => typeof v === "string"),
    status: ["draft", "published", "archived"].includes(row.status) ? row.status : "draft",
    isNew: asBool(row.is_new ?? row.isNew),
    isBestSeller: asBool(row.is_best_seller ?? row.isBestSeller),
    volume: row.volume == null ? null : asString(row.volume),
    notes: asArray(row.notes).filter((v) => typeof v === "string"),
    createdAt: asDate(row.created_at ?? row.createdAt),
    updatedAt: asDate(row.updated_at ?? row.updatedAt),
  };
}

const PRODUCT_COLUMNS = {
  name: "name",
  slug: "slug",
  shortDescription: "short_description",
  description: "description",
  price: "price",
  salePrice: "sale_price",
  categoryId: "category_id",
  stock: "stock",
  sku: "sku",
  images: "images",
  status: "status",
  isNew: "is_new",
  isBestSeller: "is_best_seller",
  volume: "volume",
  notes: "notes",
};

export function toProductRow(input = {}, partial = false) {
  const row = pick(input, PRODUCT_COLUMNS, partial);
  if (has(row, "sale_price") && row.sale_price === undefined) row.sale_price = null;
  if (has(row, "volume") && row.volume === undefined) row.volume = null;
  return row;
}

/* --------------------------------- Catégories -------------------------------- */

export function mapCategory(row = {}) {
  return {
    id: asString(row.id),
    name: asString(row.name),
    tagline: asString(row.tagline),
    description: asString(row.description),
    image: asString(row.image),
  };
}

export function toCategoryRow(input = {}) {
  return {
    name: input.name,
    slug: input.slug,
    tagline: input.tagline ?? null,
    description: input.description ?? null,
    image: input.image ?? null,
  };
}

/* ---------------------------------- Commandes -------------------------------- */

export function mapOrderItem(row = {}) {
  return {
    productId: asString(row.product_id ?? row.productId),
    categoryId: asString(row.category_id ?? row.categoryId),
    name: asString(row.name),
    image: asString(row.image),
    unitPrice: asNumber(row.unit_price ?? row.unitPrice),
    quantity: asNumber(row.quantity, 1),
  };
}

export function toOrderItemRow(item = {}, orderId) {
  // Accepte les deux conventions : les routes construisent des objets snake_case
  // alors que ce mapper est né camelCase. Sans ce repli, product_id et
  // unit_price étaient silencieusement perdus à l'insertion (audit 2026-12-08).
  return {
    order_id: orderId,
    product_id: item.product_id ?? item.productId,
    category_id: item.category_id ?? item.categoryId ?? null,
    name: item.name,
    quantity: item.quantity,
    unit_price: item.unit_price ?? item.unitPrice,
    image: item.image || null,
  };
}

export function mapOrder(row = {}, items = []) {
  const status = ["new", "pending", "confirmed", "preparing", "shipping", "delivered", "cancelled"].includes(row.status)
    ? row.status
    : "new";
  const history = asArray(row.history);
  return {
    id: asString(row.id),
    number: asString(row.order_number ?? row.number),
    customer: {
      firstName: asString(row.customer_first_name),
      lastName: asString(row.customer_last_name),
      phone: asString(row.customer_phone),
      email: row.customer_email == null ? undefined : asString(row.customer_email),
    },
    delivery: {
      region: asString(row.delivery_region),
      city: asString(row.delivery_city),
      address: asString(row.delivery_address),
      instructions: row.delivery_instructions == null ? undefined : asString(row.delivery_instructions),
    },
    items: Array.isArray(items) ? items.map(mapOrderItem) : [],
    subtotal: asNumber(row.subtotal),
    shippingFee: asNumber(row.shipping_fee ?? row.shippingFee),
    total: asNumber(row.total),
    paymentMethod: ["wave", "orange_money", "cash_on_delivery"].includes(row.payment_method)
      ? row.payment_method
      : "cash_on_delivery",
    paymentStatus: ["paid", "pending", "failed", "refunded"].includes(row.payment_status)
      ? row.payment_status
      : "pending",
    status,
    history: history.length
      ? history.map((h) => ({ status: asString(h.status), at: asDate(h.at) }))
      : [{ status, at: asDate(row.created_at) }],
    createdAt: asDate(row.created_at),
    updatedAt: asDate(row.updated_at ?? row.created_at),
  };
}

export function toOrderRow(input = {}) {
  return {
    order_number: input.orderNumber,
    customer_first_name: input.customerFirstName,
    customer_last_name: input.customerLastName,
    customer_phone: input.customerPhone,
    customer_email: input.customerEmail || null,
    delivery_region: input.deliveryRegion,
    delivery_city: input.deliveryCity,
    delivery_address: input.deliveryAddress,
    delivery_instructions: input.deliveryInstructions || null,
    payment_method: input.paymentMethod,
    payment_status: input.paymentStatus || "pending",
    status: input.status || "new",
    subtotal: input.subtotal,
    shipping_fee: input.shippingFee || 0,
    total: input.total,
    created_at: input.createdAt,
    updated_at: input.updatedAt,
  };
}

/* --------------------------------- Paramètres -------------------------------- */

const PAYMENT_METHODS = ["wave", "orange_money", "cash_on_delivery"];

export function mapSettings(row = {}) {
  const raw = row.payment_methods ?? row.paymentMethods;
  const methods = {};
  if (raw && typeof raw === "object") {
    for (const method of PAYMENT_METHODS) methods[method] = asBool(raw[method], false);
  } else {
    methods.cash_on_delivery = true;
  }
  if (!PAYMENT_METHODS.some((m) => methods[m])) methods.cash_on_delivery = true;
  return {
    shopName: asString(row.shop_name ?? row.shopName, "MOLAABI"),
    tagline: asString(row.tagline, "Parfums & Encens"),
    logoUrl: asString(row.logo_url ?? row.logoUrl, "/images/logo.png"),
    email: asString(row.email, "contact@molaabi.com"),
    phone: asString(row.phone, "(+221) 77 592 38 76"),
    whatsapp: asString(row.whatsapp, "+221775923876"),
    address: asString(row.address, "Showroom - Liberté 6 Extension"),
    city: asString(row.city, "Dakar, Sénégal"),
    openingHours: asString(row.opening_hours ?? row.openingHours),
    instagram: asString(row.instagram),
    facebook: asString(row.facebook),
    tiktok: asString(row.tiktok),
    deliveryFee: asNumber(row.delivery_fee ?? row.deliveryFee, 2500),
    freeDeliveryThreshold: asNumber(row.free_delivery_threshold ?? row.freeDeliveryThreshold, 50000),
    deliveryInfo: asString(row.delivery_info ?? row.deliveryInfo),
    paymentMethods: methods,
  };
}

export function toSettingsRow(input = {}, partial = false) {
  const mapping = {
    shopName: "shop_name",
    tagline: "tagline",
    logoUrl: "logo_url",
    email: "email",
    phone: "phone",
    whatsapp: "whatsapp",
    address: "address",
    city: "city",
    openingHours: "opening_hours",
    instagram: "instagram",
    facebook: "facebook",
    tiktok: "tiktok",
    deliveryFee: "delivery_fee",
    freeDeliveryThreshold: "free_delivery_threshold",
    deliveryInfo: "delivery_info",
    paymentMethods: "payment_methods",
  };
  const row = pick(input, mapping, partial);
  if (has(row, "payment_methods") && (!row.payment_methods || typeof row.payment_methods !== "object")) {
    row.payment_methods = { cash_on_delivery: true };
  }
  return row;
}

/* -------------------------------- Administrateurs ---------------------------- */

export function mapAdmin(row = {}) {
  return {
    id: asString(row.id),
    email: asString(row.email),
    name: asString(row.name),
    role: asString(row.role, "admin"),
    createdAt: asDate(row.created_at),
  };
}
