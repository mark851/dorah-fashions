import React, { useState } from 'react';
import {
  Check,
  CheckCircle2,
  ClipboardCopy,
  Loader2,
  MessageCircle,
  PackageCheck,
  RefreshCw,
  ShoppingBag,
} from 'lucide-react';
import { PaymentMethodType, formatUGX } from '../types/store';
import { useStore } from '../context/StoreContext';
import { buildWhatsAppOrderMessage, buildWhatsAppOrderUrl } from '../utils/whatsapp';

interface OrderConfirmationViewProps {
  onContinueShopping: () => void;
  onViewMyOrders: () => void;
}

export const OrderConfirmationView: React.FC<OrderConfirmationViewProps> = ({
  onContinueShopping,
  onViewMyOrders,
}) => {
  const { lastConfirmedOrder, verifyMarzPayPayment, verifyingPaymentRef } = useStore();
  const [copied, setCopied] = useState(false);

  if (!lastConfirmedOrder) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <ShoppingBag className="w-10 h-10 text-[#C5A059] mx-auto mb-3" />
        <h2 className="font-display text-3xl font-semibold text-[#2C1E16] mb-2">
          No Recent Order Receipt
        </h2>
        <p className="text-sm text-[#6A5243] mb-6">
          Once you complete a checkout, your detailed UGX receipt and MarzPay tracking appear here.
        </p>
        <button
          type="button"
          onClick={onContinueShopping}
          className="px-6 py-2.5 rounded-xl bg-[#2C1E16] text-white text-sm font-semibold cursor-pointer"
        >
          Return to Catalogue
        </button>
      </div>
    );
  }

  const order = lastConfirmedOrder;
  const whatsappUrl = buildWhatsAppOrderUrl({
    customerName: order.customerName,
    deliveryLocation: order.deliveryLocation,
    shippingAddress: order.shippingAddress,
    orderNumber: order.orderNumber,
    items: order.items,
    totalPrice: order.totalAmount,
  });

  const handleCopySummary = async () => {
    const text = buildWhatsAppOrderMessage({
      customerName: order.customerName,
      deliveryLocation: order.deliveryLocation,
      shippingAddress: order.shippingAddress,
      orderNumber: order.orderNumber,
      items: order.items,
      totalPrice: order.totalAmount,
    });
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 3000);
    } catch {
      setCopied(false);
    }
  };

  const isVerifying =
    Boolean(order.paymentReference) && verifyingPaymentRef === order.paymentReference;

  return (
    <section className="max-w-3xl mx-auto px-4 py-10">
      <div className="bg-[#FBF9F6] border border-[#E2D5C3] rounded-2xl p-6 sm:p-10 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#E2D5C3]">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-full bg-[#F5ECD8] border border-[#C5A059] flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-6 h-6 text-[#A37E3B]" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#A37E3B]">
                Atelier Order Confirmed
              </p>
              <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#2C1E16]">
                Thank you, {order.customerName}
              </h1>
              <p className="text-xs text-[#6A5243] mt-1 font-mono-tabular">
                Order #{order.orderNumber} · {order.paymentMethod}
              </p>
            </div>
          </div>

          <div className="text-left sm:text-right">
            <span className="block text-xs text-[#6A5243]">Total Payable</span>
            <span className="font-mono-tabular text-2xl font-semibold text-[#2C1E16]">
              {formatUGX(order.totalAmount)}
            </span>
          </div>
        </div>

        {/* MarzPay Mobile Money Status Card */}
        {order.paymentMethod === PaymentMethodType.MOBILE_MONEY && order.paymentReference && (
          <div className="my-6 p-4 rounded-xl bg-[#EDE4D5]/70 border border-[#C5A059]/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#2C1E16]">
                MarzPay Reference: <span className="font-mono-tabular">{order.paymentReference}</span>
              </p>
              <p className="text-sm font-semibold text-[#A37E3B] mt-0.5 uppercase">
                Status: {order.paymentStatus || 'processing'}
              </p>
              {order.paymentMessage && (
                <p className="text-xs text-[#6A5243] mt-1">{order.paymentMessage}</p>
              )}
            </div>
            <button
              type="button"
              disabled={isVerifying}
              onClick={() => void verifyMarzPayPayment(order.paymentReference!)}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[#2C1E16] hover:bg-[#3F2C21] text-white text-xs font-semibold shrink-0 cursor-pointer"
            >
              {isVerifying ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#C5A059]" />
              ) : (
                <RefreshCw className="w-3.5 h-3.5 text-[#C5A059]" />
              )}
              <span>Verify MarzPay Payment</span>
            </button>
          </div>
        )}

        {/* Delivery & Customer Details */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 py-6 border-b border-[#E2D5C3] text-sm">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#6A5243] mb-1.5">
              Client Details
            </p>
            <p className="font-semibold text-[#2C1E16]">{order.customerName}</p>
            <p className="text-[#6A5243]">{order.customerEmail}</p>
            <p className="text-[#6A5243] font-mono-tabular">{order.customerPhone}</p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#6A5243] mb-1.5">
              Delivery Destination
            </p>
            <p className="font-semibold text-[#2C1E16]">{order.deliveryLocation}</p>
            <p className="text-[#6A5243]">{order.shippingAddress}</p>
            <p className="text-xs text-[#6A5243] mt-0.5">Code: {order.postalCode}</p>
          </div>
        </div>

        {/* Itemized Summary */}
        <div className="py-6 border-b border-[#E2D5C3] space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#6A5243]">
            Items Ordered ({order.items.length})
          </p>
          {order.items.map((item, idx) => (
            <div key={idx} className="flex justify-between text-sm">
              <div>
                <p className="font-medium text-[#2C1E16]">
                  {item.product.name} x {item.quantity}
                </p>
                <p className="text-xs text-[#6A5243]">
                  {item.selectedColor} · {item.selectedSize}
                </p>
              </div>
              <span className="font-mono-tabular font-semibold text-[#2C1E16]">
                {formatUGX(item.product.price * item.quantity)}
              </span>
            </div>
          ))}

          <div className="pt-3 border-t border-[#E2D5C3]/70 space-y-1 text-sm">
            <div className="flex justify-between text-[#6A5243]">
              <span>Subtotal</span>
              <span className="font-mono-tabular">{formatUGX(order.subtotal)}</span>
            </div>
            <div className="flex justify-between text-[#6A5243]">
              <span>Courier Shipping</span>
              <span className="font-mono-tabular">
                {order.shippingFee === 0 ? 'FREE' : formatUGX(order.shippingFee)}
              </span>
            </div>
            <div className="flex justify-between font-semibold text-[#2C1E16] pt-1">
              <span>Grand Total</span>
              <span className="font-mono-tabular">{formatUGX(order.totalAmount)}</span>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="pt-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => void handleCopySummary()}
            className="inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-white border border-[#E2D5C3] hover:border-[#C5A059] text-xs font-semibold text-[#2C1E16] cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-[#1F9D55]" />
                <span>Order Summary Copied</span>
              </>
            ) : (
              <>
                <ClipboardCopy className="w-4 h-4 text-[#A37E3B]" />
                <span>Copy Order Summary</span>
              </>
            )}
          </button>

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#1F9D55] hover:bg-[#198246] text-white text-xs font-semibold"
          >
            <MessageCircle className="w-4 h-4" />
            <span>Notify Atelier on WhatsApp</span>
          </a>

          <button
            type="button"
            onClick={onViewMyOrders}
            className="inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#F5ECD8] border border-[#C5A059] text-[#2C1E16] text-xs font-semibold cursor-pointer"
          >
            <PackageCheck className="w-4 h-4 text-[#A37E3B]" />
            <span>View My Orders</span>
          </button>

          <button
            type="button"
            onClick={onContinueShopping}
            className="inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#2C1E16] hover:bg-[#3F2C21] text-white text-xs font-semibold cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4 text-[#C5A059]" />
            <span>Continue Shopping</span>
          </button>
        </div>
      </div>
    </section>
  );
};
