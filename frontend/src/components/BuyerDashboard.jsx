import React, { useState, useMemo, useEffect } from 'react';
import {
  LayoutDashboard,
  Store,
  ShoppingCart,
  Package,
  Users,
  Heart,
  Star,
  UserCircle,
  Settings,
  Plus,
  Minus,
  Trash2,
  MapPin,
  CreditCard,
  Smartphone,
  Banknote,
  ShieldCheck,
  CheckCircle2,
  Truck,
  XCircle,
} from 'lucide-react';
import ProductCard from './ProductCard';
import DashboardLayout from './DashboardLayout';
import ConfirmDialog from './ConfirmDialog';

const SIDEBAR_ITEMS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'browse', label: 'Browse Marketplace', icon: Store },
  { id: 'cart', label: 'My Cart', icon: ShoppingCart },
  { id: 'orders', label: 'My Orders', icon: Package },
  { id: 'group-purchases', label: 'Group Purchases', icon: Users },
  { id: 'wishlist', label: 'Wishlist', icon: Heart },
  { id: 'reviews', label: 'Reviews', icon: Star },
  { id: 'profile', label: 'Profile', icon: UserCircle },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const TRACKING_STAGES = [
  'Order placed',
  'Payment confirmed',
  'Farmer processing',
  'Ready for dispatch',
  'Out for delivery',
  'Delivered',
];

const PAYMENT_METHODS = [
  {
    id: 'Demo UPI',
    title: 'Demo UPI',
    description: 'Simulated instant UPI payment confirmation. Do not enter real UPI IDs or PINs.',
    icon: Smartphone,
  },
  {
    id: 'Demo Card',
    title: 'Demo Card',
    description: 'Simulated card authorization for preview only. No card numbers or CVV are collected.',
    icon: CreditCard,
  },
  {
    id: 'Cash on Delivery',
    title: 'Cash on Delivery',
    description: 'Pay upon farm-fresh delivery inspection at your address.',
    icon: Banknote,
  },
];

function getStageIndex(order) {
  if (!order) return 0;
  const status = order.deliveryStatus;
  if (status === 'Delivered') return 5;
  if (status === 'Out for Delivery') return 4;
  if (status === 'Ready for Dispatch') return 3;
  if (status === 'Accepted' || status === 'Farmer Processing') return 2;
  if (order.paymentStatus === 'Paid' || order.paymentStatus === 'Demo Paid') return 1;
  return 0;
}

export default function BuyerDashboard({
  initialTab = 'overview',
  currentUser,
  products,
  cart,
  onUpdateQty,
  onRemoveCart,
  onAddToCart,
  onPlaceOrder,
  orders,
  onCancelOrder,
  groupBuys,
  joinedGroups,
  onOpenModal,
  preBookings,
  wishlist,
  onToggleWishlist,
  reviews,
  onAddReview,
  buyerProfile,
  onSaveBuyerProfile,
  settings,
  onSaveSettings,
  onViewProduct,
  onBackToMarketplace,
  onGoToFullMarketplace,
}) {
  const [activeTab, setActiveTab] = useState(initialTab);
  const [trackingOrderId, setTrackingOrderId] = useState(null);
  const [confirmedPayment, setConfirmedPayment] = useState(null);
  const [cancelDialog, setCancelDialog] = useState(null);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  // Checkout state
  const [address, setAddress] = useState({
    fullName: buyerProfile?.fullName || currentUser?.name || '',
    mobile: buyerProfile?.mobile || currentUser?.mobile || '',
    street: buyerProfile?.street || '',
    city: buyerProfile?.city || currentUser?.location || '',
    state: buyerProfile?.state || '',
    pin: buyerProfile?.pin || '',
  });
  const [paymentMethod, setPaymentMethod] = useState('Demo UPI');
  const [checkoutError, setCheckoutError] = useState('');

  // Review state
  const [reviewForm, setReviewForm] = useState({
    productId: products[0]?.id || '',
    rating: '5',
    comment: '',
  });

  // Profile & Settings state
  const [profileForm, setProfileForm] = useState({
    fullName: buyerProfile?.fullName || currentUser?.name || '',
    email: buyerProfile?.email || currentUser?.email || '',
    mobile: buyerProfile?.mobile || '',
    street: buyerProfile?.street || '',
    city: buyerProfile?.city || currentUser?.location || '',
    state: buyerProfile?.state || '',
    pin: buyerProfile?.pin || '',
  });
  const [settingsForm, setSettingsForm] = useState(settings);

  const metrics = useMemo(() => {
    const purchasedOrders = orders.filter(
      (o) =>
        !['Cancelled', 'Rejected'].includes(o.deliveryStatus) &&
        !['Pending Farmer Verification', 'Approved'].includes(o.cancellationStatus)
    );
    const totalOrders = purchasedOrders.length;
    const completedOrders = purchasedOrders.filter((o) => o.deliveryStatus === 'Delivered').length;
    const activeOrders = purchasedOrders.filter(
      (o) => o.deliveryStatus !== 'Delivered'
    ).length;
    const groupPurchasesCount = joinedGroups.length;
    return {
      totalOrders,
      activeOrders,
      completedOrders,
      groupPurchasesCount,
    };
  }, [orders, joinedGroups]);

  const cartSubtotal = useMemo(
    () => cart.reduce((sum, item) => sum + Number(item.price) * item.qty, 0),
    [cart]
  );
  const deliveryCharge = cart.length === 0 ? 0 : cartSubtotal >= 1000 ? 0 : 60;
  const finalTotal = cartSubtotal + deliveryCharge;

  const trackedOrder = orders.find((o) => o.id === trackingOrderId) || null;

  const handleTabSelect = (tabId) => {
    setActiveTab(tabId);
    setConfirmedPayment(null);
  };

  const handleCheckoutSubmit = async (e) => {
    e.preventDefault();
    setCheckoutError('');

    if (cart.length === 0) {
      setCheckoutError('Your cart is empty. Add products before checking out.');
      return;
    }

    if (
      !address.fullName.trim() ||
      !address.mobile.trim() ||
      !address.street.trim() ||
      !address.city.trim() ||
      !address.pin.trim()
    ) {
      setCheckoutError('Please complete all required delivery address fields.');
      return;
    }

    const formattedAddress = `${address.fullName.trim()}, ${address.street.trim()}, ${address.city.trim()}${address.state.trim() ? `, ${address.state.trim()}` : ''} - ${address.pin.trim()} (${address.mobile.trim()})`;

    const result = await onPlaceOrder({
      buyerName: address.fullName.trim(),
      buyerContact: address.mobile.trim(),
      deliveryAddress: formattedAddress,
      deliveryCharge,
      finalTotal,
      paymentMethod,
    });

    if (result && !result.error) {
      setConfirmedPayment(result);
      setTrackingOrderId(result.id);
    } else if (result?.error) {
      setCheckoutError(result.error);
    }
  };

  const cartCount = cart.reduce((sum, item) => sum + item.qty, 0);

  const sidebarItemsWithBadges = SIDEBAR_ITEMS.map((item) => ({
    ...item,
    activeMatches: item.id === 'cart' ? ['checkout'] : undefined,
    badge:
      item.id === 'cart'
        ? cartCount
        : item.id === 'orders'
          ? metrics.totalOrders
          : item.id === 'wishlist'
            ? wishlist.length
            : 0,
  }));

  return (
    <DashboardLayout
      workspaceTitle="Buyer Dashboard"
      sidebarLabel="Consumer/Buyer Dashboard Sidebar"
      sidebarItems={sidebarItemsWithBadges}
      activeTab={activeTab}
      onSelectTab={handleTabSelect}
      headerSubtitle={currentUser ? `${currentUser.name} (${currentUser.role})` : 'Consumer / Buyer Workspace'}
      headerActions={
        <>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => handleTabSelect('cart')}
          >
            <ShoppingCart size={15} />
            Cart ({cartCount})
          </button>
          <button
            type="button"
            className="btn btn-forest btn-sm"
            onClick={onGoToFullMarketplace}
          >
            <Store size={15} />
            Marketplace
          </button>
        </>
      }
      backLabel="Back to Storefront"
      onBack={onBackToMarketplace}
    >
          {/* ================= OVERVIEW TAB ================= */}
          {activeTab === 'overview' && (
            <>
              <div className="fd-kpi-grid fd-kpi-grid--5">
                <div className="fd-kpi-card">
                  <div className="fd-kpi-card__top">
                    <span className="fd-kpi-card__label">Total Orders</span>
                    <div className="fd-kpi-card__icon"><Package size={18} /></div>
                  </div>
                  <div className="fd-kpi-card__val tabular-nums">{metrics.totalOrders}</div>
                </div>

                <div className="fd-kpi-card">
                  <div className="fd-kpi-card__top">
                    <span className="fd-kpi-card__label">Active Orders</span>
                    <div className="fd-kpi-card__icon"><Truck size={18} /></div>
                  </div>
                  <div className="fd-kpi-card__val tabular-nums">{metrics.activeOrders}</div>
                </div>

                <div className="fd-kpi-card">
                  <div className="fd-kpi-card__top">
                    <span className="fd-kpi-card__label">Completed Orders</span>
                    <div className="fd-kpi-card__icon"><CheckCircle2 size={18} /></div>
                  </div>
                  <div className="fd-kpi-card__val tabular-nums">{metrics.completedOrders}</div>
                </div>

                <div className="fd-kpi-card">
                  <div className="fd-kpi-card__top">
                    <span className="fd-kpi-card__label">Group Purchases</span>
                    <div className="fd-kpi-card__icon"><Users size={18} /></div>
                  </div>
                  <div className="fd-kpi-card__val tabular-nums">{metrics.groupPurchasesCount}</div>
                </div>

                <div className="fd-kpi-card">
                  <div className="fd-kpi-card__top">
                    <span className="fd-kpi-card__label">Saved Wishlist</span>
                    <div className="fd-kpi-card__icon"><Heart size={18} /></div>
                  </div>
                  <div className="fd-kpi-card__val tabular-nums">{wishlist.length}</div>
                </div>
              </div>

              <section className="fd-panel">
                <div className="fd-panel__head">
                  <h2 className="fd-panel__title">Recent Purchases</h2>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => handleTabSelect('orders')}>
                    View All Orders →
                  </button>
                </div>

                {orders.length === 0 ? (
                  <div className="empty-state">
                    <h3 className="empty-state__title">No recent purchases yet</h3>
                    <p className="empty-state__desc">
                      Browse the marketplace, add farm produce to your cart, and place an order to see live order tracking here.
                    </p>
                    <button type="button" className="btn btn-primary" onClick={() => handleTabSelect('browse')}>
                      Browse Marketplace
                    </button>
                  </div>
                ) : (
                  <div className="price-table-wrap" style={{ boxShadow: 'none' }}>
                    <table className="price-table">
                      <thead>
                        <tr>
                          <th>Order ID</th>
                          <th>Product</th>
                          <th>Farmer</th>
                          <th>Quantity</th>
                          <th>Amount</th>
                          <th>Delivery Status</th>
                          <th>Track</th>
                        </tr>
                      </thead>
                      <tbody>
                        {orders.slice(0, 5).map((ord) => {
                          const firstItem = ord.items?.[0];
                          return (
                            <tr key={ord.id}>
                              <td className="tabular-nums" style={{ fontWeight: 700 }}>{ord.id}</td>
                              <td style={{ fontWeight: 600 }}>{firstItem?.name || ord.productsSummary}</td>
                              <td>{firstItem?.farmerName || 'Verified Farmer'}</td>
                              <td className="tabular-nums">{ord.totalQty}</td>
                              <td className="tabular-nums" style={{ fontWeight: 700 }}>
                                ₹{Number(ord.totalAmount).toLocaleString('en-IN')}
                              </td>
                              <td>
                                <span
                                  className={`badge ${
                                    ord.cancellationStatus === 'Pending Farmer Verification'
                                      ? 'badge-gold'
                                      : ord.deliveryStatus === 'Cancelled'
                                        ? 'badge-cream'
                                        : 'badge-green'
                                  }`}
                                >
                                  {ord.cancellationStatus === 'Pending Farmer Verification'
                                    ? 'Cancel Pending Verification'
                                    : ord.deliveryStatus}
                                </span>
                              </td>
                              <td>
                                <button
                                  type="button"
                                  className="btn btn-secondary btn-sm"
                                  onClick={() => {
                                    setTrackingOrderId(ord.id);
                                    setActiveTab('orders');
                                  }}
                                >
                                  Track Order
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </>
          )}

          {/* ================= BROWSE MARKETPLACE TAB ================= */}
          {activeTab === 'browse' && (
            <section className="fd-panel">
              <div className="fd-panel__head">
                <h2 className="fd-panel__title">Browse Marketplace ({products.length})</h2>
                <button type="button" className="btn btn-secondary btn-sm" onClick={onGoToFullMarketplace}>
                  Open Full Filter View →
                </button>
              </div>
              {products.length === 0 ? (
                <div className="empty-state">
                  <h3 className="empty-state__title">No products listed yet</h3>
                  <p className="empty-state__desc">
                    Products published by farmers will appear here for direct cart addition and wishlist saving.
                  </p>
                </div>
              ) : (
                <div className="products-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(245px, 1fr))' }}>
                  {products.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      isWishlisted={wishlist.some((w) => w.id === product.id)}
                      onToggleWishlist={onToggleWishlist}
                      onViewDetails={onViewProduct}
                      onAddToCart={onAddToCart}
                    />
                  ))}
                </div>
              )}
            </section>
          )}

          {/* ================= MY CART TAB ================= */}
          {activeTab === 'cart' && (
            <section className="fd-panel">
              <div className="fd-panel__head">
                <h2 className="fd-panel__title">My Cart ({cartCount} items)</h2>
                {cart.length > 0 && (
                  <button type="button" className="btn btn-primary" onClick={() => setActiveTab('checkout')}>
                    Proceed to Checkout
                  </button>
                )}
              </div>

              {cart.length === 0 ? (
                <div className="empty-state">
                  <h3 className="empty-state__title">Your cart is empty</h3>
                  <p className="empty-state__desc">Add farm-fresh products to your cart to proceed to checkout.</p>
                  <button type="button" className="btn btn-primary" onClick={() => handleTabSelect('browse')}>
                    Browse Marketplace
                  </button>
                </div>
              ) : (
                <>
                  <div className="price-table-wrap" style={{ boxShadow: 'none', marginBottom: '1.25rem' }}>
                    <table className="price-table">
                      <thead>
                        <tr>
                          <th>Product</th>
                          <th>Farmer</th>
                          <th>Price</th>
                          <th>Stock Availability</th>
                          <th>Quantity Selector</th>
                          <th>Total</th>
                          <th>Remove</th>
                        </tr>
                      </thead>
                      <tbody>
                        {cart.map((item) => {
                          const minQ = Math.max(1, Number(item.minOrderQty || 1));
                          const maxQ = Math.max(minQ, Number(item.availableQty || minQ));
                          return (
                            <tr key={item.id}>
                              <td>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                  <img
                                    src={item.images?.[0] || item.image}
                                    alt={item.name}
                                    style={{ width: 52, height: 52, borderRadius: 10, objectFit: 'cover', flexShrink: 0 }}
                                  />
                                  <span style={{ fontWeight: 700, color: 'var(--forest-900)' }}>{item.name}</span>
                                </div>
                              </td>
                              <td>{item.farmerName}</td>
                              <td className="tabular-nums">₹{Number(item.price).toLocaleString('en-IN')} / {item.unit}</td>
                              <td>
                                <span className="badge badge-green tabular-nums">
                                  {Number(item.availableQty).toLocaleString('en-IN')} {item.unit} available
                                </span>
                              </td>
                              <td>
                                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                                  <button
                                    type="button"
                                    className="btn btn-secondary btn-sm"
                                    style={{ padding: '0.3rem 0.5rem' }}
                                    onClick={() => onUpdateQty(item.id, item.qty - 1)}
                                    aria-label="Decrease quantity"
                                  >
                                    <Minus size={13} />
                                  </button>
                                  <span className="tabular-nums" style={{ minWidth: 26, textAlign: 'center', fontWeight: 700 }}>
                                    {item.qty}
                                  </span>
                                  <button
                                    type="button"
                                    className="btn btn-secondary btn-sm"
                                    style={{ padding: '0.3rem 0.5rem' }}
                                    onClick={() => onUpdateQty(item.id, Math.min(maxQ, item.qty + 1))}
                                    aria-label="Increase quantity"
                                  >
                                    <Plus size={13} />
                                  </button>
                                </div>
                              </td>
                              <td className="tabular-nums" style={{ fontWeight: 700 }}>
                                ₹{(Number(item.price) * item.qty).toLocaleString('en-IN')}
                              </td>
                              <td>
                                <button
                                  type="button"
                                  className="btn btn-ghost btn-sm"
                                  style={{ color: 'var(--danger-600)' }}
                                  onClick={() => onRemoveCart(item.id)}
                                  aria-label={`Remove ${item.name}`}
                                >
                                  <Trash2 size={15} />
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                    <div style={{ width: '100%', maxWidth: 360, background: 'var(--cream-50)', padding: '1.25rem', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border-soft)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.08rem', fontWeight: 800, color: 'var(--forest-900)', marginBottom: '0.9rem' }}>
                        <span>Subtotal</span>
                        <span className="tabular-nums">₹{cartSubtotal.toLocaleString('en-IN')}</span>
                      </div>
                      <button
                        type="button"
                        className="btn btn-primary btn-lg"
                        style={{ width: '100%' }}
                        onClick={() => setActiveTab('checkout')}
                      >
                        Checkout
                      </button>
                    </div>
                  </div>
                </>
              )}
            </section>
          )}

          {/* ================= CHECKOUT VIEW ================= */}
          {activeTab === 'checkout' && (
            <section className="fd-panel">
              {confirmedPayment ? (
                <div style={{ maxWidth: 640, margin: '1rem auto', textAlign: 'center', display: 'grid', gap: '1rem' }}>
                  <div className="empty-state__icon" style={{ margin: '0 auto', width: 64, height: 64 }}>
                    <CheckCircle2 size={32} color="var(--green-600)" />
                  </div>
                  <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', color: 'var(--forest-900)' }}>
                    Demo Payment Confirmed
                  </h2>
                  <p style={{ margin: 0, color: 'var(--ink-600)' }}>
                    Your simulated order has been placed without collecting any real payment credentials.
                  </p>
                  <div style={{ background: 'var(--green-50)', border: '1px solid var(--border-green)', borderRadius: 'var(--radius-lg)', padding: '1.25rem', textAlign: 'left', display: 'grid', gap: '0.5rem' }}>
                    <div><strong>Order ID:</strong> <span className="tabular-nums">{confirmedPayment.id}</span></div>
                    <div><strong>Transaction Reference:</strong> <span className="tabular-nums">{confirmedPayment.transactionRef}</span></div>
                    <div><strong>Payment Method:</strong> {confirmedPayment.paymentMethod}</div>
                    <div><strong>Payment Status:</strong> {confirmedPayment.paymentStatus}</div>
                    <div><strong>Final Total:</strong> <span className="tabular-nums">₹{Number(confirmedPayment.totalAmount).toLocaleString('en-IN')}</span></div>
                    <div><strong>Delivery Address:</strong> {confirmedPayment.deliveryAddress}</div>
                  </div>
                  <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => {
                        setTrackingOrderId(confirmedPayment.id);
                        setConfirmedPayment(null);
                        setActiveTab('orders');
                      }}
                    >
                      Track Order
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => {
                        setConfirmedPayment(null);
                        setActiveTab('browse');
                      }}
                    >
                      Continue Shopping
                    </button>
                  </div>
                </div>
              ) : (
                <form className="checkout-grid" onSubmit={handleCheckoutSubmit}>
                  <div style={{ display: 'grid', gap: '1.25rem' }}>
                    <div>
                      <h2 className="fd-panel__title" style={{ marginBottom: '0.85rem' }}>
                        1. Delivery Address
                      </h2>
                      {checkoutError && (
                        <div className="alert-banner alert-banner--error" style={{ marginBottom: '0.85rem' }}>
                          {checkoutError}
                        </div>
                      )}
                      <div style={{ display: 'grid', gap: '0.85rem' }}>
                        <div className="auth-row-2">
                          <div className="form-group">
                            <label className="form-label">Recipient Full Name</label>
                            <input
                              required
                              className="form-input input-rounded"
                              value={address.fullName}
                              onChange={(e) => setAddress({ ...address, fullName: e.target.value })}
                            />
                          </div>
                          <div className="form-group">
                            <label className="form-label">Mobile Number</label>
                            <input
                              required
                              className="form-input input-rounded"
                              value={address.mobile}
                              onChange={(e) => setAddress({ ...address, mobile: e.target.value })}
                            />
                          </div>
                        </div>

                        <div className="form-group">
                          <label className="form-label">Street Address / House / Landmark</label>
                          <input
                            required
                            className="form-input input-rounded"
                            value={address.street}
                            onChange={(e) => setAddress({ ...address, street: e.target.value })}
                          />
                        </div>

                        <div className="auth-row-3">
                          <div className="form-group">
                            <label className="form-label">City</label>
                            <input
                              required
                              className="form-input input-rounded"
                              value={address.city}
                              onChange={(e) => setAddress({ ...address, city: e.target.value })}
                            />
                          </div>
                          <div className="form-group">
                            <label className="form-label">State</label>
                            <input
                              className="form-input input-rounded"
                              value={address.state}
                              onChange={(e) => setAddress({ ...address, state: e.target.value })}
                            />
                          </div>
                          <div className="form-group">
                            <label className="form-label">PIN Code</label>
                            <input
                              required
                              className="form-input input-rounded"
                              value={address.pin}
                              onChange={(e) => setAddress({ ...address, pin: e.target.value })}
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    <div>
                      <h2 className="fd-panel__title" style={{ marginBottom: '0.5rem' }}>
                        2. Simulated Payment Method
                      </h2>
                      <div className="alert-banner alert-banner--success" style={{ marginBottom: '0.85rem' }}>
                        <ShieldCheck size={18} style={{ flexShrink: 0, marginTop: 1 }} />
                        <span>
                          Simulated payment system only. Do not enter actual card numbers, CVV, banking passwords, or real UPI credentials.
                        </span>
                      </div>

                      <div className="pay-method-list">
                        {PAYMENT_METHODS.map((pm) => {
                          const Icon = pm.icon;
                          const selected = paymentMethod === pm.id;
                          return (
                            <button
                              key={pm.id}
                              type="button"
                              className={`pay-method-card ${selected ? 'pay-method-card--active' : ''}`}
                              onClick={() => setPaymentMethod(pm.id)}
                              aria-pressed={selected}
                            >
                              <Icon size={20} color="var(--green-600)" style={{ flexShrink: 0, marginTop: 2 }} />
                              <div>
                                <div style={{ fontWeight: 700, color: 'var(--forest-900)' }}>{pm.title}</div>
                                <div style={{ fontSize: '0.82rem', color: 'var(--ink-600)', marginTop: 2 }}>
                                  {pm.description}
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Order Summary Panel */}
                  <aside style={{ background: 'var(--cream-50)', border: '1px solid var(--border-soft)', borderRadius: 'var(--radius-xl)', padding: '1.35rem', display: 'grid', gap: '0.9rem' }}>
                    <h2 className="fd-panel__title">Order Summary</h2>

                    <div style={{ display: 'grid', gap: '0.65rem' }}>
                      {cart.map((item) => (
                        <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', gap: '0.75rem', fontSize: '0.88rem' }}>
                          <div>
                            <div style={{ fontWeight: 700, color: 'var(--forest-900)' }}>{item.name}</div>
                            <div style={{ fontSize: '0.76rem', color: 'var(--ink-600)' }}>
                              {item.qty} {item.unit} × ₹{Number(item.price).toLocaleString('en-IN')}
                            </div>
                          </div>
                          <span className="tabular-nums" style={{ fontWeight: 700 }}>
                            ₹{(Number(item.price) * item.qty).toLocaleString('en-IN')}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div style={{ borderTop: '1px solid var(--border-soft)', paddingTop: '0.85rem', display: 'grid', gap: '0.45rem', fontSize: '0.9rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--ink-600)' }}>
                        <span>Subtotal</span>
                        <span className="tabular-nums">₹{cartSubtotal.toLocaleString('en-IN')}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--ink-600)' }}>
                        <span>Delivery Charges</span>
                        <span className="tabular-nums">
                          {deliveryCharge === 0 ? 'Free (₹0)' : `₹${deliveryCharge}`}
                        </span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.18rem', fontWeight: 800, color: 'var(--forest-900)', marginTop: '0.35rem', paddingTop: '0.55rem', borderTop: '1px solid var(--border-soft)' }}>
                        <span>Final Total</span>
                        <span className="tabular-nums">₹{finalTotal.toLocaleString('en-IN')}</span>
                      </div>
                    </div>

                    <button type="submit" className="btn btn-primary btn-lg" style={{ width: '100%' }}>
                      Confirm &amp; Pay ({paymentMethod})
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      style={{ width: '100%' }}
                      onClick={() => setActiveTab('cart')}
                    >
                      Back to Cart
                    </button>
                  </aside>
                </form>
              )}
            </section>
          )}

          {/* ================= MY ORDERS + ORDER TRACKING TAB ================= */}
          {activeTab === 'orders' && (
            <div style={{ display: 'grid', gap: '1.5rem' }}>
              {trackedOrder && (
                <section className="fd-panel" style={{ borderColor: 'var(--border-green)' }}>
                  <div className="fd-panel__head">
                    <div>
                      <span className="badge badge-green">Order Tracking</span>
                      <h2 className="fd-panel__title" style={{ marginTop: '0.35rem' }}>
                        Order {trackedOrder.id}
                      </h2>
                    </div>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => setTrackingOrderId(null)}
                    >
                      Close Tracker
                    </button>
                  </div>

                  <div style={{ display: 'flex', gap: '1.25rem', flexWrap: 'wrap', fontSize: '0.86rem', color: 'var(--ink-600)' }}>
                    <span><strong>Products:</strong> {trackedOrder.productsSummary}</span>
                    {trackedOrder.transactionRef && (
                      <span><strong>Transaction Ref:</strong> {trackedOrder.transactionRef}</span>
                    )}
                    {trackedOrder.deliveryAddress && (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <MapPin size={14} color="var(--green-600)" /> {trackedOrder.deliveryAddress}
                      </span>
                    )}
                  </div>

                  <div className="tracker-steps" role="list" aria-label="Order tracking stages">
                    {TRACKING_STAGES.map((stage, idx) => {
                      const currentStage = getStageIndex(trackedOrder);
                      const isDone = idx < currentStage;
                      const isCurrent = idx === currentStage;
                      return (
                        <div
                          key={stage}
                          className={`tracker-step ${isDone ? 'tracker-step--done' : ''} ${isCurrent ? 'tracker-step--current' : ''}`}
                          aria-current={isCurrent ? 'step' : undefined}
                        >
                          <div className="tracker-step__dot">
                            {isDone ? <CheckCircle2 size={15} /> : idx + 1}
                          </div>
                          <span className="tracker-step__label">{stage}</span>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              <section className="fd-panel">
                <div className="fd-panel__head">
                  <h2 className="fd-panel__title">My Orders ({metrics.totalOrders})</h2>
                </div>

                {orders.length === 0 ? (
                  <div className="empty-state">
                    <h3 className="empty-state__title">No orders placed yet</h3>
                    <p className="empty-state__desc">
                      Orders you place from your cart will appear here with live payment status, delivery status, and stage tracking.
                    </p>
                    <button type="button" className="btn btn-primary" onClick={() => handleTabSelect('browse')}>
                      Browse Marketplace
                    </button>
                  </div>
                ) : (
                  <div className="price-table-wrap" style={{ boxShadow: 'none' }}>
                    <table className="price-table">
                      <thead>
                        <tr>
                          <th>Order ID</th>
                          <th>Product</th>
                          <th>Farmer Name</th>
                          <th>Quantity</th>
                          <th>Order Amount</th>
                          <th>Payment Status</th>
                          <th>Delivery Status</th>
                          <th>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {orders.map((ord) => {
                          const firstItem = ord.items?.[0];
                          return (
                            <tr key={ord.id}>
                              <td className="tabular-nums" style={{ fontWeight: 700 }}>{ord.id}</td>
                              <td>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                                  {firstItem?.image && (
                                    <img
                                      src={firstItem.image}
                                      alt={firstItem.name}
                                      style={{ width: 44, height: 44, borderRadius: 8, objectFit: 'cover', flexShrink: 0 }}
                                    />
                                  )}
                                  <span style={{ fontWeight: 600 }}>{firstItem?.name || ord.productsSummary}</span>
                                </div>
                              </td>
                              <td>{firstItem?.farmerName || 'Verified Farmer'}</td>
                              <td className="tabular-nums">{ord.totalQty}</td>
                              <td className="tabular-nums" style={{ fontWeight: 700 }}>
                                ₹{Number(ord.totalAmount).toLocaleString('en-IN')}
                              </td>
                              <td>
                                <span className={`badge ${ord.paymentStatus === 'Paid' || ord.paymentStatus === 'Demo Paid' ? 'badge-green' : 'badge-gold'}`}>
                                  {ord.paymentStatus}
                                </span>
                              </td>
                              <td>
                                <span
                                  className={`badge ${
                                    ord.cancellationStatus === 'Pending Farmer Verification'
                                      ? 'badge-gold'
                                      : ord.deliveryStatus === 'Cancelled'
                                        ? 'badge-cream'
                                        : 'badge-green'
                                  }`}
                                >
                                  {ord.cancellationStatus === 'Pending Farmer Verification'
                                    ? 'Cancel Pending Farmer Verification'
                                    : ord.deliveryStatus}
                                </span>
                                {ord.cancellationStatus === 'Rejected' && (
                                  <div style={{ fontSize: '0.72rem', color: 'var(--ink-500)', marginTop: 2 }}>
                                    Cancellation declined by Farmer
                                  </div>
                                )}
                              </td>
                              <td>
                                <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                                  <button
                                    type="button"
                                    className="btn btn-primary btn-sm"
                                    onClick={() => setTrackingOrderId(ord.id)}
                                  >
                                    Track Order
                                  </button>
                                  {onCancelOrder &&
                                    ord.deliveryStatus !== 'Delivered' &&
                                    ord.deliveryStatus !== 'Cancelled' &&
                                    ord.cancellationStatus !== 'Pending Farmer Verification' && (
                                      <button
                                        type="button"
                                        className="btn btn-secondary btn-sm"
                                        style={{
                                          color: 'var(--danger-600)',
                                          borderColor: '#fecaca',
                                          background: '#fef2f2',
                                        }}
                                        onClick={() =>
                                          setCancelDialog({
                                            title: 'Cancel Order',
                                            message: `Request cancellation for order ${ord.id} (${ord.productsSummary})? Once the Farmer verifies the cancellation, the ordered quantity will be restored to product stock.`,
                                            confirmLabel: 'Request Cancellation',
                                            destructive: true,
                                            onConfirm: () =>
                                              onCancelOrder(ord.id, 'Customer requested cancellation'),
                                          })
                                        }
                                      >
                                        <XCircle size={14} />
                                        Cancel Order
                                      </button>
                                    )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </div>
          )}

          {/* ================= GROUP PURCHASES TAB ================= */}
          {activeTab === 'group-purchases' && (
            <section className="fd-panel">
              <div className="fd-panel__head">
                <h2 className="fd-panel__title">Group Purchases ({groupBuys.length})</h2>
              </div>
              {groupBuys.length === 0 ? (
                <div className="empty-state">
                  <h3 className="empty-state__title">No group buying pools available yet</h3>
                  <p className="empty-state__desc">
                    Group purchase opportunities will appear here once created so you can pool quantities with other buyers.
                  </p>
                </div>
              ) : (
                <div className="group-grid">
                  {groupBuys.map((gb) => {
                    const pct = Math.min(100, Math.round((gb.joinedQty / gb.requiredQty) * 100));
                    const isJoined = joinedGroups.includes(gb.id);
                    return (
                      <article key={gb.id} className="card group-card" style={{ padding: '1rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.4rem' }}>
                          <span className="badge badge-green">{gb.category}</span>
                          {isJoined && <span className="badge badge-gold">Joined</span>}
                        </div>
                        <h3 style={{ margin: 0, fontSize: '1rem', color: 'var(--forest-900)' }}>{gb.title}</h3>
                        <div style={{ fontSize: '0.84rem', color: 'var(--ink-600)', margin: '0.4rem 0' }}>
                          {gb.joinedQty} / {gb.requiredQty} {gb.unit} ({pct}%)
                        </div>
                        <div className="progress-track" style={{ marginBottom: '0.85rem' }}>
                          <div className="progress-fill" style={{ width: `${pct}%` }} />
                        </div>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => onOpenModal({ type: 'group', item: gb })}
                        >
                          {isJoined ? 'Add More Quantity' : 'Join Group'}
                        </button>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* ================= WISHLIST TAB ================= */}
          {activeTab === 'wishlist' && (
            <section className="fd-panel">
              <div className="fd-panel__head">
                <h2 className="fd-panel__title">Wishlist ({wishlist.length})</h2>
              </div>
              {wishlist.length === 0 ? (
                <div className="empty-state">
                  <h3 className="empty-state__title">Your wishlist is empty</h3>
                  <p className="empty-state__desc">Save products with the heart icon while browsing to track them here.</p>
                </div>
              ) : (
                <div className="products-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(245px, 1fr))' }}>
                  {wishlist.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      isWishlisted
                      onToggleWishlist={onToggleWishlist}
                      onViewDetails={onViewProduct}
                      onAddToCart={onAddToCart}
                    />
                  ))}
                </div>
              )}
            </section>
          )}

          {/* ================= REVIEWS TAB ================= */}
          {activeTab === 'reviews' && (
            <section className="fd-panel">
              <div className="fd-panel__head">
                <h2 className="fd-panel__title">My Reviews ({reviews.length})</h2>
              </div>
              <div className="fd-grid-2">
                {products.length > 0 ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const prod = products.find((p) => p.id === (reviewForm.productId || products[0].id));
                      if (!prod || !reviewForm.comment.trim()) return;
                      onAddReview({
                        productId: prod.id,
                        productName: prod.name,
                        reviewerName: currentUser?.name || profileForm.fullName || 'Marketplace Buyer',
                        rating: Number(reviewForm.rating),
                        comment: reviewForm.comment.trim(),
                      });
                      setReviewForm((prev) => ({ ...prev, comment: '' }));
                    }}
                    style={{ display: 'grid', gap: '0.8rem', alignContent: 'start' }}
                  >
                    <div className="form-group">
                      <label className="form-label">Select Product</label>
                      <select
                        className="form-select input-rounded"
                        value={reviewForm.productId || products[0].id}
                        onChange={(e) => setReviewForm({ ...reviewForm, productId: e.target.value })}
                      >
                        {products.map((p) => (
                          <option key={p.id} value={p.id}>{p.name}</option>
                        ))}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Rating</label>
                      <select
                        className="form-select input-rounded"
                        value={reviewForm.rating}
                        onChange={(e) => setReviewForm({ ...reviewForm, rating: e.target.value })}
                      >
                        <option value="5">5 - Excellent</option>
                        <option value="4">4 - Good</option>
                        <option value="3">3 - Average</option>
                        <option value="2">2 - Fair</option>
                        <option value="1">1 - Poor</option>
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Review</label>
                      <textarea
                        required
                        rows={3}
                        className="form-textarea input-rounded"
                        value={reviewForm.comment}
                        onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
                      />
                    </div>
                    <button type="submit" className="btn btn-primary" style={{ justifySelf: 'start' }}>
                      Publish Review
                    </button>
                  </form>
                ) : (
                  <p style={{ color: 'var(--ink-600)' }}>List or browse products first to leave a review.</p>
                )}

                <div style={{ display: 'grid', gap: '0.7rem', alignContent: 'start' }}>
                  {reviews.length === 0 ? (
                    <p style={{ margin: 0, color: 'var(--ink-600)' }}>No reviews submitted yet.</p>
                  ) : (
                    reviews.map((r) => (
                      <div key={r.id} style={{ padding: '0.85rem', borderRadius: 'var(--radius-md)', background: 'var(--cream-50)', border: '1px solid var(--border-soft)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}>
                          <span>{r.productName}</span>
                          <span style={{ color: 'var(--gold-600)' }}>★ {r.rating}/5</span>
                        </div>
                        <p style={{ margin: '0.35rem 0 0', fontSize: '0.86rem', color: 'var(--ink-600)' }}>{r.comment}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </section>
          )}

          {/* ================= PROFILE TAB ================= */}
          {activeTab === 'profile' && (
            <section className="fd-panel" style={{ maxWidth: 680 }}>
              <div className="fd-panel__head">
                <h2 className="fd-panel__title">Buyer Profile &amp; Saved Address</h2>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  onSaveBuyerProfile(profileForm);
                }}
                style={{ display: 'grid', gap: '0.9rem' }}
              >
                <div className="auth-row-2">
                  <div className="form-group">
                    <label className="form-label">Full Name</label>
                    <input className="form-input input-rounded" value={profileForm.fullName} onChange={(e) => setProfileForm({ ...profileForm, fullName: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Email</label>
                    <input type="email" className="form-input input-rounded" value={profileForm.email} onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })} />
                  </div>
                </div>
                <div className="auth-row-2">
                  <div className="form-group">
                    <label className="form-label">Mobile Number</label>
                    <input className="form-input input-rounded" value={profileForm.mobile} onChange={(e) => setProfileForm({ ...profileForm, mobile: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">City</label>
                    <input className="form-input input-rounded" value={profileForm.city} onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Street Address</label>
                  <input className="form-input input-rounded" value={profileForm.street} onChange={(e) => setProfileForm({ ...profileForm, street: e.target.value })} />
                </div>
                <div className="auth-row-2">
                  <div className="form-group">
                    <label className="form-label">State</label>
                    <input className="form-input input-rounded" value={profileForm.state} onChange={(e) => setProfileForm({ ...profileForm, state: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">PIN Code</label>
                    <input className="form-input input-rounded" value={profileForm.pin} onChange={(e) => setProfileForm({ ...profileForm, pin: e.target.value })} />
                  </div>
                </div>
                <button type="submit" className="btn btn-primary" style={{ justifySelf: 'start' }}>
                  Save Profile
                </button>
              </form>
            </section>
          )}

          {/* ================= SETTINGS TAB ================= */}
          {activeTab === 'settings' && (
            <section className="fd-panel" style={{ maxWidth: 600 }}>
              <div className="fd-panel__head">
                <h2 className="fd-panel__title">Buyer Settings</h2>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  onSaveSettings(settingsForm);
                }}
                style={{ display: 'grid', gap: '1rem' }}
              >
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.9rem', fontWeight: 600 }}>
                  <input
                    type="checkbox"
                    checked={settingsForm.orderUpdates}
                    onChange={(e) => setSettingsForm({ ...settingsForm, orderUpdates: e.target.checked })}
                    style={{ accentColor: 'var(--green-600)', width: 16, height: 16 }}
                  />
                  Receive order and delivery stage updates
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.9rem', fontWeight: 600 }}>
                  <input
                    type="checkbox"
                    checked={settingsForm.groupAlerts}
                    onChange={(e) => setSettingsForm({ ...settingsForm, groupAlerts: e.target.checked })}
                    style={{ accentColor: 'var(--green-600)', width: 16, height: 16 }}
                  />
                  Receive group buying target alerts
                </label>
                <button type="submit" className="btn btn-forest" style={{ justifySelf: 'start' }}>
                  Save Settings
                </button>
              </form>
            </section>
          )}
      <ConfirmDialog dialog={cancelDialog} onClose={() => setCancelDialog(null)} />
    </DashboardLayout>
  );
}
