import React, { useState } from 'react';
import { MessageCircle, Minus, Plus, ShieldCheck, ShoppingBag, Truck, X, Zap } from 'lucide-react';
import type { Product } from '../types/store';
import { formatUGX } from '../types/store';
import { useStore } from '../context/StoreContext';
import { buildWhatsAppOrderUrl } from '../utils/whatsapp';
import { StoreImage } from './StoreImage';

interface ProductDetailModalProps {
  product: Product;
  onClose: () => void;
  onBuyNow: (product: Product, color: string, size: string, qty: number) => void;
}

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  product,
  onClose,
  onBuyNow,
}) => {
  const { addToCart, sessionUser, deliveryLocation } = useStore();
  const [selectedColor, setSelectedColor] = useState(product.colors[0] || 'Champagne Gold');
  const [selectedSize, setSelectedSize] = useState(product.sizes[0] || 'Standard');
  const [quantity, setQuantity] = useState(1);

  const isOutOfStock = product.stock <= 0;
  const whatsappUrl = buildWhatsAppOrderUrl({
    customerName: sessionUser?.displayName,
    deliveryLocation,
    totalPrice: product.price * quantity,
    items: [{ product, selectedColor, selectedSize, quantity }],
  });

  return (
    <div className="fixed inset-0 z-50 bg-[#2C1E16]/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="relative w-full max-w-4xl bg-[#FBF9F6] border border-[#E2D5C3] rounded-2xl overflow-hidden shadow-2xl grid grid-cols-1 md:grid-cols-12">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close product preview"
          className="absolute top-4 right-4 z-10 w-9 h-9 rounded-full bg-white/95 border border-[#E2D5C3] flex items-center justify-center text-[#2C1E16] hover:bg-[#EDE4D5] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="md:col-span-6 bg-[#EDE4D5] min-h-[280px] md:min-h-[480px]">
          <StoreImage imageUrl={product.imageUrl} alt={product.name} className="w-full h-full" />
        </div>

        <div className="md:col-span-6 p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#A37E3B] mb-2">
              {product.category} · {product.sku} ·{' '}
              {isOutOfStock ? 'Out of stock' : `${product.stock} available`}
            </p>
            <h2 className="font-display text-3xl font-semibold text-[#2C1E16] leading-tight mb-2">
              {product.name}
            </h2>
            <p className="font-mono-tabular text-2xl font-semibold text-[#2C1E16] mb-4">
              {formatUGX(product.price)}
            </p>
            <p className="text-sm text-[#6A5243] leading-relaxed mb-6">{product.description}</p>

            {/* Color Selection */}
            {product.colors.length > 0 && (
              <div className="mb-4">
                <span className="block text-xs font-semibold uppercase tracking-wider text-[#6A5243] mb-2">
                  Colorway: <span className="text-[#2C1E16]">{selectedColor}</span>
                </span>
                <div className="flex flex-wrap gap-2">
                  {product.colors.map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => setSelectedColor(color)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition cursor-pointer ${
                        selectedColor === color
                          ? 'bg-[#2C1E16] border-[#2C1E16] text-white'
                          : 'bg-white border-[#E2D5C3] text-[#6A5243] hover:border-[#C5A059]'
                      }`}
                    >
                      {color}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Size Selection */}
            {product.sizes.length > 0 && (
              <div className="mb-5">
                <span className="block text-xs font-semibold uppercase tracking-wider text-[#6A5243] mb-2">
                  Size / Weight: <span className="text-[#2C1E16]">{selectedSize}</span>
                </span>
                <div className="flex flex-wrap gap-2">
                  {product.sizes.map((size) => (
                    <button
                      key={size}
                      type="button"
                      onClick={() => setSelectedSize(size)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition cursor-pointer ${
                        selectedSize === size
                          ? 'bg-[#F5ECD8] border-[#C5A059] text-[#2C1E16]'
                          : 'bg-white border-[#E2D5C3] text-[#6A5243] hover:border-[#C5A059]'
                      }`}
                    >
                      {size}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-[#E2D5C3] space-y-3">
            <div className="flex items-center gap-3">
              <div className="inline-flex items-center border border-[#E2D5C3] rounded-xl bg-white">
                <button
                  type="button"
                  disabled={isOutOfStock || quantity <= 1}
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="p-2.5 text-[#2C1E16] disabled:opacity-40 cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="px-3 text-sm font-semibold font-mono-tabular">{quantity}</span>
                <button
                  type="button"
                  disabled={isOutOfStock || quantity >= product.stock}
                  onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                  className="p-2.5 text-[#2C1E16] disabled:opacity-40 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                disabled={isOutOfStock}
                onClick={() => {
                  addToCart(product, selectedColor, selectedSize, quantity);
                  onClose();
                }}
                className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#2C1E16] hover:bg-[#3F2C21] disabled:opacity-40 text-white text-sm font-semibold transition cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4 text-[#C5A059]" />
                <span>Add to Bag · {formatUGX(product.price * quantity)}</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={isOutOfStock}
                onClick={() => {
                  onClose();
                  onBuyNow(product, selectedColor, selectedSize, quantity);
                }}
                className="inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-[#F5ECD8] hover:bg-[#EDE4D5] border border-[#C5A059] disabled:opacity-40 text-[#2C1E16] text-xs font-semibold transition cursor-pointer"
              >
                <Zap className="w-4 h-4 text-[#A37E3B]" />
                <span>Instant Checkout</span>
              </button>

              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-[#1F9D55] hover:bg-[#198246] text-white text-xs font-semibold transition"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Order via WhatsApp</span>
              </a>
            </div>

            <div className="pt-2 flex flex-wrap gap-4 text-[11px] text-[#6A5243]">
              <span className="inline-flex items-center gap-1.5">
                <Truck className="w-3.5 h-3.5 text-[#A37E3B]" />
                Free delivery over UGX 250,000
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-[#A37E3B]" />
                Artisan Quality Inspected
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
