import React, { useState } from 'react';
import {
  BarChart3,
  Check,
  ClipboardCopy,
  CreditCard,
  Download,
  LogOut,
  Package,
  ShoppingBag,
  Store,
  Users,
  X,
} from 'lucide-react';
import { AppPortalMode } from '../../types/store';
import { useStore } from '../../context/StoreContext';
import { AdminCatalogTabs } from './AdminCatalogTabs';
import { AdminOrdersTab } from './AdminOrdersTab';
import { AdminOverviewTab } from './AdminOverviewTab';
import { AdminPaymentsTab } from './AdminPaymentsTab';
import { AdminUsersTab } from './AdminUsersTab';

type AdminSection = 'overview' | 'catalog' | 'orders' | 'payments' | 'users';

export const AdminDashboard: React.FC = () => {
  const { sessionUser, switchPortal, signOut, buildBackupJsonString } = useStore();
  const [activeTab, setActiveTab] = useState<AdminSection>('overview');
  const [backupModalOpen, setBackupModalOpen] = useState(false);
  const [backupJson, setBackupJson] = useState('');
  const [copiedBackup, setCopiedBackup] = useState(false);

  const openBackupModal = () => {
    setBackupJson(buildBackupJsonString());
    setBackupModalOpen(true);
  };

  const handleDownloadJson = () => {
    const blob = new Blob([backupJson], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dorah-fashions-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(backupJson);
      setCopiedBackup(true);
      window.setTimeout(() => setCopiedBackup(false), 3000);
    } catch {
      setCopiedBackup(false);
    }
  };

  const navItems: Array<{ id: AdminSection; label: string; icon: React.ReactNode }> = [
    { id: 'overview', label: 'Overview', icon: <BarChart3 className="w-4 h-4" /> },
    { id: 'catalog', label: 'Catalog', icon: <ShoppingBag className="w-4 h-4" /> },
    { id: 'orders', label: 'Orders', icon: <Package className="w-4 h-4" /> },
    { id: 'payments', label: 'Payments', icon: <CreditCard className="w-4 h-4" /> },
    { id: 'users', label: 'Users', icon: <Users className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen bg-[#F6F1E9] text-[#2C1E16]">
      {/* Single-row 3-zone Admin Header */}
      <header className="sticky top-0 z-40 bg-[#2C1E16] text-white border-b border-[#C5A059]/40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img
              src="/images/dorah_launcher_emblem_1797238883124.jpg"
              alt="Dorah Fashions Admin"
              className="w-8 h-8 rounded-full object-cover border border-[#C5A059]"
            />
            <div className="leading-tight">
              <span className="font-display text-xl font-semibold tracking-wide block">
                DORAH FASHIONS
              </span>
              <span className="text-[11px] text-[#C5A059] block">
                Admin Suite · {sessionUser?.email}
              </span>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-1">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
                  activeTab === item.id
                    ? 'bg-[#C5A059] text-[#2C1E16]'
                    : 'text-[#EDE4D5] hover:bg-white/10'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={openBackupModal}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-[#C5A059]" />
              <span>Export JSON</span>
            </button>
            <button
              type="button"
              onClick={() => switchPortal(AppPortalMode.CUSTOMER_STORE)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F5ECD8] text-[#2C1E16] text-xs font-semibold cursor-pointer"
            >
              <Store className="w-3.5 h-3.5 text-[#A37E3B]" />
              <span>View Store</span>
            </button>
            <button
              type="button"
              onClick={signOut}
              aria-label="Sign out"
              className="p-2 rounded-xl hover:bg-white/10 text-[#EDE4D5] cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Mobile Nav Strip */}
        <div className="md:hidden px-4 pb-2.5 flex items-center gap-1.5 overflow-x-auto">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold shrink-0 cursor-pointer ${
                activeTab === item.id
                  ? 'bg-[#C5A059] text-[#2C1E16]'
                  : 'bg-white/10 text-[#EDE4D5]'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {activeTab === 'overview' && (
          <AdminOverviewTab onNavigateTab={(tab) => setActiveTab(tab)} />
        )}
        {activeTab === 'catalog' && <AdminCatalogTabs />}
        {activeTab === 'orders' && <AdminOrdersTab />}
        {activeTab === 'payments' && <AdminPaymentsTab />}
        {activeTab === 'users' && <AdminUsersTab />}
      </main>

      {/* Backup JSON Modal */}
      {backupModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#2C1E16]/65 flex items-center justify-center p-4">
          <div className="w-full max-w-2xl bg-[#FBF9F6] border border-[#E2D5C3] rounded-2xl p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E2D5C3] pb-3">
              <div>
                <h3 className="font-display text-2xl font-semibold text-[#2C1E16]">
                  Export Store Backup JSON
                </h3>
                <p className="text-xs text-[#6A5243]">
                  Full snapshot of products, categories, banners, reviews, orders, MarzPay &amp; SQL
                  ledger, and user roles.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBackupModalOpen(false)}
                className="p-1.5 rounded-full hover:bg-[#EDE4D5] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <textarea
              readOnly
              rows={12}
              value={backupJson}
              className="w-full p-3 rounded-xl bg-white border border-[#E2D5C3] font-mono-tabular text-[11px] text-[#2C1E16]"
            />

            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => void handleCopyJson()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-[#E2D5C3] text-xs font-semibold text-[#2C1E16] cursor-pointer"
              >
                {copiedBackup ? (
                  <>
                    <Check className="w-4 h-4 text-[#1F9D55]" />
                    <span>Copied JSON</span>
                  </>
                ) : (
                  <>
                    <ClipboardCopy className="w-4 h-4 text-[#A37E3B]" />
                    <span>Copy to Clipboard</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleDownloadJson}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2C1E16] text-white text-xs font-semibold cursor-pointer"
              >
                <Download className="w-4 h-4 text-[#C5A059]" />
                <span>Download .JSON</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
