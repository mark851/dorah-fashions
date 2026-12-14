import React, { useState } from 'react';
import { CheckCircle2, Database, Loader2, RefreshCw, Smartphone } from 'lucide-react';
import { MARZPAY_STATUS_LABELS, formatUGX, parseMarzPayStatus } from '../../types/store';
import { useStore } from '../../context/StoreContext';
import { MarzPayPhoneHelper } from '../../utils/marzpay';

export const AdminPaymentsTab: React.FC = () => {
  const {
    payments,
    sqlLedger,
    sqlCompletedVolumeUgx,
    marzPayBackendConfigured,
    verifyMarzPayPayment,
    verifyingPaymentRef,
    adminReconcilePayment,
  } = useStore();

  const [subView, setSubView] = useState<'marzpay' | 'sql'>('marzpay');

  return (
    <div className="space-y-6">
      {/* MarzPay & SQL Ledger Overview Header */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-5 rounded-2xl bg-[#FBF9F6] border border-[#E2D5C3]">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[#6A5243] mb-2">
            <span>MarzPay Uganda Gateway</span>
            <Smartphone className="w-4 h-4 text-[#A37E3B]" />
          </div>
          <p className="text-base font-semibold text-[#2C1E16]">
            {marzPayBackendConfigured ? 'Live API Credentials Active' : 'Sandbox / Local Ledger Mode'}
          </p>
          <p className="text-xs text-[#6A5243] mt-1">
            {marzPayBackendConfigured
              ? 'MTN MoMo & Airtel Money USSD prompts active via /api/marzpay/collect.'
              : 'Set MARZPAY_API_KEY & MARZPAY_API_SECRET in environment variables for live USSD prompts.'}
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-[#FBF9F6] border border-[#E2D5C3]">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[#6A5243] mb-2">
            <span>SQL Completed MoMo Volume</span>
            <CheckCircle2 className="w-4 h-4 text-[#1F9D55]" />
          </div>
          <p className="font-mono-tabular text-2xl font-semibold text-[#2C1E16]">
            {formatUGX(sqlCompletedVolumeUgx)}
          </p>
          <p className="text-xs text-[#6A5243] mt-1">
            Verified completed rows in dorah_ledger
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-[#FBF9F6] border border-[#E2D5C3]">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[#6A5243] mb-2">
            <span>Ledger Synchronization</span>
            <Database className="w-4 h-4 text-[#A37E3B]" />
          </div>
          <p className="font-mono-tabular text-2xl font-semibold text-[#2C1E16]">
            {payments.length} Pay · {sqlLedger.length} SQL
          </p>
          <p className="text-xs text-[#6A5243] mt-1">
            Atomic order &amp; payment reconciliation
          </p>
        </div>
      </div>

      {/* Sub-view Switcher */}
      <div className="inline-flex gap-1.5 bg-[#EDE4D5]/70 p-1 rounded-xl border border-[#E2D5C3]">
        <button
          type="button"
          onClick={() => setSubView('marzpay')}
          className={`px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
            subView === 'marzpay' ? 'bg-[#2C1E16] text-white' : 'text-[#6A5243]'
          }`}
        >
          MarzPay Transactions ({payments.length})
        </button>
        <button
          type="button"
          onClick={() => setSubView('sql')}
          className={`px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
            subView === 'sql' ? 'bg-[#2C1E16] text-white' : 'text-[#6A5243]'
          }`}
        >
          SQL Order Ledger ({sqlLedger.length})
        </button>
      </div>

      {subView === 'marzpay' ? (
        payments.length === 0 ? (
          <div className="p-10 rounded-2xl bg-[#FBF9F6] border border-[#E2D5C3] text-center text-sm text-[#6A5243]">
            No Mobile Money collection requests recorded yet. Place a Mobile Money test order to
            see live MarzPay tracking here.
          </div>
        ) : (
          <div className="space-y-3">
            {payments.map((pay) => {
              const parsedStatus = parseMarzPayStatus(pay.status);
              const isVerifying = verifyingPaymentRef === pay.reference;
              return (
                <article
                  key={pay.reference}
                  className="p-5 rounded-2xl bg-[#FBF9F6] border border-[#E2D5C3] flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#A37E3B]">
                      Order #{pay.orderNumber} ·{' '}
                      {MarzPayPhoneHelper.providerDisplayName(pay.provider)} · Mode: {pay.mode} ·{' '}
                      <span className="text-[#2C1E16]">{MARZPAY_STATUS_LABELS[parsedStatus]}</span>
                    </p>
                    <p className="font-mono-tabular text-sm font-semibold text-[#2C1E16]">
                      {pay.phoneNumber} · {formatUGX(pay.amount)}
                    </p>
                    <p className="text-xs text-[#6A5243] font-mono-tabular">
                      Ref: {pay.reference}
                      {pay.providerUuid ? ` · UUID: ${pay.providerUuid}` : ''}
                    </p>
                    <p className="text-xs text-[#6A5243]">{pay.statusMessage}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={isVerifying}
                      onClick={() => void verifyMarzPayPayment(pay.reference)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-[#E2D5C3] hover:border-[#C5A059] text-xs font-semibold text-[#2C1E16] cursor-pointer"
                    >
                      {isVerifying ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <RefreshCw className="w-3.5 h-3.5 text-[#A37E3B]" />
                      )}
                      <span>Verify API</span>
                    </button>
                    {parsedStatus !== 'completed' && (
                      <button
                        type="button"
                        onClick={() => adminReconcilePayment(pay.reference)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1F9D55] hover:bg-[#198246] text-white text-xs font-semibold cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Mark Paid</span>
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )
      ) : sqlLedger.length === 0 ? (
        <div className="p-10 rounded-2xl bg-[#FBF9F6] border border-[#E2D5C3] text-center text-sm text-[#6A5243]">
          SQL Order Ledger rows will appear automatically as customers place orders.
        </div>
      ) : (
        <div className="bg-[#FBF9F6] border border-[#E2D5C3] rounded-2xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#E2D5C3] text-[#6A5243] uppercase tracking-wider">
                <th className="py-3 px-4 font-semibold">Order #</th>
                <th className="py-3 px-4 font-semibold">Client</th>
                <th className="py-3 px-4 font-semibold">Method</th>
                <th className="py-3 px-4 font-semibold">Pay Status</th>
                <th className="py-3 px-4 font-semibold">Fulfillment</th>
                <th className="py-3 px-4 font-semibold text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2D5C3]/60">
              {sqlLedger.map((row) => (
                <tr key={row.orderId}>
                  <td className="py-3 px-4 font-mono-tabular font-semibold text-[#2C1E16]">
                    #{row.orderNumber}
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-semibold text-[#2C1E16]">{row.customerName}</div>
                    <div className="text-[#6A5243] font-mono-tabular">{row.customerPhone}</div>
                  </td>
                  <td className="py-3 px-4 text-[#6A5243]">{row.paymentMethod}</td>
                  <td className="py-3 px-4 uppercase font-semibold text-[#A37E3B]">
                    {row.paymentStatus}
                  </td>
                  <td className="py-3 px-4 uppercase text-[#2C1E16]">{row.fulfillmentStatus}</td>
                  <td className="py-3 px-4 font-mono-tabular font-semibold text-[#2C1E16] text-right">
                    {formatUGX(row.totalAmountUgx)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
