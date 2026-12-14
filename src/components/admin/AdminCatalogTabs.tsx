import React, { useState } from 'react';
import {
  Check,
  Edit3,
  Eye,
  EyeOff,
  ImagePlus,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { PRESET_IMAGES } from '../../data/initialCatalog';
import type { BannerItem, CategoryItem, Product, ReviewItem } from '../../types/store';
import { DEFAULT_CATEGORIES, formatUGX } from '../../types/store';
import { useStore } from '../../context/StoreContext';
import { compressImageFileToDataUrl } from '../../utils/imageUtils';
import { StoreImage } from '../StoreImage';

type CatalogSubTab = 'products' | 'categories' | 'banners' | 'reviews';

export const AdminCatalogTabs: React.FC = () => {
  const {
    products,
    categories,
    banners,
    reviews,
    seedProducts,
    saveProduct,
    quickUpdateProduct,
    toggleProductPublished,
    deleteProduct,
    seedCategories,
    saveCategory,
    toggleCategoryActive,
    deleteCategory,
    seedBanners,
    saveBanner,
    toggleBannerActive,
    deleteBanner,
    seedReviews,
    saveReview,
    toggleReviewApproved,
    deleteReview,
    showNotice,
  } = useStore();

  const [subTab, setSubTab] = useState<CatalogSubTab>('products');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Quick inline edits for product price & stock
  const [quickEdits, setQuickEdits] = useState<Record<string, { price: string; stock: string }>>({});

  // Product Editor Modal
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProductId, setEditingProductId] = useState<string | undefined>(undefined);
  const [pName, setPName] = useState('');
  const [pSku, setPSku] = useState('');
  const [pCategory, setPCategory] = useState(DEFAULT_CATEGORIES[0]);
  const [pPrice, setPPrice] = useState('45000');
  const [pStock, setPStock] = useState('25');
  const [pDesc, setPDesc] = useState('');
  const [pImageUrl, setPImageUrl] = useState('drawable://img_hero_beads');
  const [pColors, setPColors] = useState('Champagne Gold, Ivory Cream');
  const [pSizes, setPSizes] = useState('8mm (500g), 10mm (1kg)');
  const [pPublished, setPPublished] = useState(true);
  const [pFeatured, setPFeatured] = useState(false);

  // Category Editor Modal
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCatId, setEditingCatId] = useState<string | undefined>(undefined);
  const [cName, setCName] = useState('');
  const [cDesc, setCDesc] = useState('');
  const [cOrder, setCOrder] = useState('1');
  const [cActive, setCActive] = useState(true);

  // Banner Editor Modal
  const [bannerModalOpen, setBannerModalOpen] = useState(false);
  const [editingBannerId, setEditingBannerId] = useState<string | undefined>(undefined);
  const [bTitle, setBTitle] = useState('');
  const [bSubtitle, setBSubtitle] = useState('');
  const [bBadge, setBBadge] = useState('DORAH FASHIONS');
  const [bCta, setBCta] = useState('Shop Now');
  const [bImage, setBImage] = useState('drawable://img_hero_beads');
  const [bActive, setBActive] = useState(true);

  // Review Editor Modal
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [editingReviewId, setEditingReviewId] = useState<string | undefined>(undefined);
  const [rName, setRName] = useState('');
  const [rLoc, setRLoc] = useState('Kampala');
  const [rProd, setRProd] = useState('');
  const [rRating, setRRating] = useState('5');
  const [rComment, setRComment] = useState('');
  const [rApproved, setRApproved] = useState(true);

  const openProductModal = (prod?: Product) => {
    if (prod) {
      setEditingProductId(prod.id);
      setPName(prod.name);
      setPSku(prod.sku);
      setPCategory(prod.category);
      setPPrice(String(prod.price));
      setPStock(String(prod.stock));
      setPDesc(prod.description);
      setPImageUrl(prod.imageUrl);
      setPColors(prod.colors.join(', '));
      setPSizes(prod.sizes.join(', '));
      setPPublished(prod.published);
      setPFeatured(prod.featured);
    } else {
      setEditingProductId(undefined);
      setPName('');
      setPSku(`DF-${Date.now() % 10000}`);
      setPCategory(categories[0]?.name || DEFAULT_CATEGORIES[0]);
      setPPrice('65000');
      setPStock('20');
      setPDesc('');
      setPImageUrl('drawable://img_pearl_beaded_tote');
      setPColors('Champagne Gold, Ivory Pearl');
      setPSizes('Standard, 1kg Pack');
      setPPublished(true);
      setPFeatured(true);
    }
    setProductModalOpen(true);
  };

  const handleImageFile = async (file: File | undefined, onLoaded: (dataUrl: string) => void) => {
    if (!file) return;
    try {
      const dataUrl = await compressImageFileToDataUrl(file);
      onLoaded(dataUrl);
      showNotice('success', 'Photo compressed and attached.');
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Unable to process image.');
    }
  };

  const handleSaveProduct = (e: React.FormEvent) => {
    e.preventDefault();
    const ok = saveProduct({
      id: editingProductId,
      name: pName,
      sku: pSku,
      category: pCategory,
      price: Number(pPrice),
      stock: Number(pStock),
      description: pDesc,
      imageUrl: pImageUrl,
      colors: pColors
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      sizes: pSizes
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      published: pPublished,
      featured: pFeatured,
    });
    if (ok) setProductModalOpen(false);
  };

  const openCategoryModal = (cat?: CategoryItem) => {
    if (cat) {
      setEditingCatId(cat.id);
      setCName(cat.name);
      setCDesc(cat.description);
      setCOrder(String(cat.sortOrder));
      setCActive(cat.active);
    } else {
      setEditingCatId(undefined);
      setCName('');
      setCDesc('');
      setCOrder(String(categories.length + 1));
      setCActive(true);
    }
    setCatModalOpen(true);
  };

  const openBannerModal = (ban?: BannerItem) => {
    if (ban) {
      setEditingBannerId(ban.id);
      setBTitle(ban.title);
      setBSubtitle(ban.subtitle);
      setBBadge(ban.badgeText);
      setBCta(ban.ctaText);
      setBImage(ban.imageUrl);
      setBActive(ban.active);
    } else {
      setEditingBannerId(undefined);
      setBTitle('');
      setBSubtitle('');
      setBBadge('DORAH FASHIONS');
      setBCta('Shop Now');
      setBImage('drawable://img_hero_beads');
      setBActive(true);
    }
    setBannerModalOpen(true);
  };

  const openReviewModal = (rev?: ReviewItem) => {
    if (rev) {
      setEditingReviewId(rev.id);
      setRName(rev.customerName);
      setRLoc(rev.customerLocation);
      setRProd(rev.productName);
      setRRating(String(rev.rating));
      setRComment(rev.comment);
      setRApproved(rev.approved);
    } else {
      setEditingReviewId(undefined);
      setRName('');
      setRLoc('Kampala');
      setRProd(products[0]?.name || 'Royale Pearl Collection');
      setRRating('5');
      setRComment('');
      setRApproved(true);
    }
    setReviewModalOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* Sub-Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap gap-1.5 bg-[#EDE4D5]/70 p-1 rounded-xl border border-[#E2D5C3]">
          {(
            [
              { id: 'products', label: `Products (${products.length})` },
              { id: 'categories', label: `Categories (${categories.length})` },
              { id: 'banners', label: `Banners (${banners.length})` },
              { id: 'reviews', label: `Reviews (${reviews.length})` },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition cursor-pointer ${
                subTab === t.id
                  ? 'bg-[#2C1E16] text-white'
                  : 'text-[#6A5243] hover:text-[#2C1E16]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Sub-tab primary actions */}
        {subTab === 'products' && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={seedProducts}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F5ECD8] border border-[#C5A059] text-xs font-semibold text-[#2C1E16] cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#A37E3B]" />
              <span>Seed 7</span>
            </button>
            <button
              type="button"
              onClick={() => openProductModal()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2C1E16] text-white text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-[#C5A059]" />
              <span>Add Product</span>
            </button>
          </div>
        )}

        {subTab === 'categories' && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={seedCategories}
              className="px-3.5 py-2 rounded-xl bg-[#F5ECD8] border border-[#C5A059] text-xs font-semibold text-[#2C1E16] cursor-pointer"
            >
              Seed 7
            </button>
            <button
              type="button"
              onClick={() => openCategoryModal()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2C1E16] text-white text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-[#C5A059]" />
              <span>Add Category</span>
            </button>
          </div>
        )}

        {subTab === 'banners' && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={seedBanners}
              className="px-3.5 py-2 rounded-xl bg-[#F5ECD8] border border-[#C5A059] text-xs font-semibold text-[#2C1E16] cursor-pointer"
            >
              Seed Default
            </button>
            <button
              type="button"
              onClick={() => openBannerModal()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2C1E16] text-white text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-[#C5A059]" />
              <span>Add Banner</span>
            </button>
          </div>
        )}

        {subTab === 'reviews' && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={seedReviews}
              className="px-3.5 py-2 rounded-xl bg-[#F5ECD8] border border-[#C5A059] text-xs font-semibold text-[#2C1E16] cursor-pointer"
            >
              Seed Reviews
            </button>
            <button
              type="button"
              onClick={() => openReviewModal()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2C1E16] text-white text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-[#C5A059]" />
              <span>Add Review</span>
            </button>
          </div>
        )}
      </div>

      {/* PRODUCTS LIST */}
      {subTab === 'products' && (
        <div className="space-y-3">
          {products.map((prod) => {
            const edit = quickEdits[prod.id] || {
              price: String(prod.price),
              stock: String(prod.stock),
            };
            const isDirty =
              edit.price !== String(prod.price) || edit.stock !== String(prod.stock);

            return (
              <article
                key={prod.id}
                className="p-4 rounded-2xl bg-[#FBF9F6] border border-[#E2D5C3] flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-3.5 min-w-0 flex-1">
                  <StoreImage
                    imageUrl={prod.imageUrl}
                    alt={prod.name}
                    className="w-16 h-16 rounded-xl shrink-0 bg-[#EDE4D5]"
                  />
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#A37E3B]">
                      {prod.category} · {prod.sku} ·{' '}
                      {prod.published ? 'Published' : 'Hidden Draft'}
                    </p>
                    <h4 className="font-display text-xl font-semibold text-[#2C1E16] truncate">
                      {prod.name}
                    </h4>
                    <p className="text-xs text-[#6A5243] font-mono-tabular">
                      Current: {formatUGX(prod.price)} · {prod.stock} units
                    </p>
                  </div>
                </div>

                {/* Inline Quick Price/Stock + Controls */}
                <div className="flex flex-wrap items-center gap-2">
                  <label className="text-[11px] text-[#6A5243] flex items-center gap-1">
                    UGX
                    <input
                      type="number"
                      min={100}
                      value={edit.price}
                      onChange={(e) =>
                        setQuickEdits((prev) => ({
                          ...prev,
                          [prod.id]: { ...edit, price: e.target.value },
                        }))
                      }
                      className="w-24 px-2 py-1 rounded-lg bg-white border border-[#E2D5C3] text-xs font-mono-tabular text-[#2C1E16]"
                    />
                  </label>
                  <label className="text-[11px] text-[#6A5243] flex items-center gap-1">
                    Qty
                    <input
                      type="number"
                      min={0}
                      value={edit.stock}
                      onChange={(e) =>
                        setQuickEdits((prev) => ({
                          ...prev,
                          [prod.id]: { ...edit, stock: e.target.value },
                        }))
                      }
                      className="w-16 px-2 py-1 rounded-lg bg-white border border-[#E2D5C3] text-xs font-mono-tabular text-[#2C1E16]"
                    />
                  </label>
                  {isDirty && (
                    <button
                      type="button"
                      onClick={() =>
                        quickUpdateProduct(prod.id, Number(edit.price), Number(edit.stock))
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#1F9D55] text-white text-xs font-semibold cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Save</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => toggleProductPublished(prod.id)}
                    title={prod.published ? 'Hide from storefront' : 'Publish to storefront'}
                    className="p-2 rounded-lg bg-white border border-[#E2D5C3] text-[#6A5243] hover:text-[#2C1E16] cursor-pointer"
                  >
                    {prod.published ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                  </button>

                  <button
                    type="button"
                    onClick={() => openProductModal(prod)}
                    aria-label={`Edit ${prod.name}`}
                    className="p-2 rounded-lg bg-white border border-[#E2D5C3] text-[#2C1E16] hover:border-[#C5A059] cursor-pointer"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>

                  {confirmDeleteId === prod.id ? (
                    <div className="inline-flex items-center gap-1 bg-white border border-[#E2D5C3] rounded-lg px-2 py-1 text-xs">
                      <button
                        type="button"
                        onClick={() => {
                          deleteProduct(prod.id);
                          setConfirmDeleteId(null);
                        }}
                        className="px-2 py-0.5 rounded bg-[#9A3412] text-white font-semibold cursor-pointer"
                      >
                        Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-2 py-0.5 rounded bg-[#EDE4D5] text-[#2C1E16] cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(prod.id)}
                      aria-label={`Delete ${prod.name}`}
                      className="p-2 rounded-lg bg-white border border-[#E2D5C3] text-[#9A3412] hover:border-[#9A3412] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* CATEGORIES LIST */}
      {subTab === 'categories' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {[...categories]
            .sort((a, b) => a.sortOrder - b.sortOrder)
            .map((cat) => (
              <div
                key={cat.id}
                className="p-4 rounded-2xl bg-[#FBF9F6] border border-[#E2D5C3] flex items-start justify-between gap-3"
              >
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#A37E3B]">
                    Order #{cat.sortOrder} · {cat.active ? 'Active' : 'Hidden'}
                  </p>
                  <h4 className="font-display text-2xl font-semibold text-[#2C1E16]">{cat.name}</h4>
                  <p className="text-xs text-[#6A5243] mt-1">{cat.description}</p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => toggleCategoryActive(cat.id)}
                    className="p-2 rounded-lg bg-white border border-[#E2D5C3] text-[#6A5243] cursor-pointer"
                  >
                    {cat.active ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => openCategoryModal(cat)}
                    className="p-2 rounded-lg bg-white border border-[#E2D5C3] text-[#2C1E16] cursor-pointer"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteCategory(cat.id)}
                    className="p-2 rounded-lg bg-white border border-[#E2D5C3] text-[#9A3412] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
        </div>
      )}

      {/* BANNERS LIST */}
      {subTab === 'banners' && (
        <div className="space-y-3">
          {banners.map((ban) => (
            <div
              key={ban.id}
              className="p-4 rounded-2xl bg-[#FBF9F6] border border-[#E2D5C3] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="flex items-center gap-4 min-w-0">
                <StoreImage
                  imageUrl={ban.imageUrl}
                  alt={ban.title}
                  className="w-24 h-16 rounded-xl shrink-0"
                />
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#A37E3B]">
                    {ban.badgeText} · {ban.active ? 'Active' : 'Inactive'}
                  </p>
                  <h4 className="font-display text-2xl font-semibold text-[#2C1E16] truncate">
                    {ban.title}
                  </h4>
                  <p className="text-xs text-[#6A5243] line-clamp-1">{ban.subtitle}</p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => toggleBannerActive(ban.id)}
                  className="p-2 rounded-lg bg-white border border-[#E2D5C3] text-[#6A5243] cursor-pointer"
                >
                  {ban.active ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => openBannerModal(ban)}
                  className="p-2 rounded-lg bg-white border border-[#E2D5C3] text-[#2C1E16] cursor-pointer"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => deleteBanner(ban.id)}
                  className="p-2 rounded-lg bg-white border border-[#E2D5C3] text-[#9A3412] cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* REVIEWS LIST */}
      {subTab === 'reviews' && (
        <div className="space-y-3">
          {reviews.map((rev) => (
            <div
              key={rev.id}
              className="p-4 rounded-2xl bg-[#FBF9F6] border border-[#E2D5C3] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#A37E3B]">
                  {rev.rating} / 5 Stars · {rev.customerLocation} ·{' '}
                  {rev.approved ? 'Approved' : 'Pending Moderation'}
                </p>
                <h4 className="text-sm font-semibold text-[#2C1E16]">
                  {rev.customerName} — {rev.productName}
                </h4>
                <p className="text-xs text-[#6A5243] mt-1">“{rev.comment}”</p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => toggleReviewApproved(rev.id)}
                  className="px-3 py-1.5 rounded-lg bg-white border border-[#E2D5C3] text-xs font-semibold text-[#2C1E16] cursor-pointer"
                >
                  {rev.approved ? 'Hide' : 'Approve'}
                </button>
                <button
                  type="button"
                  onClick={() => openReviewModal(rev)}
                  className="p-2 rounded-lg bg-white border border-[#E2D5C3] text-[#2C1E16] cursor-pointer"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => deleteReview(rev.id)}
                  className="p-2 rounded-lg bg-white border border-[#E2D5C3] text-[#9A3412] cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* PRODUCT MODAL */}
      {productModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#2C1E16]/60 flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleSaveProduct}
            className="w-full max-w-2xl bg-[#FBF9F6] border border-[#E2D5C3] rounded-2xl p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#E2D5C3] pb-3">
              <h3 className="font-display text-2xl font-semibold text-[#2C1E16]">
                {editingProductId ? 'Edit Product' : 'Add Catalog Product'}
              </h3>
              <button
                type="button"
                onClick={() => setProductModalOpen(false)}
                className="p-1.5 rounded-full hover:bg-[#EDE4D5] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#6A5243] mb-1">
                  Product Name *
                </label>
                <input
                  type="text"
                  required
                  value={pName}
                  onChange={(e) => setPName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-white border border-[#E2D5C3] text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#6A5243] mb-1">SKU *</label>
                <input
                  type="text"
                  required
                  value={pSku}
                  onChange={(e) => setPSku(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-white border border-[#E2D5C3] text-xs font-mono-tabular"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#6A5243] mb-1">
                  Category *
                </label>
                <select
                  value={pCategory}
                  onChange={(e) => setPCategory(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-white border border-[#E2D5C3] text-xs"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-[#6A5243] mb-1">
                    Price (UGX) *
                  </label>
                  <input
                    type="number"
                    required
                    min={100}
                    value={pPrice}
                    onChange={(e) => setPPrice(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-white border border-[#E2D5C3] text-xs font-mono-tabular"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#6A5243] mb-1">
                    Stock *
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={pStock}
                    onChange={(e) => setPStock(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-white border border-[#E2D5C3] text-xs font-mono-tabular"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#6A5243] mb-1">
                Description *
              </label>
              <textarea
                rows={3}
                required
                value={pDesc}
                onChange={(e) => setPDesc(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-white border border-[#E2D5C3] text-xs"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#6A5243] mb-1">
                  Colors (comma-separated)
                </label>
                <input
                  type="text"
                  value={pColors}
                  onChange={(e) => setPColors(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-white border border-[#E2D5C3] text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#6A5243] mb-1">
                  Sizes / Packs (comma-separated)
                </label>
                <input
                  type="text"
                  value={pSizes}
                  onChange={(e) => setPSizes(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-white border border-[#E2D5C3] text-xs"
                />
              </div>
            </div>

            {/* Image Picker & Upload */}
            <div className="p-3.5 rounded-xl bg-white border border-[#E2D5C3] space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#6A5243]">Product Image</span>
                <label className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#F5ECD8] border border-[#C5A059] text-xs font-semibold text-[#2C1E16] cursor-pointer">
                  <ImagePlus className="w-3.5 h-3.5 text-[#A37E3B]" />
                  <span>Upload Photo</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => void handleImageFile(e.target.files?.[0], setPImageUrl)}
                  />
                </label>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {PRESET_IMAGES.map((preset) => (
                  <button
                    key={preset.key}
                    type="button"
                    onClick={() => setPImageUrl(preset.key)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-medium border cursor-pointer ${
                      pImageUrl === preset.key
                        ? 'bg-[#2C1E16] border-[#2C1E16] text-white'
                        : 'bg-[#FBF9F6] border-[#E2D5C3] text-[#6A5243]'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-6 text-xs">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={pPublished}
                  onChange={(e) => setPPublished(e.target.checked)}
                />
                <span>Published on Storefront</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={pFeatured}
                  onChange={(e) => setPFeatured(e.target.checked)}
                />
                <span>Featured Priority</span>
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-[#E2D5C3]">
              <button
                type="button"
                onClick={() => setProductModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-white border border-[#E2D5C3] text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-[#2C1E16] text-white text-xs font-semibold cursor-pointer"
              >
                Save Product
              </button>
            </div>
          </form>
        </div>
      )}

      {/* CATEGORY MODAL */}
      {catModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#2C1E16]/60 flex items-center justify-center p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (
                saveCategory({
                  id: editingCatId,
                  name: cName,
                  description: cDesc,
                  sortOrder: Number(cOrder) || 1,
                  active: cActive,
                })
              ) {
                setCatModalOpen(false);
              }
            }}
            className="w-full max-w-md bg-[#FBF9F6] border border-[#E2D5C3] rounded-2xl p-6 space-y-4"
          >
            <h3 className="font-display text-2xl font-semibold text-[#2C1E16]">
              {editingCatId ? 'Edit Category' : 'New Category'}
            </h3>
            <input
              type="text"
              required
              value={cName}
              onChange={(e) => setCName(e.target.value)}
              placeholder="Category Name"
              className="w-full px-3 py-2 rounded-lg bg-white border border-[#E2D5C3] text-xs"
            />
            <textarea
              rows={2}
              value={cDesc}
              onChange={(e) => setCDesc(e.target.value)}
              placeholder="Category description"
              className="w-full px-3 py-2 rounded-lg bg-white border border-[#E2D5C3] text-xs"
            />
            <div className="flex items-center justify-between gap-3">
              <label className="text-xs text-[#6A5243]">
                Sort Order:
                <input
                  type="number"
                  value={cOrder}
                  onChange={(e) => setCOrder(e.target.value)}
                  className="ml-2 w-16 px-2 py-1 rounded bg-white border border-[#E2D5C3] text-xs"
                />
              </label>
              <label className="inline-flex items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={cActive}
                  onChange={(e) => setCActive(e.target.checked)}
                />
                Active
              </label>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCatModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-white border border-[#E2D5C3] text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-[#2C1E16] text-white text-xs font-semibold cursor-pointer"
              >
                Save Category
              </button>
            </div>
          </form>
        </div>
      )}

      {/* BANNER MODAL */}
      {bannerModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#2C1E16]/60 flex items-center justify-center p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (
                saveBanner({
                  id: editingBannerId,
                  title: bTitle,
                  subtitle: bSubtitle,
                  badgeText: bBadge,
                  ctaText: bCta,
                  imageUrl: bImage,
                  active: bActive,
                })
              ) {
                setBannerModalOpen(false);
              }
            }}
            className="w-full max-w-lg bg-[#FBF9F6] border border-[#E2D5C3] rounded-2xl p-6 space-y-3.5"
          >
            <h3 className="font-display text-2xl font-semibold text-[#2C1E16]">
              {editingBannerId ? 'Edit Banner' : 'New Editorial Banner'}
            </h3>
            <input
              type="text"
              required
              value={bTitle}
              onChange={(e) => setBTitle(e.target.value)}
              placeholder="Headline Title"
              className="w-full px-3 py-2 rounded-lg bg-white border border-[#E2D5C3] text-xs"
            />
            <textarea
              rows={2}
              value={bSubtitle}
              onChange={(e) => setBSubtitle(e.target.value)}
              placeholder="Subtitle"
              className="w-full px-3 py-2 rounded-lg bg-white border border-[#E2D5C3] text-xs"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={bBadge}
                onChange={(e) => setBBadge(e.target.value)}
                placeholder="Eyebrow Label"
                className="px-3 py-2 rounded-lg bg-white border border-[#E2D5C3] text-xs"
              />
              <input
                type="text"
                value={bCta}
                onChange={(e) => setBCta(e.target.value)}
                placeholder="Button CTA"
                className="px-3 py-2 rounded-lg bg-white border border-[#E2D5C3] text-xs"
              />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {PRESET_IMAGES.map((preset) => (
                <button
                  key={preset.key}
                  type="button"
                  onClick={() => setBImage(preset.key)}
                  className={`px-2 py-1 rounded text-[11px] border cursor-pointer ${
                    bImage === preset.key
                      ? 'bg-[#2C1E16] text-white border-[#2C1E16]'
                      : 'bg-white border-[#E2D5C3]'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
            <label className="inline-flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={bActive}
                onChange={(e) => setBActive(e.target.checked)}
              />
              Active on Storefront
            </label>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setBannerModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-white border border-[#E2D5C3] text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-[#2C1E16] text-white text-xs font-semibold cursor-pointer"
              >
                Save Banner
              </button>
            </div>
          </form>
        </div>
      )}

      {/* REVIEW MODAL */}
      {reviewModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#2C1E16]/60 flex items-center justify-center p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (
                saveReview({
                  id: editingReviewId,
                  customerName: rName,
                  customerLocation: rLoc,
                  productName: rProd,
                  rating: Number(rRating) || 5,
                  comment: rComment,
                  approved: rApproved,
                })
              ) {
                setReviewModalOpen(false);
              }
            }}
            className="w-full max-w-md bg-[#FBF9F6] border border-[#E2D5C3] rounded-2xl p-6 space-y-3.5"
          >
            <h3 className="font-display text-2xl font-semibold text-[#2C1E16]">
              {editingReviewId ? 'Edit Testimonial' : 'Add Client Testimonial'}
            </h3>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                required
                value={rName}
                onChange={(e) => setRName(e.target.value)}
                placeholder="Client Name"
                className="px-3 py-2 rounded-lg bg-white border border-[#E2D5C3] text-xs"
              />
              <input
                type="text"
                value={rLoc}
                onChange={(e) => setRLoc(e.target.value)}
                placeholder="Location"
                className="px-3 py-2 rounded-lg bg-white border border-[#E2D5C3] text-xs"
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <input
                type="text"
                value={rProd}
                onChange={(e) => setRProd(e.target.value)}
                placeholder="Product"
                className="col-span-2 px-3 py-2 rounded-lg bg-white border border-[#E2D5C3] text-xs"
              />
              <select
                value={rRating}
                onChange={(e) => setRRating(e.target.value)}
                className="px-3 py-2 rounded-lg bg-white border border-[#E2D5C3] text-xs"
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
              value={rComment}
              onChange={(e) => setRComment(e.target.value)}
              placeholder="Client review comment"
              className="w-full px-3 py-2 rounded-lg bg-white border border-[#E2D5C3] text-xs"
            />
            <label className="inline-flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={rApproved}
                onChange={(e) => setRApproved(e.target.checked)}
              />
              Approved &amp; Visible
            </label>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReviewModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-white border border-[#E2D5C3] text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-[#2C1E16] text-white text-xs font-semibold cursor-pointer"
              >
                Save Review
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
