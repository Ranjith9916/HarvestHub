import React, { useState, useEffect, Suspense, lazy } from 'react';
import { CheckCircle2, AlertCircle, Loader2, X } from 'lucide-react';
import { FARMER_IMAGE_PRESETS } from './data/marketplaceData';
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

const PUBLIC_ACCOUNT_TYPES = [
  'Farmer',
  'Consumer/Buyer',
  'Retailer/Wholesaler',
  'Agricultural Service Provider',
];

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
    body: 'HarvestHub stores your locally created marketplace listings, account session, and cart items in browser storage until connected to a remote server. Product quality grades, quantities, and prices are published directly by participating farmers and suppliers.',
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

export default function App() {
  const [activePage, setActivePage] = useState('home');
  const [buyerDashInitialTab, setBuyerDashInitialTab] = useState('overview');
  const [registerRolePreset, setRegisterRolePreset] = useState('Consumer/Buyer');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  const [products, setProducts] = useState(() => readStorage('hh_products', []));
  const [farmers, setFarmers] = useState(() => readStorage('hh_farmers', []));
  const [wholesaleRequests, setWholesaleRequests] = useState(() => readStorage('hh_wholesale', []));
  const [groupBuys, setGroupBuys] = useState(() => readStorage('hh_groups', []));
  const [joinedGroups, setJoinedGroups] = useState(() => readStorage('hh_joined_groups', []));
  const [upcomingHarvests, setUpcomingHarvests] = useState(() => readStorage('hh_harvests', []));
  const [preBookings, setPreBookings] = useState(() => readStorage('hh_prebookings', []));
  const [orders, setOrders] = useState(() => readStorage('hh_orders', []));
  const [wishlist, setWishlist] = useState(() => readStorage('hh_wishlist', []));
  const [reviews, setReviews] = useState(() => readStorage('hh_reviews', []));
  const [serviceProviders, setServiceProviders] = useState(() => readStorage('hh_service_providers', []));
  const [serviceRequests, setServiceRequests] = useState(() => readStorage('hh_service_requests', []));
  const [serviceBookings, setServiceBookings] = useState(() => readStorage('hh_service_bookings', []));
  const [serviceReviews, setServiceReviews] = useState(() => readStorage('hh_service_reviews', []));
  const [providerProfile, setProviderProfile] = useState(() => readStorage('hh_provider_profile', null));
  const [customCategories, setCustomCategories] = useState(() => readStorage('hh_custom_categories', []));
  const [adminSettings, setAdminSettings] = useState(() =>
    readStorage('hh_admin_settings', {
      requireFarmerDocs: true,
      moderateNewListings: false,
    })
  );
  const [marketPrices, setMarketPrices] = useState(() => readStorage('hh_market_prices', []));
  const [cart, setCart] = useState(() => readStorage('hh_cart', []));
  const [users, setUsers] = useState(() => readStorage('hh_users', []));
  const [currentUser, setCurrentUser] = useState(() => readStorage('hh_current_user', null));
  const [farmerSettings, setFarmerSettings] = useState(() =>
    readStorage('hh_farmer_settings', {
      lowStockThreshold: 25,
      notifyOrders: true,
      allowPreBookings: true,
    })
  );
  const [buyerProfile, setBuyerProfile] = useState(() => readStorage('hh_buyer_profile', null));
  const [buyerSettings, setBuyerSettings] = useState(() =>
    readStorage('hh_buyer_settings', {
      orderUpdates: true,
      groupAlerts: true,
    })
  );
  const [bulkOrders, setBulkOrders] = useState(() => readStorage('hh_bulk_orders', []));
  const [recurringPurchases, setRecurringPurchases] = useState(() => readStorage('hh_recurring', []));
  const [wholesalerProfile, setWholesalerProfile] = useState(() => readStorage('hh_wholesaler_profile', null));

  const [isCartOpen, setIsCartOpen] = useState(false);
  const [selectedProductId, setSelectedProductId] = useState(null);
  const [selectedGroupId, setSelectedGroupId] = useState(null);
  const [selectedHarvestId, setSelectedHarvestId] = useState(null);
  const [actionModal, setActionModal] = useState(null);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [activePage, selectedProductId]);

  useEffect(() => {
    localStorage.setItem('hh_products', JSON.stringify(products));
  }, [products]);
  useEffect(() => {
    localStorage.setItem('hh_farmers', JSON.stringify(farmers));
  }, [farmers]);
  useEffect(() => {
    localStorage.setItem('hh_wholesale', JSON.stringify(wholesaleRequests));
  }, [wholesaleRequests]);
  useEffect(() => {
    localStorage.setItem('hh_groups', JSON.stringify(groupBuys));
  }, [groupBuys]);
  useEffect(() => {
    localStorage.setItem('hh_joined_groups', JSON.stringify(joinedGroups));
  }, [joinedGroups]);
  useEffect(() => {
    localStorage.setItem('hh_harvests', JSON.stringify(upcomingHarvests));
  }, [upcomingHarvests]);
  useEffect(() => {
    localStorage.setItem('hh_prebookings', JSON.stringify(preBookings));
  }, [preBookings]);
  useEffect(() => {
    localStorage.setItem('hh_orders', JSON.stringify(orders));
  }, [orders]);
  useEffect(() => {
    localStorage.setItem('hh_wishlist', JSON.stringify(wishlist));
  }, [wishlist]);
  useEffect(() => {
    localStorage.setItem('hh_reviews', JSON.stringify(reviews));
  }, [reviews]);
  useEffect(() => {
    localStorage.setItem('hh_service_providers', JSON.stringify(serviceProviders));
  }, [serviceProviders]);
  useEffect(() => {
    localStorage.setItem('hh_service_requests', JSON.stringify(serviceRequests));
  }, [serviceRequests]);
  useEffect(() => {
    localStorage.setItem('hh_service_bookings', JSON.stringify(serviceBookings));
  }, [serviceBookings]);
  useEffect(() => {
    localStorage.setItem('hh_service_reviews', JSON.stringify(serviceReviews));
  }, [serviceReviews]);
  useEffect(() => {
    localStorage.setItem('hh_provider_profile', JSON.stringify(providerProfile));
  }, [providerProfile]);
  useEffect(() => {
    localStorage.setItem('hh_custom_categories', JSON.stringify(customCategories));
  }, [customCategories]);
  useEffect(() => {
    localStorage.setItem('hh_admin_settings', JSON.stringify(adminSettings));
  }, [adminSettings]);
  useEffect(() => {
    localStorage.setItem('hh_market_prices', JSON.stringify(marketPrices));
  }, [marketPrices]);
  useEffect(() => {
    localStorage.setItem('hh_cart', JSON.stringify(cart));
  }, [cart]);
  useEffect(() => {
    localStorage.setItem('hh_users', JSON.stringify(users));
  }, [users]);
  useEffect(() => {
    localStorage.setItem('hh_current_user', JSON.stringify(currentUser));
  }, [currentUser]);
  useEffect(() => {
    localStorage.setItem('hh_farmer_settings', JSON.stringify(farmerSettings));
  }, [farmerSettings]);
  useEffect(() => {
    localStorage.setItem('hh_buyer_profile', JSON.stringify(buyerProfile));
  }, [buyerProfile]);
  useEffect(() => {
    localStorage.setItem('hh_buyer_settings', JSON.stringify(buyerSettings));
  }, [buyerSettings]);
  useEffect(() => {
    localStorage.setItem('hh_bulk_orders', JSON.stringify(bulkOrders));
  }, [bulkOrders]);
  useEffect(() => {
    localStorage.setItem('hh_recurring', JSON.stringify(recurringPurchases));
  }, [recurringPurchases]);
  useEffect(() => {
    localStorage.setItem('hh_wholesaler_profile', JSON.stringify(wholesalerProfile));
  }, [wholesalerProfile]);

  const showToast = (msg, kind = 'success') => {
    setToast({ text: msg, kind });
    setTimeout(() => setToast(null), 3800);
  };

  const handleNavigate = (pageId) => {
    if (pageId === 'buyer-dashboard') {
      setBuyerDashInitialTab('overview');
    }
    if (pageId === 'group-buying') {
      setSelectedGroupId(null);
    }
    if (pageId === 'pre-harvest') {
      setSelectedHarvestId(null);
    }
    setActivePage(pageId);
  };

  const handleOpenGroupDetails = (groupId) => {
    setSelectedGroupId(groupId);
    setActivePage('group-buying');
  };

  const handleOpenHarvestBooking = (harvestId) => {
    setSelectedHarvestId(harvestId);
    setActivePage('pre-harvest');
  };

  const handleJoinGroupPool = (groupId, { buyerName, contact, quantity, location }) => {
    const today = new Date().toISOString().slice(0, 10);
    setGroupBuys((prev) =>
      prev.map((gb) => {
        if (gb.id !== groupId) return gb;
        const nextJoined = Math.min(gb.requiredQty, gb.joinedQty + quantity);
        const existingParticipants = gb.participants || [];
        return {
          ...gb,
          joinedQty: nextJoined,
          membersJoined: gb.membersJoined + 1,
          participants: [
            {
              id: `pt-${Date.now()}`,
              buyerName,
              contact,
              quantity,
              location,
              joinedAt: today,
            },
            ...existingParticipants,
          ],
        };
      })
    );
    setJoinedGroups((prev) => (prev.includes(groupId) ? prev : [...prev, groupId]));
    showToast(`Joined group pool with ${quantity} units.`);
  };

  const handleReserveHarvest = (harvest, { quantity, buyerName, contact, location }) => {
    setUpcomingHarvests((prev) =>
      prev.map((h) =>
        h.id === harvest.id
          ? {
              ...h,
              expectedQty: h.expectedQty || h.availableQty,
              availableQty: Math.max(0, Number(h.availableQty) - quantity),
            }
          : h
      )
    );
    const reservation = {
      id: `RES-${String(Date.now()).slice(-6)}`,
      harvestId: harvest.id,
      crop: harvest.crop,
      buyerName,
      contact,
      quantity,
      unit: harvest.unit,
      location,
      estimatedTotal: quantity * Number(harvest.preBookPrice || 0),
      status: 'Pending',
    };
    setPreBookings((prev) => [reservation, ...prev]);
    showToast(`Reserved ${quantity} ${harvest.unit} of ${harvest.crop}.`);
    return reservation;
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

  const handleViewProduct = (product) => {
    setSelectedProductId(product.id);
    setActivePage('product-details');
  };

  const handleAddToCart = (product, qty = 1) => {
    setProducts((prev) =>
      prev.map((p) =>
        p.id === product.id ? { ...p, cartAdds: (p.cartAdds || 0) + 1 } : p
      )
    );
    setCart((prev) => {
      const existing = prev.find((item) => item.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.id === product.id ? { ...item, qty: item.qty + qty } : item
        );
      }
      return [...prev, { ...product, qty }];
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

  const handlePlaceOrder = ({
    buyerName,
    buyerContact,
    deliveryAddress,
    deliveryCharge,
    finalTotal,
    paymentMethod,
  }) => {
    if (cart.length === 0) return null;

    const totalQty = cart.reduce((sum, item) => sum + item.qty, 0);
    const productsSummary = cart.map((i) => `${i.name} (${i.qty} ${i.unit})`).join(', ');
    const today = new Date().toISOString().slice(0, 10);
    const isDemoPaid = paymentMethod === 'Demo UPI' || paymentMethod === 'Demo Card';
    const txnRef = `TXN-HH-${String(Date.now()).slice(-8)}`;

    const newOrder = {
      id: `ORD-${String(Date.now()).slice(-6)}`,
      transactionRef: txnRef,
      buyerName,
      buyerContact,
      deliveryAddress,
      deliveryCharge,
      paymentMethod,
      items: cart.map((c) => ({
        id: c.id,
        name: c.name,
        farmerName: c.farmerName,
        image: c.images?.[0] || c.image,
        qty: c.qty,
        unit: c.unit,
        price: c.price,
      })),
      productsSummary,
      totalQty,
      totalAmount: finalTotal,
      paymentStatus: isDemoPaid ? 'Demo Paid' : 'Cash on Delivery',
      deliveryStatus: 'Pending',
      date: today,
    };

    setOrders((prev) => [newOrder, ...prev]);
    setProducts((prev) =>
      prev.map((p) => {
        const cartItem = cart.find((c) => c.id === p.id);
        if (!cartItem) return p;
        return {
          ...p,
          availableQty: Math.max(0, Number(p.availableQty) - cartItem.qty),
        };
      })
    );
    setCart([]);
    showToast(`Order ${newOrder.id} confirmed (${txnRef}).`);
    return newOrder;
  };

  const handleLogin = ({ identifier, email, password, rememberMe, expectedRole }) => {
    const rawId = (identifier || email || '').trim();
    const digitsId = rawId.replace(/\D/g, '');
    const match = users.find((u) => {
      const emailMatch = u.email.toLowerCase() === rawId.toLowerCase();
      const mobileDigits = (u.mobile || '').replace(/\D/g, '');
      const mobileMatch = digitsId.length >= 10 && mobileDigits === digitsId;
      return (emailMatch || mobileMatch) && u.password === password;
    });

    if (!match) {
      return {
        ok: false,
        error: 'Invalid credentials. Please check your email/mobile and password, or register a new account.',
      };
    }

    if (expectedRole && match.role !== expectedRole) {
      return {
        ok: false,
        error: `This account is registered as "${match.role}", not "${expectedRole}".`,
      };
    }

    if (match.accountStatus === 'Deactivated') {
      return {
        ok: false,
        error: 'This account has been deactivated by an administrator.',
      };
    }

    if (rememberMe) {
      localStorage.setItem('hh_remember_email', rawId);
    } else {
      localStorage.removeItem('hh_remember_email');
    }

    const signedInUser = {
      id: match.id,
      name: match.name,
      email: match.email,
      mobile: match.mobile,
      location: match.location,
      role: match.role,
    };
    setCurrentUser(signedInUser);
    showToast(`Welcome back, ${match.name}.`);
    return { ok: true, user: signedInUser };
  };

  const handleRegister = (form) => {
    if (!PUBLIC_ACCOUNT_TYPES.includes(form.accountType)) {
      return {
        ok: false,
        error: 'Selected account type is not eligible for public self-registration.',
      };
    }

    const emailLower = form.email.trim().toLowerCase();
    if (users.some((u) => u.email.toLowerCase() === emailLower)) {
      return {
        ok: false,
        error: 'An account with this email already exists. Please login instead.',
      };
    }

    const newUser = {
      id: `usr-${Date.now()}`,
      name: form.fullName.trim(),
      email: form.email.trim(),
      mobile: form.mobile.trim(),
      location: form.location.trim(),
      password: form.password,
      role: form.accountType,
      accountStatus: 'Active',
    };

    setUsers((prev) => [...prev, newUser]);
    setCurrentUser({
      id: newUser.id,
      name: newUser.name,
      email: newUser.email,
      mobile: newUser.mobile,
      location: newUser.location,
      role: newUser.role,
    });

    if (form.accountType === 'Farmer') {
      const farmerProfile = {
        id: `farmer-${Date.now()}`,
        name: newUser.name,
        farmName: form.farmName.trim(),
        location: form.farmLocation.trim(),
        verificationStatus: 'Pending Verification',
        submittedDocument: form.verificationDocName,
        mainCrops: form.mainCrops
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        image: FARMER_IMAGE_PRESETS[0].value,
        bio: `Farm Size: ${form.farmSize.trim()}`,
      };
      setFarmers((prev) => [farmerProfile, ...prev]);
    }

    if (form.accountType === 'Agricultural Service Provider') {
      const newEntries = form.serviceCategories.map((catName, idx) => ({
        id: `sp-${Date.now()}-${idx}`,
        serviceCategory: catName,
        serviceName: catName,
        providerName: form.businessName.trim(),
        rate: form.equipmentOffered.trim(),
        location: form.serviceLocation.trim(),
        description: form.serviceDescription.trim(),
        verificationStatus: 'Pending Verification',
        availability: 'Available',
      }));
      setServiceProviders((prev) => [...newEntries, ...prev]);
    }

    showToast(`Account created for ${newUser.name}.`);
    return { ok: true };
  };

  const handleLogout = () => {
    setCurrentUser(null);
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

  const handleSubmitWholesalerQuotation = (rfqData) => {
    const req = {
      id: `wr-${Date.now()}`,
      mode: 'rfq',
      status: 'Negotiating',
      ...rfqData,
    };
    setWholesaleRequests((prev) => [req, ...prev]);
    showToast(`Quotation request submitted for ${req.productName}.`);
  };

  const handleUpdateNegotiation = (reqId, payload) => {
    const target = wholesaleRequests.find((r) => r.id === reqId);
    if (!target) return;

    if (payload.action === 'accept') {
      const agreedPrice = Number(target.targetPrice || target.farmerQuotation || 0);
      const qty = Number(target.quantity || 1);
      const newBulkOrder = {
        id: `BLK-${String(Date.now()).slice(-6)}`,
        productName: target.productName,
        quantity: qty,
        unit: target.unit,
        unitPrice: agreedPrice,
        totalAmount: agreedPrice * qty,
        deliveryLocation: target.deliveryLocation || 'Wholesale Warehouse',
        status: 'Processing',
        date: new Date().toISOString().slice(0, 10),
      };
      setBulkOrders((prev) => [newBulkOrder, ...prev]);
      setWholesaleRequests((prev) =>
        prev.map((r) => (r.id === reqId ? { ...r, status: 'Accepted' } : r))
      );
      showToast(`Offer accepted! Bulk order ${newBulkOrder.id} created.`);
      return;
    }

    if (payload.action === 'reject') {
      setWholesaleRequests((prev) =>
        prev.map((r) => (r.id === reqId ? { ...r, status: 'Rejected' } : r))
      );
      showToast(`Offer rejected for ${target.productName}.`);
      return;
    }

    if (payload.action === 'counteroffer') {
      setWholesaleRequests((prev) =>
        prev.map((r) =>
          r.id === reqId
            ? {
                ...r,
                targetPrice: payload.buyerOffer,
                quantity: payload.quantity,
                status: 'Negotiating',
              }
            : r
        )
      );
      showToast(`Counteroffer submitted for ${target.productName}.`);
    }
  };

  const handleUpdateBulkOrderStatus = (id, status) => {
    setBulkOrders((prev) =>
      prev.map((o) => (o.id === id ? { ...o, status } : o))
    );
    showToast(`Bulk order ${id} marked ${status}.`);
  };

  const handleAddRecurringPurchase = (data) => {
    setRecurringPurchases((prev) => [
      { id: `rec-${Date.now()}`, ...data },
      ...prev,
    ]);
    showToast(`Recurring schedule added for ${data.productName}.`);
  };

  const handleToggleRecurringStatus = (id) => {
    setRecurringPurchases((prev) =>
      prev.map((r) =>
        r.id === id ? { ...r, status: r.status === 'Active' ? 'Inactive' : 'Active' } : r
      )
    );
  };

  const handleAddService = (srvData) => {
    const newSrv = {
      id: `sp-${Date.now()}`,
      ...srvData,
    };
    setServiceProviders((prev) => [newSrv, ...prev]);
    showToast(`Published service "${newSrv.serviceName || newSrv.serviceCategory}".`);
  };

  const handleToggleServiceAvailability = (id) => {
    setServiceProviders((prev) =>
      prev.map((s) =>
        s.id === id
          ? {
              ...s,
              availability: s.availability === 'Unavailable' ? 'Available' : 'Unavailable',
            }
          : s
      )
    );
  };

  const handleDeleteService = (id) => {
    setServiceProviders((prev) => prev.filter((s) => s.id !== id));
    showToast('Service removed.');
  };

  const handleBookService = (bookingData) => {
    const created = {
      id: `SBK-${String(Date.now()).slice(-6)}`,
      status: 'Pending',
      ...bookingData,
    };
    setServiceBookings((prev) => [created, ...prev]);
    showToast(`Booking ${created.id} submitted for ${created.serviceName}.`);
    return created;
  };

  const handleUpdateServiceBookingStatus = (id, status) => {
    setServiceBookings((prev) =>
      prev.map((b) => (b.id === id ? { ...b, status } : b))
    );
    showToast(`Booking ${id} marked ${status}.`);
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

  const handleAddServiceReview = (revData) => {
    setServiceReviews((prev) => [
      { id: `srev-${Date.now()}`, ...revData },
      ...prev,
    ]);
    showToast('Service review submitted.');
  };

  // Admin Management Handlers
  const handleToggleUserStatus = (userId) => {
    setUsers((prev) =>
      prev.map((u) =>
        u.id === userId
          ? { ...u, accountStatus: u.accountStatus === 'Deactivated' ? 'Active' : 'Deactivated' }
          : u
      )
    );
    showToast('User account status updated.');
  };

  const handleVerifyFarmer = (farmerId, status) => {
    setFarmers((prev) =>
      prev.map((f) => (f.id === farmerId ? { ...f, verificationStatus: status } : f))
    );
    showToast(`Farmer verification set to ${status}.`);
  };

  const handleVerifyProvider = (providerId, status) => {
    setServiceProviders((prev) =>
      prev.map((p) => (p.id === providerId ? { ...p, verificationStatus: status } : p))
    );
    showToast(`Service provider verification set to ${status}.`);
  };

  const handleModerateProduct = (productId, moderationStatus) => {
    setProducts((prev) =>
      prev.map((p) => (p.id === productId ? { ...p, moderationStatus } : p))
    );
    showToast(`Product marked ${moderationStatus}.`);
  };

  const handleAddCategory = (name) => {
    setCustomCategories((prev) => (prev.includes(name) ? prev : [...prev, name]));
    showToast(`Category "${name}" added.`);
  };

  const handleRemoveGroupBuy = (id) => {
    setGroupBuys((prev) => prev.filter((g) => g.id !== id));
    showToast('Group buying pool removed.');
  };

  const handleRemoveReviewAdmin = (kind, id) => {
    if (kind === 'service') {
      setServiceReviews((prev) => prev.filter((r) => r.id !== id));
    } else {
      setReviews((prev) => prev.filter((r) => r.id !== id));
    }
    showToast('Review removed.');
  };

  const handleAddProductFromDashboard = (prodData) => {
    const newProduct = {
      id: `prod-${Date.now()}`,
      ...prodData,
      status: 'active',
      minOrderQty: prodData.minOrderQty || 1,
      createdAt: Date.now(),
      cartAdds: 0,
    };
    setProducts((prev) => [newProduct, ...prev]);
    showToast(`Published "${newProduct.name}".`);
  };

  const handleToggleProductStatus = (id) => {
    setProducts((prev) =>
      prev.map((p) =>
        p.id === id ? { ...p, status: p.status === 'paused' ? 'active' : 'paused' } : p
      )
    );
  };

  const handleDeleteProduct = (id) => {
    setProducts((prev) => prev.filter((p) => p.id !== id));
    showToast('Product removed.');
  };

  const handleAddHarvestFromDashboard = (harvestData) => {
    const newHarvest = {
      id: `uh-${Date.now()}`,
      ...harvestData,
    };
    setUpcomingHarvests((prev) => [newHarvest, ...prev]);
    showToast(`Added upcoming harvest for ${newHarvest.crop}.`);
  };

  const handleToggleHarvestAvailability = (id) => {
    setUpcomingHarvests((prev) =>
      prev.map((h) =>
        h.id === id
          ? { ...h, availability: h.availability === 'Closed' ? 'Open' : 'Closed' }
          : h
      )
    );
  };

  const handleUpdateReservationStatus = (id, status) => {
    setPreBookings((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status } : r))
    );
    showToast(`Reservation marked ${status}.`);
  };

  const handleUpdateOrderStatus = (id, deliveryStatus, paymentStatus) => {
    setOrders((prev) =>
      prev.map((o) =>
        o.id === id
          ? { ...o, deliveryStatus, paymentStatus: paymentStatus || o.paymentStatus }
          : o
      )
    );
    showToast(`Order ${id} marked ${deliveryStatus}.`);
  };

  const handleAddReview = (reviewData) => {
    const newRev = {
      id: `rev-${Date.now()}`,
      ...reviewData,
    };
    setReviews((prev) => [newRev, ...prev]);
    showToast('Review submitted.');
  };

  const handleSaveFarmerProfile = (updated) => {
    setFarmers((prev) => {
      if (prev.length === 0) {
        return [
          {
            id: `farmer-${Date.now()}`,
            ...updated,
            verificationStatus: 'Pending Verification',
            image: FARMER_IMAGE_PRESETS[0].value,
          },
        ];
      }
      return [{ ...prev[0], ...updated }, ...prev.slice(1)];
    });
    showToast('Farmer profile updated.');
  };

  const handleActionSubmit = ({ type, item, defaultMode, form }) => {
    if (type === 'add-product') {
      const gallery =
        form.images && form.images.length > 0
          ? Array.from(new Set([form.image, ...form.images]))
          : [form.image];

      const newProduct = {
        id: `prod-${Date.now()}`,
        name: form.productName.trim(),
        category: form.category,
        farmerName: form.farmerName.trim(),
        farmerVerification: form.farmerVerification,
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
        status: 'active',
        createdAt: Date.now(),
        cartAdds: 0,
      };
      setProducts((prev) => [newProduct, ...prev]);
      showToast(`Published "${newProduct.name}" to HarvestHub.`);
      return;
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
      const newGroup = {
        id: `gb-${Date.now()}`,
        title: form.title.trim(),
        category: form.category,
        farmerName: form.farmerName.trim(),
        location: form.location.trim(),
        requiredQty: Number(form.requiredQty),
        joinedQty: 0,
        unit: form.unit,
        groupPrice: Number(form.groupPrice),
        closingDate: form.closingDate || '',
        image: form.image,
        membersJoined: 0,
        participants: [],
      };
      setGroupBuys((prev) => [newGroup, ...prev]);
      showToast(`Created group buying pool "${newGroup.title}".`);
      return;
    }

    if (type === 'add-harvest') {
      const newHarvest = {
        id: `uh-${Date.now()}`,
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
      };
      setUpcomingHarvests((prev) => [newHarvest, ...prev]);
      showToast(`Scheduled upcoming harvest for ${newHarvest.crop}.`);
      return;
    }

    if (type === 'add-price') {
      const newPrice = {
        id: `mp-${Date.now()}`,
        commodity: form.commodity.trim(),
        category: form.category,
        location: form.location.trim(),
        market: form.market.trim(),
        farmPrice: Number(form.farmPrice),
        mandiAvg: Number(form.mandiAvg),
        unit: form.unit,
        dataSource: form.dataSource.trim(),
        dataType: form.dataType,
        lastUpdated: form.lastUpdated,
      };
      setMarketPrices((prev) => [newPrice, ...prev]);
      showToast(`Recorded market price for ${newPrice.commodity}.`);
      return;
    }

    if (type === 'add-service-provider') {
      const parsedNum = Number(String(form.rate).replace(/[^\d.]/g, '')) || 0;
      const newProvider = {
        id: `sp-${Date.now()}`,
        serviceCategory: form.serviceCategory,
        serviceName: (form.serviceName || form.serviceCategory).trim(),
        providerName: form.providerName.trim(),
        rate: form.rate.trim(),
        priceValue: parsedNum,
        location: form.location.trim(),
        equipment: form.equipment.trim(),
        description: form.notes.trim(),
        availability: 'Available',
      };
      setServiceProviders((prev) => [newProvider, ...prev]);
      showToast(`Published "${newProvider.serviceName}" under ${newProvider.serviceCategory}.`);
      return;
    }

    if (type === 'wholesale') {
      const req = {
        id: `wr-${Date.now()}`,
        mode: defaultMode || 'rfq',
        buyerName: form.name.trim(),
        contact: form.contact.trim(),
        productName: (form.productName || item?.name || '').trim(),
        quantity: Number(form.quantity),
        unit: item?.unit || 'kg',
        targetPrice: form.targetPrice ? Number(form.targetPrice) : null,
        notes: form.notes.trim(),
      };
      setWholesaleRequests((prev) => [req, ...prev]);
      showToast(
        req.mode === 'negotiate'
          ? `Price negotiation submitted for ${req.productName}.`
          : `Quotation request submitted for ${req.productName}.`
      );
      return;
    }

    if (type === 'group' && item) {
      const addQty = Number(form.quantity) || 1;
      handleJoinGroupPool(item.id, {
        buyerName: form.name.trim(),
        contact: form.contact.trim(),
        quantity: addQty,
        location: form.location.trim(),
      });
      return;
    }

    if (type === 'prebook' && item) {
      const bookQty = Number(form.quantity) || 1;
      handleReserveHarvest(item, {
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

  const cartCount = cart.reduce((sum, item) => sum + item.qty, 0);
  const selectedProduct = products.find((p) => p.id === selectedProductId) || null;
  const activeProducts = products.filter(
    (p) => p.status !== 'paused' && p.moderationStatus !== 'Flagged'
  );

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
          products={products}
          onAddProduct={handleAddProductFromDashboard}
          onToggleProductStatus={handleToggleProductStatus}
          onDeleteProduct={handleDeleteProduct}
          upcomingHarvests={upcomingHarvests}
          onAddHarvest={handleAddHarvestFromDashboard}
          onToggleHarvestAvailability={handleToggleHarvestAvailability}
          preBookings={preBookings}
          onUpdateReservationStatus={handleUpdateReservationStatus}
          orders={orders}
          onUpdateOrderStatus={handleUpdateOrderStatus}
          groupBuys={groupBuys}
          onOpenModal={setActionModal}
          reviews={reviews}
          farmerProfile={farmers[0] || null}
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
        onOpenCart={() => setIsCartOpen(true)}
        onOpenAuth={handleOpenAuthPage}
        currentUser={currentUser}
        onLogout={handleLogout}
      />

      <div style={{ flex: 1 }}>
        {activePage === 'home' && (
          <HomePage
            products={activeProducts}
            farmers={farmers}
            wholesaleRequests={wholesaleRequests}
            groupBuys={groupBuys}
            upcomingHarvests={upcomingHarvests}
            serviceProviders={serviceProviders}
            wishlist={wishlist}
            onToggleWishlist={handleToggleWishlist}
            onNavigate={handleNavigate}
            onSelectCategory={handleSelectCategory}
            onViewProduct={handleViewProduct}
            onAddToCart={handleAddToCart}
            onOpenModal={setActionModal}
            onOpenGroupDetails={handleOpenGroupDetails}
            onOpenHarvestBooking={handleOpenHarvestBooking}
            onJoinAsFarmer={() => handleOpenAuthPage('farmer')}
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
            products={activeProducts}
            wishlist={wishlist}
            onToggleWishlist={handleToggleWishlist}
            selectedCategory={selectedCategory}
            onSelectCategory={setSelectedCategory}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            onViewProduct={handleViewProduct}
            onAddToCart={handleAddToCart}
            onOpenModal={setActionModal}
          />
        )}

        {activePage === 'product-details' && (
          <ProductDetailsPage
            product={selectedProduct}
            allProducts={activeProducts}
            reviews={reviews}
            onAddReview={handleAddReview}
            onBack={() => handleNavigate('marketplace')}
            onAddToCart={handleAddToCart}
            onBuyNow={handleBuyNow}
            onViewProduct={handleViewProduct}
          />
        )}

        {activePage === 'wholesale' && (
          <WholesalePage
            products={activeProducts}
            wholesaleRequests={wholesaleRequests}
            onOpenModal={setActionModal}
          />
        )}

        {activePage === 'group-buying' && (
          <GroupBuyingPage
            groupBuys={groupBuys}
            onJoinGroup={handleJoinGroupPool}
            onOpenCreateModal={() => setActionModal({ type: 'add-group' })}
            initialSelectedGroupId={selectedGroupId}
          />
        )}

        {activePage === 'pre-harvest' && (
          <PreHarvestPage
            upcomingHarvests={upcomingHarvests}
            preBookings={preBookings}
            onReserveHarvest={handleReserveHarvest}
            onOpenAddHarvestModal={() => setActionModal({ type: 'add-harvest' })}
            initialSelectedHarvestId={selectedHarvestId}
          />
        )}

        {activePage === 'services' && (
          <ServicesMarketplacePage
            services={serviceProviders}
            serviceReviews={serviceReviews}
            onAddServiceReview={handleAddServiceReview}
            onBookService={handleBookService}
            onOpenAddServiceModal={() => setActionModal({ type: 'add-service-provider' })}
            onOpenProviderDashboard={() => handleNavigate('service-provider-dashboard')}
          />
        )}

        {activePage === 'market-prices' && (
          <MarketPricesPage
            marketPrices={marketPrices}
            products={activeProducts}
            onOpenAddPriceModal={() => setActionModal({ type: 'add-price' })}
            onViewProduct={handleViewProduct}
          />
        )}
      </div>

      <Footer
        onNavigate={handleNavigate}
        onOpenInfo={(key) =>
          setActionModal({ type: 'info', item: INFO_CONTENT[key] })
        }
      />

      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        items={cart}
        onUpdateQty={handleUpdateQty}
        onRemove={handleRemoveCart}
        onProceedToCheckout={handleProceedToCheckout}
      />

      <ActionModal
        modalState={actionModal}
        onClose={() => setActionModal(null)}
        onSubmitAction={handleActionSubmit}
      />

      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
