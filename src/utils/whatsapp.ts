import type { CartItem } from '../types/store';
import { formatUGX, WHATSAPP_NUMBER_DIGITS, WHATSAPP_NUMBER_DISPLAY } from '../types/store';

export interface WhatsAppOrderParams {
  customerName?: string | null;
  items?: CartItem[];
  totalPrice?: number;
  deliveryLocation?: string | null;
  shippingAddress?: string | null;
  orderNumber?: string | null;
}

export function buildWhatsAppOrderMessage({
  customerName,
  items = [],
  totalPrice = 0,
  deliveryLocation,
  shippingAddress,
  orderNumber,
}: WhatsAppOrderParams): string {
  const displayCustomer =
    customerName?.trim() || 'Valued Customer (Please type your name)';

  const cleanLoc = deliveryLocation?.trim();
  const cleanAddr = shippingAddress?.trim();
  const displayLocation = cleanLoc
    ? cleanAddr
      ? `${cleanLoc} (${cleanAddr})`
      : cleanLoc
    : 'Kampala Central & Metropolitan (Please confirm location)';

  const productLines =
    items.length > 0
      ? items
          .map(
            (item, idx) =>
              `${idx + 1}. ${item.product.name} — Color: ${item.selectedColor}, Size: ${item.selectedSize} | Qty: ${item.quantity} | ${formatUGX(item.product.price * item.quantity)}`,
          )
          .join('\n')
      : '1. Custom Bead / Bag Inquiry (Please specify item & quantity)';

  const totalUnits = items.reduce((acc, item) => acc + item.quantity, 0);

  return [
    '*DORAH FASHIONS — WhatsApp Order*',
    orderNumber?.trim()
      ? `*Order Ref:* #${orderNumber.trim()}`
      : '*Store:* dorafashions.online',
    '',
    `*Customer Name:* ${displayCustomer}`,
    '*Selected Products:*',
    productLines,
    '',
    `*Total Quantity:* ${totalUnits > 0 ? `${totalUnits} item(s)` : 'To be confirmed'}`,
    `*Total Price:* ${formatUGX(totalPrice)}`,
    `*Delivery Location:* ${displayLocation}`,
    '',
    `Hello DORAH FASHIONS (${WHATSAPP_NUMBER_DISPLAY}), I would like to place this order.`,
  ].join('\n');
}

export function buildWhatsAppOrderUrl(params: WhatsAppOrderParams): string {
  const msg = buildWhatsAppOrderMessage(params);
  return `https://wa.me/${WHATSAPP_NUMBER_DIGITS}?text=${encodeURIComponent(msg)}`;
}
