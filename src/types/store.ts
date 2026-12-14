export const WHATSAPP_NUMBER_DISPLAY = '+256775803896';
export const WHATSAPP_NUMBER_DIGITS = '256775803896';
export const FREE_DELIVERY_THRESHOLD_UGX = 250000;

export const ADMIN_EMAILS = new Set([
  'markniaras@gmail.com',
  'namatakadoreen89@gmail.com',
]);

export function isAuthorizedAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  return ADMIN_EMAILS.has(email.trim().toLowerCase());
}

export const DEFAULT_CATEGORIES = [
  'Bag Beads',
  'Handmade Beads',
  'Crystal Beads',
  'Pearl Beads',
  'Acrylic Beads',
  'Bead Accessories',
  'Custom Orders',
];

export interface DeliveryLocationOption {
  label: string;
  fee: number;
  eta: string;
}

export const DELIVERY_LOCATIONS: DeliveryLocationOption[] = [
  { label: 'Kampala Central', fee: 10000, eta: 'Same-Day / 24h Delivery' },
  { label: 'Entebbe & Wakiso District', fee: 15000, eta: '1–2 Business Days' },
  { label: 'Jinja & Eastern Region', fee: 20000, eta: '2–3 Business Days' },
  { label: 'Mbarara & Western Region', fee: 25000, eta: '2–3 Business Days' },
  { label: 'Gulu & Northern Region', fee: 25000, eta: '2–4 Business Days' },
];

export enum PriceFilterType {
  ALL = 'ALL',
  UNDER_50K = 'UNDER_50K',
  BETWEEN_50K_150K = 'BETWEEN_50K_150K',
  OVER_150K = 'OVER_150K',
}

export const PRICE_FILTER_LABELS: Record<PriceFilterType, string> = {
  [PriceFilterType.ALL]: 'All Prices (UGX)',
  [PriceFilterType.UNDER_50K]: 'Under UGX 50,000',
  [PriceFilterType.BETWEEN_50K_150K]: 'UGX 50,000 – 150,000',
  [PriceFilterType.OVER_150K]: 'Over UGX 150,000',
};

export enum SortOptionType {
  FEATURED = 'FEATURED',
  PRICE_ASC = 'PRICE_ASC',
  PRICE_DESC = 'PRICE_DESC',
  NAME_ASC = 'NAME_ASC',
  STOCK_DESC = 'STOCK_DESC',
}

export const SORT_OPTION_LABELS: Record<SortOptionType, string> = {
  [SortOptionType.FEATURED]: 'Featured',
  [SortOptionType.PRICE_ASC]: 'Price: Low to High',
  [SortOptionType.PRICE_DESC]: 'Price: High to Low',
  [SortOptionType.NAME_ASC]: 'Name: A – Z',
  [SortOptionType.STOCK_DESC]: 'Stock: High to Low',
};

export enum OrderStatus {
  PENDING = 'pending',
  PROCESSING = 'processing',
  SHIPPED = 'shipped',
  DELIVERED = 'delivered',
  CANCELLED = 'cancelled',
}

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  [OrderStatus.PENDING]: 'Pending',
  [OrderStatus.PROCESSING]: 'Processing',
  [OrderStatus.SHIPPED]: 'Shipped',
  [OrderStatus.DELIVERED]: 'Delivered',
  [OrderStatus.CANCELLED]: 'Cancelled',
};

export function parseOrderStatus(raw?: string | null): OrderStatus {
  const val = (raw || '').toLowerCase().trim();
  if (val === OrderStatus.PROCESSING) return OrderStatus.PROCESSING;
  if (val === OrderStatus.SHIPPED) return OrderStatus.SHIPPED;
  if (val === OrderStatus.DELIVERED) return OrderStatus.DELIVERED;
  if (val === OrderStatus.CANCELLED) return OrderStatus.CANCELLED;
  return OrderStatus.PENDING;
}

export enum PaymentMethodType {
  CASH_ON_DELIVERY = 'Cash on Delivery',
  MOBILE_MONEY = 'Mobile Money',
  CARD_PAYMENT = 'Card Payment',
}

export const PAYMENT_METHOD_LABELS: Record<PaymentMethodType, string> = {
  [PaymentMethodType.CASH_ON_DELIVERY]: 'Cash on Delivery',
  [PaymentMethodType.MOBILE_MONEY]: 'Mobile Money (MTN / Airtel)',
  [PaymentMethodType.CARD_PAYMENT]: 'Card Payment',
};

export enum MarzPayPaymentStatus {
  PENDING = 'pending',
  PROCESSING = 'processing',
  COMPLETED = 'completed',
  FAILED = 'failed',
  AWAITING_CREDENTIALS = 'awaiting_credentials',
}

export const MARZPAY_STATUS_LABELS: Record<MarzPayPaymentStatus, string> = {
  [MarzPayPaymentStatus.PENDING]: 'Pending',
  [MarzPayPaymentStatus.PROCESSING]: 'Processing',
  [MarzPayPaymentStatus.COMPLETED]: 'Completed',
  [MarzPayPaymentStatus.FAILED]: 'Failed',
  [MarzPayPaymentStatus.AWAITING_CREDENTIALS]: 'Awaiting API Key',
};

export function parseMarzPayStatus(raw?: string | null): MarzPayPaymentStatus {
  const val = (raw || '').toLowerCase().trim();
  if (val === MarzPayPaymentStatus.PROCESSING) return MarzPayPaymentStatus.PROCESSING;
  if (val === MarzPayPaymentStatus.COMPLETED) return MarzPayPaymentStatus.COMPLETED;
  if (val === MarzPayPaymentStatus.FAILED) return MarzPayPaymentStatus.FAILED;
  if (val === MarzPayPaymentStatus.AWAITING_CREDENTIALS) return MarzPayPaymentStatus.AWAITING_CREDENTIALS;
  return MarzPayPaymentStatus.PENDING;
}

export enum UserRoleType {
  SUPER_ADMIN = 'Super Admin',
  ADMIN = 'Admin',
  CUSTOMER = 'Customer',
}

export enum AppPortalMode {
  CUSTOMER_STORE = 'CUSTOMER_STORE',
  ADMIN_PANEL = 'ADMIN_PANEL',
}

export function formatUGX(amount: number): string {
  const rounded = Math.round(Number.isFinite(amount) ? amount : 0);
  return `UGX ${rounded.toLocaleString('en-US')}`;
}

export function slugify(raw: string, fallbackPrefix: string): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9\-_]/g, '')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');
  if (cleaned.length >= 2) return cleaned.slice(0, 56);
  return `${fallbackPrefix}-${Date.now() % 10000}`;
}

export function normalizeSku(raw: string): string {
  const cleaned = raw.trim().toUpperCase().replace(/[^a-zA-Z0-9_-]/g, '-');
  if (cleaned.length >= ValidationRules.PRODUCT_SKU_MIN) {
    return cleaned.slice(0, ValidationRules.PRODUCT_SKU_MAX);
  }
  return `DF-${Date.now() % 100000}`;
}

export interface Product {
  id: string;
  name: string;
  sku: string;
  category: string;
  price: number;
  stock: number;
  description: string;
  imageUrl: string;
  colors: string[];
  sizes: string[];
  published: boolean;
  featured: boolean;
  authorId: string;
  createdAtMillis: number;
  updatedAtMillis: number;
}

export interface CategoryItem {
  id: string;
  name: string;
  slug: string;
  description: string;
  active: boolean;
  sortOrder: number;
  authorId: string;
  createdAtMillis: number;
  updatedAtMillis: number;
}

export interface BannerItem {
  id: string;
  title: string;
  subtitle: string;
  badgeText: string;
  ctaText: string;
  imageUrl: string;
  active: boolean;
  authorId: string;
  createdAtMillis: number;
  updatedAtMillis: number;
}

export interface ReviewItem {
  id: string;
  customerName: string;
  customerLocation: string;
  productName: string;
  rating: number;
  comment: string;
  approved: boolean;
  authorId: string;
  createdAtMillis: number;
  updatedAtMillis: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  deliveryLocation: string;
  shippingAddress: string;
  postalCode: string;
  paymentMethod: PaymentMethodType;
  paymentReference?: string | null;
  paymentStatus?: string | null;
  itemsSummary: string;
  itemCount: number;
  subtotal: number;
  shippingFee: number;
  totalAmount: number;
  status: OrderStatus;
  createdAtMillis: number;
  updatedAtMillis: number;
}

export interface CartItem {
  product: Product;
  selectedColor: string;
  selectedSize: string;
  quantity: number;
}

export interface ConfirmedOrderDetails {
  orderId: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  deliveryLocation: string;
  shippingAddress: string;
  postalCode: string;
  paymentMethod: PaymentMethodType;
  paymentReference?: string | null;
  paymentStatus?: string | null;
  paymentMessage?: string | null;
  items: CartItem[];
  subtotal: number;
  shippingFee: number;
  totalAmount: number;
}

export interface CustomerSummary {
  customerKey: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  deliveryLocation: string;
  shippingAddress: string;
  orderCount: number;
  totalSpent: number;
  lastOrderNumber: string;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoUrl?: string | null;
  createdAtMillis: number;
  updatedAtMillis: number;
}

export interface AdminRoleRecord {
  uid: string;
  email: string;
  role: 'admin';
  createdAtMillis: number;
}

export interface UserDirectoryEntry {
  uid: string;
  displayName: string;
  email: string;
  photoUrl?: string | null;
  role: UserRoleType;
  isRegisteredAccount: boolean;
  orderCount: number;
  totalSpent: number;
  lastOrderNumber?: string | null;
  deliveryLocation?: string | null;
  phone?: string | null;
  lastActiveMillis: number;
}

export interface PaymentRecord {
  reference: string;
  providerUuid?: string | null;
  orderId: string;
  orderNumber: string;
  customerId: string;
  phoneNumber: string;
  provider: string;
  amount: number;
  currency: 'UGX';
  status: string;
  mode: 'live' | 'sandbox' | 'unconfigured';
  statusMessage: string;
  syncedToCloud: boolean;
  createdAtMillis: number;
  updatedAtMillis: number;
}

export interface SqlOrderLedgerRow {
  orderId: string;
  orderNumber: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  paymentMethod: string;
  paymentReference?: string | null;
  paymentStatus: string;
  totalAmountUgx: number;
  fulfillmentStatus: string;
  createdAtMillis: number;
  updatedAtMillis: number;
}

export interface CategoryBreakdown {
  category: string;
  count: number;
  stock: number;
  revenueEstimate: number;
}

export interface StoreAnalytics {
  totalRevenue: number;
  totalOrders: number;
  totalProducts: number;
  totalStockUnits: number;
  totalInventoryValue: number;
  lowStockProducts: Product[];
  statusCounts: Record<OrderStatus, number>;
  topCategories: CategoryBreakdown[];
}

export interface AuthSessionUser {
  uid: string;
  displayName: string;
  email: string;
  photoUrl?: string | null;
}

export const ValidationRules = {
  ID_REGEX: /^[a-zA-Z0-9_-]+$/,
  PRODUCT_NAME_MIN: 2,
  PRODUCT_NAME_MAX: 120,
  PRODUCT_SKU_MIN: 2,
  PRODUCT_SKU_MAX: 40,
  PRODUCT_CATEGORY_MIN: 2,
  PRODUCT_CATEGORY_MAX: 60,
  PRODUCT_DESC_MIN: 5,
  PRODUCT_DESC_MAX: 1200,
  PRODUCT_IMAGE_MIN: 5,
  PRODUCT_IMAGE_MAX: 750000,
  PRODUCT_COLORS_MAX: 8,
  PRODUCT_SIZES_MAX: 8,
  PRODUCT_PRICE_MAX: 100_000_000,
  PRODUCT_STOCK_MAX: 100_000,

  ORDER_NAME_MIN: 2,
  ORDER_NAME_MAX: 120,
  ORDER_EMAIL_MIN: 3,
  ORDER_EMAIL_MAX: 160,
  ORDER_PHONE_MIN: 5,
  ORDER_PHONE_MAX: 40,
  ORDER_LOCATION_MIN: 2,
  ORDER_LOCATION_MAX: 120,
  ORDER_ADDRESS_MIN: 5,
  ORDER_ADDRESS_MAX: 400,
  ORDER_POSTAL_MIN: 2,
  ORDER_POSTAL_MAX: 24,
  ORDER_SUMMARY_MAX: 1500,

  CATEGORY_NAME_MIN: 2,
  CATEGORY_NAME_MAX: 60,
  CATEGORY_SLUG_MIN: 2,
  CATEGORY_SLUG_MAX: 60,
  CATEGORY_DESC_MIN: 2,
  CATEGORY_DESC_MAX: 300,

  BANNER_TITLE_MIN: 2,
  BANNER_TITLE_MAX: 120,
  BANNER_SUBTITLE_MIN: 2,
  BANNER_SUBTITLE_MAX: 350,
  BANNER_BADGE_MIN: 2,
  BANNER_BADGE_MAX: 80,
  BANNER_CTA_MIN: 2,
  BANNER_CTA_MAX: 40,

  REVIEW_NAME_MIN: 2,
  REVIEW_NAME_MAX: 80,
  REVIEW_LOCATION_MIN: 2,
  REVIEW_LOCATION_MAX: 80,
  REVIEW_PRODUCT_MIN: 2,
  REVIEW_PRODUCT_MAX: 120,
  REVIEW_COMMENT_MIN: 5,
  REVIEW_COMMENT_MAX: 600,

  USER_NAME_MIN: 1,
  USER_NAME_MAX: 120,
  USER_EMAIL_MIN: 3,
  USER_EMAIL_MAX: 160,
  USER_PHOTO_MAX: 1000,
};
