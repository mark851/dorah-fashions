import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  INITIAL_BANNERS,
  INITIAL_CATEGORIES,
  INITIAL_PRODUCTS,
  INITIAL_REVIEWS,
} from '../data/initialCatalog';
import {
  ADMIN_EMAILS,
  AppPortalMode,
  DELIVERY_LOCATIONS,
  FREE_DELIVERY_THRESHOLD_UGX,
  MarzPayPaymentStatus,
  OrderStatus,
  PaymentMethodType,
  PriceFilterType,
  SortOptionType,
  UserRoleType,
  ValidationRules,
  isAuthorizedAdminEmail,
  normalizeSku,
  parseMarzPayStatus,
  slugify,
} from '../types/store';
import type {
  AdminRoleRecord,
  AuthSessionUser,
  BannerItem,
  CartItem,
  CategoryBreakdown,
  CategoryItem,
  ConfirmedOrderDetails,
  CustomerSummary,
  Order,
  PaymentRecord,
  Product,
  ReviewItem,
  SqlOrderLedgerRow,
  StoreAnalytics,
  UserDirectoryEntry,
  UserProfile,
} from '../types/store';
import {
  MarzPayPhoneHelper,
  checkMarzPayBackendHealth,
  initiateMarzPayCollection,
  verifyMarzPayTransactionStatus,
} from '../utils/marzpay';

const STORAGE_PREFIX = 'df_v1_';

function loadStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(`${STORAGE_PREFIX}${key}`);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function saveStorage<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(`${STORAGE_PREFIX}${key}`, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

function makeUidFromEmail(email: string): string {
  const clean = email
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '_');
  return `usr_${clean.slice(0, 36) || Date.now()}`;
}

function makeShortOrderNumber(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 6; i += 1) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `DF-${suffix}`;
}

const DEFAULT_ADMIN_RECORDS: AdminRoleRecord[] = [
  {
    uid: makeUidFromEmail('markniaras@gmail.com'),
    email: 'markniaras@gmail.com',
    role: 'admin',
    createdAtMillis: 1765700000000,
  },
  {
    uid: makeUidFromEmail('namatakadoreen89@gmail.com'),
    email: 'namatakadoreen89@gmail.com',
    role: 'admin',
    createdAtMillis: 1765700000000,
  },
];

const DEFAULT_USER_PROFILES: UserProfile[] = [
  {
    uid: makeUidFromEmail('markniaras@gmail.com'),
    displayName: 'Mark Niaras',
    email: 'markniaras@gmail.com',
    photoUrl: null,
    createdAtMillis: 1765700000000,
    updatedAtMillis: 1765700000000,
  },
  {
    uid: makeUidFromEmail('namatakadoreen89@gmail.com'),
    displayName: 'Namataka Doreen',
    email: 'namatakadoreen89@gmail.com',
    photoUrl: null,
    createdAtMillis: 1765700000000,
    updatedAtMillis: 1765700000000,
  },
];

export interface NoticeMessage {
  id: number;
  type: 'success' | 'error' | 'info';
  text: string;
}

export interface PlaceOrderInput {
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  deliveryLocation: string;
  shippingAddress: string;
  postalCode: string;
  paymentMethod: PaymentMethodType;
  mobileMoneyPhone?: string;
}

interface StoreContextValue {
  sessionUser: AuthSessionUser | null;
  portalMode: AppPortalMode;
  isCurrentUserAdmin: boolean;
  marzPayBackendConfigured: boolean;
  notice: NoticeMessage | null;
  showNotice: (type: NoticeMessage['type'], text: string) => void;
  dismissNotice: () => void;

  // Auth & Navigation
  signIn: (params: { email: string; displayName: string; portal: AppPortalMode; uid?: string }) => boolean;
  signOut: () => void;
  switchPortal: (mode: AppPortalMode) => boolean;

  // Store Data
  products: Product[];
  categories: CategoryItem[];
  banners: BannerItem[];
  reviews: ReviewItem[];
  orders: Order[];
  payments: PaymentRecord[];
  sqlLedger: SqlOrderLedgerRow[];
  userProfiles: UserProfile[];
  adminRecords: AdminRoleRecord[];

  // Storefront Filters
  selectedCategory: string;
  setSelectedCategory: (cat: string) => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  priceFilter: PriceFilterType;
  setPriceFilter: (pf: PriceFilterType) => void;
  sortOption: SortOptionType;
  setSortOption: (so: SortOptionType) => void;
  resetFilters: () => void;
  filteredProducts: Product[];
  activeCategoryNames: string[];
  activeHeroBanner: BannerItem | null;
  activePromoBanner: BannerItem | null;
  approvedReviews: ReviewItem[];

  // Cart & Delivery
  cart: CartItem[];
  cartItemCount: number;
  cartSubtotalUgx: number;
  deliveryLocation: string;
  setDeliveryLocation: (loc: string) => void;
  shippingFeeUgx: number;
  cartTotalUgx: number;
  addToCart: (product: Product, selectedColor: string, selectedSize: string, quantity: number) => void;
  updateCartItemQuantity: (index: number, delta: number) => void;
  removeCartItem: (index: number) => void;
  clearCart: () => void;

  // Checkout, Orders, MarzPay & Reviews
  isPlacingOrder: boolean;
  verifyingPaymentRef: string | null;
  lastConfirmedOrder: ConfirmedOrderDetails | null;
  setLastConfirmedOrder: (details: ConfirmedOrderDetails | null) => void;
  placeOrder: (input: PlaceOrderInput) => Promise<ConfirmedOrderDetails | null>;
  verifyMarzPayPayment: (reference: string) => Promise<void>;
  cancelCustomerOrder: (orderId: string) => void;
  customerOrders: Order[];
  submitCustomerReview: (input: {
    customerName: string;
    customerLocation: string;
    productName: string;
    rating: number;
    comment: string;
  }) => boolean;

  // Admin Analytics & Directories
  analytics: StoreAnalytics;
  customerDirectory: CustomerSummary[];
  userDirectory: UserDirectoryEntry[];
  sqlCompletedVolumeUgx: number;

  // Admin Mutations
  seedProducts: () => void;
  saveProduct: (draft: Omit<Product, 'id' | 'authorId' | 'createdAtMillis' | 'updatedAtMillis'> & { id?: string }) => boolean;
  quickUpdateProduct: (productId: string, price: number, stock: number) => boolean;
  toggleProductPublished: (productId: string) => void;
  deleteProduct: (productId: string) => void;

  updateOrderStatus: (orderId: string, status: OrderStatus) => void;

  seedCategories: () => void;
  saveCategory: (draft: { id?: string; name: string; description: string; sortOrder: number; active: boolean }) => boolean;
  toggleCategoryActive: (categoryId: string) => void;
  deleteCategory: (categoryId: string) => void;

  seedBanners: () => void;
  saveBanner: (draft: {
    id?: string;
    title: string;
    subtitle: string;
    badgeText: string;
    ctaText: string;
    imageUrl: string;
    active: boolean;
  }) => boolean;
  toggleBannerActive: (bannerId: string) => void;
  deleteBanner: (bannerId: string) => void;

  seedReviews: () => void;
  saveReview: (draft: {
    id?: string;
    customerName: string;
    customerLocation: string;
    productName: string;
    rating: number;
    comment: string;
    approved: boolean;
  }) => boolean;
  toggleReviewApproved: (reviewId: string) => void;
  deleteReview: (reviewId: string) => void;

  grantAdminRole: (uid: string, email: string) => boolean;
  revokeAdminRole: (uid: string, email: string) => boolean;
  updateUserProfile: (uid: string, displayName: string, email: string) => boolean;
  deleteUserProfile: (uid: string) => void;

  adminReconcilePayment: (reference: string) => void;
  buildBackupJsonString: () => string;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [sessionUser, setSessionUser] = useState<AuthSessionUser | null>(() =>
    loadStorage<AuthSessionUser | null>('sessionUser', {
      uid: 'guest_shopper',
      displayName: 'Atelier Guest',
      email: 'guest@dorafashions.online',
      photoUrl: null,
    }),
  );
  const [portalMode, setPortalMode] = useState<AppPortalMode>(() =>
    loadStorage<AppPortalMode>('portalMode', AppPortalMode.CUSTOMER_STORE),
  );

  const [products, setProducts] = useState<Product[]>(() =>
    loadStorage<Product[]>('products', INITIAL_PRODUCTS),
  );
  const [categories, setCategories] = useState<CategoryItem[]>(() =>
    loadStorage<CategoryItem[]>('categories', INITIAL_CATEGORIES),
  );
  const [banners, setBanners] = useState<BannerItem[]>(() =>
    loadStorage<BannerItem[]>('banners', INITIAL_BANNERS),
  );
  const [reviews, setReviews] = useState<ReviewItem[]>(() =>
    loadStorage<ReviewItem[]>('reviews', INITIAL_REVIEWS),
  );
  const [orders, setOrders] = useState<Order[]>(() => loadStorage<Order[]>('orders', []));
  const [payments, setPayments] = useState<PaymentRecord[]>(() =>
    loadStorage<PaymentRecord[]>('payments', []),
  );
  const [sqlLedger, setSqlLedger] = useState<SqlOrderLedgerRow[]>(() =>
    loadStorage<SqlOrderLedgerRow[]>('sqlLedger', []),
  );
  const [userProfiles, setUserProfiles] = useState<UserProfile[]>(() =>
    loadStorage<UserProfile[]>('users', DEFAULT_USER_PROFILES),
  );
  const [adminRecords, setAdminRecords] = useState<AdminRoleRecord[]>(() =>
    loadStorage<AdminRoleRecord[]>('admins', DEFAULT_ADMIN_RECORDS),
  );

  const [cart, setCart] = useState<CartItem[]>(() => loadStorage<CartItem[]>('cart', []));
  const [deliveryLocation, setDeliveryLocation] = useState<string>(() =>
    loadStorage<string>('deliveryLocation', DELIVERY_LOCATIONS[0].label),
  );

  // Filters
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [priceFilter, setPriceFilter] = useState<PriceFilterType>(PriceFilterType.ALL);
  const [sortOption, setSortOption] = useState<SortOptionType>(SortOptionType.FEATURED);

  // UI operational flags
  const [marzPayBackendConfigured, setMarzPayBackendConfigured] = useState(false);
  const [isPlacingOrder, setIsPlacingOrder] = useState(false);
  const [verifyingPaymentRef, setVerifyingPaymentRef] = useState<string | null>(null);
  const [lastConfirmedOrder, setLastConfirmedOrder] = useState<ConfirmedOrderDetails | null>(null);
  const [notice, setNotice] = useState<NoticeMessage | null>(null);

  const showNotice = useCallback((type: NoticeMessage['type'], text: string) => {
    setNotice({ id: Date.now(), type, text });
  }, []);

  const dismissNotice = useCallback(() => {
    setNotice(null);
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 5000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    void checkMarzPayBackendHealth().then(setMarzPayBackendConfigured);
  }, []);

  // Sync to localStorage
  useEffect(() => saveStorage('sessionUser', sessionUser), [sessionUser]);
  useEffect(() => saveStorage('portalMode', portalMode), [portalMode]);
  useEffect(() => saveStorage('products', products), [products]);
  useEffect(() => saveStorage('categories', categories), [categories]);
  useEffect(() => saveStorage('banners', banners), [banners]);
  useEffect(() => saveStorage('reviews', reviews), [reviews]);
  useEffect(() => saveStorage('orders', orders), [orders]);
  useEffect(() => saveStorage('payments', payments), [payments]);
  useEffect(() => saveStorage('sqlLedger', sqlLedger), [sqlLedger]);
  useEffect(() => saveStorage('users', userProfiles), [userProfiles]);
  useEffect(() => saveStorage('admins', adminRecords), [adminRecords]);
  useEffect(() => saveStorage('cart', cart), [cart]);
  useEffect(() => saveStorage('deliveryLocation', deliveryLocation), [deliveryLocation]);

  const isEmailOrUidAdmin = useCallback(
    (uid?: string | null, email?: string | null): boolean => {
      if (isAuthorizedAdminEmail(email)) return true;
      const lowerEmail = (email || '').trim().toLowerCase();
      return adminRecords.some(
        (rec) => (uid && rec.uid === uid) || (lowerEmail && rec.email.toLowerCase() === lowerEmail),
      );
    },
    [adminRecords],
  );

  const isCurrentUserAdmin = useMemo(
    () => (sessionUser ? isEmailOrUidAdmin(sessionUser.uid, sessionUser.email) : false),
    [sessionUser, isEmailOrUidAdmin],
  );

  useEffect(() => {
    if (portalMode === AppPortalMode.ADMIN_PANEL && !isCurrentUserAdmin) {
      setPortalMode(AppPortalMode.CUSTOMER_STORE);
    }
  }, [portalMode, isCurrentUserAdmin]);

  const signIn = useCallback(
    (params: { email: string; displayName: string; portal: AppPortalMode; uid?: string }): boolean => {
      const cleanEmail = params.email.trim().toLowerCase();
      const cleanName = params.displayName.trim() || cleanEmail.split('@')[0] || 'Valued Client';

      if (!cleanEmail || !cleanEmail.includes('@')) {
        showNotice('error', 'Please enter a valid email address.');
        return false;
      }

      const resolvedUid = params.uid?.trim() || makeUidFromEmail(cleanEmail);
      const hasAdminAccess = isEmailOrUidAdmin(resolvedUid, cleanEmail);

      if (params.portal === AppPortalMode.ADMIN_PANEL && !hasAdminAccess) {
        showNotice(
          'error',
          `Access denied: ${cleanEmail} is not on the authorized Dorah Fashions Admin list.`,
        );
        return false;
      }

      const now = Date.now();
      setSessionUser({
        uid: resolvedUid,
        displayName: cleanName,
        email: cleanEmail,
        photoUrl: null,
      });

      setUserProfiles((prev) => {
        const existingIdx = prev.findIndex(
          (u) => u.uid === resolvedUid || u.email.toLowerCase() === cleanEmail,
        );
        if (existingIdx >= 0) {
          const next = [...prev];
          next[existingIdx] = {
            ...next[existingIdx],
            displayName: cleanName,
            email: cleanEmail,
            updatedAtMillis: now,
          };
          return next;
        }
        return [
          {
            uid: resolvedUid,
            displayName: cleanName,
            email: cleanEmail,
            photoUrl: null,
            createdAtMillis: now,
            updatedAtMillis: now,
          },
          ...prev,
        ];
      });

      setPortalMode(params.portal);
      showNotice(
        'success',
        params.portal === AppPortalMode.ADMIN_PANEL
          ? `Signed in to Admin Panel as ${cleanName}.`
          : `Welcome to Dorah Fashions, ${cleanName}.`,
      );
      return true;
    },
    [isEmailOrUidAdmin, showNotice],
  );

  const signOut = useCallback(() => {
    setSessionUser(null);
    setPortalMode(AppPortalMode.CUSTOMER_STORE);
    showNotice('info', 'Signed out. Choose a portal to continue.');
  }, [showNotice]);

  const switchPortal = useCallback(
    (mode: AppPortalMode): boolean => {
      if (mode === AppPortalMode.ADMIN_PANEL && !isCurrentUserAdmin) {
        showNotice('error', 'Only authorized administrators can open the Admin Panel.');
        return false;
      }
      setPortalMode(mode);
      return true;
    },
    [isCurrentUserAdmin, showNotice],
  );

  // Filters & Derived Storefront Lists
  const resetFilters = useCallback(() => {
    setSelectedCategory('All');
    setSearchQuery('');
    setPriceFilter(PriceFilterType.ALL);
    setSortOption(SortOptionType.FEATURED);
  }, []);

  const activeCategoryNames = useMemo(() => {
    const active = categories
      .filter((c) => c.active)
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((c) => c.name);
    return ['All', ...active];
  }, [categories]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products
      .filter((p) => p.published)
      .filter((p) => selectedCategory === 'All' || p.category.toLowerCase() === selectedCategory.toLowerCase())
      .filter((p) => {
        if (!q) return true;
        return (
          p.name.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q)
        );
      })
      .filter((p) => {
        switch (priceFilter) {
          case PriceFilterType.UNDER_50K:
            return p.price < 50000;
          case PriceFilterType.BETWEEN_50K_150K:
            return p.price >= 50000 && p.price <= 150000;
          case PriceFilterType.OVER_150K:
            return p.price > 150000;
          default:
            return true;
        }
      });

    return [...list].sort((a, b) => {
      switch (sortOption) {
        case SortOptionType.PRICE_ASC:
          return a.price - b.price;
        case SortOptionType.PRICE_DESC:
          return b.price - a.price;
        case SortOptionType.NAME_ASC:
          return a.name.localeCompare(b.name);
        case SortOptionType.STOCK_DESC:
          return b.stock - a.stock;
        case SortOptionType.FEATURED:
        default:
          if (a.featured !== b.featured) return a.featured ? -1 : 1;
          return b.updatedAtMillis - a.updatedAtMillis;
      }
    });
  }, [products, selectedCategory, searchQuery, priceFilter, sortOption]);

  const activeHeroBanner = useMemo(() => {
    const active = banners.filter((b) => b.active);
    return active.find((b) => b.id === 'banner-hero-main') || active[0] || null;
  }, [banners]);

  const activePromoBanner = useMemo(() => {
    const active = banners.filter((b) => b.active);
    return active.find((b) => b.id !== activeHeroBanner?.id) || null;
  }, [banners, activeHeroBanner]);

  const approvedReviews = useMemo(
    () => reviews.filter((r) => r.approved).sort((a, b) => b.createdAtMillis - a.createdAtMillis),
    [reviews],
  );

  // Cart & Totals
  const cartItemCount = useMemo(() => cart.reduce((acc, item) => acc + item.quantity, 0), [cart]);
  const cartSubtotalUgx = useMemo(
    () => cart.reduce((acc, item) => acc + item.product.price * item.quantity, 0),
    [cart],
  );

  const shippingFeeUgx = useMemo(() => {
    if (cart.length === 0 || cartSubtotalUgx >= FREE_DELIVERY_THRESHOLD_UGX) return 0;
    const match = DELIVERY_LOCATIONS.find((l) => l.label === deliveryLocation);
    return match ? match.fee : DELIVERY_LOCATIONS[0].fee;
  }, [cart.length, cartSubtotalUgx, deliveryLocation]);

  const cartTotalUgx = cartSubtotalUgx + shippingFeeUgx;

  const addToCart = useCallback(
    (product: Product, selectedColor: string, selectedSize: string, quantity: number) => {
      if (product.stock <= 0) {
        showNotice('error', `${product.name} is currently out of stock.`);
        return;
      }
      const cleanQty = Math.max(1, Math.min(quantity, product.stock));
      setCart((prev) => {
        const idx = prev.findIndex(
          (c) =>
            c.product.id === product.id &&
            c.selectedColor === selectedColor &&
            c.selectedSize === selectedSize,
        );
        if (idx >= 0) {
          const next = [...prev];
          const updatedQty = Math.min(next[idx].quantity + cleanQty, product.stock);
          next[idx] = { ...next[idx], product, quantity: updatedQty };
          return next;
        }
        return [...prev, { product, selectedColor, selectedSize, quantity: cleanQty }];
      });
      showNotice('success', `Added ${cleanQty} x ${product.name} to your bag.`);
    },
    [showNotice],
  );

  const updateCartItemQuantity = useCallback((index: number, delta: number) => {
    setCart((prev) => {
      const target = prev[index];
      if (!target) return prev;
      const nextQty = target.quantity + delta;
      if (nextQty <= 0) {
        return prev.filter((_, i) => i !== index);
      }
      const clamped = Math.min(nextQty, Math.max(1, target.product.stock));
      return prev.map((item, i) => (i === index ? { ...item, quantity: clamped } : item));
    });
  }, []);

  const removeCartItem = useCallback((index: number) => {
    setCart((prev) => prev.filter((_, i) => i !== index));
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  // Checkout & MarzPay
  const placeOrder = useCallback(
    async (input: PlaceOrderInput): Promise<ConfirmedOrderDetails | null> => {
      if (cart.length === 0) {
        showNotice('error', 'Your shopping bag is empty.');
        return null;
      }

      const name = input.customerName.trim();
      const email = input.customerEmail.trim();
      const phone = input.customerPhone.trim();
      const address = input.shippingAddress.trim();
      const postal = input.postalCode.trim() || 'UG-00256';
      const locLabel = input.deliveryLocation.trim() || DELIVERY_LOCATIONS[0].label;

      if (name.length < ValidationRules.ORDER_NAME_MIN) {
        showNotice('error', 'Enter your full name (at least 2 characters).');
        return null;
      }
      if (!email.includes('@') || email.length < ValidationRules.ORDER_EMAIL_MIN) {
        showNotice('error', 'Enter a valid email address for order updates.');
        return null;
      }
      if (phone.length < ValidationRules.ORDER_PHONE_MIN) {
        showNotice('error', 'Enter a valid phone number.');
        return null;
      }
      if (address.length < ValidationRules.ORDER_ADDRESS_MIN) {
        showNotice('error', 'Enter a detailed delivery street or landmark.');
        return null;
      }

      for (const item of cart) {
        const liveProduct = products.find((p) => p.id === item.product.id);
        if (!liveProduct || liveProduct.stock < item.quantity) {
          showNotice(
            'error',
            `Insufficient stock for ${item.product.name}. Only ${liveProduct?.stock ?? 0} remaining.`,
          );
          return null;
        }
      }

      let momoNormalized: string | null = null;
      if (input.paymentMethod === PaymentMethodType.MOBILE_MONEY) {
        momoNormalized = MarzPayPhoneHelper.normalizeUgandaPhone(input.mobileMoneyPhone || phone);
        if (!momoNormalized) {
          showNotice(
            'error',
            'For Mobile Money, enter a valid Uganda MTN/Airtel number (+2567XXXXXXXX or 07XXXXXXXX).',
          );
          return null;
        }
      }

      setIsPlacingOrder(true);
      try {
        const now = Date.now();
        const orderId = `ord_${now}_${Math.floor(Math.random() * 1000)}`;
        const orderNumber = makeShortOrderNumber();
        const customerId = sessionUser?.uid || makeUidFromEmail(email);

        const subtotal = cart.reduce((acc, item) => acc + item.product.price * item.quantity, 0);
        const locObj = DELIVERY_LOCATIONS.find((l) => l.label === locLabel);
        const shippingFee =
          subtotal >= FREE_DELIVERY_THRESHOLD_UGX ? 0 : (locObj?.fee ?? DELIVERY_LOCATIONS[0].fee);
        const totalAmount = subtotal + shippingFee;
        const itemCount = cart.reduce((acc, item) => acc + item.quantity, 0);
        const itemsSummary = cart
          .map(
            (i) =>
              `${i.product.name} (${i.selectedColor}, ${i.selectedSize}) x${i.quantity}`,
          )
          .join(' • ')
          .slice(0, ValidationRules.ORDER_SUMMARY_MAX);

        let paymentReference: string | null = null;
        let paymentStatus: string | null =
          input.paymentMethod === PaymentMethodType.MOBILE_MONEY ? 'processing' : 'pending';
        let paymentMessage: string | null = null;

        if (input.paymentMethod === PaymentMethodType.MOBILE_MONEY && momoNormalized) {
          const refUuid =
            typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
              ? crypto.randomUUID()
              : `marz-${now}-${Math.floor(Math.random() * 9999)}`;

          const res = await initiateMarzPayCollection({
            amountUgx: totalAmount,
            phoneNumber: momoNormalized,
            reference: refUuid,
            description: `Dorah Fashions Order ${orderNumber}`,
            orderId,
            orderNumber,
            customerId,
          });

          paymentReference = res.reference;
          paymentStatus = res.status;
          paymentMessage = res.message;

          const paymentRec: PaymentRecord = {
            reference: res.reference,
            providerUuid: res.providerUuid,
            orderId,
            orderNumber,
            customerId,
            phoneNumber: res.phoneNumber,
            provider: res.provider,
            amount: totalAmount,
            currency: 'UGX',
            status: res.status,
            mode: res.mode,
            statusMessage: res.message,
            syncedToCloud: true,
            createdAtMillis: now,
            updatedAtMillis: now,
          };
          setPayments((prev) => [paymentRec, ...prev]);
        }

        const newOrder: Order = {
          id: orderId,
          orderNumber,
          customerId,
          customerName: name,
          customerEmail: email,
          customerPhone: momoNormalized || phone,
          deliveryLocation: locLabel,
          shippingAddress: address,
          postalCode: postal,
          paymentMethod: input.paymentMethod,
          paymentReference,
          paymentStatus,
          itemsSummary,
          itemCount,
          subtotal,
          shippingFee,
          totalAmount,
          status: OrderStatus.PENDING,
          createdAtMillis: now,
          updatedAtMillis: now,
        };

        const ledgerRow: SqlOrderLedgerRow = {
          orderId,
          orderNumber,
          customerId,
          customerName: name,
          customerPhone: momoNormalized || phone,
          paymentMethod: input.paymentMethod,
          paymentReference,
          paymentStatus: paymentStatus || 'pending',
          totalAmountUgx: totalAmount,
          fulfillmentStatus: OrderStatus.PENDING,
          createdAtMillis: now,
          updatedAtMillis: now,
        };

        // Deduct product stock atomically
        setProducts((prev) =>
          prev.map((prod) => {
            const orderedUnits = cart
              .filter((item) => item.product.id === prod.id)
              .reduce((acc, item) => acc + item.quantity, 0);
            if (orderedUnits <= 0) return prod;
            return {
              ...prod,
              stock: Math.max(0, prod.stock - orderedUnits),
              updatedAtMillis: now,
            };
          }),
        );

        setOrders((prev) => [newOrder, ...prev]);
        setSqlLedger((prev) => [ledgerRow, ...prev]);

        const confirmed: ConfirmedOrderDetails = {
          orderId,
          orderNumber,
          customerName: name,
          customerEmail: email,
          customerPhone: momoNormalized || phone,
          deliveryLocation: locLabel,
          shippingAddress: address,
          postalCode: postal,
          paymentMethod: input.paymentMethod,
          paymentReference,
          paymentStatus,
          paymentMessage,
          items: [...cart],
          subtotal,
          shippingFee,
          totalAmount,
        };

        setLastConfirmedOrder(confirmed);
        setCart([]);
        showNotice('success', `Order #${orderNumber} confirmed.`);
        return confirmed;
      } finally {
        setIsPlacingOrder(false);
      }
    },
    [cart, products, sessionUser, showNotice],
  );

  const verifyMarzPayPayment = useCallback(
    async (reference: string) => {
      const existing = payments.find((p) => p.reference === reference);
      if (!existing) {
        showNotice('error', 'Payment transaction record not found.');
        return;
      }
      setVerifyingPaymentRef(reference);
      try {
        const res = await verifyMarzPayTransactionStatus({
          providerUuid: existing.providerUuid,
          reference: existing.reference,
          fallbackPhone: existing.phoneNumber,
          fallbackProvider: existing.provider,
        });

        const now = Date.now();
        setPayments((prev) =>
          prev.map((p) =>
            p.reference === reference
              ? {
                  ...p,
                  providerUuid: res.providerUuid ?? p.providerUuid,
                  status: res.status,
                  provider: res.provider,
                  mode: res.mode,
                  statusMessage: res.message,
                  updatedAtMillis: now,
                }
              : p,
          ),
        );

        setOrders((prev) =>
          prev.map((o) =>
            o.paymentReference === reference || o.id === existing.orderId
              ? { ...o, paymentStatus: res.status, updatedAtMillis: now }
              : o,
          ),
        );

        setSqlLedger((prev) =>
          prev.map((row) =>
            row.paymentReference === reference || row.orderId === existing.orderId
              ? { ...row, paymentStatus: res.status, updatedAtMillis: now }
              : row,
          ),
        );

        setLastConfirmedOrder((prev) =>
          prev && prev.paymentReference === reference
            ? { ...prev, paymentStatus: res.status, paymentMessage: res.message }
            : prev,
        );

        showNotice('info', `MarzPay status: ${res.status.toUpperCase()} — ${res.message}`);
      } catch (err) {
        showNotice(
          'error',
          err instanceof Error ? err.message : 'Unable to verify MarzPay transaction.',
        );
      } finally {
        setVerifyingPaymentRef(null);
      }
    },
    [payments, showNotice],
  );

  const cancelCustomerOrder = useCallback(
    (orderId: string) => {
      const target = orders.find((o) => o.id === orderId);
      if (!target) return;
      if (target.status !== OrderStatus.PENDING) {
        showNotice('error', 'Only pending orders can be cancelled.');
        return;
      }
      const now = Date.now();
      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId ? { ...o, status: OrderStatus.CANCELLED, updatedAtMillis: now } : o,
        ),
      );
      setSqlLedger((prev) =>
        prev.map((row) =>
          row.orderId === orderId
            ? { ...row, fulfillmentStatus: OrderStatus.CANCELLED, updatedAtMillis: now }
            : row,
        ),
      );
      showNotice('info', `Order #${target.orderNumber} has been cancelled.`);
    },
    [orders, showNotice],
  );

  const customerOrders = useMemo(() => {
    if (!sessionUser) return [];
    const userEmail = sessionUser.email.toLowerCase();
    return orders
      .filter(
        (o) =>
          o.customerId === sessionUser.uid || o.customerEmail.toLowerCase() === userEmail,
      )
      .sort((a, b) => b.createdAtMillis - a.createdAtMillis);
  }, [orders, sessionUser]);

  const submitCustomerReview = useCallback(
    (input: {
      customerName: string;
      customerLocation: string;
      productName: string;
      rating: number;
      comment: string;
    }): boolean => {
      const name = input.customerName.trim();
      const location = input.customerLocation.trim() || 'Kampala';
      const productName = input.productName.trim() || 'DORAH FASHIONS Bag Collection';
      const comment = input.comment.trim();
      if (name.length < ValidationRules.REVIEW_NAME_MIN) {
        showNotice('error', 'Please enter your name for the review.');
        return false;
      }
      if (comment.length < ValidationRules.REVIEW_COMMENT_MIN) {
        showNotice('error', 'Please write at least 5 characters in your review.');
        return false;
      }
      const now = Date.now();
      const review: ReviewItem = {
        id: `rev_${now}`,
        customerName: name,
        customerLocation: location,
        productName,
        rating: Math.max(1, Math.min(5, Math.round(input.rating))),
        comment,
        approved: true,
        authorId: sessionUser?.uid || 'guest_shopper',
        createdAtMillis: now,
        updatedAtMillis: now,
      };
      setReviews((prev) => [review, ...prev]);
      showNotice('success', 'Thank you! Your client review has been published.');
      return true;
    },
    [sessionUser, showNotice],
  );

  // Analytics & Admin Directories
  const analytics: StoreAnalytics = useMemo(() => {
    const activeOrders = orders.filter((o) => o.status !== OrderStatus.CANCELLED);
    const totalRevenue = activeOrders.reduce((acc, o) => acc + o.totalAmount, 0);
    const totalStockUnits = products.reduce((acc, p) => acc + Math.max(0, p.stock), 0);
    const totalInventoryValue = products.reduce(
      (acc, p) => acc + p.price * Math.max(0, p.stock),
      0,
    );
    const lowStockProducts = [...products]
      .filter((p) => p.stock <= 12)
      .sort((a, b) => a.stock - b.stock);

    const statusCounts: Record<OrderStatus, number> = {
      [OrderStatus.PENDING]: 0,
      [OrderStatus.PROCESSING]: 0,
      [OrderStatus.SHIPPED]: 0,
      [OrderStatus.DELIVERED]: 0,
      [OrderStatus.CANCELLED]: 0,
    };
    for (const o of orders) {
      statusCounts[o.status] = (statusCounts[o.status] || 0) + 1;
    }

    const catMap = new Map<string, CategoryBreakdown>();
    for (const p of products) {
      const existing = catMap.get(p.category) || {
        category: p.category,
        count: 0,
        stock: 0,
        revenueEstimate: 0,
      };
      existing.count += 1;
      existing.stock += Math.max(0, p.stock);
      existing.revenueEstimate += p.price * Math.max(0, p.stock);
      catMap.set(p.category, existing);
    }

    const topCategories = Array.from(catMap.values()).sort(
      (a, b) => b.revenueEstimate - a.revenueEstimate,
    );

    return {
      totalRevenue,
      totalOrders: orders.length,
      totalProducts: products.length,
      totalStockUnits,
      totalInventoryValue,
      lowStockProducts,
      statusCounts,
      topCategories,
    };
  }, [orders, products]);

  const customerDirectory: CustomerSummary[] = useMemo(() => {
    const map = new Map<string, CustomerSummary>();
    const sorted = [...orders].sort((a, b) => b.createdAtMillis - a.createdAtMillis);
    for (const ord of sorted) {
      const key = (ord.customerEmail || ord.customerId || ord.customerPhone).toLowerCase();
      const existing = map.get(key);
      const spent = ord.status === OrderStatus.CANCELLED ? 0 : ord.totalAmount;
      if (existing) {
        existing.orderCount += 1;
        existing.totalSpent += spent;
      } else {
        map.set(key, {
          customerKey: key,
          customerName: ord.customerName,
          customerEmail: ord.customerEmail,
          customerPhone: ord.customerPhone,
          deliveryLocation: ord.deliveryLocation,
          shippingAddress: ord.shippingAddress,
          orderCount: 1,
          totalSpent: spent,
          lastOrderNumber: ord.orderNumber,
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => b.totalSpent - a.totalSpent);
  }, [orders]);

  const userDirectory: UserDirectoryEntry[] = useMemo(() => {
    const map = new Map<string, UserDirectoryEntry>();

    for (const profile of userProfiles) {
      const lowerEmail = profile.email.toLowerCase();
      const isSuperAdmin = ADMIN_EMAILS.has(lowerEmail);
      const isAdminRec = adminRecords.some(
        (r) => r.uid === profile.uid || r.email.toLowerCase() === lowerEmail,
      );
      const role = isSuperAdmin
        ? UserRoleType.SUPER_ADMIN
        : isAdminRec
          ? UserRoleType.ADMIN
          : UserRoleType.CUSTOMER;

      map.set(profile.uid, {
        uid: profile.uid,
        displayName: profile.displayName,
        email: profile.email,
        photoUrl: profile.photoUrl,
        role,
        isRegisteredAccount: true,
        orderCount: 0,
        totalSpent: 0,
        lastActiveMillis: profile.updatedAtMillis,
      });
    }

    for (const ord of orders) {
      const existingByUid = map.get(ord.customerId);
      const existingByEmail = Array.from(map.values()).find(
        (u) => u.email.toLowerCase() === ord.customerEmail.toLowerCase(),
      );
      const target = existingByUid || existingByEmail;
      const spent = ord.status === OrderStatus.CANCELLED ? 0 : ord.totalAmount;

      if (target) {
        target.orderCount += 1;
        target.totalSpent += spent;
        if (!target.lastOrderNumber || ord.createdAtMillis > target.lastActiveMillis) {
          target.lastOrderNumber = ord.orderNumber;
          target.deliveryLocation = ord.deliveryLocation;
          target.phone = ord.customerPhone;
          target.lastActiveMillis = Math.max(target.lastActiveMillis, ord.createdAtMillis);
        }
      } else {
        const key = ord.customerId || makeUidFromEmail(ord.customerEmail);
        map.set(key, {
          uid: key,
          displayName: ord.customerName,
          email: ord.customerEmail,
          role: isAuthorizedAdminEmail(ord.customerEmail)
            ? UserRoleType.SUPER_ADMIN
            : UserRoleType.CUSTOMER,
          isRegisteredAccount: false,
          orderCount: 1,
          totalSpent: spent,
          lastOrderNumber: ord.orderNumber,
          deliveryLocation: ord.deliveryLocation,
          phone: ord.customerPhone,
          lastActiveMillis: ord.createdAtMillis,
        });
      }
    }

    return Array.from(map.values()).sort((a, b) => b.lastActiveMillis - a.lastActiveMillis);
  }, [userProfiles, adminRecords, orders]);

  const sqlCompletedVolumeUgx = useMemo(
    () =>
      sqlLedger
        .filter((row) => parseMarzPayStatus(row.paymentStatus) === MarzPayPaymentStatus.COMPLETED)
        .reduce((acc, row) => acc + row.totalAmountUgx, 0),
    [sqlLedger],
  );

  // Admin Mutations
  const seedProducts = useCallback(() => {
    const now = Date.now();
    setProducts((prev) => {
      const existingIds = new Set(prev.map((p) => p.id));
      const toAdd = INITIAL_PRODUCTS.filter((p) => !existingIds.has(p.id)).map((p) => ({
        ...p,
        updatedAtMillis: now,
      }));
      if (toAdd.length === 0) return INITIAL_PRODUCTS;
      return [...prev, ...toAdd];
    });
    showNotice('success', 'Default 7-item Dorah Fashions catalog seeded.');
  }, [showNotice]);

  const saveProduct = useCallback(
    (
      draft: Omit<Product, 'id' | 'authorId' | 'createdAtMillis' | 'updatedAtMillis'> & { id?: string },
    ): boolean => {
      const name = draft.name.trim();
      const sku = normalizeSku(draft.sku);
      const category = draft.category.trim();
      const desc = draft.description.trim();
      if (name.length < ValidationRules.PRODUCT_NAME_MIN) {
        showNotice('error', 'Product name must be at least 2 characters.');
        return false;
      }
      if (desc.length < ValidationRules.PRODUCT_DESC_MIN) {
        showNotice('error', 'Description must be at least 5 characters.');
        return false;
      }
      if (draft.price <= 0 || draft.price > ValidationRules.PRODUCT_PRICE_MAX) {
        showNotice('error', 'Enter a valid UGX price above 0.');
        return false;
      }

      const now = Date.now();
      const id = draft.id?.trim() || slugify(name, 'df-prod');

      setProducts((prev) => {
        const exists = prev.some((p) => p.id === id);
        if (exists) {
          return prev.map((p) =>
            p.id === id
              ? {
                  ...p,
                  name,
                  sku,
                  category,
                  price: Math.round(draft.price),
                  stock: Math.max(0, Math.round(draft.stock)),
                  description: desc,
                  imageUrl: draft.imageUrl || p.imageUrl,
                  colors: draft.colors.length ? draft.colors : ['Champagne Gold'],
                  sizes: draft.sizes.length ? draft.sizes : ['Standard'],
                  published: draft.published,
                  featured: draft.featured,
                  updatedAtMillis: now,
                }
              : p,
          );
        }
        const created: Product = {
          id,
          name,
          sku,
          category,
          price: Math.round(draft.price),
          stock: Math.max(0, Math.round(draft.stock)),
          description: desc,
          imageUrl: draft.imageUrl || 'drawable://img_hero_beads',
          colors: draft.colors.length ? draft.colors : ['Champagne Gold'],
          sizes: draft.sizes.length ? draft.sizes : ['Standard'],
          published: draft.published,
          featured: draft.featured,
          authorId: sessionUser?.uid || 'admin',
          createdAtMillis: now,
          updatedAtMillis: now,
        };
        return [created, ...prev];
      });
      showNotice('success', `Saved product "${name}".`);
      return true;
    },
    [sessionUser, showNotice],
  );

  const quickUpdateProduct = useCallback(
    (productId: string, price: number, stock: number): boolean => {
      if (!Number.isFinite(price) || price <= 0 || !Number.isFinite(stock) || stock < 0) {
        showNotice('error', 'Price must be > 0 and stock >= 0.');
        return false;
      }
      const now = Date.now();
      setProducts((prev) =>
        prev.map((p) =>
          p.id === productId
            ? { ...p, price: Math.round(price), stock: Math.round(stock), updatedAtMillis: now }
            : p,
        ),
      );
      showNotice('success', 'Updated price & stock.');
      return true;
    },
    [showNotice],
  );

  const toggleProductPublished = useCallback((productId: string) => {
    const now = Date.now();
    setProducts((prev) =>
      prev.map((p) =>
        p.id === productId ? { ...p, published: !p.published, updatedAtMillis: now } : p,
      ),
    );
  }, []);

  const deleteProduct = useCallback(
    (productId: string) => {
      setProducts((prev) => prev.filter((p) => p.id !== productId));
      showNotice('info', 'Product removed from catalog.');
    },
    [showNotice],
  );

  const updateOrderStatus = useCallback(
    (orderId: string, status: OrderStatus) => {
      const now = Date.now();
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status, updatedAtMillis: now } : o)),
      );
      setSqlLedger((prev) =>
        prev.map((row) =>
          row.orderId === orderId ? { ...row, fulfillmentStatus: status, updatedAtMillis: now } : row,
        ),
      );
      showNotice('success', `Order updated to ${status.toUpperCase()}.`);
    },
    [showNotice],
  );

  const seedCategories = useCallback(() => {
    setCategories(INITIAL_CATEGORIES);
    showNotice('success', 'Seeded 7 default categories.');
  }, [showNotice]);

  const saveCategory = useCallback(
    (draft: {
      id?: string;
      name: string;
      description: string;
      sortOrder: number;
      active: boolean;
    }): boolean => {
      const name = draft.name.trim();
      const description = draft.description.trim();
      if (name.length < ValidationRules.CATEGORY_NAME_MIN) {
        showNotice('error', 'Category name must be at least 2 characters.');
        return false;
      }
      const now = Date.now();
      const id = draft.id?.trim() || `cat-${slugify(name, 'cat')}`;
      setCategories((prev) => {
        const exists = prev.some((c) => c.id === id);
        if (exists) {
          return prev.map((c) =>
            c.id === id
              ? {
                  ...c,
                  name,
                  slug: slugify(name, 'cat'),
                  description: description || c.description,
                  sortOrder: draft.sortOrder,
                  active: draft.active,
                  updatedAtMillis: now,
                }
              : c,
          );
        }
        return [
          ...prev,
          {
            id,
            name,
            slug: slugify(name, 'cat'),
            description: description || `${name} artisanal bead collection.`,
            sortOrder: draft.sortOrder,
            active: draft.active,
            authorId: sessionUser?.uid || 'admin',
            createdAtMillis: now,
            updatedAtMillis: now,
          },
        ];
      });
      showNotice('success', `Category "${name}" saved.`);
      return true;
    },
    [sessionUser, showNotice],
  );

  const toggleCategoryActive = useCallback((categoryId: string) => {
    const now = Date.now();
    setCategories((prev) =>
      prev.map((c) => (c.id === categoryId ? { ...c, active: !c.active, updatedAtMillis: now } : c)),
    );
  }, []);

  const deleteCategory = useCallback(
    (categoryId: string) => {
      setCategories((prev) => prev.filter((c) => c.id !== categoryId));
      showNotice('info', 'Category deleted.');
    },
    [showNotice],
  );

  const seedBanners = useCallback(() => {
    setBanners(INITIAL_BANNERS);
    showNotice('success', 'Seeded default editorial banners.');
  }, [showNotice]);

  const saveBanner = useCallback(
    (draft: {
      id?: string;
      title: string;
      subtitle: string;
      badgeText: string;
      ctaText: string;
      imageUrl: string;
      active: boolean;
    }): boolean => {
      const title = draft.title.trim();
      if (title.length < ValidationRules.BANNER_TITLE_MIN) {
        showNotice('error', 'Banner title is required.');
        return false;
      }
      const now = Date.now();
      const id = draft.id?.trim() || `banner-${slugify(title, 'ban')}`;
      setBanners((prev) => {
        const exists = prev.some((b) => b.id === id);
        if (exists) {
          return prev.map((b) =>
            b.id === id
              ? {
                  ...b,
                  title,
                  subtitle: draft.subtitle.trim() || b.subtitle,
                  badgeText: draft.badgeText.trim() || b.badgeText,
                  ctaText: draft.ctaText.trim() || b.ctaText,
                  imageUrl: draft.imageUrl || b.imageUrl,
                  active: draft.active,
                  updatedAtMillis: now,
                }
              : b,
          );
        }
        return [
          ...prev,
          {
            id,
            title,
            subtitle: draft.subtitle.trim(),
            badgeText: draft.badgeText.trim() || 'DORAH FASHIONS',
            ctaText: draft.ctaText.trim() || 'Shop Now',
            imageUrl: draft.imageUrl || 'drawable://img_hero_beads',
            active: draft.active,
            authorId: sessionUser?.uid || 'admin',
            createdAtMillis: now,
            updatedAtMillis: now,
          },
        ];
      });
      showNotice('success', `Banner "${title}" saved.`);
      return true;
    },
    [sessionUser, showNotice],
  );

  const toggleBannerActive = useCallback((bannerId: string) => {
    const now = Date.now();
    setBanners((prev) =>
      prev.map((b) => (b.id === bannerId ? { ...b, active: !b.active, updatedAtMillis: now } : b)),
    );
  }, []);

  const deleteBanner = useCallback(
    (bannerId: string) => {
      setBanners((prev) => prev.filter((b) => b.id !== bannerId));
      showNotice('info', 'Banner deleted.');
    },
    [showNotice],
  );

  const seedReviews = useCallback(() => {
    setReviews(INITIAL_REVIEWS);
    showNotice('success', 'Seeded default client testimonials.');
  }, [showNotice]);

  const saveReview = useCallback(
    (draft: {
      id?: string;
      customerName: string;
      customerLocation: string;
      productName: string;
      rating: number;
      comment: string;
      approved: boolean;
    }): boolean => {
      if (draft.customerName.trim().length < 2 || draft.comment.trim().length < 5) {
        showNotice('error', 'Reviewer name and comment are required.');
        return false;
      }
      const now = Date.now();
      const id = draft.id?.trim() || `rev-${now}`;
      setReviews((prev) => {
        const exists = prev.some((r) => r.id === id);
        if (exists) {
          return prev.map((r) =>
            r.id === id
              ? {
                  ...r,
                  customerName: draft.customerName.trim(),
                  customerLocation: draft.customerLocation.trim() || 'Kampala',
                  productName: draft.productName.trim() || 'Dorah Fashions Collection',
                  rating: Math.max(1, Math.min(5, Math.round(draft.rating))),
                  comment: draft.comment.trim(),
                  approved: draft.approved,
                  updatedAtMillis: now,
                }
              : r,
          );
        }
        return [
          {
            id,
            customerName: draft.customerName.trim(),
            customerLocation: draft.customerLocation.trim() || 'Kampala',
            productName: draft.productName.trim() || 'Dorah Fashions Collection',
            rating: Math.max(1, Math.min(5, Math.round(draft.rating))),
            comment: draft.comment.trim(),
            approved: draft.approved,
            authorId: sessionUser?.uid || 'admin',
            createdAtMillis: now,
            updatedAtMillis: now,
          },
          ...prev,
        ];
      });
      showNotice('success', 'Review saved.');
      return true;
    },
    [sessionUser, showNotice],
  );

  const toggleReviewApproved = useCallback((reviewId: string) => {
    const now = Date.now();
    setReviews((prev) =>
      prev.map((r) => (r.id === reviewId ? { ...r, approved: !r.approved, updatedAtMillis: now } : r)),
    );
  }, []);

  const deleteReview = useCallback(
    (reviewId: string) => {
      setReviews((prev) => prev.filter((r) => r.id !== reviewId));
      showNotice('info', 'Review deleted.');
    },
    [showNotice],
  );

  const grantAdminRole = useCallback(
    (uid: string, email: string): boolean => {
      const cleanUid = uid.trim();
      const cleanEmail = email.trim().toLowerCase();
      if (!cleanUid || !cleanEmail.includes('@')) {
        showNotice('error', 'Valid User UID and email address are required.');
        return false;
      }
      const now = Date.now();
      setAdminRecords((prev) => {
        if (prev.some((r) => r.uid === cleanUid)) return prev;
        return [...prev, { uid: cleanUid, email: cleanEmail, role: 'admin', createdAtMillis: now }];
      });
      setUserProfiles((prev) => {
        if (prev.some((u) => u.uid === cleanUid || u.email.toLowerCase() === cleanEmail)) {
          return prev;
        }
        return [
          ...prev,
          {
            uid: cleanUid,
            displayName: cleanEmail.split('@')[0],
            email: cleanEmail,
            createdAtMillis: now,
            updatedAtMillis: now,
          },
        ];
      });
      showNotice('success', `Granted Admin access to ${cleanEmail}.`);
      return true;
    },
    [showNotice],
  );

  const revokeAdminRole = useCallback(
    (uid: string, email: string): boolean => {
      if (ADMIN_EMAILS.has(email.trim().toLowerCase())) {
        showNotice('error', 'Permanent Super Admin accounts cannot be revoked.');
        return false;
      }
      setAdminRecords((prev) =>
        prev.filter((r) => r.uid !== uid && r.email.toLowerCase() !== email.toLowerCase()),
      );
      showNotice('info', `Revoked Admin role for ${email}.`);
      return true;
    },
    [showNotice],
  );

  const updateUserProfile = useCallback(
    (uid: string, displayName: string, email: string): boolean => {
      const cleanName = displayName.trim();
      const cleanEmail = email.trim().toLowerCase();
      if (!cleanName || !cleanEmail.includes('@')) {
        showNotice('error', 'Name and valid email are required.');
        return false;
      }
      const now = Date.now();
      setUserProfiles((prev) => {
        const exists = prev.some((u) => u.uid === uid);
        if (exists) {
          return prev.map((u) =>
            u.uid === uid
              ? { ...u, displayName: cleanName, email: cleanEmail, updatedAtMillis: now }
              : u,
          );
        }
        return [
          ...prev,
          { uid, displayName: cleanName, email: cleanEmail, createdAtMillis: now, updatedAtMillis: now },
        ];
      });
      showNotice('success', `Updated profile for ${cleanName}.`);
      return true;
    },
    [showNotice],
  );

  const deleteUserProfile = useCallback(
    (uid: string) => {
      const target = userProfiles.find((u) => u.uid === uid);
      if (target && ADMIN_EMAILS.has(target.email.toLowerCase())) {
        showNotice('error', 'Super Admin profile cannot be deleted.');
        return;
      }
      setUserProfiles((prev) => prev.filter((u) => u.uid !== uid));
      setAdminRecords((prev) => prev.filter((r) => r.uid !== uid));
      showNotice('info', 'User profile removed.');
    },
    [userProfiles, showNotice],
  );

  const adminReconcilePayment = useCallback(
    (reference: string) => {
      const now = Date.now();
      let targetOrderId: string | null = null;
      setPayments((prev) =>
        prev.map((p) => {
          if (p.reference !== reference) return p;
          targetOrderId = p.orderId;
          return {
            ...p,
            status: MarzPayPaymentStatus.COMPLETED,
            statusMessage: 'Manually verified & reconciled by Atelier Admin',
            updatedAtMillis: now,
          };
        }),
      );
      setOrders((prev) =>
        prev.map((o) =>
          o.paymentReference === reference || (targetOrderId && o.id === targetOrderId)
            ? {
                ...o,
                paymentStatus: MarzPayPaymentStatus.COMPLETED,
                status: o.status === OrderStatus.PENDING ? OrderStatus.PROCESSING : o.status,
                updatedAtMillis: now,
              }
            : o,
        ),
      );
      setSqlLedger((prev) =>
        prev.map((row) =>
          row.paymentReference === reference || (targetOrderId && row.orderId === targetOrderId)
            ? {
                ...row,
                paymentStatus: MarzPayPaymentStatus.COMPLETED,
                fulfillmentStatus:
                  row.fulfillmentStatus === OrderStatus.PENDING
                    ? OrderStatus.PROCESSING
                    : row.fulfillmentStatus,
                updatedAtMillis: now,
              }
            : row,
        ),
      );
      showNotice('success', `Payment ${reference} marked as COMPLETED & reconciled.`);
    },
    [showNotice],
  );

  const buildBackupJsonString = useCallback(
    () =>
      JSON.stringify(
        {
          store: 'DORAH FASHIONS (dorafashions.online)',
          exportedAt: new Date().toISOString(),
          products,
          categories,
          banners,
          reviews,
          orders,
          payments,
          sqlOrderLedger: sqlLedger,
          users: userProfiles,
          admins: adminRecords,
        },
        null,
        2,
      ),
    [products, categories, banners, reviews, orders, payments, sqlLedger, userProfiles, adminRecords],
  );

  const value: StoreContextValue = {
    sessionUser,
    portalMode,
    isCurrentUserAdmin,
    marzPayBackendConfigured,
    notice,
    showNotice,
    dismissNotice,
    signIn,
    signOut,
    switchPortal,
    products,
    categories,
    banners,
    reviews,
    orders,
    payments,
    sqlLedger,
    userProfiles,
    adminRecords,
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
    activeCategoryNames,
    activeHeroBanner,
    activePromoBanner,
    approvedReviews,
    cart,
    cartItemCount,
    cartSubtotalUgx,
    deliveryLocation,
    setDeliveryLocation,
    shippingFeeUgx,
    cartTotalUgx,
    addToCart,
    updateCartItemQuantity,
    removeCartItem,
    clearCart,
    isPlacingOrder,
    verifyingPaymentRef,
    lastConfirmedOrder,
    setLastConfirmedOrder,
    placeOrder,
    verifyMarzPayPayment,
    cancelCustomerOrder,
    customerOrders,
    submitCustomerReview,
    analytics,
    customerDirectory,
    userDirectory,
    sqlCompletedVolumeUgx,
    seedProducts,
    saveProduct,
    quickUpdateProduct,
    toggleProductPublished,
    deleteProduct,
    updateOrderStatus,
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
    grantAdminRole,
    revokeAdminRole,
    updateUserProfile,
    deleteUserProfile,
    adminReconcilePayment,
    buildBackupJsonString,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
};

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error('useStore must be used inside a StoreProvider');
  }
  return ctx;
}
