import type { Order } from "@/types/order";
import { Button } from "@/components/ui/Button";
import type { ButtonSize, ButtonVariant } from "@/components/ui/Button";
import { buildOrderWhatsAppUrl } from "@/utils/whatsapp";

interface OrderWhatsAppButtonProps {
  order: Order;
  size?: ButtonSize;
  variant?: ButtonVariant;
}

/**
 * Bouton « Envoyer sur WhatsApp » : ouvre WhatsApp avec le récapitulatif de la
 * commande déjà rédigé, adressé au gérant. Le client n'a plus qu'à envoyer.
 *
 * Le lien disparaît si aucun numéro exploitable n'est configuré : pas de
 * bouton cassé. C'est un `<a target="_blank">` (via `Button href`) pour que le
 * navigateur gère l'ouverture de l'application, avec repli web sur desktop.
 */
export function OrderWhatsAppButton({ order, size = "lg", variant }: OrderWhatsAppButtonProps) {
  const url = buildOrderWhatsAppUrl(order);
  if (!url) return null;

  return (
    <Button href={url} icon="chat" size={size} variant={variant}>
      Envoyer sur WhatsApp
    </Button>
  );
}
