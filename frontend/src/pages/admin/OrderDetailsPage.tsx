import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { OrderStatusBadge, PaymentMethodLabel, PaymentStatusBadge } from "@/components/admin-orders/OrderBadges";
import { OrderTimeline } from "@/components/admin-orders/OrderTimeline";
import { AdminCard } from "@/components/ui/AdminCard";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { Select } from "@/components/ui/Select";
import { Icon } from "@/components/ui/Icon";
import { PageHeader } from "@/components/ui/PageHeader";
import { Skeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/Toast";
import { useOrders } from "@/hooks/useOrders";
import { orderService } from "@/services/orderService";
import type { OrderStatus, PaymentStatus } from "@/types/order";
import { ORDER_STATUS_FLOW, ORDER_STATUS_LABELS, PAYMENT_STATUS_LABELS, ROUTES } from "@/utils/constants";
import { formatCurrency } from "@/utils/formatCurrency";
import { formatDateTime } from "@/utils/formatDate";

export default function OrderDetailsPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { getById, updateStatus, updatePaymentStatus, remove, loading, error: loadError } = useOrders();
  const order = getById(id);
  const [status, setStatus] = useState<OrderStatus | null>(null);
  const [busy, setBusy] = useState(false);
  const [paymentBusy, setPaymentBusy] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  if (!order) {
    // Accès direct par URL : la liste est encore en cours de chargement.
    // Afficher « introuvable » immédiatement serait mensonger.
    if (loading) {
      return (
        <div className="space-y-5" role="status" aria-label="Chargement de la commande">
          <Skeleton className="h-10 w-64 rounded-2xl" />
          <Skeleton className="h-64 w-full rounded-[1.75rem]" />
        </div>
      );
    }
    return (
      <EmptyState tone="admin" icon="receipt_long" title="Commande introuvable" description={loadError ?? "Cette commande n'existe pas."} action={<Button shape="pill" to={ROUTES.admin.orders}>Retour aux commandes</Button>} />
    );
  }

  const selected = status ?? order.status;
  const allowed = orderService.allowedTransitions(order.status);
  const statusOptions = [order.status, ...allowed.filter((s) => s !== order.status)];
  const nextStep = ORDER_STATUS_FLOW[ORDER_STATUS_FLOW.indexOf(order.status) + 1];

  const showError = (error: unknown, title: string) =>
    toast({ title, description: error instanceof Error ? error.message : "Opération impossible", icon: "error" });

  /** Applique une transition légale ; rembourse aussi lors d'une annulation confirmée. */
  const apply = async (next: OrderStatus, refund = false): Promise<boolean> => {
    if (busy) return false;
    setBusy(true);
    let statusApplied = false;
    try {
      await updateStatus(order.id, next);
      statusApplied = true;
      // Rembourser uniquement ce qui a été encaissé : marquer « remboursé »
      // un paiement encore en attente faussait les totaux.
      if (refund && order.paymentStatus === "paid") await updatePaymentStatus(order.id, "refunded");
      setStatus(null);
      toast({ title: "Statut mis à jour", description: `${order.number} → ${ORDER_STATUS_LABELS[next]}` });
      return true;
    } catch (error) {
      // Les deux appels ne sont pas atomiques : si l'annulation a réussi mais
      // que le remboursement échoue, annoncer « mise à jour impossible » était
      // trompeur — le statut avait bien changé.
      if (statusApplied) {
        toast({
          title: "Statut modifié, remboursement non enregistré",
          description: error instanceof Error ? error.message : "Le paiement doit être marqué remboursé manuellement.",
          icon: "error",
        });
      } else {
        showError(error, "Mise à jour impossible");
      }
      return false;
    } finally {
      setBusy(false);
    }
  };

  const changePayment = async (next: PaymentStatus) => {
    if (paymentBusy || next === order.paymentStatus) return;
    setPaymentBusy(true);
    try {
      await updatePaymentStatus(order.id, next);
      toast({ title: "Paiement mis à jour" });
    } catch (error) {
      showError(error, "Mise à jour du paiement impossible");
    } finally {
      setPaymentBusy(false);
    }
  };

  const deleteOrder = async () => {
    if (deleting) return;
    setDeleting(true);
    try {
      await remove(order.id);
      toast({ title: "Commande supprimée", description: order.number });
      navigate(ROUTES.admin.orders, { replace: true });
    } catch (error) {
      showError(error, "Suppression impossible");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <Link to={ROUTES.admin.orders} className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-brown/70 hover:text-gold-deep">
        <Icon name="arrow_back" className="text-[18px]" /> Commandes
      </Link>
      <PageHeader
        title={order.number}
        description={`Passée le ${formatDateTime(order.createdAt)}`}
        actions={
          <>
            <OrderStatusBadge status={order.status} />
            <PaymentStatusBadge status={order.paymentStatus} />
            <Button variant="secondary" shape="pill" icon="delete" onClick={() => setConfirmDelete(true)}>
              Supprimer
            </Button>
          </>
        }
      />

      <div className="grid gap-5 xl:grid-cols-[1fr_380px]">
        <div className="space-y-5">
          <AdminCard title="Produits commandés" icon="shopping_bag">
            <ul className="divide-y divide-gold/20">
              {order.items.map((it, index) => (
                <li key={`${it.productId}-${index}`} className="flex items-center gap-4 py-3.5 first:pt-0">
                  {it.image && <img src={it.image} alt="" className="size-16 shrink-0 rounded-2xl bg-champagne object-cover" />}
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-bold">{it.name}</p>
                    <p className="text-xs text-brown/60">{it.quantity} × {formatCurrency(it.unitPrice)}</p>
                  </div>
                  <p className="text-sm font-extrabold tabular-nums">{formatCurrency(it.quantity * it.unitPrice)}</p>
                </li>
              ))}
            </ul>
            <dl className="mt-3 space-y-2 border-t border-gold/25 pt-4 text-sm">
              <div className="flex justify-between"><dt className="text-brown/65">Sous-total</dt><dd className="font-semibold tabular-nums">{formatCurrency(order.subtotal)}</dd></div>
              <div className="flex justify-between"><dt className="text-brown/65">Livraison</dt><dd className="font-semibold tabular-nums">{order.shippingFee ? formatCurrency(order.shippingFee) : "Offerte"}</dd></div>
              <div className="flex justify-between pt-2 text-lg"><dt className="font-bold">Total</dt><dd className="font-extrabold tabular-nums text-gold-deep">{formatCurrency(order.total)}</dd></div>
            </dl>
          </AdminCard>

          <div className="grid gap-5 md:grid-cols-2">
            <AdminCard title="Client" icon="person">
              <p className="font-bold">{order.customer.firstName} {order.customer.lastName}</p>
              <p className="mt-2 flex items-center gap-2 text-sm text-brown/75"><Icon name="call" className="text-[18px] text-gold-deep" />{order.customer.phone}</p>
              <p className="mt-1.5 flex items-center gap-2 text-sm text-brown/75"><Icon name="mail" className="text-[18px] text-gold-deep" />{order.customer.email ?? "E-mail non renseigné"}</p>
            </AdminCard>
            <AdminCard title="Livraison" icon="local_shipping">
              <p className="text-sm leading-relaxed text-brown/85">{order.delivery.address}<br />{order.delivery.city}, {order.delivery.region}</p>
              {order.delivery.instructions && <p className="mt-3 rounded-2xl bg-champagne/60 p-3 text-xs italic text-brown/75">« {order.delivery.instructions} »</p>}
            </AdminCard>
          </div>
        </div>

        <div className="space-y-5">
          <AdminCard title="Statut de la commande" icon="published_with_changes">
            <Select
              variant="admin"
              label="Changer le statut"
              value={selected}
              onChange={(value) => setStatus(value as OrderStatus)}
              options={statusOptions.map((s) => ({ value: s, label: ORDER_STATUS_LABELS[s] }))}
            />
            <div className="mt-4 flex flex-col gap-2.5">
              <Button shape="pill" loading={busy} disabled={busy || selected === order.status} onClick={() => (selected === "cancelled" ? setConfirmCancel(true) : apply(selected))} icon="save">
                Mettre à jour le statut
              </Button>
              {nextStep && allowed.includes(nextStep) && order.status !== "cancelled" && selected === order.status && (
                <Button variant="soft" shape="pill" loading={busy} disabled={busy} onClick={() => apply(nextStep)} iconRight="arrow_forward">
                  Passer à « {ORDER_STATUS_LABELS[nextStep]} »
                </Button>
              )}
            </div>
          </AdminCard>

          <AdminCard title="Paiement" icon="payments">
            <p className="text-sm"><PaymentMethodLabel method={order.paymentMethod} /></p>
            <div className="mt-4">
              <Select
                variant="admin"
                label="Statut du paiement"
                value={order.paymentStatus}
                disabled={paymentBusy}
                onChange={(value) => changePayment(value as PaymentStatus)}
                options={(Object.keys(PAYMENT_STATUS_LABELS) as PaymentStatus[]).map((s) => ({
                  value: s,
                  label: PAYMENT_STATUS_LABELS[s],
                  disabled: s === "paid" && order.paymentMethod !== "cash_on_delivery",
                }))}
              />
            </div>
          </AdminCard>

          <AdminCard title="Historique" icon="history">
            <OrderTimeline history={order.history} />
          </AdminCard>
        </div>
      </div>

      <ConfirmDialog
        open={confirmCancel}
        title="Annuler cette commande ?"
        description="Les produits seront remis en stock ; un paiement déjà encaissé sera marqué comme remboursé."
        confirmLabel="Annuler la commande"
        cancelLabel="Retour"
        loading={busy}
        onCancel={() => setConfirmCancel(false)}
        onConfirm={async () => {
          const ok = await apply("cancelled", true);
          if (ok) setConfirmCancel(false);
        }}
      />

      <ConfirmDialog
        open={confirmDelete}
        title="Supprimer cette commande ?"
        description={`La commande ${order.number} sera définitivement supprimée. Le stock de ses articles sera restitué, sauf si elle est annulée ou livrée. Cette action est irréversible.`}
        confirmLabel="Supprimer"
        cancelLabel="Annuler"
        loading={deleting}
        onCancel={() => {
          if (!deleting) setConfirmDelete(false);
        }}
        onConfirm={deleteOrder}
      />
    </>
  );
}
