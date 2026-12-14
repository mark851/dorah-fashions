import React, { useState } from 'react';
import {
  Award,
  CheckCircle2,
  Gem,
  MessageCircle,
  RotateCcw,
  Search,
  Send,
  Sparkles,
  Star,
  Truck,
} from 'lucide-react';
import type { Product } from '../types/store';
import {
  PRICE_FILTER_LABELS,
  PriceFilterType,
  SORT_OPTION_LABELS,
  SortOptionType,
  WHATSAPP_NUMBER_DISPLAY,
} from '../types/store';
import { useStore } from '../context/StoreContext';
import { buildWhatsAppOrderUrl } from '../utils/whatsapp';
import { ProductCard } from './ProductCard';
import { ProductDetailModal } from './ProductDetailModal';
import { StoreImage } from './StoreImage';

interface StorefrontViewProps {
  onOpenCheckoutNow: () => void;
}

export const StorefrontView: React.FC<StorefrontViewProps> = ({ onOpenCheckoutNow }) => {
  const {
    activeHeroBanner,
    activePromoBanner,
    activeCategoryNames,
    selectedCategory,
    setSelectedCategory,
    searchQuery,
    setSearchQuery,
    priceFilter,
    setPriceFilter,
    sortOption,
    setSortOption,
    resetFilters,
    filteredProducts,
    products,
    approvedReviews,
    submitCustomerReview,
    addToCart,
    sessionUser,
    showNotice,
  } = useStore();

  const [inspectedProduct, setInspectedProduct] = useState<Product | null>(null);

  // Review Form State
  const [revName, setRevName] = useState(sessionUser?.displayName || '');
  const [revLocation, setRevLocation] = useState('Kampala Central');
  const [revProduct, setRevProduct] = useState(products[0]?.name || 'Pearl Beads Collection');
  const [revRating, setRevRating] = useState(5);
  const [revComment, setRevComment] = useState('');

  // Concierge Form State
  const [conciergeName, setConciergeName] = useState(sessionUser?.displayName || '');
  const [conciergeEmail, setConciergeEmail] = useState(sessionUser?.email || '');
  const [conciergeInquiry, setConciergeInquiry] = useState('');
  const [conciergeSent, setConciergeSent] = useState(false);

  const handleBuyNow = (product: Product, color: string, size: string, qty: number) => {
    addToCart(product, color, size, qty);
    onOpenCheckoutNow();
  };

  const handleReviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const ok = submitCustomerReview({
      customerName: revName,
      customerLocation: revLocation,
      productName: revProduct,
      rating: revRating,
      comment: revComment,
    });
    if (ok) {
      setRevComment('');
    }
  };

  const handleConciergeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!conciergeName.trim() || !conciergeInquiry.trim()) {
      showNotice('error', 'Enter your name and custom inquiry message.');
      return;
    }
    setConciergeSent(true);
    setConciergeInquiry('');
    showNotice('success', 'Concierge inquiry recorded. For fastest reply, tap WhatsApp.');
  };

  const scrollToCatalog = () => {
    const el = document.getElementById('atelier-catalogue');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const heroWhatsAppUrl = buildWhatsAppOrderUrl({
    customerName: sessionUser?.displayName,
  });

  return (
    <div className="space-y-14 pb-16">
      {/* Editorial Hero Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-6">
        <div className="relative rounded-3xl overflow-hidden bg-[#2C1E16] border border-[#E2D5C3] grid grid-cols-1 lg:grid-cols-12 min-h-[420px]">
          <div className="lg:col-span-7 p-8 sm:p-12 flex flex-col justify-center relative z-10">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#C5A059] mb-3">
              {activeHeroBanner?.badgeText || 'Featured Bead & Bag Catalogue · DORAH FASHIONS'}
            </p>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-semibold text-white leading-[1.06] mb-4">
              {activeHeroBanner?.title || 'Beautiful Beads. Beautiful Creations.'}
            </h1>
            <p className="text-sm sm:text-base text-[#EDE4D5]/90 leading-relaxed max-w-xl mb-7">
              {activeHeroBanner?.subtitle ||
                'Your premier destination for luxury bag beads, handmade beads, crystal beads, luminous pearl beads, acrylic beads, and custom beaded bags.'}
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={scrollToCatalog}
                className="px-6 py-3 rounded-xl bg-[#C5A059] hover:bg-[#A37E3B] text-[#2C1E16] hover:text-white text-sm font-semibold transition cursor-pointer"
              >
                {activeHeroBanner?.ctaText || 'Shop Now'}
              </button>
              <a
                href={heroWhatsAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#1F9D55] hover:bg-[#198246] text-white text-sm font-semibold transition"
              >
                <MessageCircle className="w-4 h-4" />
                <span>WhatsApp Atelier</span>
              </a>
            </div>
          </div>

          <div className="lg:col-span-5 relative min-h-[240px] lg:min-h-full">
            <StoreImage
              imageUrl={activeHeroBanner?.imageUrl || 'drawable://img_hero_beads'}
              alt={activeHeroBanner?.title || 'Dorah Fashions Collection'}
              className="w-full h-full"
            />
            <div className="hidden lg:block absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-[#2C1E16] to-transparent" />
          </div>
        </div>
      </section>

      {/* Search & Category Catalogue Controls */}
      <section id="atelier-catalogue" className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#A37E3B] mb-1">
              Curated Bead &amp; Bag Inventory
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#2C1E16]">
              Shop the Collection
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 sm:w-64">
              <Search className="w-4 h-4 text-[#6A5243] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search beads, SKU, bags..."
                aria-label="Search products"
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-white border border-[#E2D5C3] text-sm text-[#2C1E16] focus:outline-none focus:border-[#A37E3B]"
              />
            </div>

            <select
              value={priceFilter}
              onChange={(e) => setPriceFilter(e.target.value as PriceFilterType)}
              aria-label="Filter by price range"
              className="px-3 py-2 rounded-xl bg-white border border-[#E2D5C3] text-xs font-medium text-[#2C1E16] focus:outline-none focus:border-[#A37E3B]"
            >
              {Object.values(PriceFilterType).map((pf) => (
                <option key={pf} value={pf}>
                  {PRICE_FILTER_LABELS[pf]}
                </option>
              ))}
            </select>

            <select
              value={sortOption}
              onChange={(e) => setSortOption(e.target.value as SortOptionType)}
              aria-label="Sort products"
              className="px-3 py-2 rounded-xl bg-white border border-[#E2D5C3] text-xs font-medium text-[#2C1E16] focus:outline-none focus:border-[#A37E3B]"
            >
              {Object.values(SortOptionType).map((so) => (
                <option key={so} value={so}>
                  {SORT_OPTION_LABELS[so]}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Category Filter Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          {activeCategoryNames.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-[#2C1E16] border-[#2C1E16] text-white'
                  : 'bg-[#FBF9F6] border-[#E2D5C3] text-[#6A5243] hover:border-[#C5A059] hover:text-[#2C1E16]'
              }`}
            >
              {cat}
            </button>
          ))}

          {(selectedCategory !== 'All' ||
            searchQuery ||
            priceFilter !== PriceFilterType.ALL ||
            sortOption !== SortOptionType.FEATURED) && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium text-[#A37E3B] hover:text-[#2C1E16] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          )}
        </div>

        {/* Product Grid: 3-column desktop, 2-column tablet, 1-column mobile */}
        {filteredProducts.length === 0 ? (
          <div className="bg-[#FBF9F6] border border-[#E2D5C3] rounded-2xl p-12 text-center">
            <Sparkles className="w-8 h-8 text-[#C5A059] mx-auto mb-3" />
            <h3 className="font-display text-2xl font-semibold text-[#2C1E16] mb-1">
              No matching creations found
            </h3>
            <p className="text-sm text-[#6A5243] mb-4">
              Try adjusting your price filter or search term to view our full bead assortment.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="px-4 py-2 rounded-xl bg-[#2C1E16] text-white text-xs font-semibold cursor-pointer"
            >
              Show All Products
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onInspect={setInspectedProduct}
                onBuyNow={handleBuyNow}
              />
            ))}
          </div>
        )}
      </section>

      {/* Promotional Bridal / Custom Banner */}
      {activePromoBanner && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="rounded-3xl overflow-hidden bg-[#EDE4D5] border border-[#C5A059]/60 grid grid-cols-1 md:grid-cols-12 items-center">
            <div className="md:col-span-7 p-8 sm:p-10">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#A37E3B] mb-2">
                {activePromoBanner.badgeText}
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#2C1E16] mb-3">
                {activePromoBanner.title}
              </h2>
              <p className="text-sm text-[#6A5243] leading-relaxed mb-6 max-w-xl">
                {activePromoBanner.subtitle}
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('Custom Orders');
                  scrollToCatalog();
                }}
                className="px-5 py-2.5 rounded-xl bg-[#2C1E16] hover:bg-[#3F2C21] text-white text-xs font-semibold transition cursor-pointer"
              >
                {activePromoBanner.ctaText}
              </button>
            </div>
            <div className="md:col-span-5 h-56 md:h-72">
              <StoreImage
                imageUrl={activePromoBanner.imageUrl}
                alt={activePromoBanner.title}
                className="w-full h-full"
              />
            </div>
          </div>
        </section>
      )}

      {/* Craftsmanship Pillars */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="p-6 rounded-2xl bg-[#FBF9F6] border border-[#E2D5C3]">
            <Gem className="w-6 h-6 text-[#A37E3B] mb-3" />
            <h3 className="font-display text-2xl font-semibold text-[#2C1E16] mb-1.5">
              Artisan Grade Beads
            </h3>
            <p className="text-xs text-[#6A5243] leading-relaxed">
              Scratch-resistant ABS pearls, high-refraction bicone crystals, and precision-cut bag
              beads sorted for uniform weave tension.
            </p>
          </div>
          <div className="p-6 rounded-2xl bg-[#FBF9F6] border border-[#E2D5C3]">
            <Award className="w-6 h-6 text-[#A37E3B] mb-3" />
            <h3 className="font-display text-2xl font-semibold text-[#2C1E16] mb-1.5">
              Bespoke Bridal &amp; Wholesale
            </h3>
            <p className="text-xs text-[#6A5243] leading-relaxed">
              Commission matching bridal party beaded clutches or order bulk 1kg–2.5kg packs for
              your fashion house across East Africa.
            </p>
          </div>
          <div className="p-6 rounded-2xl bg-[#FBF9F6] border border-[#E2D5C3]">
            <Truck className="w-6 h-6 text-[#A37E3B] mb-3" />
            <h3 className="font-display text-2xl font-semibold text-[#2C1E16] mb-1.5">
              Same-Day Kampala Dispatch
            </h3>
            <p className="text-xs text-[#6A5243] leading-relaxed">
              Pay seamlessly via MTN MoMo, Airtel Money, or Cash on Delivery—with free courier
              delivery on orders above UGX 250,000.
            </p>
          </div>
        </div>
      </section>

      {/* Client Testimonials + Write Review */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 space-y-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#A37E3B] mb-1">
              Verified Client Testimonials
            </p>
            <h2 className="font-display text-3xl font-semibold text-[#2C1E16]">
              Loved by Designers &amp; Collectors
            </h2>
          </div>

          <div className="space-y-3">
            {approvedReviews.map((rev) => (
              <article
                key={rev.id}
                className="p-5 rounded-2xl bg-[#FBF9F6] border border-[#E2D5C3]"
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div>
                    <p className="text-sm font-semibold text-[#2C1E16]">{rev.customerName}</p>
                    <p className="text-xs text-[#6A5243]">
                      {rev.customerLocation} · {rev.productName}
                    </p>
                  </div>
                  <div className="flex items-center gap-0.5 text-[#C5A059]">
                    {Array.from({ length: rev.rating }).map((_, idx) => (
                      <Star key={idx} className="w-3.5 h-3.5 fill-current" />
                    ))}
                  </div>
                </div>
                <p className="text-sm text-[#2C1E16]/90 leading-relaxed">“{rev.comment}”</p>
              </article>
            ))}
          </div>
        </div>

        {/* Submit Review + Concierge Column */}
        <div className="lg:col-span-5 space-y-6">
          <form
            onSubmit={handleReviewSubmit}
            className="p-6 rounded-2xl bg-[#FBF9F6] border border-[#E2D5C3] space-y-3.5"
          >
            <h3 className="font-display text-2xl font-semibold text-[#2C1E16]">
              Share Your Experience
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                required
                value={revName}
                onChange={(e) => setRevName(e.target.value)}
                placeholder="Your Name"
                className="px-3 py-2 rounded-lg bg-white border border-[#E2D5C3] text-xs text-[#2C1E16] focus:outline-none focus:border-[#A37E3B]"
              />
              <input
                type="text"
                value={revLocation}
                onChange={(e) => setRevLocation(e.target.value)}
                placeholder="City (e.g. Entebbe)"
                className="px-3 py-2 rounded-lg bg-white border border-[#E2D5C3] text-xs text-[#2C1E16] focus:outline-none focus:border-[#A37E3B]"
              />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <select
                value={revProduct}
                onChange={(e) => setRevProduct(e.target.value)}
                className="col-span-2 px-3 py-2 rounded-lg bg-white border border-[#E2D5C3] text-xs text-[#2C1E16] focus:outline-none focus:border-[#A37E3B]"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.name}>
                    {p.name}
                  </option>
                ))}
              </select>
              <select
                value={revRating}
                onChange={(e) => setRevRating(Number(e.target.value))}
                className="px-3 py-2 rounded-lg bg-white border border-[#E2D5C3] text-xs text-[#2C1E16]"
              >
                {[5, 4, 3, 2, 1].map((n) => (
                  <option key={n} value={n}>
                    {n} Stars
                  </option>
                ))}
              </select>
            </div>
            <textarea
              rows={3}
              required
              value={revComment}
              onChange={(e) => setRevComment(e.target.value)}
              placeholder="Tell us about your beads, handbag craftsmanship, or delivery experience..."
              className="w-full px-3 py-2 rounded-lg bg-white border border-[#E2D5C3] text-xs text-[#2C1E16] focus:outline-none focus:border-[#A37E3B]"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#2C1E16] hover:bg-[#3F2C21] text-white text-xs font-semibold transition cursor-pointer"
            >
              Publish Review
            </button>
          </form>

          {/* Atelier Concierge Contact */}
          <form
            onSubmit={handleConciergeSubmit}
            className="p-6 rounded-2xl bg-[#2C1E16] text-white space-y-3.5"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-2xl font-semibold">Atelier Concierge</h3>
              <span className="text-xs font-mono-tabular text-[#C5A059]">
                {WHATSAPP_NUMBER_DISPLAY}
              </span>
            </div>
            <p className="text-xs text-[#EDE4D5]/80">
              Need custom bridal bead color matching or wholesale stock? Send a direct inquiry or
              message our WhatsApp desk.
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="text"
                required
                value={conciergeName}
                onChange={(e) => setConciergeName(e.target.value)}
                placeholder="Your Name"
                className="px-3 py-2 rounded-lg bg-white/10 border border-white/20 text-xs text-white placeholder:text-white/50 focus:outline-none focus:border-[#C5A059]"
              />
              <input
                type="email"
                value={conciergeEmail}
                onChange={(e) => setConciergeEmail(e.target.value)}
                placeholder="Email"
                className="px-3 py-2 rounded-lg bg-white/10 border border-white/20 text-xs text-white placeholder:text-white/50 focus:outline-none focus:border-[#C5A059]"
              />
            </div>
            <textarea
              rows={2}
              required
              value={conciergeInquiry}
              onChange={(e) => setConciergeInquiry(e.target.value)}
              placeholder="Custom bead colors, event date, or bulk quantity..."
              className="w-full px-3 py-2 rounded-lg bg-white/10 border border-white/20 text-xs text-white placeholder:text-white/50 focus:outline-none focus:border-[#C5A059]"
            />
            {conciergeSent && (
              <p className="text-xs text-[#C5A059] flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Concierge note saved — tap WhatsApp for immediate artisan response.
              </p>
            )}
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-[#C5A059] hover:bg-[#A37E3B] text-[#2C1E16] hover:text-white text-xs font-semibold cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Send Note</span>
              </button>
              <a
                href={heroWhatsAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-[#1F9D55] hover:bg-[#198246] text-white text-xs font-semibold"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>WhatsApp Desk</span>
              </a>
            </div>
          </form>
        </div>
      </section>

      {inspectedProduct && (
        <ProductDetailModal
          product={inspectedProduct}
          onClose={() => setInspectedProduct(null)}
          onBuyNow={handleBuyNow}
        />
      )}
    </div>
  );
};
