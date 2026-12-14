import React, { useState } from 'react';
import {
  CheckCircle2,
  LogOut,
  MessageCircle,
  ShieldCheck,
  ShoppingBag,
  User,
  X,
} from 'lucide-react';
import { AppPortalMode, WHATSAPP_NUMBER_DISPLAY } from './types/store';
import { StoreProvider, useStore } from './context/StoreContext';
import { buildWhatsAppOrderUrl } from './utils/whatsapp';
import { AuthView } from './components/AuthView';
import { CartCheckoutDrawer } from './components/CartCheckoutDrawer';
import { CustomerOrdersView } from './components/CustomerOrdersView';
import { OrderConfirmationView } from './components/OrderConfirmationView';
import { StorefrontView } from './components/StorefrontView';
import { AdminDashboard } from './components/admin/AdminDashboard';

type CustomerRoute = 'shop' | 'orders' | 'confirmation' | 'auth';

const DorahFashionsShell: React.FC = () => {
  const {
    sessionUser,
    portalMode,
    isCurrentUserAdmin,
    switchPortal,
    signOut,
    cartItemCount,
    notice,
    dismissNotice,
    deliveryLocation,
  } = useStore();

  const [customerRoute, setCustomerRoute] = useState<CustomerRoute>('shop');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerStep, setDrawerStep] = useState<'bag' | 'checkout'>('bag');

  const noticeToast = notice ? (
    <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[60] max-w-md w-[calc(100%-2rem)]">
      <div
        className={`flex items-center justify-between gap-3 px-4 py-3 rounded-xl border shadow-xl text-xs font-semibold ${
          notice.type === 'error'
            ? 'bg-[#9A3412] border-[#9A3412] text-white'
            : notice.type === 'success'
              ? 'bg-[#2C1E16] border-[#C5A059] text-white'
              : 'bg-[#FBF9F6] border-[#C5A059] text-[#2C1E16]'
        }`}
      >
        <div className="flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#C5A059] shrink-0" />
          <span>{notice.text}</span>
        </div>
        <button
          type="button"
          onClick={dismissNotice}
          aria-label="Dismiss notification"
          className="p-1 opacity-80 hover:opacity-100 cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  ) : null;

  if (!sessionUser || customerRoute === 'auth') {
    return (
      <>
        <AuthView
          onSuccess={() => setCustomerRoute('shop')}
          onCancel={sessionUser ? () => setCustomerRoute('shop') : undefined}
        />
        {noticeToast}
      </>
    );
  }

  if (portalMode === AppPortalMode.ADMIN_PANEL && isCurrentUserAdmin) {
    return (
      <>
        <AdminDashboard />
        {noticeToast}
      </>
    );
  }

  const floatingWhatsAppUrl = buildWhatsAppOrderUrl({
    customerName: sessionUser.displayName,
    deliveryLocation,
  });

  return (
    <div className="min-h-screen bg-[#F6F1E9] text-[#2C1E16] flex flex-col">
      {/* Single-Row 3-Zone Top Header */}
      <header className="sticky top-0 z-40 bg-[#FBF9F6]/95 backdrop-blur-sm border-b border-[#E2D5C3]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          {/* Brand Wordmark */}
          <button
            type="button"
            onClick={() => setCustomerRoute('shop')}
            className="flex items-center gap-2.5 text-left cursor-pointer shrink-0"
          >
            <img
              src="/images/dorah_launcher_emblem_1797238883124.jpg"
              alt="Dorah Fashions emblem"
              className="w-9 h-9 rounded-full object-cover border border-[#C5A059]"
            />
            <div className="leading-none">
              <span className="font-display text-xl sm:text-2xl font-semibold tracking-wide text-[#2C1E16] block">
                DORAH FASHIONS
              </span>
              <span className="text-[10px] tracking-[0.2em] uppercase text-[#A37E3B] block mt-0.5">
                dorafashions.online
              </span>
            </div>
          </button>

          {/* Concise Nav Links */}
          <nav className="flex items-center gap-2 sm:gap-5 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setCustomerRoute('shop')}
              className={`whitespace-nowrap px-2.5 py-1.5 rounded-lg transition cursor-pointer ${
                customerRoute === 'shop'
                  ? 'text-[#2C1E16] bg-[#EDE4D5]'
                  : 'text-[#6A5243] hover:text-[#2C1E16]'
              }`}
            >
              Shop
            </button>
            <button
              type="button"
              onClick={() => setCustomerRoute('orders')}
              className={`whitespace-nowrap px-2.5 py-1.5 rounded-lg transition cursor-pointer ${
                customerRoute === 'orders'
                  ? 'text-[#2C1E16] bg-[#EDE4D5]'
                  : 'text-[#6A5243] hover:text-[#2C1E16]'
              }`}
            >
              My Orders
            </button>
            {isCurrentUserAdmin && (
              <button
                type="button"
                onClick={() => switchPortal(AppPortalMode.ADMIN_PANEL)}
                className="hidden sm:inline-flex items-center gap-1 whitespace-nowrap px-2.5 py-1.5 rounded-lg text-[#A37E3B] hover:bg-[#F5ECD8] transition cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Admin Suite</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setCustomerRoute('auth')}
              className="hidden md:inline-flex items-center gap-1 whitespace-nowrap px-2.5 py-1.5 rounded-lg text-[#6A5243] hover:text-[#2C1E16] cursor-pointer"
            >
              <User className="w-3.5 h-3.5" />
              <span>{sessionUser.displayName.split(' ')[0]}</span>
            </button>
          </nav>

          {/* 1 Primary CTA: Bag */}
          <button
            type="button"
            onClick={() => {
              setDrawerStep('bag');
              setDrawerOpen(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#2C1E16] hover:bg-[#3F2C21] text-white text-xs font-semibold transition shrink-0 cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4 text-[#C5A059]" />
            <span>Bag</span>
            <span className="font-mono-tabular px-1.5 py-0.5 rounded-md bg-[#C5A059] text-[#2C1E16] text-[11px] font-bold">
              {cartItemCount}
            </span>
          </button>
        </div>
      </header>

      {/* Main View */}
      <main className="flex-1">
        {customerRoute === 'shop' && (
          <StorefrontView
            onOpenCheckoutNow={() => {
              setDrawerStep('checkout');
              setDrawerOpen(true);
            }}
          />
        )}
        {customerRoute === 'orders' && (
          <CustomerOrdersView onBrowseShop={() => setCustomerRoute('shop')} />
        )}
        {customerRoute === 'confirmation' && (
          <OrderConfirmationView
            onContinueShopping={() => setCustomerRoute('shop')}
            onViewMyOrders={() => setCustomerRoute('orders')}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="bg-[#2C1E16] text-[#EDE4D5] border-t border-[#C5A059]/40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 md:grid-cols-3 gap-8 text-xs">
          <div>
            <h4 className="font-display text-2xl font-semibold text-white mb-2">
              DORAH FASHIONS
            </h4>
            <p className="text-[#EDE4D5]/80 leading-relaxed max-w-xs">
              Luxury beads, pearl &amp; crystal beaded handbags, gold-toned hardware, and bespoke
              bridal commissions crafted in Kampala, Uganda.
            </p>
          </div>
          <div className="space-y-1.5">
            <p className="font-semibold uppercase tracking-wider text-[#C5A059] mb-2">
              Atelier Desk &amp; Dispatch
            </p>
            <p>Kampala Central &amp; Nationwide Uganda Delivery</p>
            <p>WhatsApp Concierge: {WHATSAPP_NUMBER_DISPLAY}</p>
            <p>Website: dorafashions.online</p>
          </div>
          <div className="flex flex-col items-start md:items-end justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCustomerRoute('auth')}
                className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold cursor-pointer"
              >
                Switch Portal / Account
              </button>
              <button
                type="button"
                onClick={signOut}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-white/20 hover:bg-white/10 text-white cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
            <p className="text-[#EDE4D5]/60">
              &copy; {new Date().getFullYear()} DORAH FASHIONS. All rights reserved.
            </p>
          </div>
        </div>
      </footer>

      {/* Floating WhatsApp Concierge Button */}
      <a
        href={floatingWhatsAppUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Order via WhatsApp"
        className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 px-4 py-3 rounded-full bg-[#1F9D55] hover:bg-[#198246] text-white text-xs font-semibold shadow-xl transition"
      >
        <MessageCircle className="w-4 h-4" />
        <span className="hidden sm:inline">WhatsApp Order</span>
      </a>

      {/* Cart & Checkout Slide-Over Drawer */}
      <CartCheckoutDrawer
        isOpen={drawerOpen}
        initialStep={drawerStep}
        onClose={() => setDrawerOpen(false)}
        onOrderConfirmed={() => setCustomerRoute('confirmation')}
      />

      {noticeToast}
    </div>
  );
};

export function App() {
  return (
    <StoreProvider>
      <DorahFashionsShell />
    </StoreProvider>
  );
}

export default App;
