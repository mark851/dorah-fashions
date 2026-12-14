import React, { useMemo, useState } from 'react';
import { MessageCircle, Package, Users } from 'lucide-react';
import { ORDER_STATUS_LABELS, OrderStatus, formatUGX } from '../../types/store';
import { useStore } from '../../context/StoreContext';
import { buildWhatsAppOrderUrl } from '../../utils/whatsapp';

export const AdminOrdersTab: React.FC = () => {
  const { orders, customerDirectory, updateOrderStatus } = useStore();
  const [viewMode, setViewMode] = useState<'orders' | 'customers'>('orders');
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');

  const visibleOrders = useMemo(() => {
    const sorted = [...orders].sort((a, b) => b.createdAtMillis - a.createdAtMillis);
    if (statusFilter === 'all') return sorted;
    return sorted.filter((o) => o.status === statusFilter);
  }, [orders, statusFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex gap-1.5 bg-[#EDE4D5]/70 p-1 rounded-xl border border-[#E2D5C3]">
          <button
            type="button"
            onClick={() => setViewMode('orders')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
              viewMode === 'orders' ? 'bg-[#2C1E16] text-white' : 'text-[#6A5243]'
            }`}
          >
            <Package className="w-3.5 h-3.5" />
            <span>Orders ({orders.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('customers')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
              viewMode === 'customers' ? 'bg-[#2C1E16] text-white' : 'text-[#6A5243]'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Customer Summary ({customerDirectory.length})</span>
          </button>
        </div>

        {viewMode === 'orders' && (
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setStatusFilter('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                statusFilter === 'all'
                  ? 'bg-[#2C1E16] border-[#2C1E16] text-white'
                  : 'bg-white border-[#E2D5C3] text-[#6A5243]'
              }`}
            >
              All
            </button>
            {Object.values(OrderStatus).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                  statusFilter === st
                    ? 'bg-[#2C1E16] border-[#2C1E16] text-white'
                    : 'bg-white border-[#E2D5C3] text-[#6A5243]'
                }`}
              >
                {ORDER_STATUS_LABELS[st]}
              </button>
            ))}
          </div>
        )}
      </div>

      {viewMode === 'orders' ? (
        visibleOrders.length === 0 ? (
          <div className="p-10 rounded-2xl bg-[#FBF9F6] border border-[#E2D5C3] text-center text-sm text-[#6A5243]">
            No orders match this status filter yet.
          </div>
        ) : (
          <div className="space-y-3">
            {visibleOrders.map((ord) => {
              const dateStr = new Date(ord.createdAtMillis).toLocaleString('en-UG', {
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              });
              const waUrl = buildWhatsAppOrderUrl({
                customerName: ord.customerName,
                deliveryLocation: ord.deliveryLocation,
                shippingAddress: ord.shippingAddress,
                orderNumber: ord.orderNumber,
                totalPrice: ord.totalAmount,
              });

              return (
                <article
                  key={ord.id}
                  className="p-5 rounded-2xl bg-[#FBF9F6] border border-[#E2D5C3] space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#E2D5C3]">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#A37E3B]">
                        #{ord.orderNumber} · {dateStr} · {ord.paymentMethod}
                        {ord.paymentStatus ? ` (${ord.paymentStatus})` : ''}
                      </p>
                      <h4 className="text-sm font-semibold text-[#2C1E16] mt-0.5">
                        {ord.customerName} · {ord.customerPhone} · {ord.customerEmail}
                      </h4>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono-tabular text-base font-semibold text-[#2C1E16]">
                        {formatUGX(ord.totalAmount)}
                      </span>
                      <select
                        value={ord.status}
                        onChange={(e) => updateOrderStatus(ord.id, e.target.value as OrderStatus)}
                        aria-label={`Update status for order ${ord.orderNumber}`}
                        className="px-3 py-1.5 rounded-lg bg-white border border-[#C5A059] text-xs font-semibold text-[#2C1E16]"
                      >
                        {Object.values(OrderStatus).map((st) => (
                          <option key={st} value={st}>
                            {ORDER_STATUS_LABELS[st]}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#6A5243]">
                    <div>
                      <p className="text-[#2C1E16] font-medium">{ord.itemsSummary}</p>
                      <p className="mt-0.5">
                        {ord.deliveryLocation} — {ord.shippingAddress}
                      </p>
                    </div>
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1F9D55] text-white font-semibold self-start shrink-0"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>Message Client</span>
                    </a>
                  </div>
                </article>
              );
            })}
          </div>
        )
      ) : customerDirectory.length === 0 ? (
        <div className="p-10 rounded-2xl bg-[#FBF9F6] border border-[#E2D5C3] text-center text-sm text-[#6A5243]">
          Customer summaries will populate as orders are placed.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {customerDirectory.map((c) => (
            <div
              key={c.customerKey}
              className="p-5 rounded-2xl bg-[#FBF9F6] border border-[#E2D5C3] flex items-start justify-between gap-3"
            >
              <div>
                <h4 className="font-display text-2xl font-semibold text-[#2C1E16]">
                  {c.customerName}
                </h4>
                <p className="text-xs text-[#6A5243]">
                  {c.customerEmail} · {c.customerPhone}
                </p>
                <p className="text-xs text-[#6A5243] mt-1">
                  {c.deliveryLocation} · Last Order #{c.lastOrderNumber}
                </p>
              </div>
              <div className="text-right shrink-0">
                <p className="font-mono-tabular text-sm font-semibold text-[#2C1E16]">
                  {formatUGX(c.totalSpent)}
                </p>
                <p className="text-xs text-[#A37E3B] font-semibold">{c.orderCount} orders</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
