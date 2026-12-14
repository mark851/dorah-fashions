import React from 'react';
import { AlertTriangle, Boxes, Layers, PackageCheck, TrendingUp } from 'lucide-react';
import { ORDER_STATUS_LABELS, OrderStatus, formatUGX } from '../../types/store';
import { useStore } from '../../context/StoreContext';
import { StoreImage } from '../StoreImage';

interface AdminOverviewTabProps {
  onNavigateTab: (tab: 'catalog' | 'orders' | 'payments' | 'users') => void;
}

export const AdminOverviewTab: React.FC<AdminOverviewTabProps> = ({ onNavigateTab }) => {
  const { analytics, payments, sqlCompletedVolumeUgx } = useStore();

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-[#FBF9F6] border border-[#E2D5C3]">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[#6A5243] mb-2">
            <span>Order Revenue</span>
            <TrendingUp className="w-4 h-4 text-[#A37E3B]" />
          </div>
          <p className="font-mono-tabular text-2xl font-semibold text-[#2C1E16]">
            {formatUGX(analytics.totalRevenue)}
          </p>
          <p className="text-xs text-[#6A5243] mt-1">
            {analytics.totalOrders} total orders · MoMo verified {formatUGX(sqlCompletedVolumeUgx)}
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-[#FBF9F6] border border-[#E2D5C3]">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[#6A5243] mb-2">
            <span>Catalog &amp; Stock</span>
            <Boxes className="w-4 h-4 text-[#A37E3B]" />
          </div>
          <p className="font-mono-tabular text-2xl font-semibold text-[#2C1E16]">
            {analytics.totalProducts} SKUs · {analytics.totalStockUnits} Units
          </p>
          <p className="text-xs text-[#6A5243] mt-1">
            Inventory value {formatUGX(analytics.totalInventoryValue)}
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-[#FBF9F6] border border-[#E2D5C3]">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[#6A5243] mb-2">
            <span>Low Stock Alerts</span>
            <AlertTriangle className="w-4 h-4 text-[#9A3412]" />
          </div>
          <p className="font-mono-tabular text-2xl font-semibold text-[#2C1E16]">
            {analytics.lowStockProducts.length} Items
          </p>
          <p className="text-xs text-[#6A5243] mt-1">Threshold: 12 units or fewer</p>
        </div>

        <div className="p-5 rounded-2xl bg-[#FBF9F6] border border-[#E2D5C3]">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[#6A5243] mb-2">
            <span>MarzPay Transactions</span>
            <PackageCheck className="w-4 h-4 text-[#A37E3B]" />
          </div>
          <p className="font-mono-tabular text-2xl font-semibold text-[#2C1E16]">
            {payments.length} Records
          </p>
          <button
            type="button"
            onClick={() => onNavigateTab('payments')}
            className="text-xs font-semibold text-[#A37E3B] hover:underline mt-1 cursor-pointer"
          >
            Inspect MarzPay &amp; SQL Ledger
          </button>
        </div>
      </div>

      {/* Order Status Breakdown & Low Stock Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 p-6 rounded-2xl bg-[#FBF9F6] border border-[#E2D5C3]">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display text-2xl font-semibold text-[#2C1E16]">
              Order Status Breakdown
            </h3>
            <button
              type="button"
              onClick={() => onNavigateTab('orders')}
              className="text-xs font-semibold text-[#A37E3B] hover:underline cursor-pointer"
            >
              Manage Orders
            </button>
          </div>
          <div className="space-y-3">
            {Object.values(OrderStatus).map((status) => {
              const count = analytics.statusCounts[status] || 0;
              const pct =
                analytics.totalOrders > 0 ? Math.round((count / analytics.totalOrders) * 100) : 0;
              return (
                <div key={status} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-medium text-[#2C1E16]">
                      {ORDER_STATUS_LABELS[status]}
                    </span>
                    <span className="font-mono-tabular text-[#6A5243]">
                      {count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[#EDE4D5] overflow-hidden">
                    <div
                      className="h-full bg-[#C5A059] transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-6 p-6 rounded-2xl bg-[#FBF9F6] border border-[#E2D5C3]">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display text-2xl font-semibold text-[#2C1E16]">
              Low Stock Watchlist (&le; 12 Units)
            </h3>
            <button
              type="button"
              onClick={() => onNavigateTab('catalog')}
              className="text-xs font-semibold text-[#A37E3B] hover:underline cursor-pointer"
            >
              Update Stock
            </button>
          </div>
          {analytics.lowStockProducts.length === 0 ? (
            <p className="text-sm text-[#6A5243] py-6">
              All catalog products currently carry healthy stock above 12 units.
            </p>
          ) : (
            <div className="space-y-2.5">
              {analytics.lowStockProducts.map((prod) => (
                <div
                  key={prod.id}
                  className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-white border border-[#E2D5C3]"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <StoreImage
                      imageUrl={prod.imageUrl}
                      alt={prod.name}
                      className="w-10 h-10 rounded-lg shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#2C1E16] truncate">{prod.name}</p>
                      <p className="text-[11px] text-[#6A5243] font-mono-tabular">
                        {prod.sku} · {formatUGX(prod.price)}
                      </p>
                    </div>
                  </div>
                  <span className="font-mono-tabular text-xs font-semibold text-[#9A3412] shrink-0">
                    {prod.stock} left
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Category Breakdown */}
      <div className="p-6 rounded-2xl bg-[#FBF9F6] border border-[#E2D5C3]">
        <div className="flex items-center gap-2 mb-4">
          <Layers className="w-4 h-4 text-[#A37E3B]" />
          <h3 className="font-display text-2xl font-semibold text-[#2C1E16]">
            Category Inventory Distribution
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#E2D5C3] text-[#6A5243] uppercase tracking-wider">
                <th className="py-2.5 pr-4 font-semibold">Category</th>
                <th className="py-2.5 px-4 font-semibold">SKUs</th>
                <th className="py-2.5 px-4 font-semibold">Total Units</th>
                <th className="py-2.5 pl-4 font-semibold text-right">Stock Valuation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2D5C3]/60">
              {analytics.topCategories.map((cat) => (
                <tr key={cat.category}>
                  <td className="py-3 pr-4 font-semibold text-[#2C1E16]">{cat.category}</td>
                  <td className="py-3 px-4 font-mono-tabular text-[#6A5243]">{cat.count}</td>
                  <td className="py-3 px-4 font-mono-tabular text-[#6A5243]">{cat.stock}</td>
                  <td className="py-3 pl-4 font-mono-tabular font-semibold text-[#2C1E16] text-right">
                    {formatUGX(cat.revenueEstimate)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
