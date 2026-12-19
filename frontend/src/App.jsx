import React, { useState, useEffect, Suspense, lazy, useCallback, useRef } from 'react';
import { CheckCircle2, AlertCircle, Loader2, X } from 'lucide-react';
import {
  CATEGORIES,
  FARMER_IMAGE_PRESETS,
  getBuyerUnitPrice,
} from './data/marketplaceData';
import api, { getAuthToken, setAuthToken } from './services/api';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import HomePage from './components/HomePage';
import MarketplacePage from './components/MarketplacePage';
import ProductDetailsPage from './components/ProductDetailsPage';
import ServicesMarketplacePage from './components/ServicesMarketplacePage';
import GroupBuyingPage from './components/GroupBuyingPage';
import PreHarvestPage from './components/PreHarvestPage';
import MarketPricesPage from './components/MarketPricesPage';
import { LoginPage, RegisterPage } from './components/AuthPages';
import { WholesalePage } from './components/SubPages';
import {
  CartDrawer,
  ActionModal,
} from './components/Modals';
import ConfirmDialog from './components/ConfirmDialog';
import EditProductModal from './components/EditProductModal';

const FarmerDashboard = lazy(() => import('./components/FarmerDashboard'));
const BuyerDashboard = lazy(() => import('./components/BuyerDashboard'));
const WholesalerDashboard = lazy(() => import('./components/WholesalerDashboard'));
const ServiceProviderDashboard = lazy(() => import('./components/ServiceProviderDashboard'));
const AdminDashboard = lazy(() => import('./components/AdminDashboard'));

function DashboardLoadingFallback() {
  return (
    <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', background: 'var(--cream-50)' }}>
      <div className="card" style={{ padding: '2rem 2.5rem', textAlign: 'center', display: 'grid', gap: '0.75rem', justifyItems: 'center' }}>
        <Loader2 size={28} color="var(--green-600)" className="spin" />
        <div style={{ fontWeight: 700, color: 'var(--forest-900)' }}>Loading HarvestHub Workspace...</div>
      </div>
    </div>
  );
}

function ToastBanner({ toast, onDismiss }) {
  if (!toast) return null;
  const isError = toast.kind === 'error';
  return (
    <div className={`toast ${isError ? 'toast--error' : ''}`} role="status" aria-live="polite">
      {isError ? <AlertCircle size={18} /> : <CheckCircle2 size={18} color="#8fd9a8" />}
      <span>{toast.text}</span>
      <button type="button" className="toast__close" onClick={onDismiss} aria-label="Dismiss notification">
        <X size={15} />
      </button>
    </div>
  );
}

const INFO_CONTENT = {
  about: {
    title: 'About HarvestHub',
    body: 'HarvestHub ("From Farm to Market, Everything in One Place.") connects farmers, consumers, retailers, wholesalers, and agricultural service providers in one transparent digital marketplace.',
  },
  contact: {
    title: 'Contact HarvestHub',
    body: 'Send a direct message or inquiry regarding marketplace listings, wholesale trade, or agricultural services.',
    allowMessage: true,
  },
  help: {
    title: 'Help and Support',
    body: 'Use the Marketplace to list and purchase produce, Wholesale for bulk quotations and price negotiation, Group Buying to pool bulk demand, Pre-Harvest Booking to reserve upcoming crops, and Agricultural Services to request farm machinery or diagnostics.',
    allowMessage: true,
  },
  terms: {
    title: 'Terms and Privacy',
    body: 'HarvestHub synchronizes user accounts, product listings, orders, quotations, and service bookings with the HarvestHub API server while preserving shopping cart preferences locally in your browser.',
  },
};

function readStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

const PAYMENT_STATUS_DISPLAY = {
  paid: 'Demo Paid',
  pending: 'Cash on Delivery',
  failed: 'Failed',
};

function withId(doc) {
  if (!doc || typeof doc !== 'object') return doc;
  return { ...doc, id: doc.id || doc._id };
}

function normalizeUser(u) {
  if (!u) return null;
  return {
    ...u,
    id: u._id || u.id,
    verificationStatus:
      u.role === 'Farmer' ? u.farmerVerificationStatus : u.providerVerificationStatus,
  };
}

function normalizeFarmerFromUser(u) {
  return {
    id: u._id || u.id,
    name: u.name,
    farmName: u.farmName || `${u.name}'s Farm`,
    location: u.farmLocation || u.location || '',
    verificationStatus: u.farmerVerificationStatus || 'Pending Verification',
    submittedDocument: u.submittedDocument || '',
    mainCrops: Array.isArray(u.mainCrops) ? u.mainCrops : [],
    image: u.image || FARMER_IMAGE_PRESETS[0].value,
    bio: u.bio || (u.farmSize ? `Farm Size: ${u.farmSize}` : ''),
  };
}

function normalizeOrder(o) {
  const createdDate = o.createdAt ? String(o.createdAt).slice(0, 10) : new Date().toISOString().slice(0, 10);
  return {
    ...o,
    rawId: o._id || o.rawId || o.id,
    id: o.orderNumber || o.id || o._id,
    date: o.date || createdDate,
    paymentStatus: PAYMENT_STATUS_DISPLAY[o.paymentStatus] || o.paymentStatus,
    items: (o.items || []).map((item) => ({
      ...item,
      id: item.productId || item.id,
    })),
  };
}

function normalizeHarvest(h) {
  const harvestId = h._id || h.id;
  return {
    ...h,
    id: harvestId,
    reservations: (h.reservations || []).map((r) => ({
      ...r,
      rawId: r._id,
      id: r.reservationCode || r._id || r.id,
      harvestId,
      crop: h.crop,
    })),
  };
}

function normalizeWholesale(w) {
  return {
    ...w,
    id: w._id || w.id,
  };
}

function extractBulkOrders(wholesaleList) {
  return wholesaleList
    .filter((w) => w.status === 'Accepted' && w.bulkOrder && w.bulkOrder.status !== 'None')
    .map((w) => ({
      rawRequestId: w._id || w.id,
      id: w.bulkOrder.orderCode || w._id || w.id,
      productName: w.productName,
      quantity: w.quantity,
      unit: w.unit,
      unitPrice: w.bulkOrder.unitPrice,
      totalAmount: w.bulkOrder.totalAmount,
      deliveryLocation: w.deliveryLocation || 'Wholesale Warehouse',
      status: w.bulkOrder.status,
      date: w.bulkOrder.createdAt ? String(w.bulkOrder.createdAt).slice(0, 10) : '',
    }));
}

function normalizeBooking(b) {
  return {
    ...b,
    rawId: b._id || b.rawId || b.id,
    id: b.bookingCode || b.id || b._id,
  };
}

export default function App() {
  const [activePage, setActivePage] = useState('home');
  const [buyerDashInitialTab, setBuyerDashInitialTab] = useState('overview');
  const [registerRolePreset, setRegisterRolePreset] = useState('Consumer/Buyer');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  const [products, setProducts] = useState([]);
  const [farmers, setFarmers] = useState([]);
  const [wholesaleRequests, setWholesaleRequests] = useState([]);
  const [groupBuys, setGroupBuys] = useState([]);
  const [upcomingHarvests, setUpcomingHarvests] = useState([]);
  const [preBookings, setPreBookings] = useState([]);
  const [orders, setOrders] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [serviceProviders, setServiceProviders] = useState([]);
  const [serviceRequests, setServiceRequests] = useState([]);
  const [serviceBookings, setServiceBookings] = useState([]);
  const [serviceReviews, setServiceReviews] = useState([]);
  const [customCategories, setCustomCategories] = useState([]);
  const [marketPrices, setMarketPrices] = useState([]);
  const [users, setUsers] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const currentUserRef = useRef(null);
  currentUserRef.current = currentUser;
  const currentUserRoleRef = useRef(null);
  currentUserRoleRef.current = currentUser?.role || null;
  const notifiedCancelIdsRef = useRef(new Set());

  // Cart & UI preferences persist locally across refreshes
  const [cart, setCart] = useState(() => readStorage('hh_cart', []));
  const [wishlist, setWishlist] = useState(() => readStorage('hh_wishlist', []));
  const [joinedGroups, setJoinedGroups] = useState(() => readStorage('hh_joined_groups', []));
  const [recurringPurchases, setRecurringPurchases] = useState(() => readStorage('hh_recurring', []));

  const [providerProfile, setProviderProfile] = useState(null);
  const [farmerSettings, setFarmerSettings] = useState({
    lowStockThreshold: 25,
    notifyOrders: true,
    allowPreBookings: true,
  });
  const [buyerProfile, setBuyerProfile] = useState(null);
  const [buyerSettings, setBuyerSettings] = useState({
    orderUpdates: true,
    groupAlerts: true,
  });
  const [wholesalerProfile, setWholesalerProfile] = useState(null);
  const [adminSettings, setAdminSettings] = useState({
    requireFarmerDocs: true,
    moderateNewListings: false,
  });

  const [isBootstrapping, setIsBootstrapping] = useState(true);
  const [apiConnectionError, setApiConnectionError] = useState('');
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [selectedProductId, setSelectedProductId] = useState(null);
  const [selectedGroupId, setSelectedGroupId] = useState(null);
  const [selectedHarvestId, setSelectedHarvestId] = useState(null);
  const [actionModal, setActionModal] = useState(null);
  const [confirmDialog, setConfirmDialog] = useState(null);
  const [editingProduct, setEditingProduct] = useState(null);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((msg, kind = 'success') => {
    setToast({ text: msg, kind });
    setTimeout(() => setToast(null), 4000);
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [activePage, selectedProductId]);

  useEffect(() => {
    localStorage.setItem('hh_cart', JSON.stringify(cart));
  }, [cart]);
  useEffect(() => {
    localStorage.setItem('hh_wishlist', JSON.stringify(wishlist));
  }, [wishlist]);
  useEffect(() => {
    localStorage.setItem('hh_joined_groups', JSON.stringify(joinedGroups));
  }, [joinedGroups]);
  useEffect(() => {
    localStorage.setItem('hh_recurring', JSON.stringify(recurringPurchases));
  }, [recurringPurchases]);

  const applyHarvests = useCallback((rawHarvests) => {
    const normalized = rawHarvests.map(normalizeHarvest);
    setUpcomingHarvests(normalized);
    setPreBookings(normalized.flatMap((h) => h.reservations || []));
  }, []);

  const loadPublicData = useCallback(async () => {
    const results = await Promise.allSettled([
      api.products.list({ includeInactive: 'true' }),
      api.groupPurchases.list(),
      api.harvests.list(),
      api.services.list(),
      api.marketPrices.list(),
      api.categories.list(),
    ]);
    const [prodRes, groupRes, harvestRes, srvRes, priceRes, catRes] = results;

    if (results.every((r) => r.status === 'rejected')) {
      setApiConnectionError(
        prodRes.reason?.message || 'Unable to connect to HarvestHub backend or database.'
      );
    } else {
      setApiConnectionError('');
    }

    if (prodRes.status === 'fulfilled') {
      const list = (prodRes.value.products || []).map(withId);
      setProducts(list);

      // Keep storefront farmer directory synchronized with listed product producers
      setFarmers((prev) => {
        if (currentUserRoleRef.current === 'Admin' && prev.length > 0) return prev;
        const map = new Map();
        list.forEach((p) => {
          const fid = p.farmerId || p.farmerName;
          if (!map.has(fid)) {
            map.set(fid, {
              id: fid,
              name: p.farmerName,
              farmName: p.farmerName,
              location: p.location,
              verificationStatus: p.farmerVerification || 'Pending Verification',
              mainCrops: [p.name],
              image: FARMER_IMAGE_PRESETS[0].value,
              bio: '',
            });
          } else {
            const entry = map.get(fid);
            if (!entry.mainCrops.includes(p.name)) {
              entry.mainCrops.push(p.name);
            }
          }
        });
        return Array.from(map.values());
      });
    }

    if (groupRes.status === 'fulfilled') {
      setGroupBuys(
        (groupRes.value.groupPurchases || []).map((g) => ({
          ...withId(g),
          participants: (g.participants || []).map(withId),
        }))
      );
    }

    if (harvestRes.status === 'fulfilled') {
      applyHarvests(harvestRes.value.harvests || []);
    }

    if (srvRes.status === 'fulfilled') {
      setServiceProviders((srvRes.value.services || []).map(withId));
    }

    if (priceRes.status === 'fulfilled') {
      setMarketPrices((priceRes.value.marketPrices || []).map(withId));
    }

    if (catRes.status === 'fulfilled') {
      const defaultNames = new Set(CATEGORIES.map((c) => c.name.toLowerCase()));
      const extra = (catRes.value.categories || [])
        .map((c) => c.name)
        .filter((name) => !defaultNames.has(name.toLowerCase()));
      setCustomCategories(extra);
    }
  }, [applyHarvests]);

  const loadAuthenticatedData = useCallback(async (user) => {
    if (!user) return;

    const tasks = [api.orders.list(), api.bookings.list()];
    const canSeeWholesale = [
      'Farmer',
      'Retailer/Wholesaler',
      'Consumer/Buyer',
      'Admin',
    ].includes(user.role);

    if (canSeeWholesale) {
      tasks.push(api.wholesale.list());
    }
    if (user.role === 'Admin') {
      tasks.push(api.admin.listUsers(), api.admin.listReviews());
    }

    const results = await Promise.allSettled(tasks);
    let idx = 0;

    const orderRes = results[idx++];
    if (orderRes?.status === 'fulfilled') {
      const normalizedOrders = (orderRes.value.orders || []).map(normalizeOrder);
      setOrders(normalizedOrders);
      if (user.role === 'Farmer') {
        const pendingCancel = normalizedOrders.find(
          (o) =>
            o.cancellationStatus === 'Pending Farmer Verification' &&
            !notifiedCancelIdsRef.current.has(o.id)
        );
        normalizedOrders
          .filter((o) => o.cancellationStatus === 'Pending Farmer Verification')
          .forEach((o) => notifiedCancelIdsRef.current.add(o.id));
        if (pendingCancel) {
          showToast(
            `Order ${pendingCancel.id} was cancelled by ${pendingCancel.buyerName} (${pendingCancel.productsSummary}). Approve to add quantity back to product stock.`,
            'error'
          );
        }
      }
    }

    const bookingRes = results[idx++];
    if (bookingRes?.status === 'fulfilled') {
      setServiceBookings((bookingRes.value.bookings || []).map(normalizeBooking));
    }

    if (canSeeWholesale) {
      const wsRes = results[idx++];
      if (wsRes?.status === 'fulfilled') {
        const wsList = (wsRes.value.wholesaleRequests || []).map(normalizeWholesale);
        setWholesaleRequests(wsList);
      }
    }

    if (user.role === 'Admin') {
      const usersRes = results[idx++];
      if (usersRes?.status === 'fulfilled') {
        const allUsers = (usersRes.value.users || []).map(normalizeUser);
        setUsers(allUsers);
        setFarmers(
          allUsers
            .filter((u) => u.role === 'Farmer')
            .map(normalizeFarmerFromUser)
        );
      }

      const reviewsRes = results[idx++];
      if (reviewsRes?.status === 'fulfilled') {
        const allRevs = (reviewsRes.value.reviews || []).map(withId);
        setReviews(allRevs.filter((r) => r.targetType === 'product'));
        setServiceReviews(allRevs.filter((r) => r.targetType === 'service'));
      }
    } else if (user.role === 'Farmer') {
      setFarmers([normalizeFarmerFromUser(user)]);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function bootstrap() {
      setIsBootstrapping(true);
      await loadPublicData();

      if (getAuthToken()) {
        try {
          const meRes = await api.auth.me();
          if (!cancelled && meRes?.user) {
            const safeUser = normalizeUser(meRes.user);
            setCurrentUser(safeUser);
            await loadAuthenticatedData(safeUser);
          }
        } catch {
          setAuthToken('');
          if (!cancelled) setCurrentUser(null);
        }
      }

      if (!cancelled) setIsBootstrapping(false);
    }

    bootstrap();

    const syncAllData = () => {
      loadPublicData();
      if (currentUserRef.current) {
        loadAuthenticatedData(currentUserRef.current);
      }
    };

    // Sync catalog and role orders when returning to tab or periodically so inventory deductions reflect immediately
    const handleSyncOnFocus = () => {
      if (document.visibilityState === 'visible') {
        syncAllData();
      }
    };
    window.addEventListener('focus', syncAllData);
    document.addEventListener('visibilitychange', handleSyncOnFocus);
    const intervalId = setInterval(() => {
      if (document.visibilityState === 'visible') {
        syncAllData();
      }
    }, 8000);

    return () => {
      cancelled = true;
      window.removeEventListener('focus', syncAllData);
      document.removeEventListener('visibilitychange', handleSyncOnFocus);
      clearInterval(intervalId);
    };
  }, [loadPublicData, loadAuthenticatedData]);

  const bulkOrders = extractBulkOrders(wholesaleRequests);

  const handleNavigate = (pageId) => {
    if (currentUserRef.current?.role === 'Retailer/Wholesaler' && pageId === 'services') {
      return;
    }
    if (
      currentUserRef.current?.role === 'Farmer' &&
      ['wholesale', 'group-buying', 'pre-harvest'].includes(pageId)
    ) {
      return;
    }
    if (
      currentUserRef.current?.role === 'Consumer/Buyer' &&
      ['wholesale', 'pre-harvest', 'services'].includes(pageId)
    ) {
      return;
    }
    if (pageId === 'buyer-orders') {
      setBuyerDashInitialTab('orders');
      setActivePage('buyer-dashboard');
      loadPublicData();
      if (currentUserRef.current) {
        loadAuthenticatedData(currentUserRef.current);
      }
      return;
    }
    if (pageId === 'buyer-dashboard') setBuyerDashInitialTab('overview');
    if (pageId === 'group-buying') setSelectedGroupId(null);
    if (pageId === 'pre-harvest') setSelectedHarvestId(null);
    setActivePage(pageId);
    loadPublicData();
    if (currentUserRef.current) {
      loadAuthenticatedData(currentUserRef.current);
    }
  };

  const handleOpenGroupDetails = (groupId) => {
    setSelectedGroupId(groupId);
    setActivePage('group-buying');
  };

  const handleOpenHarvestBooking = (harvestId) => {
    setSelectedHarvestId(harvestId);
    setActivePage('pre-harvest');
  };

  const handleJoinGroupPool = async (groupId, { buyerName, contact, quantity, location }) => {
    if (!currentUser) {
      showToast('Please log in to join a group buying pool.', 'error');
      setActivePage('login');
      return;
    }
    try {
      const res = await api.groupPurchases.join(groupId, {
        buyerName: buyerName || currentUser.name,
        contact,
        quantity,
        location,
      });
      const updated = {
        ...withId(res.groupPurchase),
        participants: (res.groupPurchase.participants || []).map(withId),
      };
      setGroupBuys((prev) => prev.map((gb) => (gb.id === groupId ? updated : gb)));
      setJoinedGroups((prev) => (prev.includes(groupId) ? prev : [...prev, groupId]));
      showToast(`Joined group pool with ${quantity} units.`);
    } catch (err) {
      showToast(err.message || 'Unable to join group pool.', 'error');
    }
  };

  const handleReserveHarvest = async (harvest, { quantity, buyerName, contact, location }) => {
    if (!currentUser) {
      showToast('Please log in to reserve upcoming harvests.', 'error');
      setActivePage('login');
      return null;
    }
    try {
      const res = await api.harvests.reserve(harvest.id, {
        quantity,
        buyerName: buyerName || currentUser.name,
        contact,
        location,
      });
      const updatedHarvest = normalizeHarvest(res.harvest);
      setUpcomingHarvests((prev) =>
        prev.map((h) => (h.id === updatedHarvest.id ? updatedHarvest : h))
      );
      const createdRes = {
        ...res.reservation,
        rawId: res.reservation._id,
        id: res.reservation.reservationCode || res.reservation._id,
        harvestId: updatedHarvest.id,
        crop: updatedHarvest.crop,
      };
      setPreBookings((prev) => [createdRes, ...prev]);
      showToast(`Reserved ${quantity} ${harvest.unit} of ${harvest.crop}.`);
      return createdRes;
    } catch (err) {
      showToast(err.message || 'Unable to reserve harvest.', 'error');
      return null;
    }
  };

  const handleOpenAuthPage = (mode) => {
    if (mode === 'farmer') {
      setRegisterRolePreset('Farmer');
      setActivePage('register');
    } else if (mode === 'register') {
      setRegisterRolePreset('Consumer/Buyer');
      setActivePage('register');
    } else {
      setActivePage('login');
    }
  };

  const handleSelectCategory = (categoryName) => {
    setSelectedCategory(categoryName);
    setActivePage('marketplace');
  };

  const handleSearchSubmit = () => {
    setActivePage('marketplace');
  };

  const handleViewProduct = async (product) => {
    setSelectedProductId(product.id);
    setActivePage('product-details');
    try {
      const res = await api.products.getById(product.id);
      if (Array.isArray(res.reviews)) {
        setReviews((prev) => {
          const others = prev.filter((r) => r.productId !== product.id);
          return [...res.reviews.map(withId), ...others];
        });
      }
    } catch {
      // Keep cached product view if details refresh fails
    }
  };

  const handleAddToCart = (product, qty = 1) => {
    const unitPrice = getBuyerUnitPrice(
      product,
      currentUserRef.current?.role === 'Retailer/Wholesaler'
    );
    setCart((prev) => {
      const existing = prev.find((item) => item.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.id === product.id ? { ...item, price: unitPrice, qty: item.qty + qty } : item
        );
      }
      return [...prev, { ...product, price: unitPrice, qty }];
    });
    showToast(`Added ${qty} × ${product.name} to cart.`);
  };

  const handleBuyNow = (product, qty = 1) => {
    handleAddToCart(product, qty);
    setBuyerDashInitialTab('checkout');
    setActivePage('buyer-dashboard');
  };

  const handleProceedToCheckout = () => {
    setIsCartOpen(false);
    setBuyerDashInitialTab('checkout');
    setActivePage('buyer-dashboard');
  };

  const handleToggleWishlist = (product) => {
    setWishlist((prev) => {
      const exists = prev.some((w) => w.id === product.id);
      if (exists) {
        showToast(`Removed ${product.name} from wishlist.`);
        return prev.filter((w) => w.id !== product.id);
      }
      showToast(`Saved ${product.name} to wishlist.`);
      return [product, ...prev];
    });
  };

  const handleUpdateQty = (id, nextQty) => {
    if (nextQty <= 0) {
      setCart((prev) => prev.filter((item) => item.id !== id));
      return;
    }
    setCart((prev) =>
      prev.map((item) => (item.id === id ? { ...item, qty: nextQty } : item))
    );
  };

  const handleRemoveCart = (id) => {
    setCart((prev) => prev.filter((item) => item.id !== id));
  };

  const handlePlaceOrder = async ({
    buyerName,
    buyerContact,
    deliveryAddress,
    deliveryCharge,
    paymentMethod,
  }) => {
    if (cart.length === 0) return null;
    if (!currentUser) {
      const msg = 'Please log in before placing an order.';
      showToast(msg, 'error');
      return { error: msg };
    }

    try {
      const res = await api.orders.create({
        buyerName,
        buyerContact,
        deliveryAddress,
        deliveryCharge,
        paymentMethod,
        items: cart.map((c) => ({
          productId: c.id,
          qty: c.qty,
        })),
      });

      const createdOrder = normalizeOrder(res.order);
      setOrders((prev) => [createdOrder, ...prev]);
      setCart([]);

      // Refresh product quantities from server
      try {
        const prodRes = await api.products.list({ includeInactive: 'true' });
        setProducts((prodRes.products || []).map(withId));
      } catch {
        // Fallback local stock deduction if refresh fails
        setProducts((prev) =>
          prev.map((p) => {
            const cartItem = cart.find((c) => c.id === p.id);
            if (!cartItem) return p;
            return { ...p, availableQty: Math.max(0, Number(p.availableQty) - cartItem.qty) };
          })
        );
      }

      showToast(`Order ${createdOrder.id} confirmed (${createdOrder.transactionRef}).`);
      return createdOrder;
    } catch (err) {
      showToast(err.message || 'Unable to place order.', 'error');
      return { error: err.message || 'Unable to place order.' };
    }
  };

  const handleLogin = async ({ identifier, email, password, rememberMe, expectedRole }) => {
    const rawId = (identifier || email || '').trim();
    try {
      const res = await api.auth.login({
        identifier: rawId,
        password,
        expectedRole: expectedRole || null,
      });

      if (rememberMe) {
        localStorage.setItem('hh_remember_email', rawId);
      } else {
        localStorage.removeItem('hh_remember_email');
      }

      setAuthToken(res.token);
      const signedInUser = normalizeUser(res.user);
      setCurrentUser(signedInUser);
      if (signedInUser.role === 'Farmer') setIsCartOpen(false);
      await Promise.all([loadPublicData(), loadAuthenticatedData(signedInUser)]);
      showToast(`Welcome back, ${signedInUser.name}.`);
      return { ok: true, user: signedInUser };
    } catch (err) {
      return {
        ok: false,
        error: err.message || 'Invalid credentials. Please try again.',
      };
    }
  };

  const handleRegister = async (form) => {
    try {
      const res = await api.auth.register({
        fullName: form.fullName,
        email: form.email,
        mobile: form.mobile,
        location: form.location,
        password: form.password,
        accountType: form.accountType,
        farmName: form.farmName,
        farmLocation: form.farmLocation,
        mainCrops: form.mainCrops,
        farmSize: form.farmSize,
        verificationDocName: form.verificationDocName,
        businessName: form.businessName,
        serviceCategories: form.serviceCategories,
        serviceLocation: form.serviceLocation,
        serviceDescription: form.serviceDescription,
        equipmentOffered: form.equipmentOffered,
      });

      setAuthToken(res.token);
      const createdUser = normalizeUser(res.user);
      setCurrentUser(createdUser);
      await Promise.all([loadPublicData(), loadAuthenticatedData(createdUser)]);
      showToast(`Account created for ${createdUser.name}.`);
      return { ok: true, user: createdUser };
    } catch (err) {
      return {
        ok: false,
        error: err.message || 'Registration failed. Please review your details.',
      };
    }
  };

  const handleLogout = () => {
    setAuthToken('');
    setCurrentUser(null);
    notifiedCancelIdsRef.current.clear();
    setOrders([]);
    setWholesaleRequests([]);
    setUsers([]);
    setServiceBookings([]);
    loadPublicData();
    if (
      activePage === 'farmer-dashboard' ||
      activePage === 'buyer-dashboard' ||
      activePage === 'wholesaler-dashboard' ||
      activePage === 'service-provider-dashboard' ||
      activePage === 'admin-dashboard'
    ) {
      setActivePage('home');
    }
    showToast('Signed out.');
  };

  const handleSubmitWholesalerQuotation = async (rfqData) => {
    if (!currentUser) {
      showToast('Please log in to submit a wholesale quotation.', 'error');
      return;
    }
    try {
      const res = await api.wholesale.create({
        mode: 'rfq',
        ...rfqData,
      });
      const created = normalizeWholesale(res.wholesaleRequest);
      setWholesaleRequests((prev) => [created, ...prev]);
      showToast(`Quotation request submitted for ${created.productName}.`);
    } catch (err) {
      showToast(err.message || 'Failed to submit quotation.', 'error');
    }
  };

  const handleUpdateNegotiation = async (reqId, payload) => {
    try {
      const res = await api.wholesale.negotiate(reqId, payload);
      const updated = normalizeWholesale(res.wholesaleRequest);
      setWholesaleRequests((prev) => prev.map((r) => (r.id === reqId ? updated : r)));

      if (payload.action === 'accept') {
        showToast(`Offer accepted! Bulk order ${updated.bulkOrder?.orderCode || ''} created.`);
      } else if (payload.action === 'reject') {
        showToast(`Offer rejected for ${updated.productName}.`);
      } else {
        showToast(`Counteroffer submitted for ${updated.productName}.`);
      }
    } catch (err) {
      showToast(err.message || 'Failed to update negotiation.', 'error');
    }
  };

  const handleUpdateBulkOrderStatus = async (bulkOrderId, status) => {
    const matching = wholesaleRequests.find(
      (w) => w.bulkOrder?.orderCode === bulkOrderId || w.id === bulkOrderId
    );
    if (!matching) return;
    try {
      const res = await api.wholesale.updateBulkStatus(matching.id, status);
      const updated = normalizeWholesale(res.wholesaleRequest);
      setWholesaleRequests((prev) => prev.map((w) => (w.id === updated.id ? updated : w)));
      showToast(`Bulk order ${bulkOrderId} marked ${status}.`);
    } catch (err) {
      showToast(err.message || 'Failed to update bulk order status.', 'error');
    }
  };

  const handleAddRecurringPurchase = (data) => {
    setRecurringPurchases((prev) => [{ id: `rec-${Date.now()}`, ...data }, ...prev]);
    showToast(`Recurring schedule added for ${data.productName}.`);
  };

  const handleToggleRecurringStatus = (id) => {
    setRecurringPurchases((prev) =>
      prev.map((r) =>
        r.id === id ? { ...r, status: r.status === 'Active' ? 'Inactive' : 'Active' } : r
      )
    );
  };

  const handleAddService = async (srvData) => {
    if (!currentUser) {
      showToast('Please log in as a Service Provider to publish a service.', 'error');
      return;
    }
    try {
      const res = await api.services.create(srvData);
      const created = withId(res.service);
      setServiceProviders((prev) => [created, ...prev]);
      showToast(`Published service "${created.serviceName || created.serviceCategory}".`);
    } catch (err) {
      showToast(err.message || 'Unable to publish service.', 'error');
    }
  };

  const handleToggleServiceAvailability = async (id) => {
    try {
      const res = await api.services.toggleAvailability(id);
      const updated = withId(res.service);
      setServiceProviders((prev) => prev.map((s) => (s.id === id ? updated : s)));
    } catch (err) {
      showToast(err.message || 'Unable to update service availability.', 'error');
    }
  };

  const handleDeleteService = async (id) => {
    try {
      await api.services.remove(id);
      setServiceProviders((prev) => prev.filter((s) => s.id !== id));
      showToast('Service removed.');
    } catch (err) {
      showToast(err.message || 'Unable to delete service.', 'error');
    }
  };

  const handleBookService = async (bookingData) => {
    if (!currentUser) {
      showToast('Please log in to book agricultural services.', 'error');
      setActivePage('login');
      return null;
    }
    if (!bookingData.serviceId) {
      showToast('Please select a listed service provider before booking.', 'error');
      return null;
    }
    try {
      const res = await api.bookings.create({
        serviceId: bookingData.serviceId,
        farmerName: bookingData.farmerName || currentUser.name,
        contact: bookingData.contact,
        location: bookingData.location,
        date: bookingData.date,
        notes: bookingData.requirements || bookingData.notes || '',
        estimatedPrice: bookingData.estimatedPrice,
      });
      const created = normalizeBooking(res.booking);
      setServiceBookings((prev) => [created, ...prev]);
      showToast(`Booking ${created.id} submitted for ${created.serviceName}.`);
      return created;
    } catch (err) {
      showToast(err.message || 'Unable to create booking.', 'error');
      return null;
    }
  };

  const handleUpdateServiceBookingStatus = async (id, status) => {
    const target = serviceBookings.find((b) => b.id === id || b.rawId === id);
    const backendId = target?.rawId || id;
    try {
      const res = await api.bookings.updateStatus(backendId, status);
      const updated = normalizeBooking(res.booking);
      setServiceBookings((prev) =>
        prev.map((b) => (b.id === id || b.rawId === backendId ? updated : b))
      );
      showToast(`Booking ${id} marked ${status}.`);
    } catch (err) {
      showToast(err.message || 'Unable to update booking status.', 'error');
    }
  };

  const handleConvertRequestToBooking = (req) => {
    const converted = {
      id: `SBK-${String(Date.now()).slice(-6)}`,
      serviceName: req.serviceName,
      providerName: providerProfile?.businessName || currentUser?.name || 'Assigned Provider',
      farmerName: req.requesterName,
      contact: req.contact,
      location: req.location,
      date: req.date,
      estimatedPrice: 0,
      priceLabel: 'Confirmed on request',
      status: 'Confirmed',
    };
    setServiceBookings((prev) => [converted, ...prev]);
    setServiceRequests((prev) => prev.filter((r) => r.id !== req.id));
    showToast(`Accepted request from ${req.requesterName}.`);
  };

  const handleAddServiceReview = async (revData) => {
    if (!currentUser) {
      showToast('Please log in to submit a review.', 'error');
      return;
    }
    const targetService =
      serviceProviders.find((s) => s.id === revData.serviceId) ||
      serviceProviders.find((s) => s.serviceName === revData.serviceName);
    if (!targetService) return;

    try {
      const res = await api.services.addReview(targetService.id, {
        rating: revData.rating,
        comment: revData.comment,
      });
      setServiceReviews((prev) => [withId(res.review), ...prev]);
      if (res.service) {
        const updatedSrv = withId(res.service);
        setServiceProviders((prev) =>
          prev.map((s) => (s.id === updatedSrv.id ? updatedSrv : s))
        );
      }
      showToast('Service review submitted.');
    } catch (err) {
      showToast(err.message || 'Failed to submit review.', 'error');
    }
  };

  // Admin Management Handlers
  const handleToggleUserStatus = async (userId) => {
    try {
      const res = await api.admin.toggleUserStatus(userId);
      const updated = normalizeUser(res.user);
      setUsers((prev) => prev.map((u) => (u.id === userId ? updated : u)));
      showToast('User account status updated.');
    } catch (err) {
      showToast(err.message || 'Failed to update user status.', 'error');
    }
  };

  const handleVerifyFarmer = async (farmerId, status) => {
    const normalizedStatus = status === 'Verified Producer' ? 'Verified' : status;
    try {
      const res = await api.admin.verifyFarmer(farmerId, normalizedStatus);
      const updated = normalizeFarmerFromUser(res.farmer);
      setFarmers((prev) => prev.map((f) => (f.id === farmerId ? updated : f)));
      showToast(`Farmer verification set to ${normalizedStatus}.`);
    } catch (err) {
      showToast(err.message || 'Failed to verify farmer.', 'error');
    }
  };

  const handleVerifyProvider = async (serviceOrProviderId, status) => {
    const normalizedStatus = status === 'Verified Provider' ? 'Verified' : status;
    const matchedService = serviceProviders.find((sp) => sp.id === serviceOrProviderId);
    const providerUserId = matchedService?.providerId || serviceOrProviderId;
    try {
      await api.admin.verifyProvider(providerUserId, normalizedStatus);
      setServiceProviders((prev) =>
        prev.map((p) =>
          p.providerId === providerUserId || p.id === serviceOrProviderId
            ? { ...p, verificationStatus: normalizedStatus }
            : p
        )
      );
      showToast(`Service provider verification set to ${normalizedStatus}.`);
    } catch (err) {
      showToast(err.message || 'Failed to verify provider.', 'error');
    }
  };

  const handleModerateProduct = async (productId, moderationStatus) => {
    try {
      const res = await api.admin.moderateProduct(productId, moderationStatus);
      const updated = withId(res.product);
      setProducts((prev) => prev.map((p) => (p.id === productId ? updated : p)));
      showToast(`Product marked ${moderationStatus}.`);
    } catch (err) {
      showToast(err.message || 'Failed to moderate product.', 'error');
    }
  };

  const handleAddCategory = async (name) => {
    try {
      await api.categories.create({ name });
      setCustomCategories((prev) => (prev.includes(name) ? prev : [...prev, name]));
      showToast(`Category "${name}" added.`);
    } catch (err) {
      showToast(err.message || 'Failed to add category.', 'error');
    }
  };

  const handleRemoveGroupBuy = async (id) => {
    try {
      await api.groupPurchases.remove(id);
      setGroupBuys((prev) => prev.filter((g) => g.id !== id));
      showToast('Group buying pool removed.');
    } catch (err) {
      showToast(err.message || 'Failed to remove group buying pool.', 'error');
    }
  };

  const handleRemoveReviewAdmin = async (kind, id) => {
    try {
      await api.admin.removeReview(id);
      if (kind === 'service') {
        setServiceReviews((prev) => prev.filter((r) => r.id !== id));
      } else {
        setReviews((prev) => prev.filter((r) => r.id !== id));
      }
      showToast('Review removed.');
    } catch (err) {
      showToast(err.message || 'Failed to remove review.', 'error');
    }
  };

  const handleAddProductFromDashboard = async (prodData) => {
    if (!currentUser) {
      const msg = 'Please log in as a Farmer to publish a product.';
      showToast(msg, 'error');
      return { ok: false, error: msg };
    }
    try {
      const res = await api.products.create(prodData);
      const created = withId(res.product);
      setProducts((prev) => [created, ...prev]);
      showToast(`Published "${created.name}".`);
      return { ok: true, product: created };
    } catch (err) {
      const msg = err.message || 'Failed to publish product.';
      showToast(msg, 'error');
      return { ok: false, error: msg };
    }
  };

  const handleUpdateProduct = async (id, payload) => {
    try {
      const res = await api.products.update(id, payload);
      const updated = withId(res.product);
      setProducts((prev) => prev.map((p) => (p.id === id ? updated : p)));
      showToast(`Updated "${updated.name}" (${updated.availableQty} ${updated.unit} in stock).`);
      return { ok: true, product: updated };
    } catch (err) {
      const msg = err.message || 'Failed to update product.';
      showToast(msg, 'error');
      return { ok: false, error: msg };
    }
  };

  const handleToggleProductStatus = async (id) => {
    try {
      const res = await api.products.toggleStatus(id);
      const updated = withId(res.product);
      setProducts((prev) => prev.map((p) => (p.id === id ? updated : p)));
    } catch (err) {
      showToast(err.message || 'Failed to update product status.', 'error');
    }
  };

  const handleDeleteProduct = async (id) => {
    try {
      await api.products.remove(id);
      setProducts((prev) => prev.filter((p) => p.id !== id));
      if (selectedProductId === id) {
        setSelectedProductId(null);
        if (activePage === 'product-details') {
          setActivePage('marketplace');
        }
      }
      showToast('Product removed.');
    } catch (err) {
      showToast(err.message || 'Failed to remove product.', 'error');
    }
  };

  const requestDeleteProduct = (product) => {
    if (!product?.id) return;
    setConfirmDialog({
      title: 'Remove Product Listing',
      message: `Remove "${product.name}" from your inventory and marketplace?`,
      confirmLabel: 'Remove Product',
      destructive: true,
      onConfirm: () => handleDeleteProduct(product.id),
    });
  };

  const handleAddHarvestFromDashboard = async (harvestData) => {
    if (!currentUser) {
      showToast('Please log in as a Farmer to add an upcoming harvest.', 'error');
      return;
    }
    try {
      const res = await api.harvests.create(harvestData);
      const created = normalizeHarvest(res.harvest);
      setUpcomingHarvests((prev) => [created, ...prev]);
      showToast(`Added upcoming harvest for ${created.crop}.`);
    } catch (err) {
      showToast(err.message || 'Failed to add harvest.', 'error');
    }
  };

  const handleToggleHarvestAvailability = async (id) => {
    try {
      const res = await api.harvests.toggleAvailability(id);
      const updated = normalizeHarvest(res.harvest);
      setUpcomingHarvests((prev) => prev.map((h) => (h.id === id ? updated : h)));
    } catch (err) {
      showToast(err.message || 'Failed to update harvest availability.', 'error');
    }
  };

  const handleUpdateReservationStatus = async (resId, status) => {
    const target = preBookings.find((r) => r.id === resId || r.rawId === resId);
    if (!target) return;
    try {
      const res = await api.harvests.updateReservationStatus(
        target.harvestId,
        target.rawId || resId,
        status
      );
      const updatedHarvest = normalizeHarvest(res.harvest);
      setUpcomingHarvests((prev) =>
        prev.map((h) => (h.id === updatedHarvest.id ? updatedHarvest : h))
      );
      setPreBookings((prev) =>
        prev.map((r) => (r.id === resId || r.rawId === target.rawId ? { ...r, status } : r))
      );
      showToast(`Reservation marked ${status}.`);
    } catch (err) {
      showToast(err.message || 'Failed to update reservation.', 'error');
    }
  };

  const handleUpdateOrderStatus = async (id, deliveryStatus, paymentStatus) => {
    const target = orders.find((o) => o.id === id || o.rawId === id);
    const backendId = target?.rawId || id;
    const statusMap = {
      Accepted: 'Farmer Processing',
      Rejected: 'Cancelled',
    };
    const mappedDelivery = statusMap[deliveryStatus] || deliveryStatus;
    const mappedPayment =
      paymentStatus === 'Demo Paid' || paymentStatus === 'Paid' || paymentStatus === 'paid'
        ? 'paid'
        : paymentStatus === 'Cash on Delivery' || paymentStatus === 'pending'
          ? 'pending'
          : paymentStatus === 'Failed' || paymentStatus === 'Refunded' || paymentStatus === 'failed'
            ? 'failed'
            : undefined;

    try {
      const res = await api.orders.updateStatus(backendId, {
        deliveryStatus: mappedDelivery,
        ...(mappedPayment ? { paymentStatus: mappedPayment } : {}),
      });
      const updated = normalizeOrder(res.order);
      setOrders((prev) =>
        prev.map((o) => (o.id === id || o.rawId === backendId ? updated : o))
      );
      if (mappedDelivery === 'Cancelled' || mappedPayment === 'failed') {
        await loadPublicData();
      }
      showToast(`Order ${id} marked ${mappedDelivery}.`);
    } catch (err) {
      showToast(err.message || 'Failed to update order status.', 'error');
    }
  };

  const handleRequestOrderCancel = async (id, reason = '') => {
    const target = orders.find((o) => o.id === id || o.rawId === id);
    const backendId = target?.rawId || id;
    try {
      const res = await api.orders.requestCancel(backendId, { reason });
      const updated = normalizeOrder(res.order);
      setOrders((prev) =>
        prev.map((o) => (o.id === id || o.rawId === backendId ? updated : o))
      );
      showToast(
        `Cancellation requested for ${id}. Product stock will return once verified by the Farmer.`
      );
    } catch (err) {
      showToast(err.message || 'Unable to request order cancellation.', 'error');
    }
  };

  const handleVerifyOrderCancellation = async (id, decision) => {
    const target = orders.find((o) => o.id === id || o.rawId === id);
    const backendId = target?.rawId || id;
    try {
      const res = await api.orders.verifyCancel(backendId, { decision });
      const updated = normalizeOrder(res.order);
      setOrders((prev) =>
        prev.map((o) => (o.id === id || o.rawId === backendId ? updated : o))
      );
      if (decision === 'approve') {
        await Promise.all([
          loadPublicData(),
          currentUserRef.current ? loadAuthenticatedData(currentUserRef.current) : Promise.resolve(),
        ]);
        showToast(
          `Cancellation approved for ${id}. Ordered quantity added back to your listed product.`
        );
      } else {
        showToast(`Cancellation request declined for ${id}. Order remains active.`);
      }
    } catch (err) {
      showToast(err.message || 'Unable to verify cancellation request.', 'error');
    }
  };

  const handleAddReview = async (reviewData) => {
    if (!currentUser) {
      showToast('Please log in to submit a product review.', 'error');
      return;
    }
    const productId = reviewData.productId || selectedProductId;
    if (!productId) return;

    try {
      const res = await api.products.addReview(productId, {
        rating: reviewData.rating,
        comment: reviewData.comment,
      });
      setReviews((prev) => [withId(res.review), ...prev]);
      showToast('Review submitted.');
    } catch (err) {
      showToast(err.message || 'Failed to submit review.', 'error');
    }
  };

  const handleSaveFarmerProfile = async (updated) => {
    if (!currentUser) return;
    try {
      const res = await api.auth.updateProfile({
        name: updated.name,
        farmName: updated.farmName,
        farmLocation: updated.location,
        mainCrops: updated.mainCrops,
        bio: updated.bio,
      });
      const safe = normalizeUser(res.user);
      setCurrentUser(safe);
      setFarmers([normalizeFarmerFromUser(safe)]);
      showToast('Farmer profile updated.');
    } catch (err) {
      showToast(err.message || 'Failed to update profile.', 'error');
    }
  };

  const handleActionSubmit = async ({ type, item, defaultMode, form }) => {
    if (type === 'add-product') {
      if (!currentUser) {
        const msg = 'Please log in as a Farmer to publish a product.';
        showToast(msg, 'error');
        return { ok: false, error: msg };
      }
      const gallery =
        form.images && form.images.length > 0
          ? Array.from(new Set([form.image, ...form.images]))
          : [form.image];

      return handleAddProductFromDashboard({
        name: form.productName.trim(),
        category: form.category,
        farmerName: form.farmerName.trim(),
        location: form.location.trim(),
        harvestDate: form.harvestDate,
        price: Number(form.price),
        wholesaleRate: form.wholesaleRate ? Number(form.wholesaleRate) : null,
        unit: form.unit,
        qualityGrade: form.qualityGrade.trim(),
        availableQty: Number(form.availableQty),
        minOrderQty: Math.max(1, Number(form.minOrderQty || 1)),
        isOrganic: Boolean(form.isOrganic || form.category === 'Organic Produce'),
        qualityInfo: form.qualityInfo.trim(),
        image: gallery[0],
        images: gallery,
        description: form.description.trim(),
      });
    }

    if (type === 'add-farmer') {
      const newFarmer = {
        id: `farmer-${Date.now()}`,
        name: form.farmerName.trim(),
        farmName: form.farmName.trim(),
        location: form.location.trim(),
        verificationStatus: form.verificationStatus,
        mainCrops: form.mainCrops
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        image: form.farmerImage,
        bio: form.bio.trim(),
      };
      setFarmers((prev) => [newFarmer, ...prev]);
      showToast(`Added farmer profile for ${newFarmer.name}.`);
      return;
    }

    if (type === 'add-group') {
      if (!currentUser) {
        showToast('Please log in to create a group buying pool.', 'error');
        return;
      }
      try {
        const res = await api.groupPurchases.create({
          title: form.title.trim(),
          category: form.category,
          farmerName: form.farmerName.trim(),
          location: form.location.trim(),
          requiredQty: Number(form.requiredQty),
          unit: form.unit,
          groupPrice: Number(form.groupPrice),
          closingDate: form.closingDate || '',
          image: form.image,
        });
        const created = {
          ...withId(res.groupPurchase),
          participants: [],
        };
        setGroupBuys((prev) => [created, ...prev]);
        showToast(`Created group buying pool "${created.title}".`);
      } catch (err) {
        showToast(err.message || 'Unable to create group buying pool.', 'error');
      }
      return;
    }

    if (type === 'add-harvest') {
      await handleAddHarvestFromDashboard({
        crop: form.crop.trim(),
        farmerName: form.farmerName.trim(),
        location: form.location.trim(),
        expectedDate: form.expectedDate,
        expectedQty: Number(form.availableQty),
        availableQty: Number(form.availableQty),
        unit: form.unit,
        preBookPrice: Number(form.preBookPrice),
        availability: 'Open',
        image: form.image,
      });
      return;
    }

    if (type === 'add-price') {
      if (!currentUser) {
        const msg = 'Please log in to publish a market price entry.';
        showToast(msg, 'error');
        return { ok: false, error: msg };
      }
      const normalizedDataType =
        form.dataType === 'Illustrative Sample' || form.dataType === 'Sample / Illustrative Data'
          ? 'Sample / Illustrative Data'
          : form.dataType === 'Live APMC Feed'
            ? 'Live APMC Feed'
            : 'Verified Market Feed';
      try {
        const res = await api.marketPrices.create({
          commodity: form.commodity.trim(),
          category: form.category,
          location: form.location.trim(),
          market: form.market.trim(),
          farmPrice: Number(form.farmPrice),
          mandiAvg: Number(form.mandiAvg),
          unit: form.unit,
          dataSource: form.dataSource.trim(),
          dataType: normalizedDataType,
          lastUpdated: form.lastUpdated,
        });
        setMarketPrices((prev) => [withId(res.marketPrice), ...prev]);
        showToast(`Recorded market price for ${res.marketPrice.commodity}.`);
        return { ok: true };
      } catch (err) {
        const msg = err.message || 'Unable to record market price.';
        showToast(msg, 'error');
        return { ok: false, error: msg };
      }
    }

    if (type === 'add-service-provider') {
      const parsedNum = Number(String(form.rate).replace(/[^\d.]/g, '')) || 0;
      await handleAddService({
        serviceCategory: form.serviceCategory,
        serviceName: (form.serviceName || form.serviceCategory).trim(),
        providerName: form.providerName.trim(),
        rate: form.rate.trim(),
        priceValue: parsedNum,
        location: form.location.trim(),
        equipment: form.equipment.trim(),
        description: form.notes.trim(),
      });
      return;
    }

    if (type === 'wholesale') {
      if (!currentUser) {
        showToast('Please log in to submit wholesale requests.', 'error');
        return;
      }
      try {
        const res = await api.wholesale.create({
          mode: defaultMode || 'rfq',
          buyerName: form.name.trim(),
          contact: form.contact.trim(),
          productId: item?.id || null,
          productName: (form.productName || item?.name || '').trim(),
          quantity: Number(form.quantity),
          unit: item?.unit || 'kg',
          targetPrice: form.targetPrice ? Number(form.targetPrice) : null,
          notes: form.notes.trim(),
        });
        const created = normalizeWholesale(res.wholesaleRequest);
        setWholesaleRequests((prev) => [created, ...prev]);
        showToast(
          created.mode === 'negotiate'
            ? `Price negotiation submitted for ${created.productName}.`
            : `Quotation request submitted for ${created.productName}.`
        );
      } catch (err) {
        showToast(err.message || 'Unable to submit wholesale request.', 'error');
      }
      return;
    }

    if (type === 'group' && item) {
      const addQty = Number(form.quantity) || 1;
      await handleJoinGroupPool(item.id, {
        buyerName: form.name.trim(),
        contact: form.contact.trim(),
        quantity: addQty,
        location: form.location.trim(),
      });
      return;
    }

    if (type === 'prebook' && item) {
      const bookQty = Number(form.quantity) || 1;
      await handleReserveHarvest(item, {
        quantity: bookQty,
        buyerName: form.name.trim(),
        contact: form.contact.trim(),
        location: form.location.trim(),
      });
      return;
    }

    if (type === 'service' && item) {
      const newRequest = {
        id: `sr-${Date.now()}`,
        serviceName: item.name,
        requesterName: form.name.trim(),
        contact: form.contact.trim(),
        location: form.location.trim(),
        date: form.date,
        notes: form.notes.trim(),
      };
      setServiceRequests((prev) => [newRequest, ...prev]);
      showToast(`Service request submitted for ${item.name}.`);
      return;
    }

    if (type === 'info') {
      showToast('Message received. Thank you for contacting HarvestHub.');
    }
  };

  const handleSyncMarketPrices = useCallback(async () => {
    try {
      const res = await api.marketPrices.syncMarketPrices();
      if (Array.isArray(res.marketPrices)) {
        setMarketPrices(res.marketPrices.map(withId));
      }
      if (res.mode === 'fallback') {
        showToast(
          res.reason || 'DATA_GOV_API_KEY is not configured. Showing existing benchmark records.',
          'error'
        );
      } else {
        showToast(
          `Synced ${res.synced || 0} live APMC mandi prices (${res.inserted || 0} added, ${res.updated || 0} updated).`
        );
      }
      return res;
    } catch (err) {
      const msg = err.message || 'Unable to sync APMC mandi prices.';
      showToast(msg, 'error');
      return { ok: false, mode: 'error', reason: msg };
    }
  }, [showToast]);

  const cartCount = cart.reduce((sum, item) => sum + item.qty, 0);
  const selectedProduct = products.find((p) => p.id === selectedProductId) || null;
  const activeProducts = products.filter(
    (p) => p.status !== 'paused' && p.moderationStatus !== 'Flagged'
  );
  const isFarmerUser = currentUser?.role === 'Farmer';
  const isWholesalerUser = currentUser?.role === 'Retailer/Wholesaler';
  const isCustomerUser = currentUser?.role === 'Consumer/Buyer';
  const customerLocation = buyerProfile?.city || currentUser?.location || '';

  useEffect(() => {
    if (products.length === 0) return;
    setCart((prev) => {
      let changed = false;
      const next = prev.map((item) => {
        const live = products.find((p) => p.id === item.id);
        if (!live) return item;
        const targetPrice = getBuyerUnitPrice(live, isWholesalerUser);
        if (Number(item.price) !== targetPrice) {
          changed = true;
          return { ...item, price: targetPrice };
        }
        return item;
      });
      return changed ? next : prev;
    });
  }, [products, isWholesalerUser]);
  const canListProduct =
    currentUser?.role === 'Farmer' || currentUser?.role === 'Admin';
  const farmerProducts = isFarmerUser
    ? products.filter((p) => !p.farmerId || p.farmerId === currentUser.id)
    : products;
  const visibleProducts = isFarmerUser
    ? activeProducts.filter((p) => !p.farmerId || p.farmerId === currentUser.id)
    : activeProducts;

  if (activePage === 'admin-dashboard') {
    return (
      <Suspense fallback={<DashboardLoadingFallback />}>
        <AdminDashboard
          users={users}
          onToggleUserStatus={handleToggleUserStatus}
          farmers={farmers}
          onVerifyFarmer={handleVerifyFarmer}
          serviceProviders={serviceProviders}
          onVerifyProvider={handleVerifyProvider}
          products={products}
          onModerateProduct={handleModerateProduct}
          onRemoveProduct={handleDeleteProduct}
          customCategories={customCategories}
          onAddCategory={handleAddCategory}
          orders={orders}
          bulkOrders={bulkOrders}
          groupBuys={groupBuys}
          onRemoveGroupBuy={handleRemoveGroupBuy}
          wholesaleRequests={wholesaleRequests}
          serviceBookings={serviceBookings}
          reviews={reviews}
          serviceReviews={serviceReviews}
          onRemoveReview={handleRemoveReviewAdmin}
          adminSettings={adminSettings}
          onSaveAdminSettings={(next) => {
            setAdminSettings(next);
            showToast('Platform settings saved.');
          }}
          onBackToMarketplace={() => handleNavigate('home')}
        />
        <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
      </Suspense>
    );
  }

  if (activePage === 'farmer-dashboard') {
    return (
      <Suspense fallback={<DashboardLoadingFallback />}>
        <FarmerDashboard
          currentUser={currentUser}
          products={farmerProducts}
          onAddProduct={handleAddProductFromDashboard}
          onUpdateProduct={handleUpdateProduct}
          onToggleProductStatus={handleToggleProductStatus}
          onDeleteProduct={handleDeleteProduct}
          upcomingHarvests={upcomingHarvests}
          onAddHarvest={handleAddHarvestFromDashboard}
          onToggleHarvestAvailability={handleToggleHarvestAvailability}
          preBookings={preBookings}
          onUpdateReservationStatus={handleUpdateReservationStatus}
          orders={orders}
          onUpdateOrderStatus={handleUpdateOrderStatus}
          onVerifyCancellation={handleVerifyOrderCancellation}
          groupBuys={groupBuys}
          onOpenModal={setActionModal}
          reviews={reviews}
          farmerProfile={
            (currentUser && normalizeFarmerFromUser(currentUser)) ||
            farmers[0] ||
            null
          }
          onSaveFarmerProfile={handleSaveFarmerProfile}
          settings={farmerSettings}
          onSaveSettings={(next) => {
            setFarmerSettings(next);
            showToast('Dashboard settings saved.');
          }}
          onBackToMarketplace={() => handleNavigate('home')}
        />

        <ActionModal
          modalState={actionModal}
          onClose={() => setActionModal(null)}
          onSubmitAction={handleActionSubmit}
        />

        <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
      </Suspense>
    );
  }

  if (activePage === 'buyer-dashboard') {
    return (
      <Suspense fallback={<DashboardLoadingFallback />}>
        <BuyerDashboard
          initialTab={buyerDashInitialTab}
          currentUser={currentUser}
          products={activeProducts}
          cart={cart}
          onUpdateQty={handleUpdateQty}
          onRemoveCart={handleRemoveCart}
          onAddToCart={handleAddToCart}
          onPlaceOrder={handlePlaceOrder}
          orders={orders}
          onCancelOrder={handleRequestOrderCancel}
          groupBuys={groupBuys}
          joinedGroups={joinedGroups}
          onOpenModal={setActionModal}
          preBookings={preBookings}
          wishlist={wishlist}
          onToggleWishlist={handleToggleWishlist}
          reviews={reviews}
          onAddReview={handleAddReview}
          buyerProfile={buyerProfile}
          onSaveBuyerProfile={(prof) => {
            setBuyerProfile(prof);
            showToast('Buyer profile updated.');
          }}
          settings={buyerSettings}
          onSaveSettings={(next) => {
            setBuyerSettings(next);
            showToast('Buyer settings saved.');
          }}
          onViewProduct={handleViewProduct}
          onBackToMarketplace={() => handleNavigate('home')}
          onGoToFullMarketplace={() => handleNavigate('marketplace')}
        />

        <ActionModal
          modalState={actionModal}
          onClose={() => setActionModal(null)}
          onSubmitAction={handleActionSubmit}
        />

        <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
      </Suspense>
    );
  }

  if (activePage === 'wholesaler-dashboard') {
    return (
      <Suspense fallback={<DashboardLoadingFallback />}>
        <WholesalerDashboard
          currentUser={currentUser}
          products={activeProducts}
          wholesaleRequests={wholesaleRequests}
          onSubmitQuotation={handleSubmitWholesalerQuotation}
          onUpdateNegotiation={handleUpdateNegotiation}
          bulkOrders={bulkOrders}
          onUpdateBulkOrderStatus={handleUpdateBulkOrderStatus}
          recurringPurchases={recurringPurchases}
          onAddRecurring={handleAddRecurringPurchase}
          onToggleRecurringStatus={handleToggleRecurringStatus}
          wholesalerProfile={wholesalerProfile}
          onSaveProfile={(prof) => {
            setWholesalerProfile(prof);
            showToast('Wholesaler profile saved.');
          }}
          onBackToMarketplace={() => handleNavigate('home')}
        />

        <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
      </Suspense>
    );
  }

  if (activePage === 'service-provider-dashboard') {
    return (
      <Suspense fallback={<DashboardLoadingFallback />}>
        <ServiceProviderDashboard
          currentUser={currentUser}
          services={serviceProviders}
          onAddService={handleAddService}
          onToggleServiceAvailability={handleToggleServiceAvailability}
          onDeleteService={handleDeleteService}
          bookings={serviceBookings}
          onUpdateBookingStatus={handleUpdateServiceBookingStatus}
          customerRequests={serviceRequests}
          onConvertRequestToBooking={handleConvertRequestToBooking}
          reviews={serviceReviews}
          providerProfile={providerProfile}
          onSaveProfile={(prof) => {
            setProviderProfile(prof);
            showToast('Service provider profile saved.');
          }}
          onBackToMarketplace={() => handleNavigate('services')}
          onGoHome={() => handleNavigate('home')}
        />

        <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
      </Suspense>
    );
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Navbar
        activePage={activePage === 'product-details' ? 'marketplace' : activePage}
        onNavigate={handleNavigate}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onSearchSubmit={handleSearchSubmit}
        cartCount={cartCount}
        orderCount={
          currentUser?.role === 'Consumer/Buyer'
            ? orders.filter(
                (o) =>
                  !['Cancelled', 'Rejected'].includes(o.deliveryStatus) &&
                  !['Pending Farmer Verification', 'Approved'].includes(o.cancellationStatus)
              ).length
            : 0
        }
        onOpenCart={() => setIsCartOpen(true)}
        onOpenAuth={handleOpenAuthPage}
        currentUser={currentUser}
        onLogout={handleLogout}
      />

      {isBootstrapping && (
        <div
          style={{
            background: 'var(--green-50)',
            borderBottom: '1px solid var(--border-green)',
            padding: '0.4rem 1rem',
            fontSize: '0.82rem',
            color: 'var(--forest-900)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.5rem',
          }}
        >
          <Loader2 size={14} className="spin" />
          <span>Syncing HarvestHub marketplace data...</span>
        </div>
      )}

      {!isBootstrapping && apiConnectionError && (
        <div
          role="alert"
          style={{
            background: '#fef2f2',
            borderBottom: '1px solid #fecaca',
            padding: '0.65rem 1rem',
            fontSize: '0.86rem',
            color: '#991b1b',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexWrap: 'wrap',
            gap: '0.75rem',
          }}
        >
          <AlertCircle size={16} />
          <span>
            <strong>Database Connection Issue:</strong> {apiConnectionError}
          </span>
          <button
            type="button"
            className="btn btn--outline btn--sm"
            style={{
              background: '#fff',
              borderColor: '#fca5a5',
              color: '#991b1b',
              padding: '0.25rem 0.75rem',
              fontSize: '0.8rem',
            }}
            onClick={() => loadPublicData()}
          >
            Retry Connection
          </button>
        </div>
      )}

      <div style={{ flex: 1 }}>
        {activePage === 'home' && (
          <HomePage
            products={visibleProducts}
            farmers={farmers}
            wholesaleRequests={wholesaleRequests}
            groupBuys={groupBuys}
            upcomingHarvests={upcomingHarvests}
            serviceProviders={serviceProviders}
            wishlist={isFarmerUser ? [] : wishlist}
            onToggleWishlist={isFarmerUser ? null : handleToggleWishlist}
            onNavigate={handleNavigate}
            onSelectCategory={handleSelectCategory}
            onViewProduct={handleViewProduct}
            onAddToCart={isFarmerUser ? null : handleAddToCart}
            onOpenModal={setActionModal}
            onOpenGroupDetails={handleOpenGroupDetails}
            onOpenHarvestBooking={handleOpenHarvestBooking}
            onJoinAsFarmer={() => handleOpenAuthPage('farmer')}
            canListProduct={canListProduct}
            isWholesaler={isWholesalerUser}
            isFarmerUser={isFarmerUser}
            isCustomerUser={isCustomerUser}
            customerLocation={customerLocation}
            onEditProduct={isFarmerUser ? setEditingProduct : null}
            onRemoveProduct={isFarmerUser ? requestDeleteProduct : null}
          />
        )}

        {activePage === 'login' && (
          <LoginPage onLogin={handleLogin} onNavigate={handleNavigate} />
        )}

        {activePage === 'register' && (
          <RegisterPage
            defaultAccountType={registerRolePreset}
            onRegister={handleRegister}
            onNavigate={handleNavigate}
          />
        )}

        {activePage === 'marketplace' && (
          <MarketplacePage
            products={visibleProducts}
            wishlist={isFarmerUser ? [] : wishlist}
            onToggleWishlist={isFarmerUser ? null : handleToggleWishlist}
            selectedCategory={selectedCategory}
            onSelectCategory={setSelectedCategory}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            onViewProduct={handleViewProduct}
            onAddToCart={isFarmerUser ? null : handleAddToCart}
            onOpenModal={setActionModal}
            canListProduct={canListProduct}
            isWholesaler={isWholesalerUser}
            isCustomerUser={isCustomerUser}
            customerLocation={customerLocation}
            onEditProduct={isFarmerUser ? setEditingProduct : null}
            onRemoveProduct={isFarmerUser ? requestDeleteProduct : null}
          />
        )}

        {activePage === 'product-details' && (
          <ProductDetailsPage
            product={selectedProduct}
            allProducts={visibleProducts}
            reviews={reviews}
            onAddReview={handleAddReview}
            onBack={() => handleNavigate('marketplace')}
            onAddToCart={isFarmerUser ? null : handleAddToCart}
            onBuyNow={isFarmerUser ? null : handleBuyNow}
            onViewProduct={handleViewProduct}
            isWholesaler={isWholesalerUser}
            onEditProduct={isFarmerUser ? setEditingProduct : null}
            onRemoveProduct={isFarmerUser ? requestDeleteProduct : null}
          />
        )}

        {activePage === 'wholesale' && !isFarmerUser && !isCustomerUser && (
          <WholesalePage
            products={activeProducts}
            wholesaleRequests={wholesaleRequests}
            onOpenModal={setActionModal}
            canListProduct={canListProduct}
            isWholesaler={isWholesalerUser}
            onEditProduct={isFarmerUser ? setEditingProduct : null}
            onRemoveProduct={isFarmerUser ? requestDeleteProduct : null}
          />
        )}

        {activePage === 'group-buying' && !isFarmerUser && (
          <GroupBuyingPage
            groupBuys={groupBuys}
            onJoinGroup={handleJoinGroupPool}
            onOpenCreateModal={() => setActionModal({ type: 'add-group' })}
            initialSelectedGroupId={selectedGroupId}
          />
        )}

        {activePage === 'pre-harvest' && !isFarmerUser && !isCustomerUser && (
          <PreHarvestPage
            upcomingHarvests={upcomingHarvests}
            preBookings={preBookings}
            onReserveHarvest={handleReserveHarvest}
            onOpenAddHarvestModal={() => setActionModal({ type: 'add-harvest' })}
            initialSelectedHarvestId={selectedHarvestId}
          />
        )}

        {activePage === 'services' && !isWholesalerUser && !isCustomerUser && (
          <ServicesMarketplacePage
            services={serviceProviders}
            serviceReviews={serviceReviews}
            onAddServiceReview={handleAddServiceReview}
            onBookService={handleBookService}
            onOpenAddServiceModal={() => setActionModal({ type: 'add-service-provider' })}
            onOpenProviderDashboard={() => handleNavigate('service-provider-dashboard')}
            isCustomerUser={isCustomerUser}
            customerLocation={customerLocation}
            canManageServices={!isCustomerUser}
          />
        )}

        {activePage === 'market-prices' && (
          <MarketPricesPage
            marketPrices={marketPrices}
            products={activeProducts}
            currentUser={currentUser}
            onOpenAddPriceModal={() => setActionModal({ type: 'add-price' })}
            onSyncMarketPrices={handleSyncMarketPrices}
            onViewProduct={handleViewProduct}
          />
        )}
      </div>

      <Footer
        onNavigate={handleNavigate}
        isWholesaler={isWholesalerUser}
        isFarmerUser={isFarmerUser}
        isCustomerUser={isCustomerUser}
        onOpenInfo={(key) =>
          setActionModal({ type: 'info', item: INFO_CONTENT[key] })
        }
      />

      {!isFarmerUser && (
        <CartDrawer
          isOpen={isCartOpen}
          onClose={() => setIsCartOpen(false)}
          items={cart}
          onUpdateQty={handleUpdateQty}
          onRemove={handleRemoveCart}
          onProceedToCheckout={handleProceedToCheckout}
        />
      )}

      <ActionModal
        modalState={actionModal}
        onClose={() => setActionModal(null)}
        onSubmitAction={handleActionSubmit}
      />

      <ConfirmDialog
        dialog={confirmDialog}
        onClose={() => setConfirmDialog(null)}
      />

      <EditProductModal
        product={editingProduct}
        onClose={() => setEditingProduct(null)}
        onSave={handleUpdateProduct}
      />

      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
