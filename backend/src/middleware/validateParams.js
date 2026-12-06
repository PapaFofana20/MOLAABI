const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SLUG = /^[a-z0-9][a-z0-9-]{1,119}$/i;
const ORDER_NUMBER = /^MOL-[A-Za-z0-9-]{4,60}$/;

/** Valide un identifiant avant de l'injecter dans un filtre PostgREST. */
export function isValidProductId(value) {
  return UUID.test(value) || SLUG.test(value);
}

export function isValidOrderId(value) {
  return UUID.test(value) || ORDER_NUMBER.test(value);
}

export function isUuid(value) {
  return UUID.test(value);
}
