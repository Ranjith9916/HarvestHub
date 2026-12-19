import React, { useState, useMemo } from 'react';
import {
  LayoutDashboard,
  Package,
  PlusCircle,
  CalendarClock,
  ShoppingBag,
  Wallet,
  BookmarkCheck,
  Users,
  UserCircle,
  Settings,
  ArrowLeft,
  AlertTriangle,
  TrendingUp,
  Star,
  CheckCircle2,
  XCircle,
  Trash2,
  PauseCircle,
  PlayCircle,
  Upload,
  Pencil,
  Bell,
} from 'lucide-react';
import { CATEGORIES, PRODUCT_IMAGE_PRESETS } from '../data/marketplaceData';
import DashboardLayout from './DashboardLayout';
import ConfirmDialog from './ConfirmDialog';
import EditProductModal from './EditProductModal';

const SIDEBAR_ITEMS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'my-products', label: 'My Products', icon: Package },
  { id: 'add-product', label: 'Add New Product', icon: PlusCircle },
  { id: 'orders', label: 'Orders', icon: ShoppingBag },
  { id: 'earnings', label: 'Earnings', icon: Wallet },
  { id: 'profile', label: 'Profile', icon: UserCircle },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export default function FarmerDashboard({
  currentUser,
  products,
  onAddProduct,
  onUpdateProduct,
  onToggleProductStatus,
  onDeleteProduct,
  upcomingHarvests,
  onAddHarvest,
  onToggleHarvestAvailability,
  preBookings,
  onUpdateReservationStatus,
  orders,
  onUpdateOrderStatus,
  onVerifyCancellation,
  groupBuys,
  onOpenModal,
  reviews,
  farmerProfile,
  onSaveFarmerProfile,
  settings,
  onSaveSettings,
  onBackToMarketplace,
}) {
  const [activeTab, setActiveTab] = useState('overview');
  const [productSearch, setProductSearch] = useState('');
  const [confirmDialog, setConfirmDialog] = useState(null);
  const [editingProduct, setEditingProduct] = useState(null);

  // Add Product Form State
  const [prodForm, setProdForm] = useState({
    name: '',
    category: CATEGORIES[0].name,
    description: '',
    price: '',
    wholesaleRate: '',
    unit: 'kg',
    availableQty: '',
    minOrderQty: '1',
    minBulkQty: '',
    qualityGrade: 'A',
    harvestDate: '',
    location: farmerProfile?.location || currentUser?.location || '',
    images: [],
    imagePreset: PRODUCT_IMAGE_PRESETS[0].value,
  });
  const [prodError, setProdError] = useState('');
  const [prodSuccess, setProdSuccess] = useState('');

  // Add Upcoming Harvest Form State
  const [harvestForm, setHarvestForm] = useState({
    crop: '',
    expectedDate: '',
    availableQty: '',
    unit: 'kg',
    preBookPrice: '',
    availability: 'Open',
    location: farmerProfile?.location || currentUser?.location || '',
  });

  // Profile Form State
  const [profileForm, setProfileForm] = useState({
    name: farmerProfile?.name || currentUser?.name || '',
    farmName: farmerProfile?.farmName || '',
    location: farmerProfile?.location || currentUser?.location || '',
    mainCrops: farmerProfile?.mainCrops?.join(', ') || '',
    bio: farmerProfile?.bio || '',
  });

  // Settings Form State
  const [settingsForm, setSettingsForm] = useState(settings);

  const lowStockThreshold = Number(settings?.lowStockThreshold ?? 25);

  const metrics = useMemo(() => {
    const totalProducts = products.length;
    const activeListings = products.filter((p) => p.status !== 'paused').length;
    const totalOrders = orders.filter(
      (o) =>
        !['Cancelled', 'Rejected'].includes(o.deliveryStatus) &&
        !['Pending Farmer Verification', 'Approved'].includes(o.cancellationStatus)
    ).length;
    const pendingOrders = orders.filter(
      (o) =>
        ['Pending', 'Order Placed', 'Payment Confirmed'].includes(o.deliveryStatus) ||
        o.cancellationStatus === 'Pending Farmer Verification'
    ).length;
    const totalEarnings = orders
      .filter(
        (o) =>
          !['Rejected', 'Cancelled'].includes(o.deliveryStatus) &&
          (o.paymentStatus === 'Paid' ||
            o.paymentStatus === 'Demo Paid' ||
            o.deliveryStatus === 'Delivered' ||
            o.deliveryStatus === 'Farmer Processing' ||
            o.deliveryStatus === 'Accepted')
      )
      .reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);
    const availableStock = products.reduce((sum, p) => sum + Number(p.availableQty || 0), 0);
    return {
      totalProducts,
      activeListings,
      totalOrders,
      pendingOrders,
      totalEarnings,
      availableStock,
    };
  }, [products, orders]);

  const lowStockProducts = useMemo(
    () => products.filter((p) => Number(p.availableQty) <= lowStockThreshold),
    [products, lowStockThreshold]
  );

  const pendingCancellationOrders = useMemo(
    () => orders.filter((o) => o.cancellationStatus === 'Pending Farmer Verification'),
    [orders]
  );

  const approvedCancelledOrders = useMemo(
    () => orders.filter((o) => o.deliveryStatus === 'Cancelled' && o.cancellationStatus === 'Approved'),
    [orders]
  );

  const salesChartData = useMemo(() => {
    const grouped = new Map();
    orders
      .filter((o) => !['Rejected', 'Cancelled'].includes(o.deliveryStatus))
      .forEach((o) => {
        const label = o.date || 'Today';
        grouped.set(label, (grouped.get(label) || 0) + Number(o.totalAmount || 0));
      });
    const entries = Array.from(grouped.entries()).slice(-7);
    const maxVal = Math.max(1, ...entries.map(([, val]) => val));
    return { entries, maxVal };
  }, [orders]);

  const handleMultiImageUpload = (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    Promise.all(
      files.map(
        (file) =>
          new Promise((resolve) => {
            const reader = new FileReader();
            reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : null);
            reader.readAsDataURL(file);
          })
      )
    ).then((loaded) => {
      const valid = loaded.filter(Boolean);
      if (valid.length > 0) {
        setProdForm((prev) => ({
          ...prev,
          images: [...prev.images, ...valid],
        }));
      }
    });
  };

  const handlePublishProduct = async (e) => {
    e.preventDefault();
    setProdError('');
    setProdSuccess('');

    if (
      !prodForm.name.trim() ||
      !prodForm.price ||
      !prodForm.availableQty ||
      !prodForm.harvestDate ||
      !prodForm.location.trim()
    ) {
      setProdError('Please fill in all required product fields before publishing.');
      return;
    }

    const gallery =
      prodForm.images.length > 0
        ? prodForm.images
        : [prodForm.imagePreset];

    const result = await onAddProduct({
      name: prodForm.name.trim(),
      category: prodForm.category,
      description: prodForm.description.trim(),
      price: Number(prodForm.price),
      wholesaleRate:
        prodForm.wholesaleRate !== '' && Number(prodForm.wholesaleRate) > 0
          ? Number(prodForm.wholesaleRate)
          : null,
      unit: prodForm.unit,
      availableQty: Number(prodForm.availableQty),
      minOrderQty: Math.max(1, Number(prodForm.minOrderQty || 1)),
      minBulkQty:
        prodForm.minBulkQty !== '' && Number(prodForm.minBulkQty) > 0
          ? Number(prodForm.minBulkQty)
          : null,
      qualityGrade: `Grade ${prodForm.qualityGrade}`,
      harvestDate: prodForm.harvestDate,
      location: prodForm.location.trim(),
      images: gallery,
      image: gallery[0],
      farmerName: farmerProfile?.name || currentUser?.name || 'Registered Farmer',
      farmerVerification: farmerProfile?.verificationStatus || 'Verified Producer',
      isOrganic: prodForm.category === 'Organic Produce',
    });

    if (result?.ok === false) {
      setProdError(result.error || 'Failed to publish product.');
      return;
    }

    setProdSuccess(`"${prodForm.name.trim()}" published to the marketplace.`);
    setProdForm((prev) => ({
      ...prev,
      name: '',
      description: '',
      price: '',
      wholesaleRate: '',
      availableQty: '',
      minOrderQty: '1',
      minBulkQty: '',
      harvestDate: '',
      images: [],
    }));
  };

  const handleCreateHarvest = (e) => {
    e.preventDefault();
    if (!harvestForm.crop.trim() || !harvestForm.expectedDate || !harvestForm.availableQty) return;

    onAddHarvest({
      crop: harvestForm.crop.trim(),
      expectedDate: harvestForm.expectedDate,
      availableQty: Number(harvestForm.availableQty),
      unit: harvestForm.unit,
      preBookPrice: Number(harvestForm.preBookPrice || 0),
      availability: harvestForm.availability,
      location: harvestForm.location.trim() || 'Farm Location',
      farmerName: farmerProfile?.name || currentUser?.name || 'Registered Farmer',
      image: PRODUCT_IMAGE_PRESETS[0].value,
    });

    setHarvestForm((prev) => ({
      ...prev,
      crop: '',
      expectedDate: '',
      availableQty: '',
      preBookPrice: '',
    }));
  };

  const filteredProducts = products.filter((p) => {
    const q = productSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      p.name.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q) ||
      p.location.toLowerCase().includes(q)
    );
  });

  const sidebarItemsWithBadges = SIDEBAR_ITEMS.map((item) => ({
    ...item,
    badge:
      item.id === 'orders'
        ? metrics.pendingOrders
        : item.id === 'my-products'
          ? products.length
          : 0,
  }));

  return (
    <DashboardLayout
      workspaceTitle="Farmer Workspace"
      sidebarLabel="Farmer Dashboard Sidebar"
      sidebarItems={sidebarItemsWithBadges}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      headerSubtitle={farmerProfile?.farmName || currentUser?.name || 'Farmer Dashboard'}
      headerActions={
        <>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => setActiveTab('add-product')}
          >
            <PlusCircle size={15} />
            Add New Product
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onBackToMarketplace}
          >
            <ArrowLeft size={15} />
            Storefront
          </button>
        </>
      }
      backLabel="Back to Marketplace"
      onBack={onBackToMarketplace}
    >
          {/* ================= OVERVIEW TAB ================= */}
          {activeTab === 'overview' && (
            <>
              {(pendingCancellationOrders.length > 0 || approvedCancelledOrders.length > 0) && (
                <section
                  className="fd-panel"
                  style={{
                    borderColor:
                      pendingCancellationOrders.length > 0 ? '#fca5a5' : 'var(--border-green)',
                    background:
                      pendingCancellationOrders.length > 0 ? '#fef2f2' : 'var(--green-50)',
                  }}
                >
                  <div className="fd-panel__head" style={{ marginBottom: '0.75rem' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
                      <Bell
                        size={18}
                        color={
                          pendingCancellationOrders.length > 0
                            ? 'var(--danger-600)'
                            : 'var(--green-600)'
                        }
                      />
                      <h2 className="fd-panel__title" style={{ margin: 0 }}>
                        Order Cancellation Notifications (
                        {pendingCancellationOrders.length > 0
                          ? `${pendingCancellationOrders.length} awaiting approval`
                          : `${approvedCancelledOrders.length} restored`}
                        )
                      </h2>
                    </span>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setActiveTab('orders')}
                    >
                      View All Orders
                    </button>
                  </div>

                  {pendingCancellationOrders.length > 0 ? (
                    <div style={{ display: 'grid', gap: '0.65rem' }}>
                      {pendingCancellationOrders.map((ord) => (
                        <div
                          key={ord.id}
                          className="fd-alert-row"
                          style={{
                            background: '#fff',
                            border: '1px solid #fecaca',
                            flexWrap: 'wrap',
                            gap: '0.75rem',
                          }}
                        >
                          <div>
                            <div style={{ fontWeight: 700, fontSize: '0.92rem', color: 'var(--forest-900)' }}>
                              Order {ord.id} cancelled by {ord.buyerName}
                            </div>
                            <div style={{ fontSize: '0.82rem', color: 'var(--ink-600)' }}>
                              Items: <strong>{ord.productsSummary}</strong> ({ord.totalQty} units)
                              {ord.cancellationReason ? ` • Reason: ${ord.cancellationReason}` : ''}
                            </div>
                          </div>
                          {onVerifyCancellation && (
                            <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                              <button
                                type="button"
                                className="btn btn-primary btn-sm"
                                onClick={() => onVerifyCancellation(ord.id, 'approve')}
                              >
                                <CheckCircle2 size={14} />
                                Approve &amp; Add +{ord.totalQty} to Listed Product
                              </button>
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={() => onVerifyCancellation(ord.id, 'reject')}
                              >
                                <XCircle size={14} />
                                Decline
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--forest-900)' }}>
                      Latest cancelled order ({approvedCancelledOrders[0].id} — {approvedCancelledOrders[0].productsSummary}) was approved and its quantity has been added back to your listed product inventory.
                    </p>
                  )}
                </section>
              )}

              <div className="fd-kpi-grid">
                <div className="fd-kpi-card">
                  <div className="fd-kpi-card__top">
                    <span className="fd-kpi-card__label">Total Products</span>
                    <div className="fd-kpi-card__icon"><Package size={18} /></div>
                  </div>
                  <div className="fd-kpi-card__val tabular-nums">{metrics.totalProducts}</div>
                </div>

                <div className="fd-kpi-card">
                  <div className="fd-kpi-card__top">
                    <span className="fd-kpi-card__label">Active Listings</span>
                    <div className="fd-kpi-card__icon"><CheckCircle2 size={18} /></div>
                  </div>
                  <div className="fd-kpi-card__val tabular-nums">{metrics.activeListings}</div>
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
                    <span className="fd-kpi-card__label">Pending Orders</span>
                    <div className="fd-kpi-card__icon"><CalendarClock size={18} /></div>
                  </div>
                  <div className="fd-kpi-card__val tabular-nums">{metrics.pendingOrders}</div>
                </div>

                <div className="fd-kpi-card">
                  <div className="fd-kpi-card__top">
                    <span className="fd-kpi-card__label">Total Earnings</span>
                    <div className="fd-kpi-card__icon"><Wallet size={18} /></div>
                  </div>
                  <div className="fd-kpi-card__val tabular-nums">
                    ₹{metrics.totalEarnings.toLocaleString('en-IN')}
                  </div>
                </div>

                <div className="fd-kpi-card">
                  <div className="fd-kpi-card__top">
                    <span className="fd-kpi-card__label">Available Stock</span>
                    <div className="fd-kpi-card__icon"><TrendingUp size={18} /></div>
                  </div>
                  <div className="fd-kpi-card__val tabular-nums">
                    {metrics.availableStock.toLocaleString('en-IN')}
                  </div>
                </div>
              </div>

              {/* Sales Performance Chart + Low-Stock Notifications */}
              <div className="fd-grid-2">
                <section className="fd-panel">
                  <div className="fd-panel__head">
                    <h2 className="fd-panel__title">Sales Performance Chart</h2>
                    <span className="badge badge-green">Order Revenue</span>
                  </div>
                  {salesChartData.entries.length === 0 ? (
                    <div className="empty-state" style={{ padding: '2rem 1rem' }}>
                      <p className="empty-state__desc">
                        No order revenue recorded yet. Sales bars will populate automatically as buyer orders are placed.
                      </p>
                    </div>
                  ) : (
                    <div className="fd-chart" role="img" aria-label="Sales performance bar chart">
                      {salesChartData.entries.map(([label, amount]) => {
                        const heightPct = Math.max(8, Math.round((amount / salesChartData.maxVal) * 100));
                        return (
                          <div key={label} className="fd-chart-col">
                            <span className="tabular-nums" style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--forest-900)' }}>
                              ₹{amount.toLocaleString('en-IN')}
                            </span>
                            <div className="fd-chart-bar" style={{ height: `${heightPct}%` }} />
                            <span style={{ fontSize: '0.72rem', color: 'var(--ink-600)' }}>{label}</span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>

                <section className="fd-panel">
                  <div className="fd-panel__head">
                    <h2 className="fd-panel__title">Low-Stock Notifications</h2>
                    <span className="badge badge-gold">≤ {lowStockThreshold} units</span>
                  </div>
                  {lowStockProducts.length === 0 ? (
                    <div className="empty-state" style={{ padding: '2rem 1rem' }}>
                      <p className="empty-state__desc">
                        {products.length === 0
                          ? 'No products listed yet.'
                          : 'All active products are stocked above your low-stock threshold.'}
                      </p>
                    </div>
                  ) : (
                    <div style={{ display: 'grid', gap: '0.65rem' }}>
                      {lowStockProducts.map((p) => (
                        <div key={p.id} className="fd-alert-row">
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                            <AlertTriangle size={17} color="var(--gold-600)" />
                            <div>
                              <div style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--forest-900)' }}>{p.name}</div>
                              <div style={{ fontSize: '0.76rem', color: 'var(--ink-600)' }}>
                                Only {p.availableQty} {p.unit} remaining
                              </div>
                            </div>
                          </div>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => setActiveTab('my-products')}
                          >
                            Restock
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>

              {/* Recent Orders Table + Product Inventory Table */}
              <div className="fd-grid-2">
                <section className="fd-panel">
                  <div className="fd-panel__head">
                    <h2 className="fd-panel__title">Recent Orders</h2>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => setActiveTab('orders')}>
                      Manage Orders →
                    </button>
                  </div>
                  {orders.length === 0 ? (
                    <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--ink-600)' }}>
                      No orders placed yet.
                    </p>
                  ) : (
                    <div className="price-table-wrap" style={{ boxShadow: 'none' }}>
                      <table className="price-table" style={{ minWidth: 460 }}>
                        <thead>
                          <tr>
                            <th>Order ID</th>
                            <th>Buyer</th>
                            <th>Total</th>
                            <th>Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {orders.slice(0, 5).map((ord) => (
                            <tr key={ord.id}>
                              <td className="tabular-nums" style={{ fontWeight: 700 }}>{ord.id}</td>
                              <td>{ord.buyerName}</td>
                              <td className="tabular-nums">₹{Number(ord.totalAmount).toLocaleString('en-IN')}</td>
                              <td>
                                <span
                                  className={`badge ${
                                    ord.cancellationStatus === 'Pending Farmer Verification'
                                      ? 'badge-gold'
                                      : ['Rejected', 'Cancelled'].includes(ord.deliveryStatus)
                                        ? 'badge-cream'
                                        : 'badge-green'
                                  }`}
                                >
                                  {ord.cancellationStatus === 'Pending Farmer Verification'
                                    ? 'Cancelled (Approve Qty)'
                                    : ord.deliveryStatus}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>

                <section className="fd-panel">
                  <div className="fd-panel__head">
                    <h2 className="fd-panel__title">Product Inventory</h2>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => setActiveTab('my-products')}>
                      View All →
                    </button>
                  </div>
                  {products.length === 0 ? (
                    <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--ink-600)' }}>
                      No products in inventory yet.
                    </p>
                  ) : (
                    <div className="price-table-wrap" style={{ boxShadow: 'none' }}>
                      <table className="price-table" style={{ minWidth: 420 }}>
                        <thead>
                          <tr>
                            <th>Product</th>
                            <th>Price</th>
                            <th>Stock</th>
                            <th>Grade</th>
                            <th>Action</th>
                          </tr>
                        </thead>
                        <tbody>
                          {products.slice(0, 5).map((p) => (
                            <tr key={p.id}>
                              <td style={{ fontWeight: 700 }}>{p.name}</td>
                              <td className="tabular-nums">₹{Number(p.price).toLocaleString('en-IN')}/{p.unit}</td>
                              <td className="tabular-nums">{p.availableQty} {p.unit}</td>
                              <td><span className="badge badge-gold">{p.qualityGrade}</span></td>
                              <td>
                                <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                                  {onUpdateProduct && (
                                    <button
                                      type="button"
                                      className="btn btn-secondary btn-sm"
                                      style={{ padding: '0.2rem 0.55rem' }}
                                      onClick={() => setEditingProduct(p)}
                                      aria-label={`Edit ${p.name}`}
                                    >
                                      <Pencil size={13} />
                                      Edit
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    className="btn btn-ghost btn-sm"
                                    style={{ color: 'var(--danger-600)', padding: '0.2rem 0.5rem' }}
                                    onClick={() =>
                                      setConfirmDialog({
                                        title: 'Delete Product Listing',
                                        message: `Remove "${p.name}" from your inventory and marketplace?`,
                                        confirmLabel: 'Remove Product',
                                        destructive: true,
                                        onConfirm: () => onDeleteProduct(p.id),
                                      })
                                    }
                                    aria-label={`Remove ${p.name}`}
                                  >
                                    <Trash2 size={13} />
                                    Remove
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
              </div>

              {/* Recent Customer Reviews */}
              <div>
                <section className="fd-panel">
                  <div className="fd-panel__head">
                    <h2 className="fd-panel__title">Recent Customer Reviews</h2>
                    <span className="badge badge-cream">{reviews.length} reviews</span>
                  </div>
                  {reviews.length === 0 ? (
                    <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--ink-600)' }}>
                      No customer reviews submitted yet.
                    </p>
                  ) : (
                    <div style={{ display: 'grid', gap: '0.7rem' }}>
                      {reviews.slice(0, 4).map((rev) => (
                        <div
                          key={rev.id}
                          style={{
                            padding: '0.8rem 0.95rem',
                            borderRadius: 'var(--radius-md)',
                            background: 'var(--cream-50)',
                            border: '1px solid var(--border-soft)',
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <strong style={{ fontSize: '0.88rem', color: 'var(--forest-900)' }}>{rev.reviewerName}</strong>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.2rem', fontSize: '0.8rem', fontWeight: 700, color: 'var(--gold-600)' }}>
                              <Star size={13} fill="currentColor" /> {rev.rating}/5
                            </span>
                          </div>
                          <div style={{ fontSize: '0.76rem', color: 'var(--green-600)', fontWeight: 600 }}>
                            {rev.productName}
                          </div>
                          <p style={{ margin: '0.35rem 0 0', fontSize: '0.84rem', color: 'var(--ink-600)' }}>
                            {rev.comment}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>
            </>
          )}

          {/* ================= MY PRODUCTS TAB ================= */}
          {activeTab === 'my-products' && (
            <section className="fd-panel">
              <div className="fd-panel__head">
                <h2 className="fd-panel__title">My Products ({filteredProducts.length})</h2>
                <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
                  <input
                    type="search"
                    className="form-input"
                    style={{ width: 220 }}
                    placeholder="Search inventory..."
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                  />
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => setActiveTab('add-product')}>
                    <PlusCircle size={15} /> Add New Product
                  </button>
                </div>
              </div>

              {filteredProducts.length === 0 ? (
                <div className="empty-state">
                  <h3 className="empty-state__title">No products in your inventory</h3>
                  <p className="empty-state__desc">Publish a crop or produce lot to manage pricing, stock, and orders here.</p>
                  <button type="button" className="btn btn-primary" onClick={() => setActiveTab('add-product')}>
                    Add New Product
                  </button>
                </div>
              ) : (
                <div className="price-table-wrap" style={{ boxShadow: 'none' }}>
                  <table className="price-table">
                    <thead>
                      <tr>
                        <th>Product</th>
                        <th>Category</th>
                        <th>Price &amp; Unit</th>
                        <th>Available Qty</th>
                        <th>Grade</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredProducts.map((p) => (
                        <tr key={p.id}>
                          <td>
                            <div style={{ fontWeight: 700, color: 'var(--forest-900)' }}>{p.name}</div>
                            <div style={{ fontSize: '0.78rem', color: 'var(--ink-600)' }}>{p.location}</div>
                          </td>
                          <td>{p.category}</td>
                          <td className="tabular-nums">₹{Number(p.price).toLocaleString('en-IN')} / {p.unit}</td>
                          <td className="tabular-nums">{p.availableQty} {p.unit}</td>
                          <td><span className="badge badge-gold">{p.qualityGrade}</span></td>
                          <td>
                            <span className={`badge ${p.status === 'paused' ? 'badge-cream' : 'badge-green'}`}>
                              {p.status === 'paused' ? 'Paused' : 'Active'}
                            </span>
                          </td>
                          <td>
                            <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                              {onUpdateProduct && (
                                <button
                                  type="button"
                                  className="btn btn-primary btn-sm"
                                  onClick={() => setEditingProduct(p)}
                                  title="Add extra stock or edit price & details"
                                >
                                  <Pencil size={14} />
                                  Edit / Stock
                                </button>
                              )}
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={() => onToggleProductStatus(p.id)}
                                title={p.status === 'paused' ? 'Activate listing' : 'Pause listing'}
                              >
                                {p.status === 'paused' ? <PlayCircle size={14} /> : <PauseCircle size={14} />}
                                {p.status === 'paused' ? 'Activate' : 'Pause'}
                              </button>
                              <button
                                type="button"
                                className="btn btn-ghost btn-sm"
                                style={{ color: 'var(--danger-600)' }}
                                onClick={() =>
                                  setConfirmDialog({
                                    title: 'Delete Product Listing',
                                    message: `Remove "${p.name}" from your inventory and marketplace?`,
                                    confirmLabel: 'Remove Product',
                                    destructive: true,
                                    onConfirm: () => onDeleteProduct(p.id),
                                  })
                                }
                                aria-label={`Remove ${p.name}`}
                              >
                                <Trash2 size={14} />
                                Remove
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

          {/* ================= ADD NEW PRODUCT TAB ================= */}
          {activeTab === 'add-product' && (
            <section className="fd-panel" style={{ maxWidth: 860 }}>
              <div className="fd-panel__head">
                <h2 className="fd-panel__title">Add New Product</h2>
                <span className="badge badge-green">Direct Farm Listing</span>
              </div>

              <form onSubmit={handlePublishProduct} style={{ display: 'grid', gap: '1rem' }}>
                {prodError && (
                  <div className="alert-banner alert-banner--error" role="alert">
                    <AlertTriangle size={17} /> <span>{prodError}</span>
                  </div>
                )}
                {prodSuccess && (
                  <div className="alert-banner alert-banner--success" role="status">
                    <CheckCircle2 size={17} /> <span>{prodSuccess}</span>
                  </div>
                )}

                <div className="auth-row-2">
                  <div className="form-group">
                    <label className="form-label" htmlFor="fd-prod-name">Product Name</label>
                    <input
                      id="fd-prod-name"
                      required
                      className="form-input input-rounded"
                      placeholder="e.g., Fresh Vine Tomatoes"
                      value={prodForm.name}
                      onChange={(e) => setProdForm({ ...prodForm, name: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="fd-prod-cat">Category</label>
                    <select
                      id="fd-prod-cat"
                      className="form-select input-rounded"
                      value={prodForm.category}
                      onChange={(e) => setProdForm({ ...prodForm, category: e.target.value })}
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c.id} value={c.name}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="fd-prod-desc">Description</label>
                  <textarea
                    id="fd-prod-desc"
                    rows={3}
                    className="form-textarea input-rounded"
                    placeholder="Describe freshness, cultivation method, packaging, and storage..."
                    value={prodForm.description}
                    onChange={(e) => setProdForm({ ...prodForm, description: e.target.value })}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '0.85rem' }}>
                  <div className="form-group">
                    <label className="form-label" htmlFor="fd-prod-price">Retail Price (₹)</label>
                    <input
                      id="fd-prod-price"
                      required
                      type="number"
                      min="1"
                      className="form-input input-rounded"
                      value={prodForm.price}
                      onChange={(e) => setProdForm({ ...prodForm, price: e.target.value })}
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label" htmlFor="fd-prod-wholesale">Wholesale Price (₹)</label>
                    <input
                      id="fd-prod-wholesale"
                      type="number"
                      min="0"
                      step="any"
                      placeholder="Auto 15% off if blank"
                      className="form-input input-rounded"
                      value={prodForm.wholesaleRate}
                      onChange={(e) => setProdForm({ ...prodForm, wholesaleRate: e.target.value })}
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label" htmlFor="fd-prod-unit">Unit</label>
                    <select
                      id="fd-prod-unit"
                      className="form-select input-rounded"
                      value={prodForm.unit}
                      onChange={(e) => setProdForm({ ...prodForm, unit: e.target.value })}
                    >
                      <option value="kg">kg</option>
                      <option value="quintal">quintal</option>
                      <option value="ton">ton</option>
                      <option value="piece">piece</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label" htmlFor="fd-prod-qty">Available Quantity</label>
                    <input
                      id="fd-prod-qty"
                      required
                      type="number"
                      min="1"
                      className="form-input input-rounded"
                      value={prodForm.availableQty}
                      onChange={(e) => setProdForm({ ...prodForm, availableQty: e.target.value })}
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label" htmlFor="fd-prod-min">Min Customer Qty</label>
                    <input
                      id="fd-prod-min"
                      required
                      type="number"
                      min="1"
                      className="form-input input-rounded"
                      value={prodForm.minOrderQty}
                      onChange={(e) => setProdForm({ ...prodForm, minOrderQty: e.target.value })}
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label" htmlFor="fd-prod-bulk-min">Min Wholesale Qty</label>
                    <input
                      id="fd-prod-bulk-min"
                      type="number"
                      min="1"
                      placeholder="Auto bulk qty if blank"
                      className="form-input input-rounded"
                      value={prodForm.minBulkQty}
                      onChange={(e) => setProdForm({ ...prodForm, minBulkQty: e.target.value })}
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.85rem' }}>
                  <div className="form-group">
                    <label className="form-label" htmlFor="fd-prod-grade">Quality Grade</label>
                    <select
                      id="fd-prod-grade"
                      className="form-select input-rounded"
                      value={prodForm.qualityGrade}
                      onChange={(e) => setProdForm({ ...prodForm, qualityGrade: e.target.value })}
                    >
                      <option value="A">Grade A</option>
                      <option value="B">Grade B</option>
                      <option value="C">Grade C</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label" htmlFor="fd-prod-date">Harvest Date</label>
                    <input
                      id="fd-prod-date"
                      required
                      type="date"
                      className="form-input input-rounded"
                      value={prodForm.harvestDate}
                      onChange={(e) => setProdForm({ ...prodForm, harvestDate: e.target.value })}
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label" htmlFor="fd-prod-loc">Location</label>
                    <input
                      id="fd-prod-loc"
                      required
                      className="form-input input-rounded"
                      placeholder="Village, District, State"
                      value={prodForm.location}
                      onChange={(e) => setProdForm({ ...prodForm, location: e.target.value })}
                    />
                  </div>
                </div>

                <div className="auth-row-2">
                  <div className="form-group">
                    <label className="form-label" htmlFor="fd-prod-imgs">Product Images</label>
                    <label htmlFor="fd-prod-imgs" className="upload-drop">
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.86rem' }}>
                        <Upload size={16} color="var(--green-600)" />
                        {prodForm.images.length > 0
                          ? `${prodForm.images.length} photo(s) uploaded`
                          : 'Upload one or more product images'}
                      </span>
                      <span className="badge badge-cream">Choose Files</span>
                    </label>
                    <input
                      id="fd-prod-imgs"
                      type="file"
                      multiple
                      accept="image/*"
                      onChange={handleMultiImageUpload}
                      style={{ display: 'none' }}
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label" htmlFor="fd-prod-preset">Or Select Category Photo</label>
                    <select
                      id="fd-prod-preset"
                      className="form-select input-rounded"
                      value={prodForm.imagePreset}
                      onChange={(e) => setProdForm({ ...prodForm, imagePreset: e.target.value })}
                    >
                      {PRODUCT_IMAGE_PRESETS.map((p) => (
                        <option key={p.value} value={p.value}>{p.label}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <button type="submit" className="btn btn-primary btn-lg" style={{ justifySelf: 'start' }}>
                  Publish Product
                </button>
              </form>
            </section>
          )}

          {/* ================= HARVEST MANAGEMENT TAB ================= */}
          {activeTab === 'harvest-management' && (
            <div style={{ display: 'grid', gap: '1.5rem' }}>
              <section className="fd-panel">
                <div className="fd-panel__head">
                  <h2 className="fd-panel__title">Add Upcoming Harvest</h2>
                </div>

                <form onSubmit={handleCreateHarvest} style={{ display: 'grid', gap: '1rem' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.85rem' }}>
                    <div className="form-group">
                      <label className="form-label">Crop Name</label>
                      <input
                        required
                        className="form-input input-rounded"
                        placeholder="e.g., Salem Turmeric"
                        value={harvestForm.crop}
                        onChange={(e) => setHarvestForm({ ...harvestForm, crop: e.target.value })}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Expected Harvest Date</label>
                      <input
                        required
                        type="date"
                        className="form-input input-rounded"
                        value={harvestForm.expectedDate}
                        onChange={(e) => setHarvestForm({ ...harvestForm, expectedDate: e.target.value })}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Expected Quantity</label>
                      <input
                        required
                        type="number"
                        min="1"
                        className="form-input input-rounded"
                        value={harvestForm.availableQty}
                        onChange={(e) => setHarvestForm({ ...harvestForm, availableQty: e.target.value })}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Unit</label>
                      <select
                        className="form-select input-rounded"
                        value={harvestForm.unit}
                        onChange={(e) => setHarvestForm({ ...harvestForm, unit: e.target.value })}
                      >
                        <option value="kg">kg</option>
                        <option value="quintal">quintal</option>
                        <option value="ton">ton</option>
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Pre-Harvest Availability</label>
                      <select
                        className="form-select input-rounded"
                        value={harvestForm.availability}
                        onChange={(e) => setHarvestForm({ ...harvestForm, availability: e.target.value })}
                      >
                        <option value="Open">Open for Pre-Booking</option>
                        <option value="Closed">Closed</option>
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Pre-Book Price (₹ / unit)</label>
                      <input
                        type="number"
                        min="1"
                        className="form-input input-rounded"
                        value={harvestForm.preBookPrice}
                        onChange={(e) => setHarvestForm({ ...harvestForm, preBookPrice: e.target.value })}
                      />
                    </div>
                  </div>
                  <button type="submit" className="btn btn-forest" style={{ justifySelf: 'start' }}>
                    Save Upcoming Harvest
                  </button>
                </form>
              </section>

              <section className="fd-panel">
                <div className="fd-panel__head">
                  <h2 className="fd-panel__title">Scheduled Harvests ({upcomingHarvests.length})</h2>
                </div>
                {upcomingHarvests.length === 0 ? (
                  <p style={{ margin: 0, color: 'var(--ink-600)' }}>No upcoming harvests scheduled yet.</p>
                ) : (
                  <div className="price-table-wrap" style={{ boxShadow: 'none' }}>
                    <table className="price-table">
                      <thead>
                        <tr>
                          <th>Crop</th>
                          <th>Expected Date</th>
                          <th>Expected Quantity</th>
                          <th>Pre-Harvest Availability</th>
                          <th>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {upcomingHarvests.map((h) => (
                          <tr key={h.id}>
                            <td style={{ fontWeight: 700 }}>{h.crop}</td>
                            <td className="tabular-nums">{h.expectedDate}</td>
                            <td className="tabular-nums">{h.availableQty} {h.unit}</td>
                            <td>
                              <span className={`badge ${h.availability === 'Closed' ? 'badge-cream' : 'badge-green'}`}>
                                {h.availability === 'Closed' ? 'Closed' : 'Open for Pre-Booking'}
                              </span>
                            </td>
                            <td>
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={() => onToggleHarvestAvailability(h.id)}
                              >
                                {h.availability === 'Closed' ? 'Open Pre-Booking' : 'Close Pre-Booking'}
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>

              <section className="fd-panel">
                <div className="fd-panel__head">
                  <h2 className="fd-panel__title">Manage Reservations ({preBookings.length})</h2>
                </div>
                {preBookings.length === 0 ? (
                  <p style={{ margin: 0, color: 'var(--ink-600)' }}>No pre-harvest reservations submitted yet.</p>
                ) : (
                  <div className="price-table-wrap" style={{ boxShadow: 'none' }}>
                    <table className="price-table">
                      <thead>
                        <tr>
                          <th>Crop</th>
                          <th>Buyer</th>
                          <th>Quantity</th>
                          <th>Delivery Location</th>
                          <th>Status</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {preBookings.map((res) => (
                          <tr key={res.id}>
                            <td style={{ fontWeight: 700 }}>{res.crop}</td>
                            <td>{res.buyerName} ({res.contact})</td>
                            <td className="tabular-nums">{res.quantity} {res.unit}</td>
                            <td>{res.location}</td>
                            <td>
                              <span className={`badge ${res.status === 'Cancelled' ? 'badge-cream' : 'badge-green'}`}>
                                {res.status}
                              </span>
                            </td>
                            <td>
                              <div style={{ display: 'flex', gap: '0.4rem' }}>
                                <button
                                  type="button"
                                  className="btn btn-primary btn-sm"
                                  onClick={() => onUpdateReservationStatus(res.id, 'Confirmed')}
                                >
                                  Confirm
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-secondary btn-sm"
                                  onClick={() =>
                                    setConfirmDialog({
                                      title: 'Cancel Reservation',
                                      message: `Cancel pre-harvest reservation for ${res.buyerName} (${res.quantity} ${res.unit} of ${res.crop})?`,
                                      confirmLabel: 'Cancel Reservation',
                                      destructive: true,
                                      onConfirm: () => onUpdateReservationStatus(res.id, 'Cancelled'),
                                    })
                                  }
                                >
                                  Cancel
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
            </div>
          )}

          {/* ================= ORDERS TAB ================= */}
          {activeTab === 'orders' && (
            <section className="fd-panel">
              <div className="fd-panel__head">
                <h2 className="fd-panel__title">Order Management ({metrics.totalOrders})</h2>
                {orders.some((o) => o.cancellationStatus === 'Pending Farmer Verification') && (
                  <span className="badge badge-gold">
                    {
                      orders.filter(
                        (o) => o.cancellationStatus === 'Pending Farmer Verification'
                      ).length
                    }{' '}
                    Cancellation Verification(s) Pending
                  </span>
                )}
              </div>

              {pendingCancellationOrders.length > 0 && (
                <div className="alert-banner alert-banner--error" style={{ marginBottom: '1rem' }}>
                  <Bell size={17} />
                  <span>
                    <strong>Order Cancellation Alert:</strong> {pendingCancellationOrders.length}{' '}
                    order(s) cancelled by buyer. Click <strong>Approve &amp; Add to Product</strong>{' '}
                    to automatically add the cancelled quantity back to your listed product.
                  </span>
                </div>
              )}

              {orders.length === 0 ? (
                <div className="empty-state">
                  <h3 className="empty-state__title">No customer orders yet</h3>
                  <p className="empty-state__desc">
                    Orders placed by buyers through the marketplace cart will appear here for acceptance, dispatch, and payment tracking.
                  </p>
                </div>
              ) : (
                <div className="price-table-wrap" style={{ boxShadow: 'none' }}>
                  <table className="price-table">
                    <thead>
                      <tr>
                        <th>Order ID</th>
                        <th>Buyer Details</th>
                        <th>Products</th>
                        <th>Quantity</th>
                        <th>Total Amount</th>
                        <th>Payment Status</th>
                        <th>Delivery Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orders.map((ord) => (
                        <tr key={ord.id}>
                          <td className="tabular-nums" style={{ fontWeight: 700 }}>{ord.id}</td>
                          <td>
                            <div style={{ fontWeight: 600 }}>{ord.buyerName}</div>
                            <div style={{ fontSize: '0.78rem', color: 'var(--ink-600)' }}>{ord.buyerContact}</div>
                          </td>
                          <td>{ord.productsSummary}</td>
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
                                  : ['Rejected', 'Cancelled'].includes(ord.deliveryStatus)
                                    ? 'badge-cream'
                                    : 'badge-green'
                              }`}
                            >
                              {ord.cancellationStatus === 'Pending Farmer Verification'
                                ? 'Cancellation Requested'
                                : ord.deliveryStatus}
                            </span>
                            {ord.cancellationReason &&
                              ord.cancellationStatus === 'Pending Farmer Verification' && (
                                <div style={{ fontSize: '0.72rem', color: 'var(--ink-600)', marginTop: 2 }}>
                                  {ord.cancellationReason}
                                </div>
                              )}
                          </td>
                          <td>
                            <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                              {ord.cancellationStatus === 'Pending Farmer Verification' &&
                              onVerifyCancellation ? (
                                <>
                                  <button
                                    type="button"
                                    className="btn btn-primary btn-sm"
                                    onClick={() => onVerifyCancellation(ord.id, 'approve')}
                                  >
                                    <CheckCircle2 size={14} /> Approve &amp; Add +{ord.totalQty} to Product
                                  </button>
                                  <button
                                    type="button"
                                    className="btn btn-secondary btn-sm"
                                    onClick={() => onVerifyCancellation(ord.id, 'reject')}
                                  >
                                    <XCircle size={14} /> Keep Order
                                  </button>
                                </>
                              ) : (
                                <>
                                  {['Pending', 'Order Placed', 'Payment Confirmed'].includes(ord.deliveryStatus) && (
                                    <>
                                      <button
                                        type="button"
                                        className="btn btn-primary btn-sm"
                                        onClick={() => onUpdateOrderStatus(ord.id, 'Farmer Processing', ord.paymentStatus)}
                                      >
                                        <CheckCircle2 size={14} /> Accept
                                      </button>
                                      <button
                                        type="button"
                                        className="btn btn-secondary btn-sm"
                                        onClick={() =>
                                          setConfirmDialog({
                                            title: 'Reject Order',
                                            message: `Reject order ${ord.id} from ${ord.buyerName}?`,
                                            confirmLabel: 'Reject Order',
                                            destructive: true,
                                            onConfirm: () => onUpdateOrderStatus(ord.id, 'Cancelled', 'Failed'),
                                          })
                                        }
                                      >
                                        <XCircle size={14} /> Reject
                                      </button>
                                    </>
                                  )}
                                  {['Accepted', 'Farmer Processing'].includes(ord.deliveryStatus) && (
                                    <button
                                      type="button"
                                      className="btn btn-forest btn-sm"
                                      onClick={() => onUpdateOrderStatus(ord.id, 'Ready for Dispatch', ord.paymentStatus)}
                                    >
                                      Ready for Dispatch
                                    </button>
                                  )}
                                  {ord.deliveryStatus === 'Ready for Dispatch' && (
                                    <button
                                      type="button"
                                      className="btn btn-forest btn-sm"
                                      onClick={() => onUpdateOrderStatus(ord.id, 'Out for Delivery', ord.paymentStatus)}
                                    >
                                      Out for Delivery
                                    </button>
                                  )}
                                  {ord.deliveryStatus === 'Out for Delivery' && (
                                    <button
                                      type="button"
                                      className="btn btn-primary btn-sm"
                                      onClick={() => onUpdateOrderStatus(ord.id, 'Delivered', 'Paid')}
                                    >
                                      Mark Delivered
                                    </button>
                                  )}
                                </>
                              )}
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

          {/* ================= EARNINGS TAB ================= */}
          {activeTab === 'earnings' && (
            <section className="fd-panel">
              <div className="fd-panel__head">
                <h2 className="fd-panel__title">Earnings Overview</h2>
                <span className="badge badge-green tabular-nums">
                  Total Confirmed: ₹{metrics.totalEarnings.toLocaleString('en-IN')}
                </span>
              </div>
              {orders.length === 0 ? (
                <p style={{ margin: 0, color: 'var(--ink-600)' }}>
                  No order payouts recorded yet. Accepted and delivered orders appear in this ledger.
                </p>
              ) : (
                <div className="price-table-wrap" style={{ boxShadow: 'none' }}>
                  <table className="price-table">
                    <thead>
                      <tr>
                        <th>Order ID</th>
                        <th>Date</th>
                        <th>Buyer</th>
                        <th>Amount</th>
                        <th>Payment Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orders.map((ord) => (
                        <tr key={ord.id}>
                          <td className="tabular-nums" style={{ fontWeight: 700 }}>{ord.id}</td>
                          <td>{ord.date}</td>
                          <td>{ord.buyerName}</td>
                          <td className="tabular-nums" style={{ fontWeight: 700 }}>
                            ₹{Number(ord.totalAmount).toLocaleString('en-IN')}
                          </td>
                          <td>
                            <span className={`badge ${ord.paymentStatus === 'Paid' ? 'badge-green' : 'badge-gold'}`}>
                              {ord.paymentStatus}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {/* ================= PRE-HARVEST BOOKINGS TAB ================= */}
          {activeTab === 'pre-harvest-bookings' && (
            <section className="fd-panel">
              <div className="fd-panel__head">
                <h2 className="fd-panel__title">Pre-Harvest Bookings ({preBookings.length})</h2>
              </div>
              {preBookings.length === 0 ? (
                <p style={{ margin: 0, color: 'var(--ink-600)' }}>
                  No pre-harvest bookings received yet.
                </p>
              ) : (
                <div className="price-table-wrap" style={{ boxShadow: 'none' }}>
                  <table className="price-table">
                    <thead>
                      <tr>
                        <th>Crop</th>
                        <th>Buyer</th>
                        <th>Quantity</th>
                        <th>Location</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {preBookings.map((res) => (
                        <tr key={res.id}>
                          <td style={{ fontWeight: 700 }}>{res.crop}</td>
                          <td>{res.buyerName} ({res.contact})</td>
                          <td className="tabular-nums">{res.quantity} {res.unit}</td>
                          <td>{res.location}</td>
                          <td><span className="badge badge-green">{res.status}</span></td>
                          <td>
                            <div style={{ display: 'flex', gap: '0.4rem' }}>
                              <button type="button" className="btn btn-primary btn-sm" onClick={() => onUpdateReservationStatus(res.id, 'Confirmed')}>Confirm</button>
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={() =>
                                  setConfirmDialog({
                                    title: 'Cancel Reservation',
                                    message: `Cancel pre-harvest reservation for ${res.buyerName}?`,
                                    confirmLabel: 'Cancel Reservation',
                                    destructive: true,
                                    onConfirm: () => onUpdateReservationStatus(res.id, 'Cancelled'),
                                  })
                                }
                              >
                                Cancel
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

          {/* ================= GROUP BUYING TAB ================= */}
          {activeTab === 'group-buying' && (
            <section className="fd-panel">
              <div className="fd-panel__head">
                <h2 className="fd-panel__title">Group Buying Pools ({groupBuys.length})</h2>
                <button type="button" className="btn btn-primary btn-sm" onClick={() => onOpenModal({ type: 'add-group' })}>
                  <PlusCircle size={15} /> Create Group Pool
                </button>
              </div>
              {groupBuys.length === 0 ? (
                <p style={{ margin: 0, color: 'var(--ink-600)' }}>No group buying pools created yet.</p>
              ) : (
                <div className="group-grid">
                  {groupBuys.map((gb) => {
                    const pct = Math.min(100, Math.round((gb.joinedQty / gb.requiredQty) * 100));
                    return (
                      <article key={gb.id} className="card group-card" style={{ padding: '1rem' }}>
                        <h3 style={{ margin: 0, fontSize: '1rem', color: 'var(--forest-900)' }}>{gb.title}</h3>
                        <div style={{ fontSize: '0.84rem', color: 'var(--ink-600)', margin: '0.35rem 0' }}>
                          Joined {gb.joinedQty} / {gb.requiredQty} {gb.unit} ({pct}%)
                        </div>
                        <div className="progress-track">
                          <div className="progress-fill" style={{ width: `${pct}%` }} />
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* ================= PROFILE TAB ================= */}
          {activeTab === 'profile' && (
            <section className="fd-panel" style={{ maxWidth: 680 }}>
              <div className="fd-panel__head">
                <h2 className="fd-panel__title">Farmer Profile</h2>
                <span className="badge badge-green">
                  {farmerProfile?.verificationStatus || 'Pending Verification'}
                </span>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  onSaveFarmerProfile({
                    name: profileForm.name.trim(),
                    farmName: profileForm.farmName.trim(),
                    location: profileForm.location.trim(),
                    mainCrops: profileForm.mainCrops.split(',').map((s) => s.trim()).filter(Boolean),
                    bio: profileForm.bio.trim(),
                  });
                }}
                style={{ display: 'grid', gap: '0.95rem' }}
              >
                <div className="auth-row-2">
                  <div className="form-group">
                    <label className="form-label">Farmer Name</label>
                    <input className="form-input input-rounded" value={profileForm.name} onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Farm Name</label>
                    <input className="form-input input-rounded" value={profileForm.farmName} onChange={(e) => setProfileForm({ ...profileForm, farmName: e.target.value })} />
                  </div>
                </div>
                <div className="auth-row-2">
                  <div className="form-group">
                    <label className="form-label">Location</label>
                    <input className="form-input input-rounded" value={profileForm.location} onChange={(e) => setProfileForm({ ...profileForm, location: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Main Crops (comma-separated)</label>
                    <input className="form-input input-rounded" value={profileForm.mainCrops} onChange={(e) => setProfileForm({ ...profileForm, mainCrops: e.target.value })} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Farm Description</label>
                  <textarea rows={3} className="form-textarea input-rounded" value={profileForm.bio} onChange={(e) => setProfileForm({ ...profileForm, bio: e.target.value })} />
                </div>
                <button type="submit" className="btn btn-primary" style={{ justifySelf: 'start' }}>
                  Save Farmer Profile
                </button>
              </form>
            </section>
          )}

          {/* ================= SETTINGS TAB ================= */}
          {activeTab === 'settings' && (
            <section className="fd-panel" style={{ maxWidth: 620 }}>
              <div className="fd-panel__head">
                <h2 className="fd-panel__title">Dashboard Settings</h2>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  onSaveSettings(settingsForm);
                }}
                style={{ display: 'grid', gap: '1rem' }}
              >
                <div className="form-group">
                  <label className="form-label">Low-Stock Alert Threshold (units)</label>
                  <input
                    type="number"
                    min="1"
                    className="form-input input-rounded"
                    value={settingsForm.lowStockThreshold}
                    onChange={(e) => setSettingsForm({ ...settingsForm, lowStockThreshold: Number(e.target.value) })}
                  />
                </div>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.9rem', fontWeight: 600 }}>
                  <input
                    type="checkbox"
                    checked={settingsForm.notifyOrders}
                    onChange={(e) => setSettingsForm({ ...settingsForm, notifyOrders: e.target.checked })}
                    style={{ accentColor: 'var(--green-600)', width: 16, height: 16 }}
                  />
                  Notify me on new buyer orders
                </label>
                <button type="submit" className="btn btn-forest" style={{ justifySelf: 'start' }}>
                  Save Settings
                </button>
              </form>
            </section>
          )}
      <ConfirmDialog dialog={confirmDialog} onClose={() => setConfirmDialog(null)} />
      <EditProductModal
        product={editingProduct}
        onClose={() => setEditingProduct(null)}
        onSave={onUpdateProduct}
      />
    </DashboardLayout>
  );
}
