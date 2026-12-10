import type { OrderStatus } from "@/types/order";

/**
 * Statuts d'une commande encore à traiter par l'équipe.
 *
 * Source unique : la barre latérale ne comptait que « nouvelle » alors que la
 * barre supérieure et les statistiques comptaient « nouvelle + en attente »,
 * d'où deux badges différents pour une même réalité (audit 2026-12-10).
 */
export const PENDING_ORDER_STATUSES: OrderStatus[] = ["new", "pending"];

export const isPendingOrder = (status: OrderStatus): boolean => PENDING_ORDER_STATUSES.includes(status);
