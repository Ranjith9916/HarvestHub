import React, { useState, useMemo } from 'react';
import {
  LayoutDashboard,
  Boxes,
  FileSpreadsheet,
  ClipboardList,
  Handshake,
  PackageCheck,
  Repeat,
  History,
  UserCircle,
  ArrowLeft,
  MapPin,
  UserCheck,
  CheckCircle2,
  XCircle,
  Wallet,
  Plus,
} from 'lucide-react';
import DashboardLayout from './DashboardLayout';
import ConfirmDialog from './ConfirmDialog';

const SIDEBAR_ITEMS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'bulk-marketplace', label: 'Bulk Marketplace', icon: Boxes },
  { id: 'request-quotations', label: 'Request Quotations', icon: FileSpreadsheet },
  { id: 'my-quotations', label: 'My Quotations', icon: ClipboardList },
  { id: 'negotiations', label: 'Negotiations', icon: Handshake },
  { id: 'bulk-orders', label: 'Bulk Orders', icon: PackageCheck },
  { id: 'recurring', label: 'Recurring Purchases', icon: Repeat },
  { id: 'order-history', label: 'Order History', icon: History },
  { id: 'profile', label: 'Profile', icon: UserCircle },
];

export default function WholesalerDashboard({
  currentUser,
  products,
  wholesaleRequests,
  onSubmitQuotation,
  onUpdateNegotiation,
  bulkOrders,
  onUpdateBulkOrderStatus,
  recurringPurchases,
  onAddRecurring,
  onToggleRecurringStatus,
  wholesalerProfile,
  onSaveProfile,
  onBackToMarketplace,
}) {
  const [activeTab, setActiveTab] = useState('overview');
  const [confirmDialog, setConfirmDialog] = useState(null);

  // Request Quotation Form State
  const [rfqForm, setRfqForm] = useState({
    productId: products[0]?.id || 'custom',
    customProductName: '',
    quantity: '500',
    unit: products[0]?.unit || 'kg',
    targetPrice: '',
    deliveryLocation: wholesalerProfile?.location || currentUser?.location || '',
    deliveryDate: '',
    requirements: '',
  });
  const [rfqSuccess, setRfqSuccess] = useState('');

  // Counteroffer inputs keyed by request id
  const [counterDrafts, setCounterDrafts] = useState({});

  // Recurring Purchase Form State
  const [recForm, setRecForm] = useState({
    productName: products[0]?.name || '',
    quantity: '250',
    unit: products[0]?.unit || 'kg',
    frequency: 'Monthly',
    nextDate: '',
    status: 'Active',
  });

  // Profile State
  const [profileForm, setProfileForm] = useState({
    businessName: wholesalerProfile?.businessName || currentUser?.name || '',
    contactPerson: wholesalerProfile?.contactPerson || currentUser?.name || '',
    email: wholesalerProfile?.email || currentUser?.email || '',
    mobile: wholesalerProfile?.mobile || currentUser?.mobile || '',
    location: wholesalerProfile?.location || currentUser?.location || '',
    tradeLicense: wholesalerProfile?.tradeLicense || '',
  });

  const metrics = useMemo(() => {
    const totalBulkOrders = bulkOrders.length;
    const pendingQuotations = wholesaleRequests.filter(
      (r) => r.status !== 'Accepted' && r.status !== 'Rejected'
    ).length;
    const activeNegotiations = wholesaleRequests.filter(
      (r) => r.status === 'Negotiating' || r.status === 'Pending Quote' || r.mode === 'negotiate'
    ).length;
    const completedPurchases = bulkOrders.filter((o) => o.status === 'Delivered').length;
    const totalPurchaseAmount = bulkOrders
      .filter((o) => o.status !== 'Cancelled')
      .reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);

    return {
      totalBulkOrders,
      pendingQuotations,
      activeNegotiations,
      completedPurchases,
      totalPurchaseAmount,
    };
  }, [bulkOrders, wholesaleRequests]);

  const handleTabSelect = (tabId) => {
    setActiveTab(tabId);
    setRfqSuccess('');
  };

  const handleOpenRfqForProduct = (product) => {
    setRfqForm((prev) => ({
      ...prev,
      productId: product.id,
      customProductName: product.name,
      unit: product.unit,
      quantity: String(Math.max(Number(product.minOrderQty || 1), 50)),
      targetPrice: String(product.wholesaleRate || product.price || ''),
    }));
    setActiveTab('request-quotations');
  };

  const handleRfqSubmit = (e) => {
    e.preventDefault();
    const matchedProd = products.find((p) => p.id === rfqForm.productId);
    const productName = matchedProd ? matchedProd.name : rfqForm.customProductName.trim();
    if (!productName) return;

    onSubmitQuotation({
      productName,
      farmerName: matchedProd?.farmerName || 'Verified Producers',
      farmerQuotation: matchedProd
        ? Number(matchedProd.wholesaleRate || matchedProd.price)
        : Number(rfqForm.targetPrice || 0),
      quantity: Number(rfqForm.quantity),
      unit: matchedProd?.unit || rfqForm.unit,
      targetPrice: Number(rfqForm.targetPrice),
      deliveryLocation: rfqForm.deliveryLocation.trim(),
      deliveryDate: rfqForm.deliveryDate,
      requirements: rfqForm.requirements.trim(),
      buyerName: profileForm.businessName || currentUser?.name || 'Wholesale Buyer',
    });

    setRfqSuccess(`Quotation request submitted for ${productName} (${rfqForm.quantity} ${matchedProd?.unit || rfqForm.unit}).`);
    setRfqForm((prev) => ({
      ...prev,
      customProductName: '',
      requirements: '',
    }));
  };

  const handleCounterSubmit = (e, req) => {
    e.preventDefault();
    const draft = counterDrafts[req.id] || {};
    const nextPrice = Number(draft.price || req.targetPrice);
    const nextQty = Number(draft.quantity || req.quantity);
    if (!nextPrice || !nextQty) return;
    onUpdateNegotiation(req.id, {
      action: 'counteroffer',
      buyerOffer: nextPrice,
      quantity: nextQty,
    });
    setCounterDrafts((prev) => ({ ...prev, [req.id]: { price: '', quantity: '' } }));
  };

  const handleAddRecurringSubmit = (e) => {
    e.preventDefault();
    if (!recForm.productName.trim() || !recForm.nextDate) return;
    onAddRecurring({
      productName: recForm.productName.trim(),
      quantity: Number(recForm.quantity),
      unit: recForm.unit,
      frequency: recForm.frequency,
      nextDate: recForm.nextDate,
      status: recForm.status,
    });
    setRecForm((prev) => ({ ...prev, nextDate: '' }));
  };

  const completedBulkOrders = bulkOrders.filter(
    (o) => o.status === 'Delivered' || o.status === 'Cancelled'
  );

  const sidebarItemsWithBadges = SIDEBAR_ITEMS.map((item) => ({
    ...item,
    badge:
      item.id === 'my-quotations'
        ? wholesaleRequests.length
        : item.id === 'bulk-orders'
          ? bulkOrders.length
          : 0,
  }));

  return (
    <DashboardLayout
      workspaceTitle="Wholesale & Retail Hub"
      sidebarLabel="Retailer and Wholesaler Dashboard Sidebar"
      sidebarItems={sidebarItemsWithBadges}
      activeTab={activeTab}
      onSelectTab={handleTabSelect}
      headerSubtitle={wholesalerProfile?.businessName || currentUser?.name || 'Retailer & Wholesaler Trade Desk'}
      headerActions={
        <>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => handleTabSelect('request-quotations')}
          >
            <FileSpreadsheet size={15} />
            Request Quotation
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
      backLabel="Back to Storefront"
      onBack={onBackToMarketplace}
    >
          {/* ================= OVERVIEW TAB ================= */}
          {activeTab === 'overview' && (
            <>
              <div className="fd-kpi-grid fd-kpi-grid--5">
                <div className="fd-kpi-card">
                  <div className="fd-kpi-card__top">
                    <span className="fd-kpi-card__label">Total Bulk Orders</span>
                    <div className="fd-kpi-card__icon"><PackageCheck size={18} /></div>
                  </div>
                  <div className="fd-kpi-card__val tabular-nums">{metrics.totalBulkOrders}</div>
                </div>

                <div className="fd-kpi-card">
                  <div className="fd-kpi-card__top">
                    <span className="fd-kpi-card__label">Pending Quotations</span>
                    <div className="fd-kpi-card__icon"><ClipboardList size={18} /></div>
                  </div>
                  <div className="fd-kpi-card__val tabular-nums">{metrics.pendingQuotations}</div>
                </div>

                <div className="fd-kpi-card">
                  <div className="fd-kpi-card__top">
                    <span className="fd-kpi-card__label">Active Negotiations</span>
                    <div className="fd-kpi-card__icon"><Handshake size={18} /></div>
                  </div>
                  <div className="fd-kpi-card__val tabular-nums">{metrics.activeNegotiations}</div>
                </div>

                <div className="fd-kpi-card">
                  <div className="fd-kpi-card__top">
                    <span className="fd-kpi-card__label">Completed Purchases</span>
                    <div className="fd-kpi-card__icon"><CheckCircle2 size={18} /></div>
                  </div>
                  <div className="fd-kpi-card__val tabular-nums">{metrics.completedPurchases}</div>
                </div>

                <div className="fd-kpi-card">
                  <div className="fd-kpi-card__top">
                    <span className="fd-kpi-card__label">Total Purchase Amount</span>
                    <div className="fd-kpi-card__icon"><Wallet size={18} /></div>
                  </div>
                  <div className="fd-kpi-card__val tabular-nums">
                    ₹{metrics.totalPurchaseAmount.toLocaleString('en-IN')}
                  </div>
                </div>
              </div>

              <div className="fd-grid-2">
                <section className="fd-panel">
                  <div className="fd-panel__head">
                    <h2 className="fd-panel__title">Recent Quotations &amp; Negotiations</h2>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => handleTabSelect('negotiations')}>
                      Open Negotiations →
                    </button>
                  </div>
                  {wholesaleRequests.length === 0 ? (
                    <div className="empty-state" style={{ padding: '1.75rem 1rem' }}>
                      <p className="empty-state__desc">
                        No quotation requests submitted yet. Browse the Bulk Marketplace or create a Request for Quotation.
                      </p>
                      <button type="button" className="btn btn-primary btn-sm" onClick={() => handleTabSelect('request-quotations')}>
                        Request Quotation
                      </button>
                    </div>
                  ) : (
                    <div className="price-table-wrap" style={{ boxShadow: 'none' }}>
                      <table className="price-table" style={{ minWidth: 420 }}>
                        <thead>
                          <tr>
                            <th>Product</th>
                            <th>Quantity</th>
                            <th>Buyer Offer</th>
                            <th>Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {wholesaleRequests.slice(0, 5).map((req) => (
                            <tr key={req.id}>
                              <td style={{ fontWeight: 700 }}>{req.productName}</td>
                              <td className="tabular-nums">{req.quantity} {req.unit}</td>
                              <td className="tabular-nums">
                                {req.targetPrice ? `₹${Number(req.targetPrice).toLocaleString('en-IN')}/${req.unit}` : 'Open'}
                              </td>
                              <td><span className="badge badge-green">{req.status || 'Pending Quote'}</span></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>

                <section className="fd-panel">
                  <div className="fd-panel__head">
                    <h2 className="fd-panel__title">Recent Bulk Orders</h2>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => handleTabSelect('bulk-orders')}>
                      All Bulk Orders →
                    </button>
                  </div>
                  {bulkOrders.length === 0 ? (
                    <div className="empty-state" style={{ padding: '1.75rem 1rem' }}>
                      <p className="empty-state__desc">
                        No bulk orders placed yet. Accept a farmer quotation or negotiation offer to confirm a bulk order.
                      </p>
                    </div>
                  ) : (
                    <div className="price-table-wrap" style={{ boxShadow: 'none' }}>
                      <table className="price-table" style={{ minWidth: 420 }}>
                        <thead>
                          <tr>
                            <th>Order ID</th>
                            <th>Product</th>
                            <th>Total</th>
                            <th>Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {bulkOrders.slice(0, 5).map((ord) => (
                            <tr key={ord.id}>
                              <td className="tabular-nums" style={{ fontWeight: 700 }}>{ord.id}</td>
                              <td>{ord.productName}</td>
                              <td className="tabular-nums">₹{Number(ord.totalAmount).toLocaleString('en-IN')}</td>
                              <td><span className="badge badge-green">{ord.status}</span></td>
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

          {/* ================= BULK MARKETPLACE TAB ================= */}
          {activeTab === 'bulk-marketplace' && (
            <section className="fd-panel">
              <div className="fd-panel__head">
                <h2 className="fd-panel__title">Bulk Marketplace ({products.length} lots)</h2>
                <button type="button" className="btn btn-primary btn-sm" onClick={() => handleTabSelect('request-quotations')}>
                  Custom Quotation Request
                </button>
              </div>

              {products.length === 0 ? (
                <div className="empty-state">
                  <h3 className="empty-state__title">No agricultural products listed for bulk trade yet</h3>
                  <p className="empty-state__desc">
                    Products published by farmers in the marketplace will appear here with wholesale rates and minimum bulk quantities—or you can still submit a custom Request for Quotation.
                  </p>
                  <button type="button" className="btn btn-primary" onClick={() => handleTabSelect('request-quotations')}>
                    Submit Custom RFQ
                  </button>
                </div>
              ) : (
                <div className="products-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))' }}>
                  {products.map((prod) => {
                    const minBulkQty = Math.max(Number(prod.minOrderQty || 1), 25);
                    return (
                      <article key={prod.id} className="card product-card">
                        <div className="product-card__media">
                          <img
                            src={prod.images?.[0] || prod.image}
                            alt={prod.name}
                            className="product-card__img"
                            loading="lazy"
                          />
                          <span className="badge badge-gold product-card__grade">{prod.qualityGrade}</span>
                          <span className="product-card__cat">{prod.category}</span>
                        </div>
                        <div className="product-card__body">
                          <h3 className="product-card__title">{prod.name}</h3>
                          <div className="product-card__meta">
                            <div className="product-card__meta-row">
                              <UserCheck size={14} color="var(--green-600)" />
                              <span>{prod.farmerName}</span>
                            </div>
                            <div className="product-card__meta-row">
                              <MapPin size={14} color="var(--ink-400)" />
                              <span>{prod.location}</span>
                            </div>
                          </div>

                          <div style={{ marginTop: '0.75rem', padding: '0.65rem', borderRadius: 'var(--radius-sm)', background: 'var(--cream-50)', border: '1px solid var(--border-soft)', fontSize: '0.82rem', display: 'grid', gap: '0.25rem' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                              <span>Available Quantity:</span>
                              <strong className="tabular-nums">{Number(prod.availableQty).toLocaleString('en-IN')} {prod.unit}</strong>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                              <span>Min Bulk Quantity:</span>
                              <strong className="tabular-nums">{minBulkQty} {prod.unit}</strong>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                              <span>Price per Unit:</span>
                              <strong className="tabular-nums">₹{Number(prod.price).toLocaleString('en-IN')}/{prod.unit}</strong>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--green-600)' }}>
                              <span>Bulk Price Info:</span>
                              <strong className="tabular-nums">
                                {prod.wholesaleRate
                                  ? `₹${Number(prod.wholesaleRate).toLocaleString('en-IN')}/${prod.unit}`
                                  : 'Negotiable via RFQ'}
                              </strong>
                            </div>
                          </div>

                          <button
                            type="button"
                            className="btn btn-primary"
                            style={{ marginTop: '0.9rem', width: '100%' }}
                            onClick={() => handleOpenRfqForProduct(prod)}
                          >
                            Request Quotation
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* ================= REQUEST QUOTATION PAGE ================= */}
          {activeTab === 'request-quotations' && (
            <section className="fd-panel" style={{ maxWidth: 820 }}>
              <div className="fd-panel__head">
                <h2 className="fd-panel__title">Request Quotation (RFQ)</h2>
                <span className="badge badge-green">Bulk Procurement</span>
              </div>

              <form onSubmit={handleRfqSubmit} style={{ display: 'grid', gap: '1rem' }}>
                {rfqSuccess && (
                  <div className="alert-banner alert-banner--success" role="status">
                    <CheckCircle2 size={18} />
                    <span>{rfqSuccess}</span>
                  </div>
                )}

                <div className="auth-row-2">
                  <div className="form-group">
                    <label className="form-label" htmlFor="rfq-product">Select Product</label>
                    <select
                      id="rfq-product"
                      className="form-select input-rounded"
                      value={rfqForm.productId}
                      onChange={(e) => {
                        const val = e.target.value;
                        const matched = products.find((p) => p.id === val);
                        setRfqForm((prev) => ({
                          ...prev,
                          productId: val,
                          unit: matched?.unit || prev.unit,
                          targetPrice: matched ? String(matched.wholesaleRate || matched.price) : prev.targetPrice,
                        }));
                      }}
                    >
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} — {p.farmerName} ({p.availableQty} {p.unit})
                        </option>
                      ))}
                      <option value="custom">Custom / Specify Crop Name</option>
                    </select>
                  </div>

                  {rfqForm.productId === 'custom' && (
                    <div className="form-group">
                      <label className="form-label" htmlFor="rfq-custom-name">Product / Crop Name</label>
                      <input
                        id="rfq-custom-name"
                        required
                        className="form-input input-rounded"
                        placeholder="e.g., 1121 Steam Basmati Rice"
                        value={rfqForm.customProductName}
                        onChange={(e) => setRfqForm({ ...rfqForm, customProductName: e.target.value })}
                      />
                    </div>
                  )}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '0.85rem' }}>
                  <div className="form-group">
                    <label className="form-label" htmlFor="rfq-qty">Required Quantity</label>
                    <input
                      id="rfq-qty"
                      required
                      type="number"
                      min="1"
                      className="form-input input-rounded"
                      value={rfqForm.quantity}
                      onChange={(e) => setRfqForm({ ...rfqForm, quantity: e.target.value })}
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label" htmlFor="rfq-unit">Unit</label>
                    <select
                      id="rfq-unit"
                      className="form-select input-rounded"
                      value={rfqForm.unit}
                      onChange={(e) => setRfqForm({ ...rfqForm, unit: e.target.value })}
                    >
                      <option value="kg">kg</option>
                      <option value="quintal">quintal</option>
                      <option value="ton">ton</option>
                      <option value="piece">piece</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label" htmlFor="rfq-price">Target Price (₹ / unit)</label>
                    <input
                      id="rfq-price"
                      required
                      type="number"
                      min="1"
                      className="form-input input-rounded"
                      placeholder="Target offer rate"
                      value={rfqForm.targetPrice}
                      onChange={(e) => setRfqForm({ ...rfqForm, targetPrice: e.target.value })}
                    />
                  </div>
                </div>

                <div className="auth-row-2">
                  <div className="form-group">
                    <label className="form-label" htmlFor="rfq-loc">Delivery Location</label>
                    <input
                      id="rfq-loc"
                      required
                      className="form-input input-rounded"
                      placeholder="Warehouse / APMC / City"
                      value={rfqForm.deliveryLocation}
                      onChange={(e) => setRfqForm({ ...rfqForm, deliveryLocation: e.target.value })}
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label" htmlFor="rfq-date">Required Delivery Date</label>
                    <input
                      id="rfq-date"
                      required
                      type="date"
                      className="form-input input-rounded"
                      value={rfqForm.deliveryDate}
                      onChange={(e) => setRfqForm({ ...rfqForm, deliveryDate: e.target.value })}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="rfq-notes">Additional Requirements</label>
                  <textarea
                    id="rfq-notes"
                    rows={3}
                    className="form-textarea input-rounded"
                    placeholder="Packaging size (e.g., 50 kg jute sacks), moisture limit, grade certification, or transport instructions..."
                    value={rfqForm.requirements}
                    onChange={(e) => setRfqForm({ ...rfqForm, requirements: e.target.value })}
                  />
                </div>

                <button type="submit" className="btn btn-primary btn-lg" style={{ justifySelf: 'start' }}>
                  Submit Request
                </button>
              </form>
            </section>
          )}

          {/* ================= MY QUOTATIONS TAB ================= */}
          {activeTab === 'my-quotations' && (
            <section className="fd-panel">
              <div className="fd-panel__head">
                <h2 className="fd-panel__title">My Quotations ({wholesaleRequests.length})</h2>
                <button type="button" className="btn btn-primary btn-sm" onClick={() => handleTabSelect('request-quotations')}>
                  New Quotation Request
                </button>
              </div>
              {wholesaleRequests.length === 0 ? (
                <div className="empty-state">
                  <h3 className="empty-state__title">No quotations submitted yet</h3>
                  <p className="empty-state__desc">Submit a Request for Quotation to track farmer pricing and move into negotiations.</p>
                </div>
              ) : (
                <div className="price-table-wrap" style={{ boxShadow: 'none' }}>
                  <table className="price-table">
                    <thead>
                      <tr>
                        <th>Product</th>
                        <th>Quantity</th>
                        <th>Target Price</th>
                        <th>Delivery Location</th>
                        <th>Delivery Date</th>
                        <th>Status</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {wholesaleRequests.map((req) => (
                        <tr key={req.id}>
                          <td style={{ fontWeight: 700, color: 'var(--forest-900)' }}>{req.productName}</td>
                          <td className="tabular-nums">{req.quantity} {req.unit}</td>
                          <td className="tabular-nums">
                            {req.targetPrice ? `₹${Number(req.targetPrice).toLocaleString('en-IN')}/${req.unit}` : 'Open'}
                          </td>
                          <td>{req.deliveryLocation || '—'}</td>
                          <td className="tabular-nums">{req.deliveryDate || '—'}</td>
                          <td><span className="badge badge-green">{req.status || 'Pending Quote'}</span></td>
                          <td>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => handleTabSelect('negotiations')}
                            >
                              Negotiate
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

          {/* ================= NEGOTIATION PAGE ================= */}
          {activeTab === 'negotiations' && (
            <section className="fd-panel">
              <div className="fd-panel__head">
                <h2 className="fd-panel__title">Price Negotiations ({wholesaleRequests.length})</h2>
              </div>

              {wholesaleRequests.length === 0 ? (
                <div className="empty-state">
                  <h3 className="empty-state__title">No active negotiations</h3>
                  <p className="empty-state__desc">
                    Request a quotation on any product to compare farmer quotations, accept/reject offers, or submit counteroffers.
                  </p>
                  <button type="button" className="btn btn-primary" onClick={() => handleTabSelect('request-quotations')}>
                    Create Quotation Request
                  </button>
                </div>
              ) : (
                <div style={{ display: 'grid', gap: '1rem' }}>
                  {wholesaleRequests.map((req) => {
                    const draft = counterDrafts[req.id] || {};
                    const farmerQuote = req.farmerQuotation || req.targetPrice || 0;
                    const buyerOffer = req.targetPrice || 0;
                    const isClosed = req.status === 'Accepted' || req.status === 'Rejected';

                    return (
                      <article
                        key={req.id}
                        style={{
                          padding: '1.2rem',
                          borderRadius: 'var(--radius-lg)',
                          border: '1px solid var(--border-soft)',
                          background: 'var(--cream-50)',
                          display: 'grid',
                          gap: '0.9rem',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                          <div>
                            <h3 style={{ margin: 0, fontSize: '1.08rem', color: 'var(--forest-900)' }}>{req.productName}</h3>
                            <div style={{ fontSize: '0.8rem', color: 'var(--ink-600)' }}>
                              {req.farmerName || 'Verified Producers'} • Delivery: {req.deliveryLocation || 'Standard Hub'}
                            </div>
                          </div>
                          <span className={`badge ${req.status === 'Rejected' ? 'badge-cream' : 'badge-green'}`}>
                            {req.status || 'Pending Quote'}
                          </span>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0.75rem' }}>
                          <div className="passport-field" style={{ background: 'var(--white)' }}>
                            <div className="passport-field__label">Farmer Quotation</div>
                            <div className="passport-field__value tabular-nums">
                              {farmerQuote ? `₹${Number(farmerQuote).toLocaleString('en-IN')} / ${req.unit}` : 'Awaiting quote'}
                            </div>
                          </div>
                          <div className="passport-field" style={{ background: 'var(--white)' }}>
                            <div className="passport-field__label">Buyer Offer</div>
                            <div className="passport-field__value tabular-nums" style={{ color: 'var(--green-600)' }}>
                              {buyerOffer ? `₹${Number(buyerOffer).toLocaleString('en-IN')} / ${req.unit}` : 'Open'}
                            </div>
                          </div>
                          <div className="passport-field" style={{ background: 'var(--white)' }}>
                            <div className="passport-field__label">Quantity</div>
                            <div className="passport-field__value tabular-nums">
                              {Number(req.quantity).toLocaleString('en-IN')} {req.unit}
                            </div>
                          </div>
                          <div className="passport-field" style={{ background: 'var(--white)' }}>
                            <div className="passport-field__label">Estimated Value</div>
                            <div className="passport-field__value tabular-nums">
                              ₹{(Number(buyerOffer || farmerQuote || 0) * Number(req.quantity || 0)).toLocaleString('en-IN')}
                            </div>
                          </div>
                        </div>

                        {!isClosed && (
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: '1rem', flexWrap: 'wrap' }}>
                            <div style={{ display: 'flex', gap: '0.5rem' }}>
                              <button
                                type="button"
                                className="btn btn-primary btn-sm"
                                onClick={() => onUpdateNegotiation(req.id, { action: 'accept' })}
                              >
                                <CheckCircle2 size={15} />
                                Accept Offer
                              </button>
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={() =>
                                  setConfirmDialog({
                                    title: 'Reject Quotation Offer',
                                    message: `Reject the wholesale offer for "${req.productName}"?`,
                                    confirmLabel: 'Reject Offer',
                                    destructive: true,
                                    onConfirm: () => onUpdateNegotiation(req.id, { action: 'reject' }),
                                  })
                                }
                              >
                                <XCircle size={15} />
                                Reject Offer
                              </button>
                            </div>

                            <form
                              onSubmit={(e) => handleCounterSubmit(e, req)}
                              style={{ display: 'flex', alignItems: 'flex-end', gap: '0.5rem', flexWrap: 'wrap' }}
                            >
                              <input
                                type="number"
                                min="1"
                                className="form-input"
                                style={{ width: 120 }}
                                placeholder={`Qty (${req.unit})`}
                                value={draft.quantity ?? ''}
                                onChange={(e) =>
                                  setCounterDrafts((prev) => ({
                                    ...prev,
                                    [req.id]: { ...draft, quantity: e.target.value },
                                  }))
                                }
                              />
                              <input
                                type="number"
                                min="1"
                                className="form-input"
                                style={{ width: 135 }}
                                placeholder={`Price ₹/${req.unit}`}
                                value={draft.price ?? ''}
                                onChange={(e) =>
                                  setCounterDrafts((prev) => ({
                                    ...prev,
                                    [req.id]: { ...draft, price: e.target.value },
                                  }))
                                }
                              />
                              <button type="submit" className="btn btn-forest btn-sm">
                                Submit Counteroffer
                              </button>
                            </form>
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* ================= BULK ORDERS TAB ================= */}
          {activeTab === 'bulk-orders' && (
            <section className="fd-panel">
              <div className="fd-panel__head">
                <h2 className="fd-panel__title">Bulk Orders ({bulkOrders.length})</h2>
              </div>
              {bulkOrders.length === 0 ? (
                <div className="empty-state">
                  <h3 className="empty-state__title">No bulk orders placed yet</h3>
                  <p className="empty-state__desc">Accepted quotations and negotiations create active bulk orders tracked here.</p>
                </div>
              ) : (
                <div className="price-table-wrap" style={{ boxShadow: 'none' }}>
                  <table className="price-table">
                    <thead>
                      <tr>
                        <th>Order ID</th>
                        <th>Product</th>
                        <th>Quantity</th>
                        <th>Unit Price</th>
                        <th>Total Amount</th>
                        <th>Delivery Location</th>
                        <th>Status</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {bulkOrders.map((ord) => (
                        <tr key={ord.id}>
                          <td className="tabular-nums" style={{ fontWeight: 700 }}>{ord.id}</td>
                          <td style={{ fontWeight: 600 }}>{ord.productName}</td>
                          <td className="tabular-nums">{ord.quantity} {ord.unit}</td>
                          <td className="tabular-nums">₹{Number(ord.unitPrice).toLocaleString('en-IN')}</td>
                          <td className="tabular-nums" style={{ fontWeight: 700 }}>₹{Number(ord.totalAmount).toLocaleString('en-IN')}</td>
                          <td>{ord.deliveryLocation || '—'}</td>
                          <td><span className="badge badge-green">{ord.status}</span></td>
                          <td>
                            {ord.status === 'Processing' && (
                              <button
                                type="button"
                                className="btn btn-primary btn-sm"
                                onClick={() => onUpdateBulkOrderStatus(ord.id, 'Delivered')}
                              >
                                Mark Delivered
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {/* ================= RECURRING PURCHASES TAB ================= */}
          {activeTab === 'recurring' && (
            <div style={{ display: 'grid', gap: '1.5rem' }}>
              <section className="fd-panel">
                <div className="fd-panel__head">
                  <h2 className="fd-panel__title">Schedule Recurring Bulk Purchase</h2>
                </div>
                <form onSubmit={handleAddRecurringSubmit} style={{ display: 'grid', gap: '0.9rem' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '0.8rem' }}>
                    <div className="form-group">
                      <label className="form-label">Product</label>
                      <input
                        required
                        className="form-input input-rounded"
                        placeholder="Crop / Commodity"
                        value={recForm.productName}
                        onChange={(e) => setRecForm({ ...recForm, productName: e.target.value })}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Quantity</label>
                      <input
                        required
                        type="number"
                        min="1"
                        className="form-input input-rounded"
                        value={recForm.quantity}
                        onChange={(e) => setRecForm({ ...recForm, quantity: e.target.value })}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Unit</label>
                      <select
                        className="form-select input-rounded"
                        value={recForm.unit}
                        onChange={(e) => setRecForm({ ...recForm, unit: e.target.value })}
                      >
                        <option value="kg">kg</option>
                        <option value="quintal">quintal</option>
                        <option value="ton">ton</option>
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Frequency</label>
                      <select
                        className="form-select input-rounded"
                        value={recForm.frequency}
                        onChange={(e) => setRecForm({ ...recForm, frequency: e.target.value })}
                      >
                        <option value="Weekly">Weekly</option>
                        <option value="Bi-weekly">Bi-weekly</option>
                        <option value="Monthly">Monthly</option>
                        <option value="Quarterly">Quarterly</option>
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Next Purchase Date</label>
                      <input
                        required
                        type="date"
                        className="form-input input-rounded"
                        value={recForm.nextDate}
                        onChange={(e) => setRecForm({ ...recForm, nextDate: e.target.value })}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Status</label>
                      <select
                        className="form-select input-rounded"
                        value={recForm.status}
                        onChange={(e) => setRecForm({ ...recForm, status: e.target.value })}
                      >
                        <option value="Active">Active</option>
                        <option value="Inactive">Inactive</option>
                      </select>
                    </div>
                  </div>
                  <button type="submit" className="btn btn-primary" style={{ justifySelf: 'start' }}>
                    <Plus size={16} /> Add Recurring Schedule
                  </button>
                </form>
              </section>

              <section className="fd-panel">
                <div className="fd-panel__head">
                  <h2 className="fd-panel__title">Recurring Purchases ({recurringPurchases.length})</h2>
                </div>
                {recurringPurchases.length === 0 ? (
                  <p style={{ margin: 0, color: 'var(--ink-600)' }}>No recurring purchase schedules added yet.</p>
                ) : (
                  <div className="price-table-wrap" style={{ boxShadow: 'none' }}>
                    <table className="price-table">
                      <thead>
                        <tr>
                          <th>Product</th>
                          <th>Quantity</th>
                          <th>Frequency</th>
                          <th>Next Purchase Date</th>
                          <th>Status</th>
                          <th>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {recurringPurchases.map((rec) => (
                          <tr key={rec.id}>
                            <td style={{ fontWeight: 700 }}>{rec.productName}</td>
                            <td className="tabular-nums">{rec.quantity} {rec.unit}</td>
                            <td>{rec.frequency}</td>
                            <td className="tabular-nums">{rec.nextDate}</td>
                            <td>
                              <span className={`badge ${rec.status === 'Active' ? 'badge-green' : 'badge-cream'}`}>
                                {rec.status}
                              </span>
                            </td>
                            <td>
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={() => onToggleRecurringStatus(rec.id)}
                              >
                                {rec.status === 'Active' ? 'Set Inactive' : 'Set Active'}
                              </button>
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

          {/* ================= ORDER HISTORY TAB ================= */}
          {activeTab === 'order-history' && (
            <section className="fd-panel">
              <div className="fd-panel__head">
                <h2 className="fd-panel__title">Order History ({completedBulkOrders.length})</h2>
              </div>
              {completedBulkOrders.length === 0 ? (
                <p style={{ margin: 0, color: 'var(--ink-600)' }}>
                  No completed or closed bulk orders yet.
                </p>
              ) : (
                <div className="price-table-wrap" style={{ boxShadow: 'none' }}>
                  <table className="price-table">
                    <thead>
                      <tr>
                        <th>Order ID</th>
                        <th>Date</th>
                        <th>Product</th>
                        <th>Quantity</th>
                        <th>Total Amount</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {completedBulkOrders.map((ord) => (
                        <tr key={ord.id}>
                          <td className="tabular-nums" style={{ fontWeight: 700 }}>{ord.id}</td>
                          <td>{ord.date}</td>
                          <td>{ord.productName}</td>
                          <td className="tabular-nums">{ord.quantity} {ord.unit}</td>
                          <td className="tabular-nums" style={{ fontWeight: 700 }}>₹{Number(ord.totalAmount).toLocaleString('en-IN')}</td>
                          <td><span className="badge badge-green">{ord.status}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {/* ================= PROFILE TAB ================= */}
          {activeTab === 'profile' && (
            <section className="fd-panel" style={{ maxWidth: 680 }}>
              <div className="fd-panel__head">
                <h2 className="fd-panel__title">Retailer / Wholesaler Profile</h2>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  onSaveProfile(profileForm);
                }}
                style={{ display: 'grid', gap: '0.9rem' }}
              >
                <div className="auth-row-2">
                  <div className="form-group">
                    <label className="form-label">Business / Company Name</label>
                    <input className="form-input input-rounded" value={profileForm.businessName} onChange={(e) => setProfileForm({ ...profileForm, businessName: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Contact Person</label>
                    <input className="form-input input-rounded" value={profileForm.contactPerson} onChange={(e) => setProfileForm({ ...profileForm, contactPerson: e.target.value })} />
                  </div>
                </div>
                <div className="auth-row-2">
                  <div className="form-group">
                    <label className="form-label">Business Email</label>
                    <input type="email" className="form-input input-rounded" value={profileForm.email} onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Mobile Number</label>
                    <input className="form-input input-rounded" value={profileForm.mobile} onChange={(e) => setProfileForm({ ...profileForm, mobile: e.target.value })} />
                  </div>
                </div>
                <div className="auth-row-2">
                  <div className="form-group">
                    <label className="form-label">Warehouse / Delivery Location</label>
                    <input className="form-input input-rounded" value={profileForm.location} onChange={(e) => setProfileForm({ ...profileForm, location: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Trade License / GST Reference (Optional)</label>
                    <input className="form-input input-rounded" value={profileForm.tradeLicense} onChange={(e) => setProfileForm({ ...profileForm, tradeLicense: e.target.value })} />
                  </div>
                </div>
                <button type="submit" className="btn btn-primary" style={{ justifySelf: 'start' }}>
                  Save Business Profile
                </button>
              </form>
            </section>
          )}
      <ConfirmDialog dialog={confirmDialog} onClose={() => setConfirmDialog(null)} />
    </DashboardLayout>
  );
}
