import React, { useState } from 'react';
import { ShieldCheck, ShoppingBag, ArrowRight, Sparkles } from 'lucide-react';
import { AppPortalMode } from '../types/store';
import { useStore } from '../context/StoreContext';
import { StoreImage } from './StoreImage';

interface AuthViewProps {
  onSuccess?: () => void;
  onCancel?: () => void;
}

export const AuthView: React.FC<AuthViewProps> = ({ onSuccess, onCancel }) => {
  const { signIn } = useStore();
  const [selectedPortal, setSelectedPortal] = useState<AppPortalMode>(AppPortalMode.CUSTOMER_STORE);
  const [displayName, setDisplayName] = useState('Atelier Guest');
  const [email, setEmail] = useState('guest@dorafashions.online');

  const handlePortalSwitch = (mode: AppPortalMode) => {
    setSelectedPortal(mode);
    if (mode === AppPortalMode.ADMIN_PANEL && email === 'guest@dorafashions.online') {
      setEmail('markniaras@gmail.com');
      setDisplayName('Mark Niaras');
    } else if (mode === AppPortalMode.CUSTOMER_STORE && email === 'markniaras@gmail.com') {
      setEmail('guest@dorafashions.online');
      setDisplayName('Atelier Guest');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const ok = signIn({
      email,
      displayName,
      portal: selectedPortal,
    });
    if (ok && onSuccess) {
      onSuccess();
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F1E9] flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-12 bg-[#FBF9F6] border border-[#E2D5C3] rounded-2xl overflow-hidden shadow-lg">
        {/* Brand editorial panel */}
        <div className="md:col-span-5 relative bg-[#2C1E16] text-[#FBF9F6] p-8 flex flex-col justify-between min-h-[280px]">
          <StoreImage
            imageUrl="drawable://img_hero_beads"
            alt="Dorah Fashions luxury beads and handwoven bags"
            className="absolute inset-0 w-full h-full opacity-35"
          />
          <div className="relative z-10">
            <div className="flex items-center gap-3 mb-6">
              <img
                src="/images/dorah_launcher_emblem_1797238883124.jpg"
                alt="Dorah Fashions emblem"
                className="w-11 h-11 rounded-full object-cover border border-[#C5A059]"
              />
              <div>
                <p className="text-xs tracking-[0.22em] uppercase text-[#C5A059] font-semibold">
                  dorafashions.online
                </p>
                <p className="font-display text-2xl font-semibold tracking-wide text-white">
                  DORAH FASHIONS
                </p>
              </div>
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold leading-tight text-white mb-3">
              Beautiful Beads. Beautiful Creations.
            </h1>
            <p className="text-sm text-[#EDE4D5]/90 leading-relaxed">
              Kampala’s curated atelier for bag-making beads, pearl &amp; crystal totes, gold hardware,
              and bespoke bridal commissions.
            </p>
          </div>
          <div className="relative z-10 pt-8 text-xs text-[#F5ECD8]/80 space-y-1">
            <p>WhatsApp Concierge · +256775803896</p>
            <p>MTN MoMo &amp; Airtel Money Checkout</p>
          </div>
        </div>

        {/* Sign-in & Portal Selection */}
        <div className="md:col-span-7 p-7 sm:p-10 flex flex-col justify-center">
          <div className="flex items-center justify-between mb-6">
            <div>
              <p className="text-xs uppercase tracking-[0.18em] text-[#A37E3B] font-semibold mb-1">
                Account &amp; Access Portal
              </p>
              <h2 className="font-display text-3xl font-semibold text-[#2C1E16]">
                Enter the Atelier
              </h2>
            </div>
            {onCancel && (
              <button
                type="button"
                onClick={onCancel}
                className="text-xs font-medium text-[#6A5243] hover:text-[#2C1E16] underline underline-offset-4 cursor-pointer"
              >
                Back to Shop
              </button>
            )}
          </div>

          {/* Portal Selector */}
          <div className="grid grid-cols-2 gap-3 mb-6">
            <button
              type="button"
              onClick={() => handlePortalSwitch(AppPortalMode.CUSTOMER_STORE)}
              className={`flex flex-col items-start gap-1.5 p-3.5 rounded-xl border text-left transition cursor-pointer ${
                selectedPortal === AppPortalMode.CUSTOMER_STORE
                  ? 'bg-[#F5ECD8] border-[#C5A059] text-[#2C1E16]'
                  : 'bg-white border-[#E2D5C3] text-[#6A5243] hover:border-[#C5A059]/60'
              }`}
            >
              <ShoppingBag className="w-4 h-4 text-[#A37E3B]" />
              <span className="text-sm font-semibold">Customer Store</span>
              <span className="text-xs text-[#6A5243]">Shop beads, bags &amp; track orders</span>
            </button>

            <button
              type="button"
              onClick={() => handlePortalSwitch(AppPortalMode.ADMIN_PANEL)}
              className={`flex flex-col items-start gap-1.5 p-3.5 rounded-xl border text-left transition cursor-pointer ${
                selectedPortal === AppPortalMode.ADMIN_PANEL
                  ? 'bg-[#2C1E16] border-[#2C1E16] text-white'
                  : 'bg-white border-[#E2D5C3] text-[#6A5243] hover:border-[#C5A059]/60'
              }`}
            >
              <ShieldCheck
                className={`w-4 h-4 ${
                  selectedPortal === AppPortalMode.ADMIN_PANEL ? 'text-[#C5A059]' : 'text-[#A37E3B]'
                }`}
              />
              <span className="text-sm font-semibold">Admin Panel</span>
              <span
                className={`text-xs ${
                  selectedPortal === AppPortalMode.ADMIN_PANEL ? 'text-[#EDE4D5]/80' : 'text-[#6A5243]'
                }`}
              >
                Inventory, orders &amp; MarzPay
              </span>
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="auth-display-name"
                className="block text-xs font-semibold uppercase tracking-wider text-[#6A5243] mb-1.5"
              >
                Full Name
              </label>
              <input
                id="auth-display-name"
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                required
                placeholder="e.g. Grace Namukasa"
                className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-[#E2D5C3] text-sm text-[#2C1E16] focus:outline-none focus:border-[#A37E3B]"
              />
            </div>

            <div>
              <label
                htmlFor="auth-email"
                className="block text-xs font-semibold uppercase tracking-wider text-[#6A5243] mb-1.5"
              >
                Email Address
              </label>
              <input
                id="auth-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="you@example.com"
                className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-[#E2D5C3] text-sm text-[#2C1E16] focus:outline-none focus:border-[#A37E3B]"
              />
            </div>

            <button
              type="submit"
              className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#2C1E16] hover:bg-[#3F2C21] text-white text-sm font-semibold transition cursor-pointer"
            >
              <span>
                {selectedPortal === AppPortalMode.ADMIN_PANEL
                  ? 'Sign In to Admin Suite'
                  : 'Continue to Storefront'}
              </span>
              <ArrowRight className="w-4 h-4 text-[#C5A059]" />
            </button>
          </form>

          {/* Quick preset accounts for easy evaluation */}
          <div className="mt-6 pt-5 border-t border-[#E2D5C3]">
            <p className="text-xs font-medium text-[#6A5243] mb-2.5 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#A37E3B]" />
              Quick Switch Profiles
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setSelectedPortal(AppPortalMode.CUSTOMER_STORE);
                  setDisplayName('Grace Namukasa');
                  setEmail('grace@kampalaclient.ug');
                }}
                className="px-3 py-1.5 rounded-lg bg-[#EDE4D5] hover:bg-[#E2D5C3] text-xs font-medium text-[#2C1E16] transition cursor-pointer"
              >
                Customer Profile
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedPortal(AppPortalMode.ADMIN_PANEL);
                  setDisplayName('Mark Niaras');
                  setEmail('markniaras@gmail.com');
                }}
                className="px-3 py-1.5 rounded-lg bg-[#F5ECD8] hover:bg-[#EDE4D5] border border-[#C5A059]/40 text-xs font-medium text-[#2C1E16] transition cursor-pointer"
              >
                Admin · markniaras@gmail.com
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedPortal(AppPortalMode.ADMIN_PANEL);
                  setDisplayName('Namataka Doreen');
                  setEmail('namatakadoreen89@gmail.com');
                }}
                className="px-3 py-1.5 rounded-lg bg-[#F5ECD8] hover:bg-[#EDE4D5] border border-[#C5A059]/40 text-xs font-medium text-[#2C1E16] transition cursor-pointer"
              >
                Founder · namatakadoreen89@gmail.com
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
