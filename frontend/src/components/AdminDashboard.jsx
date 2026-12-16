import React, { useState, useMemo } from 'react';
import {
  LayoutDashboard,
  Users,
  BadgeCheck,
  Wrench,
  Package,
  Tags,
  ShoppingBag,
  CreditCard,
  UsersRound,
  FileSpreadsheet,
  CalendarCheck,
  Star,
  BarChart3,
  Settings,
  ArrowLeft,
  ShieldCheck,
  Sprout,
  Wallet,
  Clock,
  CheckCircle2,
  XCircle,
  Trash2,
  FileText,
} from 'lucide-react';
import { CATEGORIES } from '../data/marketplaceData';
import DashboardLayout from './DashboardLayout';
import ConfirmDialog from './ConfirmDialog';

const SIDEBAR_ITEMS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'users', label: 'Users', icon: Users },
  { id: 'farmer-verification', label: 'Farmer Verification', icon: BadgeCheck },
  { id: 'provider-verification', label: 'Service Provider Verification', icon: Wrench },
  { id: 'products', label: 'Products', icon: Package },
  { id: 'categories', label: 'Categories', icon: Tags },
  { id: 'orders', label: 'Orders', icon: ShoppingBag },
  { id: 'payments', label: 'Payments', icon: CreditCard },
  { id: 'group-purchases', label: 'Group Purchases', icon: UsersRound },
  { id: 'bulk-requests', label: 'Bulk Requests', icon: FileSpreadsheet },
  { id: 'service-bookings', label: 'Service Bookings', icon: CalendarCheck },
  { id: 'reviews', label: 'Reviews', icon: Star },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export default function AdminDashboard({
  users,
  onToggleUserStatus,
  farmers,
  onVerifyFarmer,
  serviceProviders,
  onVerifyProvider,
  products,
  onModerateProduct,
  onRemoveProduct,
  customCategories,
  onAddCategory,
  orders,
  bulkOrders,
  groupBuys,
  onRemoveGroupBuy,
  wholesaleRequests,
  serviceBookings,
  reviews,
  serviceReviews,
  onRemoveReview,
  adminSettings,
  onSaveAdminSettings,
  onBackToMarketplace,
}) {
  const [activeTab, setActiveTab] = useState('overview');

  // Filters
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('All');
  const [productSearch, setProductSearch] = useState('');
  const [newCategoryName, setNewCategoryName] = useState('');

  // Confirmation Dialog State
  const [confirmDialog, setConfirmDialog] = useState(null);
  // Settings draft
  const [settingsDraft, setSettingsDraft] = useState(adminSettings);

  const allCategories = useMemo(
    () => [...CATEGORIES.map((c) => c.name), ...customCategories],
    [customCategories]
  );

  const metrics = useMemo(() => {
    const totalUsers = users.length;
    const totalFarmers = Math.max(
      farmers.length,
      users.filter((u) => u.role === 'Farmer').length
    );
    const totalBuyers = users.filter(
      (u) => u.role === 'Consumer/Buyer' || u.role === 'Retailer/Wholesaler'
    ).length;
    const totalProviders = Math.max(
      serviceProviders.length,
      users.filter((u) => u.role === 'Agricultural Service Provider').length
    );
    const totalProducts = products.length;
    const totalOrders = orders.length + bulkOrders.length;

    const orderVolume = orders
      .filter((o) => o.deliveryStatus !== 'Rejected')
      .reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);
    const bulkVolume = bulkOrders
      .filter((o) => o.status !== 'Cancelled')
      .reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);
    const serviceVolume = serviceBookings
      .filter((b) => b.status === 'Confirmed' || b.status === 'Completed')
      .reduce((sum, b) => sum + Number(b.estimatedPrice || 0), 0);
    const totalTransactions = orderVolume + bulkVolume + serviceVolume;

    const pendingFarmers = farmers.filter(
      (f) => f.verificationStatus === 'Pending Verification'
    ).length;
    const pendingProviders = serviceProviders.filter(
      (p) => (p.verificationStatus || 'Pending Verification') === 'Pending Verification'
    ).length;
    const pendingVerifications = pendingFarmers + pendingProviders;

    return {
      totalUsers,
      totalFarmers,
      totalBuyers,
      totalProviders,
      totalProducts,
      totalOrders,
      totalTransactions,
      pendingVerifications,
      orderVolume,
      bulkVolume,
      serviceVolume,
    };
  }, [users, farmers, serviceProviders, products, orders, bulkOrders, serviceBookings]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return users.filter((u) => {
      if (userRoleFilter !== 'All' && u.role !== userRoleFilter) return false;
      if (q) {
        return (
          u.name.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          (u.location || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [users, userSearch, userRoleFilter]);

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    return products.filter((p) => {
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.farmerName.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    });
  }, [products, productSearch]);

  // Analytics datasets computed dynamically
  const userRoleDistribution = useMemo(() => {
    const roles = [
      'Farmer',
      'Consumer/Buyer',
      'Retailer/Wholesaler',
      'Agricultural Service Provider',
    ];
    const counts = roles.map((role) => ({
      label: role.replace('Agricultural ', ''),
      count: users.filter((u) => u.role === role).length,
    }));
    const maxCount = Math.max(1, ...counts.map((c) => c.count));
    return { counts, maxCount };
  }, [users]);

  const categoryChartData = useMemo(() => {
    const counts = allCategories.map((cat) => ({
      label: cat,
      count: products.filter((p) => p.category.toLowerCase() === cat.toLowerCase()).length,
    }));
    const maxCount = Math.max(1, ...counts.map((c) => c.count));
    return { counts, maxCount };
  }, [allCategories, products]);

  const orderTrendData = useMemo(() => {
    const map = new Map();
    [...orders, ...bulkOrders].forEach((o) => {
      const key = o.date || 'Today';
      map.set(key, (map.get(key) || 0) + 1);
    });
    const entries = Array.from(map.entries()).slice(-7);
    const maxCount = Math.max(1, ...entries.map(([, c]) => c));
    return { entries, maxCount };
  }, [orders, bulkOrders]);

  const handleTabSelect = (tabId) => {
    setActiveTab(tabId);
  };

  const askConfirm = ({ title, message, confirmLabel, onConfirm, destructive = false }) => {
    setConfirmDialog({ title, message, confirmLabel, onConfirm, destructive });
  };

  const allOrdersCombined = useMemo(() => {
    const retail = orders.map((o) => ({
      id: o.id,
      type: 'Retail',
      buyer: o.buyerName,
      items: o.productsSummary,
      amount: o.totalAmount,
      paymentStatus: o.paymentStatus,
      deliveryStatus: o.deliveryStatus,
      date: o.date,
    }));
    const bulk = bulkOrders.map((b) => ({
      id: b.id,
      type: 'Wholesale',
      buyer: 'Wholesale Buyer',
      items: `${b.productName} (${b.quantity} ${b.unit})`,
      amount: b.totalAmount,
      paymentStatus: b.status === 'Delivered' ? 'Paid' : 'Pending',
      deliveryStatus: b.status,
      date: b.date,
    }));
    return [...retail, ...bulk];
  }, [orders, bulkOrders]);

  const allPayments = useMemo(() => {
    const orderTxns = orders.map((o) => ({
      ref: o.transactionRef || o.id,
      orderId: o.id,
      method: o.paymentMethod || 'Marketplace Order',
      amount: o.totalAmount,
      status: o.paymentStatus,
      date: o.date,
    }));
    const bulkTxns = bulkOrders.map((b) => ({
      ref: `BLK-TXN-${b.id.slice(-4)}`,
      orderId: b.id,
      method: 'Wholesale Contract',
      amount: b.totalAmount,
      status: b.status === 'Delivered' ? 'Paid' : 'Pending',
      date: b.date,
    }));
    const srvTxns = serviceBookings.map((s) => ({
      ref: `SRV-TXN-${s.id.slice(-4)}`,
      orderId: s.id,
      method: 'Service Booking',
      amount: s.estimatedPrice || 0,
      status: s.status === 'Completed' ? 'Paid' : s.status,
      date: s.date,
    }));
    return [...orderTxns, ...bulkTxns, ...srvTxns];
  }, [orders, bulkOrders, serviceBookings]);

  const sidebarItemsWithBadges = SIDEBAR_ITEMS.map((item) => ({
    ...item,
    badge:
      item.id === 'farmer-verification'
        ? farmers.filter((f) => f.verificationStatus === 'Pending Verification').length
        : item.id === 'provider-verification'
          ? serviceProviders.filter(
              (p) => (p.verificationStatus || 'Pending Verification') === 'Pending Verification'
            ).length
          : 0,
  }));

  return (
    <DashboardLayout
      workspaceTitle="Admin Control Center"
      sidebarLabel="Admin Dashboard Sidebar"
      sidebarItems={sidebarItemsWithBadges}
      activeTab={activeTab}
      onSelectTab={handleTabSelect}
      headerSubtitle="Platform Governance • Public Admin Registration Disabled"
      headerActions={
        <>
          <span className="badge badge-forest">
            <ShieldCheck size={13} /> Admin Workspace
          </span>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onBackToMarketplace}>
            <ArrowLeft size={15} /> Storefront
          </button>
        </>
      }
      backLabel="Back to Storefront"
      onBack={onBackToMarketplace}
    >
          {/* ================= OVERVIEW TAB ================= */}
          {activeTab === 'overview' && (
            <>
              <div className="fd-kpi-grid fd-kpi-grid--4">
                <div className="fd-kpi-card">
                  <div className="fd-kpi-card__top">
                    <span className="fd-kpi-card__label">Total Registered Users</span>
                    <div className="fd-kpi-card__icon"><Users size={18} /></div>
                  </div>
                  <div className="fd-kpi-card__val tabular-nums">{metrics.totalUsers}</div>
                </div>

                <div className="fd-kpi-card">
                  <div className="fd-kpi-card__top">
                    <span className="fd-kpi-card__label">Total Farmers</span>
                    <div className="fd-kpi-card__icon"><Sprout size={18} /></div>
                  </div>
                  <div className="fd-kpi-card__val tabular-nums">{metrics.totalFarmers}</div>
                </div>

                <div className="fd-kpi-card">
                  <div className="fd-kpi-card__top">
                    <span className="fd-kpi-card__label">Total Buyers</span>
                    <div className="fd-kpi-card__icon"><ShoppingBag size={18} /></div>
                  </div>
                  <div className="fd-kpi-card__val tabular-nums">{metrics.totalBuyers}</div>
                </div>

                <div className="fd-kpi-card">
                  <div className="fd-kpi-card__top">
                    <span className="fd-kpi-card__label">Total Service Providers</span>
                    <div className="fd-kpi-card__icon"><Wrench size={18} /></div>
                  </div>
                  <div className="fd-kpi-card__val tabular-nums">{metrics.totalProviders}</div>
                </div>

                <div className="fd-kpi-card">
                  <div className="fd-kpi-card__top">
                    <span className="fd-kpi-card__label">Total Products</span>
                    <div className="fd-kpi-card__icon"><Package size={18} /></div>
                  </div>
                  <div className="fd-kpi-card__val tabular-nums">{metrics.totalProducts}</div>
                </div>

                <div className="fd-kpi-card">
                  <div className="fd-kpi-card__top">
                    <span className="fd-kpi-card__label">Total Orders</span>
                    <div className="fd-kpi-card__icon"><ShoppingBag size={18} /></div>
                  </div>
                  <div className="fd-kpi-card__val tabular-nums">{metrics.totalOrders}</div>
                </div>

                <div className="fd-kpi-card">
                  <div className="fd-kpi-card__top">
                    <span className="fd-kpi-card__label">Platform Transactions</span>
                    <div className="fd-kpi-card__icon"><Wallet size={18} /></div>
                  </div>
                  <div className="fd-kpi-card__val tabular-nums">
                    ₹{metrics.totalTransactions.toLocaleString('en-IN')}
                  </div>
                </div>

                <div className="fd-kpi-card">
                  <div className="fd-kpi-card__top">
                    <span className="fd-kpi-card__label">Pending Verifications</span>
                    <div className="fd-kpi-card__icon"><Clock size={18} /></div>
                  </div>
                  <div className="fd-kpi-card__val tabular-nums">{metrics.pendingVerifications}</div>
                </div>
              </div>

              <div className="fd-grid-2">
                <section className="fd-panel">
                  <div className="fd-panel__head">
                    <h2 className="fd-panel__title">Verification Queue</h2>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => handleTabSelect('farmer-verification')}>
                      Review All →
                    </button>
                  </div>
                  {metrics.pendingVerifications === 0 ? (
                    <p style={{ margin: 0, color: 'var(--ink-600)' }}>No pending farmer or service provider verifications.</p>
                  ) : (
                    <div style={{ display: 'grid', gap: '0.65rem' }}>
                      {farmers
                        .filter((f) => f.verificationStatus === 'Pending Verification')
                        .slice(0, 3)
                        .map((f) => (
                          <div key={f.id} className="fd-alert-row">
                            <div>
                              <strong style={{ color: 'var(--forest-900)' }}>{f.name}</strong>
                              <div style={{ fontSize: '0.78rem', color: 'var(--ink-600)' }}>
                                Farmer • {f.location}
                              </div>
                            </div>
                            <button type="button" className="btn btn-primary btn-sm" onClick={() => handleTabSelect('farmer-verification')}>
                              Verify
                            </button>
                          </div>
                        ))}
                      {serviceProviders
                        .filter((p) => (p.verificationStatus || 'Pending Verification') === 'Pending Verification')
                        .slice(0, 3)
                        .map((p) => (
                          <div key={p.id} className="fd-alert-row">
                            <div>
                              <strong style={{ color: 'var(--forest-900)' }}>{p.providerName}</strong>
                              <div style={{ fontSize: '0.78rem', color: 'var(--ink-600)' }}>
                                {p.serviceCategory} • {p.location}
                              </div>
                            </div>
                            <button type="button" className="btn btn-primary btn-sm" onClick={() => handleTabSelect('provider-verification')}>
                              Verify
                            </button>
                          </div>
                        ))}
                    </div>
                  )}
                </section>

                <section className="fd-panel">
                  <div className="fd-panel__head">
                    <h2 className="fd-panel__title">Recent Platform Orders</h2>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => handleTabSelect('orders')}>
                      All Orders →
                    </button>
                  </div>
                  {allOrdersCombined.length === 0 ? (
                    <p style={{ margin: 0, color: 'var(--ink-600)' }}>No platform orders recorded yet.</p>
                  ) : (
                    <div className="price-table-wrap" style={{ boxShadow: 'none' }}>
                      <table className="price-table" style={{ minWidth: 420 }}>
                        <thead>
                          <tr>
                            <th>Order ID</th>
                            <th>Type</th>
                            <th>Amount</th>
                            <th>Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {allOrdersCombined.slice(0, 5).map((ord) => (
                            <tr key={ord.id}>
                              <td className="tabular-nums" style={{ fontWeight: 700 }}>{ord.id}</td>
                              <td>{ord.type}</td>
                              <td className="tabular-nums">₹{Number(ord.amount).toLocaleString('en-IN')}</td>
                              <td><span className="badge badge-green">{ord.deliveryStatus}</span></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>
              </div>
            </>
          )}

          {/* ================= 1. USER MANAGEMENT TAB ================= */}
          {activeTab === 'users' && (
            <section className="fd-panel">
              <div className="fd-panel__head">
                <h2 className="fd-panel__title">User Management ({filteredUsers.length})</h2>
                <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
                  <input
                    type="search"
                    className="form-input"
                    style={{ width: 220 }}
                    placeholder="Search name, email, location..."
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                  />
                  <select
                    className="form-select"
                    style={{ width: 'auto' }}
                    value={userRoleFilter}
                    onChange={(e) => setUserRoleFilter(e.target.value)}
                    aria-label="Filter by account type"
                  >
                    <option value="All">All Account Types</option>
                    <option value="Farmer">Farmer</option>
                    <option value="Consumer/Buyer">Consumer/Buyer</option>
                    <option value="Retailer/Wholesaler">Retailer/Wholesaler</option>
                    <option value="Agricultural Service Provider">Agricultural Service Provider</option>
                  </select>
                </div>
              </div>

              {filteredUsers.length === 0 ? (
                <div className="empty-state">
                  <p className="empty-state__desc">
                    {users.length === 0
                      ? 'No registered accounts yet. Users created via the Registration page appear here.'
                      : 'No users matched your search or account type filter.'}
                  </p>
                </div>
              ) : (
                <div className="price-table-wrap" style={{ boxShadow: 'none' }}>
                  <table className="price-table">
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Email &amp; Mobile</th>
                        <th>Location</th>
                        <th>Account Type</th>
                        <th>Status</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredUsers.map((u) => {
                        const isDeactivated = u.accountStatus === 'Deactivated';
                        return (
                          <tr key={u.id}>
                            <td style={{ fontWeight: 700, color: 'var(--forest-900)' }}>{u.name}</td>
                            <td>
                              <div>{u.email}</div>
                              <div style={{ fontSize: '0.78rem', color: 'var(--ink-600)' }}>{u.mobile}</div>
                            </td>
                            <td>{u.location || '—'}</td>
                            <td><span className="badge badge-cream">{u.role}</span></td>
                            <td>
                              <span className={`badge ${isDeactivated ? 'badge-gold' : 'badge-green'}`}>
                                {isDeactivated ? 'Deactivated' : 'Active'}
                              </span>
                            </td>
                            <td>
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={() =>
                                  askConfirm({
                                    title: isDeactivated ? 'Activate Account' : 'Deactivate Account',
                                    message: `Are you sure you want to ${isDeactivated ? 'activate' : 'deactivate'} the account for ${u.name}?`,
                                    confirmLabel: isDeactivated ? 'Activate Account' : 'Deactivate Account',
                                    destructive: !isDeactivated,
                                    onConfirm: () => onToggleUserStatus(u.id),
                                  })
                                }
                              >
                                {isDeactivated ? 'Activate' : 'Deactivate'}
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
          )}

          {/* ================= 2. FARMER VERIFICATION TAB ================= */}
          {activeTab === 'farmer-verification' && (
            <section className="fd-panel">
              <div className="fd-panel__head">
                <h2 className="fd-panel__title">Farmer Verification ({farmers.length})</h2>
              </div>
              {farmers.length === 0 ? (
                <div className="empty-state">
                  <p className="empty-state__desc">No farmer profiles submitted for verification yet.</p>
                </div>
              ) : (
                <div className="price-table-wrap" style={{ boxShadow: 'none' }}>
                  <table className="price-table">
                    <thead>
                      <tr>
                        <th>Farmer Details</th>
                        <th>Main Crops</th>
                        <th>Submitted Documents</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {farmers.map((f) => (
                        <tr key={f.id}>
                          <td>
                            <div style={{ fontWeight: 700, color: 'var(--forest-900)' }}>{f.name}</div>
                            <div style={{ fontSize: '0.8rem', color: 'var(--ink-600)' }}>
                              {f.farmName ? `${f.farmName} • ` : ''}{f.location}
                            </div>
                          </td>
                          <td>{f.mainCrops?.join(', ') || '—'}</td>
                          <td>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: '0.84rem' }}>
                              <FileText size={14} color="var(--green-600)" />
                              {f.submittedDocument || f.bio || 'Verification details submitted'}
                            </span>
                          </td>
                          <td>
                            <span className={`badge ${f.verificationStatus === 'Rejected' ? 'badge-cream' : 'badge-green'}`}>
                              {f.verificationStatus}
                            </span>
                          </td>
                          <td>
                            <div style={{ display: 'flex', gap: '0.4rem' }}>
                              <button
                                type="button"
                                className="btn btn-primary btn-sm"
                                onClick={() =>
                                  askConfirm({
                                    title: 'Approve Farmer Verification',
                                    message: `Mark ${f.name} as a Verified Producer across HarvestHub?`,
                                    confirmLabel: 'Approve Farmer',
                                    onConfirm: () => onVerifyFarmer(f.id, 'Verified Producer'),
                                  })
                                }
                              >
                                <CheckCircle2 size={14} /> Approve
                              </button>
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={() =>
                                  askConfirm({
                                    title: 'Reject Farmer Verification',
                                    message: `Reject verification for ${f.name}?`,
                                    confirmLabel: 'Reject Verification',
                                    destructive: true,
                                    onConfirm: () => onVerifyFarmer(f.id, 'Rejected'),
                                  })
                                }
                              >
                                <XCircle size={14} /> Reject
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {/* ================= 3. SERVICE PROVIDER VERIFICATION TAB ================= */}
          {activeTab === 'provider-verification' && (
            <section className="fd-panel">
              <div className="fd-panel__head">
                <h2 className="fd-panel__title">Service Provider Verification ({serviceProviders.length})</h2>
              </div>
              {serviceProviders.length === 0 ? (
                <div className="empty-state">
                  <p className="empty-state__desc">No agricultural service providers listed for verification yet.</p>
                </div>
              ) : (
                <div className="price-table-wrap" style={{ boxShadow: 'none' }}>
                  <table className="price-table">
                    <thead>
                      <tr>
                        <th>Provider Details</th>
                        <th>Service Information</th>
                        <th>Rate &amp; Equipment</th>
                        <th>Verification Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {serviceProviders.map((sp) => {
                        const vStatus = sp.verificationStatus || 'Pending Verification';
                        return (
                          <tr key={sp.id}>
                            <td>
                              <div style={{ fontWeight: 700, color: 'var(--forest-900)' }}>{sp.providerName}</div>
                              <div style={{ fontSize: '0.8rem', color: 'var(--ink-600)' }}>{sp.location}</div>
                            </td>
                            <td>
                              <div style={{ fontWeight: 600 }}>{sp.serviceName || sp.serviceCategory}</div>
                              <div style={{ fontSize: '0.78rem', color: 'var(--ink-600)' }}>{sp.serviceCategory}</div>
                            </td>
                            <td>
                              <div>{sp.rate}</div>
                              {sp.equipment && <div style={{ fontSize: '0.78rem', color: 'var(--ink-600)' }}>{sp.equipment}</div>}
                            </td>
                            <td>
                              <span className={`badge ${vStatus === 'Rejected' ? 'badge-cream' : 'badge-green'}`}>
                                {vStatus}
                              </span>
                            </td>
                            <td>
                              <div style={{ display: 'flex', gap: '0.4rem' }}>
                                <button
                                  type="button"
                                  className="btn btn-primary btn-sm"
                                  onClick={() =>
                                    askConfirm({
                                      title: 'Approve Service Provider',
                                      message: `Approve ${sp.providerName} (${sp.serviceCategory}) as a verified service provider?`,
                                      confirmLabel: 'Approve Provider',
                                      onConfirm: () => onVerifyProvider(sp.id, 'Verified Provider'),
                                    })
                                  }
                                >
                                  <CheckCircle2 size={14} /> Approve
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-secondary btn-sm"
                                  onClick={() =>
                                    askConfirm({
                                      title: 'Reject Service Provider',
                                      message: `Reject verification for ${sp.providerName}?`,
                                      confirmLabel: 'Reject Provider',
                                      destructive: true,
                                      onConfirm: () => onVerifyProvider(sp.id, 'Rejected'),
                                    })
                                  }
                                >
                                  <XCircle size={14} /> Reject
                                </button>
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
          )}

          {/* ================= 4. PRODUCT MANAGEMENT TAB ================= */}
          {activeTab === 'products' && (
            <section className="fd-panel">
              <div className="fd-panel__head">
                <h2 className="fd-panel__title">Product Moderation ({filteredProducts.length})</h2>
                <input
                  type="search"
                  className="form-input"
                  style={{ width: 240 }}
                  placeholder="Search product, farmer, category..."
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                />
              </div>

              {filteredProducts.length === 0 ? (
                <div className="empty-state">
                  <p className="empty-state__desc">No product listings to moderate yet.</p>
                </div>
              ) : (
                <div className="price-table-wrap" style={{ boxShadow: 'none' }}>
                  <table className="price-table">
                    <thead>
                      <tr>
                        <th>Product</th>
                        <th>Category</th>
                        <th>Farmer</th>
                        <th>Price &amp; Stock</th>
                        <th>Moderation Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredProducts.map((p) => {
                        const modStatus = p.moderationStatus || 'Approved';
                        return (
                          <tr key={p.id}>
                            <td>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                                <img
                                  src={p.images?.[0] || p.image}
                                  alt={p.name}
                                  style={{ width: 44, height: 44, borderRadius: 8, objectFit: 'cover' }}
                                />
                                <div>
                                  <div style={{ fontWeight: 700, color: 'var(--forest-900)' }}>{p.name}</div>
                                  <span className="badge badge-gold">{p.qualityGrade}</span>
                                </div>
                              </div>
                            </td>
                            <td>{p.category}</td>
                            <td>{p.farmerName}</td>
                            <td className="tabular-nums">
                              ₹{Number(p.price).toLocaleString('en-IN')}/{p.unit} • {p.availableQty} {p.unit}
                            </td>
                            <td>
                              <span className={`badge ${modStatus === 'Flagged' ? 'badge-gold' : 'badge-green'}`}>
                                {modStatus}
                              </span>
                            </td>
                            <td>
                              <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                                <button
                                  type="button"
                                  className="btn btn-primary btn-sm"
                                  onClick={() => onModerateProduct(p.id, 'Approved')}
                                >
                                  Approve
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-secondary btn-sm"
                                  onClick={() => onModerateProduct(p.id, 'Flagged')}
                                >
                                  Flag
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-ghost btn-sm"
                                  style={{ color: 'var(--danger-600)' }}
                                  onClick={() =>
                                    askConfirm({
                                      title: 'Remove Product Listing',
                                      message: `Permanently remove "${p.name}" from the marketplace?`,
                                      confirmLabel: 'Remove Listing',
                                      destructive: true,
                                      onConfirm: () => onRemoveProduct(p.id),
                                    })
                                  }
                                  aria-label={`Remove ${p.name}`}
                                >
                                  <Trash2 size={15} />
                                </button>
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
          )}

          {/* ================= CATEGORIES TAB ================= */}
          {activeTab === 'categories' && (
            <section className="fd-panel">
              <div className="fd-panel__head">
                <h2 className="fd-panel__title">Marketplace Categories ({allCategories.length})</h2>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!newCategoryName.trim()) return;
                    onAddCategory(newCategoryName.trim());
                    setNewCategoryName('');
                  }}
                  style={{ display: 'flex', gap: '0.5rem' }}
                >
                  <input
                    className="form-input"
                    placeholder="Add category name..."
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                  />
                  <button type="submit" className="btn btn-primary btn-sm">Add Category</button>
                </form>
              </div>
              <div className="price-table-wrap" style={{ boxShadow: 'none' }}>
                <table className="price-table">
                  <thead>
                    <tr>
                      <th>Category Name</th>
                      <th>Listings Count</th>
                      <th>Type</th>
                    </tr>
                  </thead>
                  <tbody>
                    {allCategories.map((cat) => {
                      const count = products.filter((p) => p.category.toLowerCase() === cat.toLowerCase()).length;
                      const isCore = CATEGORIES.some((c) => c.name === cat);
                      return (
                        <tr key={cat}>
                          <td style={{ fontWeight: 700, color: 'var(--forest-900)' }}>{cat}</td>
                          <td className="tabular-nums">{count}</td>
                          <td><span className="badge badge-cream">{isCore ? 'Core Category' : 'Custom'}</span></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* ================= 5. ORDER MANAGEMENT TAB ================= */}
          {activeTab === 'orders' && (
            <section className="fd-panel">
              <div className="fd-panel__head">
                <h2 className="fd-panel__title">All Platform Orders ({allOrdersCombined.length})</h2>
              </div>
              {allOrdersCombined.length === 0 ? (
                <p style={{ margin: 0, color: 'var(--ink-600)' }}>No retail or bulk orders recorded yet.</p>
              ) : (
                <div className="price-table-wrap" style={{ boxShadow: 'none' }}>
                  <table className="price-table">
                    <thead>
                      <tr>
                        <th>Order ID</th>
                        <th>Channel</th>
                        <th>Buyer</th>
                        <th>Items</th>
                        <th>Amount</th>
                        <th>Payment Status</th>
                        <th>Delivery Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {allOrdersCombined.map((ord) => (
                        <tr key={ord.id}>
                          <td className="tabular-nums" style={{ fontWeight: 700 }}>{ord.id}</td>
                          <td><span className="badge badge-cream">{ord.type}</span></td>
                          <td>{ord.buyer}</td>
                          <td>{ord.items}</td>
                          <td className="tabular-nums" style={{ fontWeight: 700 }}>₹{Number(ord.amount).toLocaleString('en-IN')}</td>
                          <td><span className="badge badge-gold">{ord.paymentStatus}</span></td>
                          <td><span className="badge badge-green">{ord.deliveryStatus}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {/* ================= PAYMENTS TAB ================= */}
          {activeTab === 'payments' && (
            <section className="fd-panel">
              <div className="fd-panel__head">
                <h2 className="fd-panel__title">Platform Payments ({allPayments.length})</h2>
                <span className="badge badge-green tabular-nums">
                  Total Volume: ₹{metrics.totalTransactions.toLocaleString('en-IN')}
                </span>
              </div>
              {allPayments.length === 0 ? (
                <p style={{ margin: 0, color: 'var(--ink-600)' }}>No payment records yet.</p>
              ) : (
                <div className="price-table-wrap" style={{ boxShadow: 'none' }}>
                  <table className="price-table">
                    <thead>
                      <tr>
                        <th>Transaction Ref</th>
                        <th>Order / Booking ID</th>
                        <th>Method / Source</th>
                        <th>Amount</th>
                        <th>Status</th>
                        <th>Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {allPayments.map((tx, idx) => (
                        <tr key={`${tx.ref}-${idx}`}>
                          <td className="tabular-nums" style={{ fontWeight: 700 }}>{tx.ref}</td>
                          <td className="tabular-nums">{tx.orderId}</td>
                          <td>{tx.method}</td>
                          <td className="tabular-nums" style={{ fontWeight: 700 }}>₹{Number(tx.amount).toLocaleString('en-IN')}</td>
                          <td><span className="badge badge-green">{tx.status}</span></td>
                          <td className="tabular-nums">{tx.date || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {/* ================= GROUP PURCHASES TAB ================= */}
          {activeTab === 'group-purchases' && (
            <section className="fd-panel">
              <div className="fd-panel__head">
                <h2 className="fd-panel__title">Group Purchases ({groupBuys.length})</h2>
              </div>
              {groupBuys.length === 0 ? (
                <p style={{ margin: 0, color: 'var(--ink-600)' }}>No group buying pools active.</p>
              ) : (
                <div className="price-table-wrap" style={{ boxShadow: 'none' }}>
                  <table className="price-table">
                    <thead>
                      <tr>
                        <th>Pool Title</th>
                        <th>Farmer</th>
                        <th>Progress</th>
                        <th>Unit Price</th>
                        <th>Participants</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {groupBuys.map((gb) => (
                        <tr key={gb.id}>
                          <td style={{ fontWeight: 700 }}>{gb.title}</td>
                          <td>{gb.farmerName}</td>
                          <td className="tabular-nums">{gb.joinedQty} / {gb.requiredQty} {gb.unit}</td>
                          <td className="tabular-nums">₹{Number(gb.groupPrice).toLocaleString('en-IN')}/{gb.unit}</td>
                          <td className="tabular-nums">{gb.membersJoined}</td>
                          <td>
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              style={{ color: 'var(--danger-600)' }}
                              onClick={() =>
                                askConfirm({
                                  title: 'Remove Group Pool',
                                  message: `Remove group buying pool "${gb.title}"?`,
                                  confirmLabel: 'Remove Pool',
                                  destructive: true,
                                  onConfirm: () => onRemoveGroupBuy(gb.id),
                                })
                              }
                            >
                              <Trash2 size={14} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {/* ================= BULK REQUESTS TAB ================= */}
          {activeTab === 'bulk-requests' && (
            <section className="fd-panel">
              <div className="fd-panel__head">
                <h2 className="fd-panel__title">Bulk Requests &amp; Quotations ({wholesaleRequests.length})</h2>
              </div>
              {wholesaleRequests.length === 0 ? (
                <p style={{ margin: 0, color: 'var(--ink-600)' }}>No wholesale quotation requests submitted yet.</p>
              ) : (
                <div className="price-table-wrap" style={{ boxShadow: 'none' }}>
                  <table className="price-table">
                    <thead>
                      <tr>
                        <th>Product</th>
                        <th>Buyer</th>
                        <th>Quantity</th>
                        <th>Target Price</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {wholesaleRequests.map((req) => (
                        <tr key={req.id}>
                          <td style={{ fontWeight: 700 }}>{req.productName}</td>
                          <td>{req.buyerName}</td>
                          <td className="tabular-nums">{req.quantity} {req.unit}</td>
                          <td className="tabular-nums">{req.targetPrice ? `₹${req.targetPrice}/${req.unit}` : 'Open'}</td>
                          <td><span className="badge badge-green">{req.status || 'Pending Quote'}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {/* ================= SERVICE BOOKINGS TAB ================= */}
          {activeTab === 'service-bookings' && (
            <section className="fd-panel">
              <div className="fd-panel__head">
                <h2 className="fd-panel__title">Service Bookings ({serviceBookings.length})</h2>
              </div>
              {serviceBookings.length === 0 ? (
                <p style={{ margin: 0, color: 'var(--ink-600)' }}>No agricultural service bookings yet.</p>
              ) : (
                <div className="price-table-wrap" style={{ boxShadow: 'none' }}>
                  <table className="price-table">
                    <thead>
                      <tr>
                        <th>Booking ID</th>
                        <th>Service</th>
                        <th>Provider</th>
                        <th>Farmer</th>
                        <th>Date</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {serviceBookings.map((b) => (
                        <tr key={b.id}>
                          <td className="tabular-nums" style={{ fontWeight: 700 }}>{b.id}</td>
                          <td style={{ fontWeight: 600 }}>{b.serviceName}</td>
                          <td>{b.providerName}</td>
                          <td>{b.farmerName}</td>
                          <td className="tabular-nums">{b.date}</td>
                          <td><span className="badge badge-green">{b.status}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {/* ================= REVIEWS MODERATION TAB ================= */}
          {activeTab === 'reviews' && (
            <section className="fd-panel">
              <div className="fd-panel__head">
                <h2 className="fd-panel__title">
                  Reviews Moderation ({reviews.length + serviceReviews.length})
                </h2>
              </div>
              {reviews.length + serviceReviews.length === 0 ? (
                <p style={{ margin: 0, color: 'var(--ink-600)' }}>No product or service reviews submitted yet.</p>
              ) : (
                <div style={{ display: 'grid', gap: '0.75rem' }}>
                  {reviews.map((r) => (
                    <div key={r.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', padding: '0.9rem', borderRadius: 'var(--radius-md)', background: 'var(--cream-50)', border: '1px solid var(--border-soft)' }}>
                      <div>
                        <div style={{ fontWeight: 700 }}>{r.reviewerName} • Product: {r.productName} (★ {r.rating}/5)</div>
                        <p style={{ margin: '0.25rem 0 0', fontSize: '0.86rem', color: 'var(--ink-600)' }}>{r.comment}</p>
                      </div>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        style={{ color: 'var(--danger-600)' }}
                        onClick={() =>
                          askConfirm({
                            title: 'Remove Review',
                            message: `Remove review by ${r.reviewerName}?`,
                            confirmLabel: 'Remove Review',
                            destructive: true,
                            onConfirm: () => onRemoveReview('product', r.id),
                          })
                        }
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  ))}
                  {serviceReviews.map((sr) => (
                    <div key={sr.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', padding: '0.9rem', borderRadius: 'var(--radius-md)', background: 'var(--cream-50)', border: '1px solid var(--border-soft)' }}>
                      <div>
                        <div style={{ fontWeight: 700 }}>{sr.reviewerName} • Service: {sr.serviceName} (★ {sr.rating}/5)</div>
                        <p style={{ margin: '0.25rem 0 0', fontSize: '0.86rem', color: 'var(--ink-600)' }}>{sr.comment}</p>
                      </div>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        style={{ color: 'var(--danger-600)' }}
                        onClick={() =>
                          askConfirm({
                            title: 'Remove Service Review',
                            message: `Remove review by ${sr.reviewerName}?`,
                            confirmLabel: 'Remove Review',
                            destructive: true,
                            onConfirm: () => onRemoveReview('service', sr.id),
                          })
                        }
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* ================= 6. ANALYTICS TAB ================= */}
          {activeTab === 'analytics' && (
            <div style={{ display: 'grid', gap: '1.5rem' }}>
              <div className="fd-kpi-grid fd-kpi-grid--4">
                <div className="fd-kpi-card">
                  <span className="fd-kpi-card__label">Gross Transaction Volume</span>
                  <div className="fd-kpi-card__val tabular-nums">₹{metrics.totalTransactions.toLocaleString('en-IN')}</div>
                </div>
                <div className="fd-kpi-card">
                  <span className="fd-kpi-card__label">Retail Order Volume</span>
                  <div className="fd-kpi-card__val tabular-nums">₹{metrics.orderVolume.toLocaleString('en-IN')}</div>
                </div>
                <div className="fd-kpi-card">
                  <span className="fd-kpi-card__label">Wholesale Contract Volume</span>
                  <div className="fd-kpi-card__val tabular-nums">₹{metrics.bulkVolume.toLocaleString('en-IN')}</div>
                </div>
                <div className="fd-kpi-card">
                  <span className="fd-kpi-card__label">Service Booking Volume</span>
                  <div className="fd-kpi-card__val tabular-nums">₹{metrics.serviceVolume.toLocaleString('en-IN')}</div>
                </div>
              </div>

              <div className="fd-grid-2">
                <section className="fd-panel">
                  <div className="fd-panel__head">
                    <h2 className="fd-panel__title">User Growth by Role</h2>
                    <span className="badge badge-green">{users.length} total users</span>
                  </div>
                  <div className="fd-chart" role="img" aria-label="User role breakdown chart">
                    {userRoleDistribution.counts.map((item) => {
                      const pct = Math.max(8, Math.round((item.count / userRoleDistribution.maxCount) * 100));
                      return (
                        <div key={item.label} className="fd-chart-col">
                          <span className="tabular-nums" style={{ fontSize: '0.78rem', fontWeight: 700 }}>{item.count}</span>
                          <div className="fd-chart-bar" style={{ height: `${item.count === 0 ? 6 : pct}%` }} />
                          <span style={{ fontSize: '0.7rem', color: 'var(--ink-600)', textAlign: 'center' }}>{item.label}</span>
                        </div>
                      );
                    })}
                  </div>
                </section>

                <section className="fd-panel">
                  <div className="fd-panel__head">
                    <h2 className="fd-panel__title">Product Category Chart</h2>
                    <span className="badge badge-green">{products.length} listings</span>
                  </div>
                  <div className="fd-chart" role="img" aria-label="Product category chart">
                    {categoryChartData.counts.map((item) => {
                      const pct = Math.max(8, Math.round((item.count / categoryChartData.maxCount) * 100));
                      return (
                        <div key={item.label} className="fd-chart-col">
                          <span className="tabular-nums" style={{ fontSize: '0.78rem', fontWeight: 700 }}>{item.count}</span>
                          <div className="fd-chart-bar" style={{ height: `${item.count === 0 ? 6 : pct}%` }} />
                          <span style={{ fontSize: '0.68rem', color: 'var(--ink-600)', textAlign: 'center' }}>{item.label}</span>
                        </div>
                      );
                    })}
                  </div>
                </section>
              </div>

              <section className="fd-panel">
                <div className="fd-panel__head">
                  <h2 className="fd-panel__title">Order Trends</h2>
                  <span className="badge badge-cream">{metrics.totalOrders} total orders</span>
                </div>
                {orderTrendData.entries.length === 0 ? (
                  <p style={{ margin: 0, color: 'var(--ink-600)' }}>
                    No order trend data yet. Order counts by date will appear here as orders are placed.
                  </p>
                ) : (
                  <div className="fd-chart" role="img" aria-label="Order trend chart">
                    {orderTrendData.entries.map(([dateLabel, count]) => {
                      const pct = Math.max(10, Math.round((count / orderTrendData.maxCount) * 100));
                      return (
                        <div key={dateLabel} className="fd-chart-col">
                          <span className="tabular-nums" style={{ fontSize: '0.78rem', fontWeight: 700 }}>{count}</span>
                          <div className="fd-chart-bar" style={{ height: `${pct}%` }} />
                          <span style={{ fontSize: '0.74rem', color: 'var(--ink-600)' }}>{dateLabel}</span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>
          )}

          {/* ================= SETTINGS TAB ================= */}
          {activeTab === 'settings' && (
            <section className="fd-panel" style={{ maxWidth: 640 }}>
              <div className="fd-panel__head">
                <h2 className="fd-panel__title">Platform Settings</h2>
              </div>
              <div className="alert-banner alert-banner--success" style={{ marginBottom: '1rem' }}>
                <ShieldCheck size={18} style={{ flexShrink: 0, marginTop: 1 }} />
                <span>
                  Admin access is restricted and cannot be self-registered through public registration forms.
                </span>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  onSaveAdminSettings(settingsDraft);
                }}
                style={{ display: 'grid', gap: '1rem' }}
              >
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', fontSize: '0.9rem', fontWeight: 600 }}>
                  <input
                    type="checkbox"
                    checked={settingsDraft.requireFarmerDocs}
                    onChange={(e) => setSettingsDraft({ ...settingsDraft, requireFarmerDocs: e.target.checked })}
                    style={{ accentColor: 'var(--green-600)', width: 16, height: 16 }}
                  />
                  Require verification document upload for Farmer registration
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', fontSize: '0.9rem', fontWeight: 600 }}>
                  <input
                    type="checkbox"
                    checked={settingsDraft.moderateNewListings}
                    onChange={(e) => setSettingsDraft({ ...settingsDraft, moderateNewListings: e.target.checked })}
                    style={{ accentColor: 'var(--green-600)', width: 16, height: 16 }}
                  />
                  Flag new listings for admin moderation review
                </label>
                <button type="submit" className="btn btn-forest" style={{ justifySelf: 'start' }}>
                  Save Platform Settings
                </button>
              </form>
            </section>
          )}
      <ConfirmDialog dialog={confirmDialog} onClose={() => setConfirmDialog(null)} />
    </DashboardLayout>
  );
}
