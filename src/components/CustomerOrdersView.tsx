import React, { useState } from 'react';
import { Loader2, MessageCircle, Package, RefreshCw, ShoppingBag, XCircle } from 'lucide-react';
import {
  ORDER_STATUS_LABELS,
  OrderStatus,
  PaymentMethodType,
  formatUGX,
} from '../types/store';
import { useStore } from '../context/StoreContext';
import { buildWhatsAppOrderUrl } from '../utils/whatsapp';

interface CustomerOrdersViewProps {
  onBrowseShop: () => void;
}

export const CustomerOrdersView: React.FC<CustomerOrdersViewProps> = ({ onBrowseShop }) => {
  const { customerOrders, verifyMarzPayPayment, verifyingPaymentRef, cancelCustomerOrder } =
    useStore();
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);

  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E2D5C3] mb-8">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#A37E3B] mb-1">
            Atelier Order Tracking
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#2C1E16]">
            My Orders
          </h1>
        </div>
        <button
          type="button"
          onClick={onBrowseShop}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#2C1E16] text-white text-xs font-semibold self-start cursor-pointer"
        >
          <ShoppingBag className="w-3.5 h-3.5 text-[#C5A059]" />
          <span>Shop Catalogue</span>
        </button>
      </div>

      {customerOrders.length === 0 ? (
        <div className="bg-[#FBF9F6] border border-[#E2D5C3] rounded-2xl p-12 text-center">
          <Package className="w-10 h-10 text-[#C5A059] mx-auto mb-3" />
          <h2 className="font-display text-2xl font-semibold text-[#2C1E16] mb-1">
            No orders placed yet
          </h2>
          <p className="text-sm text-[#6A5243] mb-6 max-w-md mx-auto">
            Browse luxury pearl bags, faceted crystal beads, and hardware kits to place your first
            order.
          </p>
          <button
            type="button"
            onClick={onBrowseShop}
            className="px-5 py-2.5 rounded-xl bg-[#2C1E16] text-white text-sm font-semibold cursor-pointer"
          >
            Explore Collection
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {customerOrders.map((order) => {
            const isVerifying =
              Boolean(order.paymentReference) && verifyingPaymentRef === order.paymentReference;
            const dateStr = new Date(order.createdAtMillis).toLocaleDateString('en-UG', {
              year: 'numeric',
              month: 'short',
              day: 'numeric',
            });
            const whatsappInquiry = buildWhatsAppOrderUrl({
              customerName: order.customerName,
              deliveryLocation: order.deliveryLocation,
              shippingAddress: order.shippingAddress,
              orderNumber: order.orderNumber,
              totalPrice: order.totalAmount,
            });

            return (
              <article
                key={order.id}
                className="bg-[#FBF9F6] border border-[#E2D5C3] rounded-2xl p-5 sm:p-6"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E2D5C3]">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#A37E3B]">
                      Order #{order.orderNumber} · {dateStr} ·{' '}
                      <span className="text-[#2C1E16]">{ORDER_STATUS_LABELS[order.status]}</span>
                    </p>
                    <p className="text-sm font-medium text-[#2C1E16] mt-1">{order.itemsSummary}</p>
                  </div>
                  <div className="sm:text-right shrink-0">
                    <span className="font-mono-tabular text-lg font-semibold text-[#2C1E16]">
                      {formatUGX(order.totalAmount)}
                    </span>
                    <p className="text-xs text-[#6A5243]">
                      {order.paymentMethod}
                      {order.paymentStatus ? ` · ${order.paymentStatus.toUpperCase()}` : ''}
                    </p>
                  </div>
                </div>

                <div className="pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#6A5243]">
                  <div>
                    <span className="font-medium text-[#2C1E16]">{order.deliveryLocation}</span> —{' '}
                    {order.shippingAddress}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {order.paymentMethod === PaymentMethodType.MOBILE_MONEY &&
                      order.paymentReference && (
                        <button
                          type="button"
                          disabled={isVerifying}
                          onClick={() => void verifyMarzPayPayment(order.paymentReference!)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F5ECD8] border border-[#C5A059] text-[#2C1E16] font-semibold cursor-pointer"
                        >
                          {isVerifying ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <RefreshCw className="w-3.5 h-3.5 text-[#A37E3B]" />
                          )}
                          <span>Verify Pay</span>
                        </button>
                      )}

                    <a
                      href={whatsappInquiry}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1F9D55] text-white font-semibold"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>WhatsApp Concierge</span>
                    </a>

                    {order.status === OrderStatus.PENDING &&
                      (confirmCancelId === order.id ? (
                        <div className="inline-flex items-center gap-1.5 bg-white border border-[#E2D5C3] rounded-lg px-2 py-1">
                          <span className="text-[11px] font-semibold text-[#9A3412]">
                            Confirm cancel?
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              cancelCustomerOrder(order.id);
                              setConfirmCancelId(null);
                            }}
                            className="px-2 py-0.5 rounded bg-[#9A3412] text-white font-semibold cursor-pointer"
                          >
                            Yes
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmCancelId(null)}
                            className="px-2 py-0.5 rounded bg-[#EDE4D5] text-[#2C1E16] font-semibold cursor-pointer"
                          >
                            No
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmCancelId(order.id)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-[#E2D5C3] hover:border-[#9A3412] text-[#9A3412] font-semibold cursor-pointer"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Cancel</span>
                        </button>
                      ))}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
