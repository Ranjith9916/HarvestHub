import React, { useState, useMemo } from 'react';
import {
  LayoutDashboard,
  Wrench,
  PlusCircle,
  CalendarCheck,
  MessageSquare,
  Wallet,
  Star,
  UserCircle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Trash2,
  Upload,
} from 'lucide-react';
import { SERVICE_CATEGORIES, SERVICE_IMAGE_PRESETS } from '../data/marketplaceData';
import DashboardLayout from './DashboardLayout';
import ConfirmDialog from './ConfirmDialog';

const SIDEBAR_ITEMS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'my-services', label: 'My Services', icon: Wrench },
  { id: 'add-service', label: 'Add Service', icon: PlusCircle },
  { id: 'bookings', label: 'Bookings', icon: CalendarCheck },
  { id: 'customer-requests', label: 'Customer Requests', icon: MessageSquare },
  { id: 'earnings', label: 'Earnings', icon: Wallet },
  { id: 'reviews', label: 'Reviews', icon: Star },
  { id: 'profile', label: 'Profile', icon: UserCircle },
];

export default function ServiceProviderDashboard({
  currentUser,
  services,
  onAddService,
  onToggleServiceAvailability,
  onDeleteService,
  bookings,
  onUpdateBookingStatus,
  customerRequests,
  onConvertRequestToBooking,
  reviews,
  providerProfile,
  onSaveProfile,
  onBackToMarketplace,
  onGoHome,
}) {
  const [activeTab, setActiveTab] = useState('overview');
  const [confirmDialog, setConfirmDialog] = useState(null);

  const [srvForm, setSrvForm] = useState({
    serviceName: '',
    serviceCategory: SERVICE_CATEGORIES[0].name,
    providerName: providerProfile?.businessName || currentUser?.name || '',
    priceValue: '',
    rateUnit: 'hour',
    location: providerProfile?.location || currentUser?.location || '',
    equipment: '',
    availableDates: 'Mon–Sat, 6:00 AM – 6:00 PM',
    availability: 'Available',
    description: '',
    imagePreset: SERVICE_IMAGE_PRESETS[0].value,
    images: [],
  });
  const [srvSuccess, setSrvSuccess] = useState('');

  const [profileForm, setProfileForm] = useState({
    businessName: providerProfile?.businessName || currentUser?.name || '',
    contactPerson: providerProfile?.contactPerson || currentUser?.name || '',
    email: providerProfile?.email || currentUser?.email || '',
    mobile: providerProfile?.mobile || currentUser?.mobile || '',
    location: providerProfile?.location || currentUser?.location || '',
    equipmentSummary: providerProfile?.equipmentSummary || '',
  });

  const metrics = useMemo(() => {
    const totalServices = services.length;
    const pendingBookings = bookings.filter((b) => b.status === 'Pending').length;
    const confirmedBookings = bookings.filter((b) => b.status === 'Confirmed').length;
    const completedBookings = bookings.filter((b) => b.status === 'Completed').length;
    const earnings = bookings
      .filter((b) => b.status === 'Completed' || b.status === 'Confirmed')
      .reduce((sum, b) => sum + Number(b.estimatedPrice || 0), 0);

    return {
      totalServices,
      pendingBookings,
      confirmedBookings,
      completedBookings,
      earnings,
    };
  }, [services, bookings]);

  const handleTabSelect = (tabId) => {
    setActiveTab(tabId);
    setSrvSuccess('');
  };

  const handleUploadImages = (e) => {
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
        setSrvForm((prev) => ({ ...prev, images: [...prev.images, ...valid] }));
      }
    });
  };

  const handlePublishService = (e) => {
    e.preventDefault();
    if (!srvForm.serviceName.trim() || !srvForm.providerName.trim() || !srvForm.priceValue || !srvForm.location.trim()) {
      return;
    }

    const gallery = srvForm.images.length > 0 ? srvForm.images : [srvForm.imagePreset];
    onAddService({
      serviceName: srvForm.serviceName.trim(),
      serviceCategory: srvForm.serviceCategory,
      providerName: srvForm.providerName.trim(),
      priceValue: Number(srvForm.priceValue),
      rate: `₹${Number(srvForm.priceValue).toLocaleString('en-IN')} / ${srvForm.rateUnit}`,
      location: srvForm.location.trim(),
      equipment: srvForm.equipment.trim(),
      availableDates: srvForm.availableDates.trim(),
      availability: srvForm.availability,
      description: srvForm.description.trim(),
      image: gallery[0],
      images: gallery,
    });

    setSrvSuccess(`"${srvForm.serviceName.trim()}" published to the Agricultural Services directory.`);
    setSrvForm((prev) => ({
      ...prev,
      serviceName: '',
      priceValue: '',
      equipment: '',
      description: '',
      images: [],
    }));
  };

  const sidebarItemsWithBadges = SIDEBAR_ITEMS.map((item) => ({
    ...item,
    badge:
      item.id === 'bookings'
        ? metrics.pendingBookings
        : item.id === 'my-services'
          ? services.length
          : 0,
  }));

  return (
    <DashboardLayout
      workspaceTitle="Service Provider Hub"
      sidebarLabel="Service Provider Dashboard Sidebar"
      sidebarItems={sidebarItemsWithBadges}
      activeTab={activeTab}
      onSelectTab={handleTabSelect}
      headerSubtitle={providerProfile?.businessName || currentUser?.name || 'Agricultural Service Provider'}
      headerActions={
        <>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => handleTabSelect('add-service')}
          >
            <PlusCircle size={15} />
            Add Service
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onBackToMarketplace}
          >
            <ArrowLeft size={15} />
            Directory
          </button>
        </>
      }
      backLabel="Services Directory"
      onBack={onBackToMarketplace}
      onHome={onGoHome || onBackToMarketplace}
    >
          {/* ================= OVERVIEW TAB ================= */}
          {activeTab === 'overview' && (
            <>
              <div className="fd-kpi-grid fd-kpi-grid--5">
                <div className="fd-kpi-card">
                  <div className="fd-kpi-card__top">
                    <span className="fd-kpi-card__label">Total Services</span>
                    <div className="fd-kpi-card__icon"><Wrench size={18} /></div>
                  </div>
                  <div className="fd-kpi-card__val tabular-nums">{metrics.totalServices}</div>
                </div>

                <div className="fd-kpi-card">
                  <div className="fd-kpi-card__top">
                    <span className="fd-kpi-card__label">Pending Bookings</span>
                    <div className="fd-kpi-card__icon"><Clock size={18} /></div>
                  </div>
                  <div className="fd-kpi-card__val tabular-nums">{metrics.pendingBookings}</div>
                </div>

                <div className="fd-kpi-card">
                  <div className="fd-kpi-card__top">
                    <span className="fd-kpi-card__label">Confirmed Bookings</span>
                    <div className="fd-kpi-card__icon"><CalendarCheck size={18} /></div>
                  </div>
                  <div className="fd-kpi-card__val tabular-nums">{metrics.confirmedBookings}</div>
                </div>

                <div className="fd-kpi-card">
                  <div className="fd-kpi-card__top">
                    <span className="fd-kpi-card__label">Completed Bookings</span>
                    <div className="fd-kpi-card__icon"><CheckCircle2 size={18} /></div>
                  </div>
                  <div className="fd-kpi-card__val tabular-nums">{metrics.completedBookings}</div>
                </div>

                <div className="fd-kpi-card">
                  <div className="fd-kpi-card__top">
                    <span className="fd-kpi-card__label">Earnings</span>
                    <div className="fd-kpi-card__icon"><Wallet size={18} /></div>
                  </div>
                  <div className="fd-kpi-card__val tabular-nums">
                    ₹{metrics.earnings.toLocaleString('en-IN')}
                  </div>
                </div>
              </div>

              <section className="fd-panel">
                <div className="fd-panel__head">
                  <h2 className="fd-panel__title">Recent Bookings</h2>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => handleTabSelect('bookings')}>
                    Manage All Bookings →
                  </button>
                </div>

                {bookings.length === 0 ? (
                  <div className="empty-state">
                    <h3 className="empty-state__title">No service bookings yet</h3>
                    <p className="empty-state__desc">
                      When farmers book your agricultural services, bookings appear here for confirmation and completion.
                    </p>
                  </div>
                ) : (
                  <div className="price-table-wrap" style={{ boxShadow: 'none' }}>
                    <table className="price-table">
                      <thead>
                        <tr>
                          <th>Booking ID</th>
                          <th>Service</th>
                          <th>Farmer</th>
                          <th>Location</th>
                          <th>Date</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {bookings.slice(0, 5).map((b) => (
                          <tr key={b.id}>
                            <td className="tabular-nums" style={{ fontWeight: 700 }}>{b.id}</td>
                            <td style={{ fontWeight: 600 }}>{b.serviceName}</td>
                            <td>{b.farmerName}</td>
                            <td>{b.location}</td>
                            <td className="tabular-nums">{b.date}</td>
                            <td><span className="badge badge-green">{b.status}</span></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </>
          )}

          {/* ================= MY SERVICES TAB ================= */}
          {activeTab === 'my-services' && (
            <section className="fd-panel">
              <div className="fd-panel__head">
                <h2 className="fd-panel__title">My Services ({services.length})</h2>
                <button type="button" className="btn btn-primary btn-sm" onClick={() => handleTabSelect('add-service')}>
                  <PlusCircle size={15} /> Add Service
                </button>
              </div>
              {services.length === 0 ? (
                <div className="empty-state">
                  <h3 className="empty-state__title">No services listed yet</h3>
                  <p className="empty-state__desc">Publish your equipment, tractor, testing, or logistics service.</p>
                  <button type="button" className="btn btn-primary" onClick={() => handleTabSelect('add-service')}>
                    Add Service
                  </button>
                </div>
              ) : (
                <div className="price-table-wrap" style={{ boxShadow: 'none' }}>
                  <table className="price-table">
                    <thead>
                      <tr>
                        <th>Service Name</th>
                        <th>Category</th>
                        <th>Rate</th>
                        <th>Location</th>
                        <th>Availability</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {services.map((s) => (
                        <tr key={s.id}>
                          <td style={{ fontWeight: 700 }}>{s.serviceName || s.serviceCategory}</td>
                          <td>{s.serviceCategory}</td>
                          <td className="tabular-nums">{s.rate}</td>
                          <td>{s.location}</td>
                          <td><span className="badge badge-green">{s.availability || 'Available'}</span></td>
                          <td>
                            <div style={{ display: 'flex', gap: '0.4rem' }}>
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={() => onToggleServiceAvailability(s.id)}
                              >
                                Toggle Status
                              </button>
                              <button
                                type="button"
                                className="btn btn-ghost btn-sm"
                                style={{ color: 'var(--danger-600)' }}
                                onClick={() =>
                                  setConfirmDialog({
                                    title: 'Delete Service',
                                    message: `Remove "${s.serviceName || s.serviceCategory}" from the Services directory?`,
                                    confirmLabel: 'Delete Service',
                                    destructive: true,
                                    onConfirm: () => onDeleteService(s.id),
                                  })
                                }
                                aria-label="Delete service"
                              >
                                <Trash2 size={14} />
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

          {/* ================= ADD SERVICE TAB ================= */}
          {activeTab === 'add-service' && (
            <section className="fd-panel" style={{ maxWidth: 840 }}>
              <div className="fd-panel__head">
                <h2 className="fd-panel__title">Add Service</h2>
                <span className="badge badge-green">Agricultural Service Listing</span>
              </div>

              <form onSubmit={handlePublishService} style={{ display: 'grid', gap: '1rem' }}>
                {srvSuccess && (
                  <div className="alert-banner alert-banner--success">
                    <CheckCircle2 size={18} /> <span>{srvSuccess}</span>
                  </div>
                )}

                <div className="auth-row-2">
                  <div className="form-group">
                    <label className="form-label">Service Name</label>
                    <input
                      required
                      className="form-input input-rounded"
                      placeholder="e.g., 55 HP Tractor with Rotavator"
                      value={srvForm.serviceName}
                      onChange={(e) => setSrvForm({ ...srvForm, serviceName: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Service Category</label>
                    <select
                      className="form-select input-rounded"
                      value={srvForm.serviceCategory}
                      onChange={(e) => setSrvForm({ ...srvForm, serviceCategory: e.target.value })}
                    >
                      {SERVICE_CATEGORIES.map((c) => (
                        <option key={c.id} value={c.name}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="auth-row-2">
                  <div className="form-group">
                    <label className="form-label">Provider / Business Name</label>
                    <input
                      required
                      className="form-input input-rounded"
                      value={srvForm.providerName}
                      onChange={(e) => setSrvForm({ ...srvForm, providerName: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Location</label>
                    <input
                      required
                      className="form-input input-rounded"
                      placeholder="District / Taluk coverage"
                      value={srvForm.location}
                      onChange={(e) => setSrvForm({ ...srvForm, location: e.target.value })}
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '0.85rem' }}>
                  <div className="form-group">
                    <label className="form-label">Starting Price (₹)</label>
                    <input
                      required
                      type="number"
                      min="1"
                      className="form-input input-rounded"
                      value={srvForm.priceValue}
                      onChange={(e) => setSrvForm({ ...srvForm, priceValue: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Billing Unit</label>
                    <select
                      className="form-select input-rounded"
                      value={srvForm.rateUnit}
                      onChange={(e) => setSrvForm({ ...srvForm, rateUnit: e.target.value })}
                    >
                      <option value="hour">hour</option>
                      <option value="day">day</option>
                      <option value="acre">acre</option>
                      <option value="sample">sample</option>
                      <option value="visit">visit</option>
                      <option value="km">km</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Availability</label>
                    <select
                      className="form-select input-rounded"
                      value={srvForm.availability}
                      onChange={(e) => setSrvForm({ ...srvForm, availability: e.target.value })}
                    >
                      <option value="Available">Available</option>
                      <option value="On Request">On Request</option>
                      <option value="Unavailable">Unavailable</option>
                    </select>
                  </div>
                </div>

                <div className="auth-row-2">
                  <div className="form-group">
                    <label className="form-label">Available Equipment</label>
                    <input
                      className="form-input input-rounded"
                      placeholder="e.g., 55 HP Tractor, Disc Harrow, Laser Leveler"
                      value={srvForm.equipment}
                      onChange={(e) => setSrvForm({ ...srvForm, equipment: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Available Dates / Schedule</label>
                    <input
                      className="form-input input-rounded"
                      value={srvForm.availableDates}
                      onChange={(e) => setSrvForm({ ...srvForm, availableDates: e.target.value })}
                    />
                  </div>
                </div>

                <div className="auth-row-2">
                  <div className="form-group">
                    <label className="form-label">Service Image Preset</label>
                    <select
                      className="form-select input-rounded"
                      value={srvForm.imagePreset}
                      onChange={(e) => setSrvForm({ ...srvForm, imagePreset: e.target.value })}
                    >
                      {SERVICE_IMAGE_PRESETS.map((p) => (
                        <option key={p.value} value={p.value}>{p.label}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Or Upload Service Images</label>
                    <label htmlFor="srv-imgs" className="upload-drop">
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.86rem' }}>
                        <Upload size={16} color="var(--green-600)" />
                        {srvForm.images.length > 0 ? `${srvForm.images.length} uploaded` : 'Upload images'}
                      </span>
                      <span className="badge badge-cream">Browse</span>
                    </label>
                    <input id="srv-imgs" type="file" multiple accept="image/*" onChange={handleUploadImages} style={{ display: 'none' }} />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Service Description</label>
                  <textarea
                    rows={3}
                    className="form-textarea input-rounded"
                    value={srvForm.description}
                    onChange={(e) => setSrvForm({ ...srvForm, description: e.target.value })}
                  />
                </div>

                <button type="submit" className="btn btn-primary btn-lg" style={{ justifySelf: 'start' }}>
                  Publish Service
                </button>
              </form>
            </section>
          )}

          {/* ================= BOOKINGS TAB ================= */}
          {activeTab === 'bookings' && (
            <section className="fd-panel">
              <div className="fd-panel__head">
                <h2 className="fd-panel__title">Bookings ({bookings.length})</h2>
              </div>
              {bookings.length === 0 ? (
                <p style={{ margin: 0, color: 'var(--ink-600)' }}>No service bookings submitted yet.</p>
              ) : (
                <div className="price-table-wrap" style={{ boxShadow: 'none' }}>
                  <table className="price-table">
                    <thead>
                      <tr>
                        <th>Booking ID</th>
                        <th>Service</th>
                        <th>Farmer</th>
                        <th>Location &amp; Date</th>
                        <th>Estimated Rate</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {bookings.map((b) => (
                        <tr key={b.id}>
                          <td className="tabular-nums" style={{ fontWeight: 700 }}>{b.id}</td>
                          <td style={{ fontWeight: 600 }}>{b.serviceName}</td>
                          <td>
                            <div>{b.farmerName}</div>
                            <div style={{ fontSize: '0.78rem', color: 'var(--ink-600)' }}>{b.contact}</div>
                          </td>
                          <td>
                            <div>{b.location}</div>
                            <div className="tabular-nums" style={{ fontSize: '0.78rem', color: 'var(--ink-600)' }}>{b.date}</div>
                          </td>
                          <td className="tabular-nums">{b.priceLabel}</td>
                          <td><span className="badge badge-green">{b.status}</span></td>
                          <td>
                            <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                              {b.status === 'Pending' && (
                                <>
                                  <button type="button" className="btn btn-primary btn-sm" onClick={() => onUpdateBookingStatus(b.id, 'Confirmed')}>
                                    Confirm
                                  </button>
                                  <button
                                    type="button"
                                    className="btn btn-secondary btn-sm"
                                    onClick={() =>
                                      setConfirmDialog({
                                        title: 'Cancel Service Booking',
                                        message: `Cancel booking ${b.id} for ${b.farmerName}?`,
                                        confirmLabel: 'Cancel Booking',
                                        destructive: true,
                                        onConfirm: () => onUpdateBookingStatus(b.id, 'Cancelled'),
                                      })
                                    }
                                  >
                                    Cancel
                                  </button>
                                </>
                              )}
                              {b.status === 'Confirmed' && (
                                <button type="button" className="btn btn-forest btn-sm" onClick={() => onUpdateBookingStatus(b.id, 'Completed')}>
                                  Mark Completed
                                </button>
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

          {/* ================= CUSTOMER REQUESTS TAB ================= */}
          {activeTab === 'customer-requests' && (
            <section className="fd-panel">
              <div className="fd-panel__head">
                <h2 className="fd-panel__title">Customer Requests ({customerRequests.length})</h2>
              </div>
              {customerRequests.length === 0 ? (
                <p style={{ margin: 0, color: 'var(--ink-600)' }}>No custom customer service requests yet.</p>
              ) : (
                <div className="price-table-wrap" style={{ boxShadow: 'none' }}>
                  <table className="price-table">
                    <thead>
                      <tr>
                        <th>Service Requested</th>
                        <th>Requester</th>
                        <th>Location &amp; Date</th>
                        <th>Notes</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {customerRequests.map((req) => (
                        <tr key={req.id}>
                          <td style={{ fontWeight: 700 }}>{req.serviceName}</td>
                          <td>{req.requesterName} ({req.contact})</td>
                          <td>{req.location} • {req.date}</td>
                          <td>{req.notes || '—'}</td>
                          <td>
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() => onConvertRequestToBooking(req)}
                            >
                              Accept Request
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

          {/* ================= EARNINGS TAB ================= */}
          {activeTab === 'earnings' && (
            <section className="fd-panel">
              <div className="fd-panel__head">
                <h2 className="fd-panel__title">Service Earnings</h2>
                <span className="badge badge-green tabular-nums">
                  Total: ₹{metrics.earnings.toLocaleString('en-IN')}
                </span>
              </div>
              {bookings.filter((b) => b.status === 'Confirmed' || b.status === 'Completed').length === 0 ? (
                <p style={{ margin: 0, color: 'var(--ink-600)' }}>No confirmed or completed service bookings yet.</p>
              ) : (
                <div className="price-table-wrap" style={{ boxShadow: 'none' }}>
                  <table className="price-table">
                    <thead>
                      <tr>
                        <th>Booking ID</th>
                        <th>Service</th>
                        <th>Date</th>
                        <th>Amount</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {bookings
                        .filter((b) => b.status === 'Confirmed' || b.status === 'Completed')
                        .map((b) => (
                          <tr key={b.id}>
                            <td className="tabular-nums" style={{ fontWeight: 700 }}>{b.id}</td>
                            <td>{b.serviceName}</td>
                            <td className="tabular-nums">{b.date}</td>
                            <td className="tabular-nums" style={{ fontWeight: 700 }}>
                              ₹{Number(b.estimatedPrice || 0).toLocaleString('en-IN')}
                            </td>
                            <td><span className="badge badge-green">{b.status}</span></td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {/* ================= REVIEWS TAB ================= */}
          {activeTab === 'reviews' && (
            <section className="fd-panel">
              <div className="fd-panel__head">
                <h2 className="fd-panel__title">Customer Reviews ({reviews.length})</h2>
              </div>
              {reviews.length === 0 ? (
                <p style={{ margin: 0, color: 'var(--ink-600)' }}>No service reviews submitted yet.</p>
              ) : (
                <div style={{ display: 'grid', gap: '0.75rem' }}>
                  {reviews.map((rev) => (
                    <div key={rev.id} style={{ padding: '0.9rem', borderRadius: 'var(--radius-md)', background: 'var(--cream-50)', border: '1px solid var(--border-soft)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}>
                        <span>{rev.reviewerName} • {rev.serviceName}</span>
                        <span style={{ color: 'var(--gold-600)' }}>★ {rev.rating}/5</span>
                      </div>
                      <p style={{ margin: '0.35rem 0 0', fontSize: '0.88rem', color: 'var(--ink-600)' }}>{rev.comment}</p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* ================= PROFILE TAB ================= */}
          {activeTab === 'profile' && (
            <section className="fd-panel" style={{ maxWidth: 680 }}>
              <div className="fd-panel__head">
                <h2 className="fd-panel__title">Service Provider Profile</h2>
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
                    <label className="form-label">Business Name</label>
                    <input className="form-input input-rounded" value={profileForm.businessName} onChange={(e) => setProfileForm({ ...profileForm, businessName: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Contact Person</label>
                    <input className="form-input input-rounded" value={profileForm.contactPerson} onChange={(e) => setProfileForm({ ...profileForm, contactPerson: e.target.value })} />
                  </div>
                </div>
                <div className="auth-row-2">
                  <div className="form-group">
                    <label className="form-label">Email</label>
                    <input type="email" className="form-input input-rounded" value={profileForm.email} onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Mobile Number</label>
                    <input className="form-input input-rounded" value={profileForm.mobile} onChange={(e) => setProfileForm({ ...profileForm, mobile: e.target.value })} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Service Coverage Location</label>
                  <input className="form-input input-rounded" value={profileForm.location} onChange={(e) => setProfileForm({ ...profileForm, location: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Equipment &amp; Capabilities Summary</label>
                  <textarea rows={3} className="form-textarea input-rounded" value={profileForm.equipmentSummary} onChange={(e) => setProfileForm({ ...profileForm, equipmentSummary: e.target.value })} />
                </div>
                <button type="submit" className="btn btn-primary" style={{ justifySelf: 'start' }}>
                  Save Provider Profile
                </button>
              </form>
            </section>
          )}
      <ConfirmDialog dialog={confirmDialog} onClose={() => setConfirmDialog(null)} />
    </DashboardLayout>
  );
}
