import React, { useState } from 'react';
import { MessageCircle, Minus, Plus, ShoppingBag, Zap } from 'lucide-react';
import type { Product } from '../types/store';
import { formatUGX } from '../types/store';
import { useStore } from '../context/StoreContext';
import { buildWhatsAppOrderUrl } from '../utils/whatsapp';
import { StoreImage } from './StoreImage';

interface ProductCardProps {
  product: Product;
  onInspect: (product: Product) => void;
  onBuyNow: (product: Product, color: string, size: string, qty: number) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product, onInspect, onBuyNow }) => {
  const { addToCart, sessionUser, deliveryLocation } = useStore();
  const [selectedColor, setSelectedColor] = useState(product.colors[0] || 'Champagne Gold');
  const [selectedSize, setSelectedSize] = useState(product.sizes[0] || 'Standard');
  const [quantity, setQuantity] = useState(1);

  const isOutOfStock = product.stock <= 0;

  const whatsappUrl = buildWhatsAppOrderUrl({
    customerName: sessionUser?.displayName,
    deliveryLocation,
    totalPrice: product.price * quantity,
    items: [
      {
        product,
        selectedColor,
        selectedSize,
        quantity,
      },
    ],
  });

  return (
    <article className="group bg-[#FBF9F6] border border-[#E2D5C3] rounded-2xl overflow-hidden flex flex-col transition hover:border-[#C5A059]">
      {/* Image */}
      <div
        onClick={() => onInspect(product)}
        className="relative aspect-[4/3] bg-[#EDE4D5] overflow-hidden cursor-pointer"
      >
        <StoreImage
          imageUrl={product.imageUrl}
          alt={product.name}
          className="w-full h-full transition duration-500 group-hover:scale-[1.03]"
        />
        {isOutOfStock && (
          <div className="absolute inset-0 bg-[#2C1E16]/60 flex items-center justify-center">
            <span className="text-xs font-semibold tracking-[0.2em] uppercase text-white">
              Sold Out
            </span>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-5 flex-1 flex flex-col">
        {/* Clean unboxed typographic metadata */}
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#A37E3B] mb-1.5">
          {product.category} <span className="text-[#6A5243]/50 mx-1">·</span> {product.sku}
          <span className="text-[#6A5243]/50 mx-1">·</span>{' '}
          <span className={product.stock <= 10 ? 'text-[#9A3412]' : 'text-[#6A5243]'}>
            {isOutOfStock ? 'Out of stock' : `${product.stock} in stock`}
          </span>
        </p>

        <h3
          onClick={() => onInspect(product)}
          className="font-display text-2xl font-semibold text-[#2C1E16] leading-snug mb-1.5 cursor-pointer hover:text-[#A37E3B] transition line-clamp-2"
        >
          {product.name}
        </h3>

        <p className="font-mono-tabular text-base font-semibold text-[#2C1E16] mb-3">
          {formatUGX(product.price)}
        </p>

        <p className="text-xs text-[#6A5243] leading-relaxed line-clamp-2 mb-4">
          {product.description}
        </p>

        {/* Interactive variant pickers */}
        <div className="space-y-2.5 mb-4 mt-auto">
          {product.colors.length > 0 && (
            <div>
              <span className="block text-[11px] font-semibold uppercase tracking-wider text-[#6A5243] mb-1">
                Color: <span className="text-[#2C1E16]">{selectedColor}</span>
              </span>
              <div className="flex flex-wrap gap-1.5">
                {product.colors.slice(0, 4).map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setSelectedColor(color)}
                    className={`px-2 py-1 rounded-md text-[11px] font-medium border transition cursor-pointer ${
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

          {product.sizes.length > 0 && (
            <div>
              <span className="block text-[11px] font-semibold uppercase tracking-wider text-[#6A5243] mb-1">
                Size / Pack
              </span>
              <div className="flex flex-wrap gap-1.5">
                {product.sizes.slice(0, 4).map((size) => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => setSelectedSize(size)}
                    className={`px-2 py-1 rounded-md text-[11px] font-medium border transition cursor-pointer ${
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

        {/* Quantity & Actions */}
        <div className="pt-3 border-t border-[#E2D5C3] space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex items-center border border-[#E2D5C3] rounded-lg bg-white">
              <button
                type="button"
                disabled={isOutOfStock || quantity <= 1}
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
                className="p-2 text-[#2C1E16] disabled:opacity-40 cursor-pointer"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="px-2.5 text-xs font-semibold font-mono-tabular text-[#2C1E16]">
                {quantity}
              </span>
              <button
                type="button"
                disabled={isOutOfStock || quantity >= product.stock}
                onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                aria-label="Increase quantity"
                className="p-2 text-[#2C1E16] disabled:opacity-40 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              type="button"
              disabled={isOutOfStock}
              onClick={() => addToCart(product, selectedColor, selectedSize, quantity)}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#2C1E16] hover:bg-[#3F2C21] disabled:opacity-40 text-white text-xs font-semibold transition cursor-pointer"
            >
              <ShoppingBag className="w-3.5 h-3.5 text-[#C5A059]" />
              <span>Add to Bag</span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={isOutOfStock}
              onClick={() => onBuyNow(product, selectedColor, selectedSize, quantity)}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#F5ECD8] hover:bg-[#EDE4D5] border border-[#C5A059]/60 disabled:opacity-40 text-[#2C1E16] text-xs font-semibold transition cursor-pointer"
            >
              <Zap className="w-3.5 h-3.5 text-[#A37E3B]" />
              <span>Buy Now</span>
            </button>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#1F9D55] hover:bg-[#198246] text-white text-xs font-semibold transition"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>WhatsApp</span>
            </a>
          </div>
        </div>
      </div>
    </article>
  );
};
