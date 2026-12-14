import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Loader2,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Smartphone,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import {
  DELIVERY_LOCATIONS,
  FREE_DELIVERY_THRESHOLD_UGX,
  PAYMENT_METHOD_LABELS,
  PaymentMethodType,
  formatUGX,
} from '../types/store';
import { useStore } from '../context/StoreContext';
import { MarzPayPhoneHelper } from '../utils/marzpay';
import { buildWhatsAppOrderUrl } from '../utils/whatsapp';
import { StoreImage } from './StoreImage';

interface CartCheckoutDrawerProps {
  isOpen: boolean;
  initialStep?: 'bag' | 'checkout';
  onClose: () => void;
  onOrderConfirmed: () => void;
}

export const CartCheckoutDrawer: React.FC<CartCheckoutDrawerProps> = ({
  isOpen,
  initialStep = 'bag',
  onClose,
  onOrderConfirmed,
}) => {
  const {
    cart,
    cartItemCount,
    cartSubtotalUgx,
    deliveryLocation,
    setDeliveryLocation,
    shippingFeeUgx,
    cartTotalUgx,
    updateCartItemQuantity,
    removeCartItem,
    clearCart,
    sessionUser,
    placeOrder,
    isPlacingOrder,
  } = useStore();

  const [step, setStep] = useState<'bag' | 'checkout'>(initialStep);
  const [customerName, setCustomerName] = useState(sessionUser?.displayName || '');
  const [customerEmail, setCustomerEmail] = useState(sessionUser?.email || '');
  const [customerPhone, setCustomerPhone] = useState('+256775');
  const [shippingAddress, setShippingAddress] = useState('');
  const [postalCode, setPostalCode] = useState('UG-KLA');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodType>(
    PaymentMethodType.MOBILE_MONEY,
  );
  const [mobileMoneyPhone, setMobileMoneyPhone] = useState('');

  React.useEffect(() => {
    if (isOpen) {
      setStep(initialStep);
      if (sessionUser?.displayName && !customerName) setCustomerName(sessionUser.displayName);
      if (sessionUser?.email && !customerEmail) setCustomerEmail(sessionUser.email);
    }
  }, [isOpen, initialStep, sessionUser, customerName, customerEmail]);

  const effectiveMomoPhone = mobileMoneyPhone.trim() || customerPhone.trim();
  const normalizedMomo = useMemo(
    () => MarzPayPhoneHelper.normalizeUgandaPhone(effectiveMomoPhone),
    [effectiveMomoPhone],
  );
  const detectedCarrier = useMemo(
    () => MarzPayPhoneHelper.providerDisplayName(MarzPayPhoneHelper.detectProvider(effectiveMomoPhone)),
    [effectiveMomoPhone],
  );

  if (!isOpen) return null;

  const progressRatio = Math.min(1, cartSubtotalUgx / FREE_DELIVERY_THRESHOLD_UGX);
  const remainingForFreeDelivery = Math.max(0, FREE_DELIVERY_THRESHOLD_UGX - cartSubtotalUgx);

  const whatsappBagUrl = buildWhatsAppOrderUrl({
    customerName: customerName || sessionUser?.displayName,
    deliveryLocation,
    shippingAddress,
    items: cart,
    totalPrice: cartTotalUgx,
  });

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const confirmed = await placeOrder({
      customerName,
      customerEmail,
      customerPhone,
      deliveryLocation,
      shippingAddress,
      postalCode,
      paymentMethod,
      mobileMoneyPhone: effectiveMomoPhone,
    });
    if (confirmed) {
      onClose();
      onOrderConfirmed();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#2C1E16]/55 backdrop-blur-xs">
      <div className="w-full max-w-lg bg-[#FBF9F6] h-full flex flex-col border-l border-[#E2D5C3] shadow-2xl">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#E2D5C3] flex items-center justify-between bg-white">
          <div className="flex items-center gap-2.5">
            {step === 'checkout' && (
              <button
                type="button"
                onClick={() => setStep('bag')}
                aria-label="Back to shopping bag"
                className="p-1.5 rounded-lg hover:bg-[#EDE4D5] text-[#2C1E16] cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#2C1E16]">
                {step === 'bag' ? `Your Atelier Bag (${cartItemCount})` : 'Express Checkout'}
              </h2>
              <p className="text-xs text-[#6A5243]">
                {step === 'bag'
                  ? 'Free Uganda courier over UGX 250,000'
                  : 'Secure UGX checkout & MarzPay Mobile Money'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="w-9 h-9 rounded-full border border-[#E2D5C3] flex items-center justify-center text-[#2C1E16] hover:bg-[#EDE4D5] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Free Delivery Progress */}
        {cart.length > 0 && (
          <div className="px-6 py-3 bg-[#F5ECD8]/65 border-b border-[#E2D5C3]">
            <div className="flex items-center justify-between text-xs font-medium text-[#2C1E16] mb-1.5">
              <span className="inline-flex items-center gap-1.5">
                <Truck className="w-3.5 h-3.5 text-[#A37E3B]" />
                {remainingForFreeDelivery === 0
                  ? 'Unlocked Complimentary Courier Delivery!'
                  : `Add ${formatUGX(remainingForFreeDelivery)} more for free delivery`}
              </span>
              <span className="font-mono-tabular font-semibold">
                {Math.round(progressRatio * 100)}%
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-[#E2D5C3] overflow-hidden">
              <div
                className="h-full bg-[#C5A059] transition-all duration-300"
                style={{ width: `${progressRatio * 100}%` }}
              />
            </div>
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <ShoppingBag className="w-10 h-10 text-[#C5A059] mb-3" />
              <p className="font-display text-2xl font-semibold text-[#2C1E16] mb-1">
                Your bag is empty
              </p>
              <p className="text-sm text-[#6A5243] max-w-xs mb-6">
                Explore handcrafted pearl bags, faceted crystal beads, and 24k gold-toned hardware.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 rounded-xl bg-[#2C1E16] text-white text-sm font-semibold cursor-pointer"
              >
                Browse Catalogue
              </button>
            </div>
          ) : step === 'bag' ? (
            <div className="space-y-4">
              {cart.map((item, idx) => (
                <div
                  key={`${item.product.id}-${item.selectedColor}-${item.selectedSize}`}
                  className="flex gap-3.5 p-3.5 rounded-xl bg-white border border-[#E2D5C3]"
                >
                  <StoreImage
                    imageUrl={item.product.imageUrl}
                    alt={item.product.name}
                    className="w-20 h-20 rounded-lg shrink-0 bg-[#EDE4D5]"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="text-sm font-semibold text-[#2C1E16] line-clamp-1">
                        {item.product.name}
                      </h4>
                      <button
                        type="button"
                        onClick={() => removeCartItem(idx)}
                        aria-label={`Remove ${item.product.name}`}
                        className="text-[#6A5243] hover:text-[#9A3412] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-xs text-[#6A5243] mt-0.5">
                      {item.selectedColor} · {item.selectedSize}
                    </p>
                    <div className="flex items-center justify-between mt-3">
                      <div className="inline-flex items-center border border-[#E2D5C3] rounded-lg">
                        <button
                          type="button"
                          onClick={() => updateCartItemQuantity(idx, -1)}
                          className="p-1.5 text-[#2C1E16] cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="px-2.5 text-xs font-semibold font-mono-tabular">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateCartItemQuantity(idx, 1)}
                          disabled={item.quantity >= item.product.stock}
                          className="p-1.5 text-[#2C1E16] disabled:opacity-40 cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                      <span className="font-mono-tabular text-sm font-semibold text-[#2C1E16]">
                        {formatUGX(item.product.price * item.quantity)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}

              {/* Delivery Zone */}
              <div className="pt-3 border-t border-[#E2D5C3]">
                <label
                  htmlFor="bag-delivery-zone"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#6A5243] mb-1.5"
                >
                  Uganda Delivery Region
                </label>
                <select
                  id="bag-delivery-zone"
                  value={deliveryLocation}
                  onChange={(e) => setDeliveryLocation(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#E2D5C3] text-sm text-[#2C1E16] focus:outline-none focus:border-[#A37E3B]"
                >
                  {DELIVERY_LOCATIONS.map((loc) => (
                    <option key={loc.label} value={loc.label}>
                      {loc.label} ({formatUGX(loc.fee)} · {loc.eta})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={clearCart}
                  className="text-xs font-medium text-[#6A5243] hover:text-[#9A3412] underline underline-offset-4 cursor-pointer"
                >
                  Clear Shopping Bag
                </button>
              </div>
            </div>
          ) : (
            <form id="checkout-order-form" onSubmit={handleCheckoutSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#6A5243] mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Grace Namukasa"
                    className="w-full px-3 py-2 rounded-lg bg-white border border-[#E2D5C3] text-sm text-[#2C1E16] focus:outline-none focus:border-[#A37E3B]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#6A5243] mb-1">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="client@example.com"
                    className="w-full px-3 py-2 rounded-lg bg-white border border-[#E2D5C3] text-sm text-[#2C1E16] focus:outline-none focus:border-[#A37E3B]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#6A5243] mb-1">
                    Contact Phone *
                  </label>
                  <input
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="+256775803896"
                    className="w-full px-3 py-2 rounded-lg bg-white border border-[#E2D5C3] text-sm text-[#2C1E16] focus:outline-none focus:border-[#A37E3B]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#6A5243] mb-1">
                    Delivery Region *
                  </label>
                  <select
                    value={deliveryLocation}
                    onChange={(e) => setDeliveryLocation(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-white border border-[#E2D5C3] text-sm text-[#2C1E16] focus:outline-none focus:border-[#A37E3B]"
                  >
                    {DELIVERY_LOCATIONS.map((loc) => (
                      <option key={loc.label} value={loc.label}>
                        {loc.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#6A5243] mb-1">
                  Street / Estate / Landmark *
                </label>
                <input
                  type="text"
                  required
                  value={shippingAddress}
                  onChange={(e) => setShippingAddress(e.target.value)}
                  placeholder="Plot 14, Acacia Avenue, Kololo, Kampala"
                  className="w-full px-3 py-2 rounded-lg bg-white border border-[#E2D5C3] text-sm text-[#2C1E16] focus:outline-none focus:border-[#A37E3B]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#6A5243] mb-1">
                  Area Code / Delivery Note
                </label>
                <input
                  type="text"
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value)}
                  placeholder="UG-KLA"
                  className="w-full px-3 py-2 rounded-lg bg-white border border-[#E2D5C3] text-sm text-[#2C1E16] focus:outline-none focus:border-[#A37E3B]"
                />
              </div>

              {/* Payment Method */}
              <div className="pt-2">
                <span className="block text-xs font-semibold uppercase tracking-wider text-[#6A5243] mb-2">
                  Select Payment Method
                </span>
                <div className="space-y-2">
                  {Object.values(PaymentMethodType).map((method) => (
                    <button
                      key={method}
                      type="button"
                      onClick={() => setPaymentMethod(method)}
                      className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-left text-sm font-medium transition cursor-pointer ${
                        paymentMethod === method
                          ? 'bg-[#F5ECD8] border-[#C5A059] text-[#2C1E16]'
                          : 'bg-white border-[#E2D5C3] text-[#6A5243]'
                      }`}
                    >
                      <span>{PAYMENT_METHOD_LABELS[method]}</span>
                      {paymentMethod === method && (
                        <CheckCircle2 className="w-4 h-4 text-[#A37E3B]" />
                      )}
                    </button>
                  ))}
                </div>
              </div>

              {/* MarzPay Mobile Money Uganda Field */}
              {paymentMethod === PaymentMethodType.MOBILE_MONEY && (
                <div className="p-4 rounded-xl bg-[#EDE4D5]/70 border border-[#C5A059]/60 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2C1E16]">
                      <Smartphone className="w-4 h-4 text-[#A37E3B]" />
                      MarzPay Uganda Mobile Money Prompt
                    </span>
                    <span className="text-[11px] font-semibold text-[#A37E3B]">
                      {detectedCarrier}
                    </span>
                  </div>
                  <input
                    type="tel"
                    value={mobileMoneyPhone}
                    onChange={(e) => setMobileMoneyPhone(e.target.value)}
                    placeholder={`Leave blank to use ${customerPhone || '077XXXXXXX'}`}
                    className="w-full px-3 py-2 rounded-lg bg-white border border-[#E2D5C3] text-sm text-[#2C1E16] focus:outline-none focus:border-[#A37E3B]"
                  />
                  <p className="text-[11px] text-[#6A5243]">
                    {normalizedMomo
                      ? `Normalized MSISDN: ${normalizedMomo} · Instant collection prompt dispatched upon checkout.`
                      : 'Enter a valid Uganda MTN (077/078/076) or Airtel (070/075/074) number.'}
                  </p>
                </div>
              )}
            </form>
          )}
        </div>

        {/* Footer Totals & CTAs */}
        {cart.length > 0 && (
          <div className="p-6 border-t border-[#E2D5C3] bg-white space-y-3">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-[#6A5243]">
                <span>Subtotal</span>
                <span className="font-mono-tabular">{formatUGX(cartSubtotalUgx)}</span>
              </div>
              <div className="flex justify-between text-[#6A5243]">
                <span>Delivery ({deliveryLocation})</span>
                <span className="font-mono-tabular">
                  {shippingFeeUgx === 0 ? 'FREE' : formatUGX(shippingFeeUgx)}
                </span>
              </div>
              <div className="flex justify-between text-base font-semibold text-[#2C1E16] pt-2 border-t border-[#E2D5C3]">
                <span>Total</span>
                <span className="font-mono-tabular">{formatUGX(cartTotalUgx)}</span>
              </div>
            </div>

            {step === 'bag' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <a
                  href={whatsappBagUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#1F9D55] hover:bg-[#198246] text-white text-xs font-semibold transition"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>WhatsApp Bag</span>
                </a>
                <button
                  type="button"
                  onClick={() => setStep('checkout')}
                  className="inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#2C1E16] hover:bg-[#3F2C21] text-white text-xs font-semibold transition cursor-pointer"
                >
                  <span>Proceed to Checkout</span>
                  <ArrowRight className="w-4 h-4 text-[#C5A059]" />
                </button>
              </div>
            ) : (
              <button
                type="submit"
                form="checkout-order-form"
                disabled={isPlacingOrder}
                className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-4 rounded-xl bg-[#2C1E16] hover:bg-[#3F2C21] disabled:opacity-60 text-white text-sm font-semibold transition cursor-pointer"
              >
                {isPlacingOrder ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-[#C5A059]" />
                    <span>Processing Order...</span>
                  </>
                ) : (
                  <>
                    <span>Confirm Order · {formatUGX(cartTotalUgx)}</span>
                    <ArrowRight className="w-4 h-4 text-[#C5A059]" />
                  </>
                )}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
