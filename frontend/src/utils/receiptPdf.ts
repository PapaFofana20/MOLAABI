import { jsPDF } from "jspdf";
import type { Order } from "@/types/order";
import type { ShopSettings } from "@/types/dashboard";
import {
  BRAND_LOGO_URL,
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
} from "@/utils/constants";
import { formatCurrency } from "@/utils/formatCurrency";
import { formatDateTime } from "@/utils/formatDate";

/**
 * Reçu PDF d'une commande, généré côté client avec jsPDF.
 * Toutes les informations proviennent exclusivement de la commande
 * enregistrée et des paramètres boutique réels — rien n'est inventé.
 */

// Palette officielle MOLAABI (les seules couleurs utilisées dans le document)
const GOLD = { r: 220, g: 175, b: 27 }; // #DCAF1B
const GOLD_DEEP = { r: 184, g: 144, b: 18 }; // #B89012
const CHAMPAGNE = { r: 232, g: 221, b: 204 }; // #E8DDCC
const IVORY = { r: 247, g: 243, b: 234 }; // #F7F3EA
const BROWN = { r: 59, g: 48, b: 40 }; // #3B3028

const MARGIN = 18;
const PAGE_W = 210;
const CONTENT_W = PAGE_W - MARGIN * 2;

const hex = (c: { r: number; g: number; b: number }) => [c.r, c.g, c.b] as [number, number, number];

/** Charge une image en dataURL (best-effort : renvoie null en cas d'échec). */
async function toDataUrl(url: string): Promise<{ data: string; format: "PNG" | "JPEG" } | null> {
  try {
    const res = await fetch(url, { mode: "same-origin" });
    if (!res.ok) return null;
    const blob = await res.blob();
    const data = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
    return { data, format: data.startsWith("data:image/png") ? "PNG" : "JPEG" };
  } catch {
    return null;
  }
}

function label(map: Record<string, string>, key: string): string {
  return map[key] ?? key;
}

export async function generateReceiptPdf(order: Order, settings: ShopSettings): Promise<void> {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  let y = 14;

  // ——— En-tête boutique ———
  const logo = await toDataUrl(settings.logoUrl || BRAND_LOGO_URL);
  const shopLines = [
    settings.email,
    settings.phone,
    `${settings.address}, ${settings.city}`.replace(", ,", ",").replace(/,\s*,/, ","),
  ].filter(Boolean) as string[];

  if (logo) {
    doc.addImage(logo.data, logo.format, MARGIN, y, 26, 26);
  }
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(...hex(BROWN));
  doc.text(settings.shopName || "MOLAABI", PAGE_W - MARGIN, y + 6, { align: "right" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(...hex(BROWN));
  shopLines.forEach((line, i) => {
    doc.text(line, PAGE_W - MARGIN, y + 12 + i * 4.5, { align: "right" });
  });

  y += logo ? 34 : 26;

  // Filet doré
  doc.setDrawColor(...hex(GOLD));
  doc.setLineWidth(0.8);
  doc.line(MARGIN, y, PAGE_W - MARGIN, y);
  y += 10;

  // ——— Titre ———
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.setTextColor(...hex(GOLD_DEEP));
  doc.text("REÇU DE COMMANDE", MARGIN, y);
  y += 8;
  doc.setFontSize(10);
  doc.setTextColor(...hex(BROWN));
  doc.text(`Numéro de commande : ${order.number}`, MARGIN, y);
  y += 5;
  doc.text(`Date : ${formatDateTime(order.createdAt)}`, MARGIN, y);
  y += 12;

  // ——— Client & livraison ———
  const colW = (CONTENT_W - 8) / 2;
  const drawInfoBox = (x: number, title: string, lines: string[]) => {
    doc.setFillColor(...hex(CHAMPAGNE));
    doc.setDrawColor(...hex(GOLD));
    doc.setLineWidth(0.3);
    doc.rect(x, y, colW, 34, "FD");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(...hex(GOLD_DEEP));
    doc.text(title.toUpperCase(), x + 5, y + 7);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(...hex(BROWN));
    lines.slice(0, 5).forEach((line, i) => {
      doc.text(doc.splitTextToSize(line, colW - 10)[0] ?? "", x + 5, y + 13 + i * 4.5);
    });
  };

  drawInfoBox(MARGIN, "Client", [
    `${order.customer.firstName} ${order.customer.lastName}`.trim(),
    order.customer.email ?? "",
    order.customer.phone,
  ].filter(Boolean));
  drawInfoBox(MARGIN + colW + 8, "Livraison", [
    order.delivery.address,
    `${order.delivery.city}, ${order.delivery.region}`.replace(", ", ", "),
    order.delivery.instructions ? `Note : ${order.delivery.instructions}` : "",
  ].filter(Boolean));
  y += 42;

  // ——— Articles ———
  doc.setFillColor(...hex(BROWN));
  doc.rect(MARGIN, y, CONTENT_W, 8, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(...hex(IVORY));
  doc.text("PRODUIT", MARGIN + 4, y + 5.5);
  doc.text("QTÉ", MARGIN + 106, y + 5.5);
  doc.text("PRIX UNITAIRE", MARGIN + 124, y + 5.5);
  doc.text("TOTAL", PAGE_W - MARGIN - 4, y + 5.5, { align: "right" });
  y += 8;

  const rowH = 16;
  order.items.forEach((item, i) => {
    doc.setFillColor(...hex(i % 2 === 0 ? IVORY : CHAMPAGNE));
    doc.rect(MARGIN, y, CONTENT_W, rowH, "F");
    doc.setTextColor(...hex(BROWN));
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.text(doc.splitTextToSize(item.name, 92)[0] ?? "", MARGIN + 4, y + 6.5);
    doc.text(String(item.quantity), MARGIN + 106, y + 6.5);
    doc.text(formatCurrency(item.unitPrice), MARGIN + 124, y + 6.5);
    doc.setFont("helvetica", "bold");
    doc.text(formatCurrency(item.unitPrice * item.quantity), PAGE_W - MARGIN - 4, y + 6.5, {
      align: "right",
    });
    y += rowH;
  });
  doc.setDrawColor(...hex(GOLD));
  doc.setLineWidth(0.4);
  doc.line(MARGIN, y, PAGE_W - MARGIN, y);
  y += 8;

  // ——— Totaux ———
  const totalsX = PAGE_W - MARGIN - 60;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(...hex(BROWN));
  doc.text("Sous-total", totalsX, y);
  doc.text(formatCurrency(order.subtotal), PAGE_W - MARGIN, y, { align: "right" });
  y += 6;
  doc.text("Livraison", totalsX, y);
  doc.text(order.shippingFee === 0 ? "Offerte" : formatCurrency(order.shippingFee), PAGE_W - MARGIN, y, {
    align: "right",
  });
  y += 9;
  doc.setDrawColor(...hex(GOLD));
  doc.line(totalsX, y, PAGE_W - MARGIN, y);
  y += 7;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(...hex(GOLD_DEEP));
  doc.text("TOTAL", totalsX, y);
  doc.text(formatCurrency(order.total), PAGE_W - MARGIN, y, { align: "right" });
  y += 12;

  // ——— Paiement & statuts ———
  doc.setFillColor(...hex(CHAMPAGNE));
  doc.setDrawColor(...hex(GOLD));
  doc.setLineWidth(0.3);
  doc.rect(MARGIN, y, CONTENT_W, 26, "FD");
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(...hex(BROWN));
  doc.text(`Mode de paiement : ${label(PAYMENT_METHOD_LABELS, order.paymentMethod)}`, MARGIN + 5, y + 7);
  doc.text(`Statut du paiement : ${label(PAYMENT_STATUS_LABELS, order.paymentStatus)}`, MARGIN + 5, y + 13);
  doc.text(`Statut de la commande : ${label(ORDER_STATUS_LABELS, order.status)}`, MARGIN + 5, y + 19);
  y += 36;

  // ——— Pied de page ———
  doc.setDrawColor(...hex(GOLD));
  doc.setLineWidth(0.4);
  doc.line(MARGIN, y, PAGE_W - MARGIN, y);
  doc.setFont("helvetica", "italic");
  doc.setFontSize(9);
  doc.setTextColor(...hex(BROWN));
  doc.text("Merci pour votre confiance.", PAGE_W / 2, y + 8, { align: "center" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.text(
    `${settings.shopName || "MOLAABI"} - ${settings.address}, ${settings.city} - ${settings.phone}`,
    PAGE_W / 2,
    y + 14,
    { align: "center" },
  );

  doc.save(`recu-${order.number}.pdf`);
}

