import React, { useState, useMemo, useEffect } from 'react';
import {
  Search,
  MapPin,
  Star,
  Calendar,
  Plus,
  ArrowLeft,
  CheckCircle2,
  Wrench,
  UserCheck,
  LayoutDashboard,
  X,
} from 'lucide-react';
import { SERVICE_CATEGORIES, isNearbyLocation } from '../data/marketplaceData';

function computeServiceRating(serviceId, serviceReviews) {
  const matching = serviceReviews.filter((r) => r.serviceId === serviceId);
  if (matching.length === 0) return { avg: null, count: 0 };
  const avg = (
    matching.reduce((sum, r) => sum + Number(r.rating || 0), 0) / matching.length
  ).toFixed(1);
  return { avg, count: matching.length };
}

export default function ServicesMarketplacePage({
  services,
  serviceReviews,
  onAddServiceReview,
  onBookService,
  onOpenAddServiceModal,
  onOpenProviderDashboard,
  isCustomerUser = false,
  customerLocation = '',
  canManageServices = true,
}) {
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [availabilityFilter, setAvailabilityFilter] = useState('All');
  const [nearbyLocation, setNearbyLocation] = useState(customerLocation || '');
  const [selectedServiceId, setSelectedServiceId] = useState(null);
  const [bookingModalOpen, setBookingModalOpen] = useState(false);

  useEffect(() => {
    setNearbyLocation(customerLocation || '');
  }, [customerLocation]);

  // Booking form state
  const [bookingForm, setBookingForm] = useState({
    serviceId: '',
    serviceCategory: SERVICE_CATEGORIES[0].name,
    date: '',
    location: '',
    farmerName: '',
    contact: '',
    requirements: '',
  });
  const [bookingConfirmation, setBookingConfirmation] = useState(null);

  // Review form state
  const [reviewForm, setReviewForm] = useState({
    reviewerName: '',
    rating: '5',
    comment: '',
  });
  const [selectedImgIdx, setSelectedImgIdx] = useState(0);

  const nearbyServices = useMemo(() => {
    if (!isCustomerUser) return services;
    return services.filter((srv) => isNearbyLocation(srv.location, nearbyLocation));
  }, [services, isCustomerUser, nearbyLocation]);

  const filteredServices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return nearbyServices.filter((srv) => {
      if (
        selectedCategory !== 'All' &&
        srv.serviceCategory.toLowerCase() !== selectedCategory.toLowerCase()
      ) {
        return false;
      }
      if (
        availabilityFilter !== 'All' &&
        (srv.availability || 'Available') !== availabilityFilter
      ) {
        return false;
      }
      if (q) {
        const matches =
          (srv.serviceName || srv.serviceCategory).toLowerCase().includes(q) ||
          srv.providerName.toLowerCase().includes(q) ||
          srv.location.toLowerCase().includes(q) ||
          (srv.description || '').toLowerCase().includes(q) ||
          (srv.equipment || '').toLowerCase().includes(q);
        if (!matches) return false;
      }
      return true;
    });
  }, [nearbyServices, selectedCategory, availabilityFilter, searchQuery]);

  const selectedService = nearbyServices.find((s) => s.id === selectedServiceId) || null;

  const openBookingModal = (service = null) => {
    setBookingConfirmation(null);
    setBookingForm((prev) => ({
      ...prev,
      serviceId: service?.id || (services[0]?.id || 'custom'),
      serviceCategory: service?.serviceCategory || SERVICE_CATEGORIES[0].name,
    }));
    setBookingModalOpen(true);
  };

  const handleConfirmBooking = async (e) => {
    e.preventDefault();
    const chosen = services.find((s) => s.id === bookingForm.serviceId);
    const created = await onBookService({
      serviceId: chosen?.id || null,
      serviceName: chosen
        ? chosen.serviceName || chosen.serviceCategory
        : bookingForm.serviceCategory,
      serviceCategory: chosen?.serviceCategory || bookingForm.serviceCategory,
      providerName: chosen?.providerName || 'Open Provider Request',
      estimatedPrice: chosen?.priceValue || 0,
      priceLabel: chosen?.rate || 'Quote on inspection',
      date: bookingForm.date,
      location: bookingForm.location.trim(),
      farmerName: bookingForm.farmerName.trim(),
      contact: bookingForm.contact.trim(),
      requirements: bookingForm.requirements.trim(),
    });
    if (created) {
      setBookingConfirmation(created);
      setBookingForm((prev) => ({
        ...prev,
        date: '',
        location: '',
        requirements: '',
      }));
    }
  };

  /* ================= SERVICE DETAILS VIEW ================= */
  if (selectedService) {
    const gallery = selectedService.images?.length
      ? selectedService.images
      : [
          selectedService.image ||
            SERVICE_CATEGORIES.find((c) => c.name === selectedService.serviceCategory)?.image ||
            '/images/srv-tractor.jpg',
        ];
    const { avg, count } = computeServiceRating(selectedService.id, serviceReviews);
    const matchingReviews = serviceReviews.filter((r) => r.serviceId === selectedService.id);

    return (
      <main>
        <section className="page-banner">
          <div className="container">
            <h1 className="page-banner__title">
              {selectedService.serviceName || selectedService.serviceCategory}
            </h1>
            <p className="page-banner__sub">
              {selectedService.serviceCategory} • Provided by {selectedService.providerName}
            </p>
          </div>
        </section>

        <section className="section section--cream">
          <div className="container">
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              style={{ paddingLeft: 0, marginBottom: '1.25rem' }}
              onClick={() => {
                setSelectedServiceId(null);
                setSelectedImgIdx(0);
              }}
            >
              <ArrowLeft size={16} />
              Back to Service Directory
            </button>

            <div className="pdp-shell">
              {/* Service Images */}
              <div className="pdp-gallery">
                <div className="pdp-gallery__main">
                  <img
                    src={gallery[selectedImgIdx] || gallery[0]}
                    alt={selectedService.serviceName || selectedService.serviceCategory}
                  />
                </div>
                {gallery.length > 1 && (
                  <div className="pdp-gallery__thumbs">
                    {gallery.map((imgUrl, idx) => (
                      <button
                        key={`${imgUrl}-${idx}`}
                        type="button"
                        className={`pdp-thumb ${selectedImgIdx === idx ? 'pdp-thumb--active' : ''}`}
                        onClick={() => setSelectedImgIdx(idx)}
                      >
                        <img src={imgUrl} alt={`Service view ${idx + 1}`} />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Service Details Panel */}
              <div className="pdp-panel">
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <span className="badge badge-green">{selectedService.serviceCategory}</span>
                  <span className="badge badge-gold">
                    {selectedService.availability || 'Available'}
                  </span>
                  <span className="badge badge-cream">
                    <Star size={12} fill="currentColor" color="var(--gold-600)" />{' '}
                    {avg ? `${avg} (${count})` : 'No reviews yet'}
                  </span>
                </div>

                <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '1.7rem', color: 'var(--forest-900)' }}>
                  {selectedService.serviceName || selectedService.serviceCategory}
                </h2>

                <div className="tabular-nums" style={{ fontSize: '1.65rem', fontWeight: 800, color: 'var(--forest-900)' }}>
                  {selectedService.rate}
                </div>

                <p style={{ margin: 0, fontSize: '0.95rem', color: 'var(--ink-600)', lineHeight: 1.65 }}>
                  {selectedService.description || 'Agricultural field & machinery support service.'}
                </p>

                <div className="pdp-specs-grid">
                  <div>
                    <div style={{ fontSize: '0.74rem', color: 'var(--ink-400)', fontWeight: 700, textTransform: 'uppercase' }}>
                      Provider Information
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontWeight: 700, color: 'var(--forest-900)', marginTop: 3 }}>
                      <UserCheck size={15} color="var(--green-600)" />
                      <span>{selectedService.providerName}</span>
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.74rem', color: 'var(--ink-400)', fontWeight: 700, textTransform: 'uppercase' }}>
                      Location
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontWeight: 600, marginTop: 3 }}>
                      <MapPin size={15} color="var(--green-600)" />
                      <span>{selectedService.location}</span>
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.74rem', color: 'var(--ink-400)', fontWeight: 700, textTransform: 'uppercase' }}>
                      Available Equipment
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontWeight: 600, marginTop: 3 }}>
                      <Wrench size={15} color="var(--green-600)" />
                      <span>{selectedService.equipment || 'Standard field setup'}</span>
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.74rem', color: 'var(--ink-400)', fontWeight: 700, textTransform: 'uppercase' }}>
                      Available Dates
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontWeight: 600, marginTop: 3 }}>
                      <Calendar size={15} color="var(--green-600)" />
                      <span>{selectedService.availableDates || 'Mon–Sat (On-demand)'}</span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  className="btn btn-primary btn-lg"
                  style={{ width: '100%' }}
                  onClick={() => openBookingModal(selectedService)}
                >
                  Book Now
                </button>
              </div>
            </div>

            {/* Ratings and Reviews */}
            <section className="fd-panel" style={{ marginTop: '2.25rem' }}>
              <div className="fd-panel__head">
                <h2 className="fd-panel__title">Ratings and Reviews</h2>
                <span className="badge badge-cream">{matchingReviews.length} reviews</span>
              </div>

              <div className="fd-grid-2">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!reviewForm.reviewerName.trim() || !reviewForm.comment.trim()) return;
                    onAddServiceReview({
                      serviceId: selectedService.id,
                      serviceName: selectedService.serviceName || selectedService.serviceCategory,
                      providerName: selectedService.providerName,
                      reviewerName: reviewForm.reviewerName.trim(),
                      rating: Number(reviewForm.rating),
                      comment: reviewForm.comment.trim(),
                    });
                    setReviewForm({ reviewerName: '', rating: '5', comment: '' });
                  }}
                  style={{ display: 'grid', gap: '0.75rem' }}
                >
                  <div className="auth-row-2">
                    <div className="form-group">
                      <label className="form-label">Your Name</label>
                      <input
                        required
                        className="form-input"
                        value={reviewForm.reviewerName}
                        onChange={(e) => setReviewForm({ ...reviewForm, reviewerName: e.target.value })}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Rating</label>
                      <select
                        className="form-select"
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
                  </div>
                  <div className="form-group">
                    <label className="form-label">Review</label>
                    <textarea
                      required
                      rows={2}
                      className="form-textarea"
                      value={reviewForm.comment}
                      onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
                    />
                  </div>
                  <button type="submit" className="btn btn-primary btn-sm" style={{ justifySelf: 'start' }}>
                    Submit Review
                  </button>
                </form>

                <div style={{ display: 'grid', gap: '0.65rem', alignContent: 'start' }}>
                  {matchingReviews.length === 0 ? (
                    <p style={{ margin: 0, color: 'var(--ink-600)', fontSize: '0.9rem' }}>
                      No reviews submitted for this service yet.
                    </p>
                  ) : (
                    matchingReviews.map((rev) => (
                      <div key={rev.id} style={{ padding: '0.8rem', borderRadius: 'var(--radius-md)', background: 'var(--cream-50)', border: '1px solid var(--border-soft)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}>
                          <span>{rev.reviewerName}</span>
                          <span style={{ color: 'var(--gold-600)' }}>★ {rev.rating}/5</span>
                        </div>
                        <p style={{ margin: '0.3rem 0 0', fontSize: '0.86rem', color: 'var(--ink-600)' }}>
                          {rev.comment}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </section>
          </div>
        </section>

        {bookingModalOpen && (
          <BookingModal
            services={services}
            bookingForm={bookingForm}
            setBookingForm={setBookingForm}
            bookingConfirmation={bookingConfirmation}
            onSubmit={handleConfirmBooking}
            onClose={() => setBookingModalOpen(false)}
          />
        )}
      </main>
    );
  }

  /* ================= SERVICE DIRECTORY VIEW ================= */
  return (
    <main>
      <section className="page-banner">
        <div
          className="container"
          style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}
        >
          <div>
            <h1 className="page-banner__title">
              {isCustomerUser ? 'Nearby Agricultural Services' : 'Agricultural Services Marketplace'}
            </h1>
            <p className="page-banner__sub">
              {isCustomerUser
                ? `Showing agricultural services available near ${nearbyLocation || 'your location'}.`
                : 'Connecting farmers with vetted machinery operators, soil testing labs, irrigation technicians, crop sprayers, and transport providers.'}
            </p>
          </div>
          {canManageServices && (
            <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-primary" onClick={onOpenAddServiceModal}>
                <Plus size={16} />
                Add Service
              </button>
              <button type="button" className="btn btn-outline-light" onClick={onOpenProviderDashboard}>
                <LayoutDashboard size={16} />
                Service Provider Dashboard
              </button>
            </div>
          )}
        </div>
      </section>

      <section className="section section--cream">
        <div className="container">
          {isCustomerUser && (
            <div
              className="alert-banner alert-banner--success"
              style={{
                marginBottom: '1.1rem',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '0.85rem',
                flexWrap: 'wrap',
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
                <MapPin size={17} />
                <span>
                  Showing <strong>nearby services only</strong> for{' '}
                  <strong>{nearbyLocation || 'your registered location'}</strong> (
                  {nearbyServices.length} found)
                </span>
              </span>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
                <label
                  htmlFor="cust-nearby-loc"
                  style={{ fontSize: '0.8rem', fontWeight: 700, whiteSpace: 'nowrap' }}
                >
                  Your Location:
                </label>
                <input
                  id="cust-nearby-loc"
                  type="text"
                  className="form-input"
                  style={{ width: 200, padding: '0.35rem 0.65rem', fontSize: '0.84rem', background: '#fff' }}
                  placeholder="Enter city / district..."
                  value={nearbyLocation}
                  onChange={(e) => setNearbyLocation(e.target.value)}
                />
              </div>
            </div>
          )}

          {/* Category Filter Strip */}
          <div className="filter-bar">
            <div className="filter-pills">
              <button
                type="button"
                className={`filter-pill ${selectedCategory === 'All' ? 'filter-pill--active' : ''}`}
                onClick={() => setSelectedCategory('All')}
              >
                All Categories
              </button>
              {SERVICE_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  className={`filter-pill ${selectedCategory === cat.name ? 'filter-pill--active' : ''}`}
                  onClick={() => setSelectedCategory(cat.name)}
                >
                  {cat.name}
                </button>
              ))}
            </div>

            <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
              <select
                className="form-select"
                style={{ width: 'auto', minWidth: 150 }}
                value={availabilityFilter}
                onChange={(e) => setAvailabilityFilter(e.target.value)}
                aria-label="Filter by availability"
              >
                <option value="All">All Availability</option>
                <option value="Available">Available</option>
                <option value="On Request">On Request</option>
                <option value="Unavailable">Unavailable</option>
              </select>

              <div style={{ position: 'relative', minWidth: 220 }}>
                <Search
                  size={15}
                  style={{ position: 'absolute', left: '0.8rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--ink-400)' }}
                />
                <input
                  type="search"
                  className="form-input"
                  style={{ paddingLeft: '2.25rem' }}
                  placeholder="Search services, providers..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </div>
          </div>

          {/* Service Directory Grid */}
          {filteredServices.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state__icon">
                <Wrench size={24} />
              </div>
              <h3 className="empty-state__title">
                {isCustomerUser
                  ? `No agricultural services found near "${nearbyLocation || 'your location'}"`
                  : services.length === 0
                    ? 'No agricultural services listed yet'
                    : 'No services matched your filter'}
              </h3>
              <p className="empty-state__desc">
                {isCustomerUser
                  ? 'Only services operating in your nearby city or district are displayed here. Update your nearby location above if needed.'
                  : services.length === 0
                    ? 'Providers can publish Tractor Rental, Equipment Rental, Soil Testing, Irrigation Repair, Crop Spraying, Transportation, or Equipment Maintenance listings—or farmers can submit a direct service booking request.'
                    : 'Try selecting All Categories or clearing your search query.'}
              </p>
              <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
                {canManageServices && (
                  <button type="button" className="btn btn-primary" onClick={onOpenAddServiceModal}>
                    <Plus size={16} />
                    Publish a Service
                  </button>
                )}
                <button type="button" className="btn btn-secondary" onClick={() => openBookingModal(null)}>
                  Request Custom Service Booking
                </button>
              </div>
            </div>
          ) : (
            <div className="services-grid">
              {filteredServices.map((srv) => {
                const img =
                  srv.image ||
                  srv.images?.[0] ||
                  SERVICE_CATEGORIES.find((c) => c.name === srv.serviceCategory)?.image ||
                  '/images/srv-tractor.jpg';
                const { avg, count } = computeServiceRating(srv.id, serviceReviews);

                return (
                  <article key={srv.id} className="card product-card">
                    <div className="product-card__media">
                      <img src={img} alt={srv.serviceName || srv.serviceCategory} className="product-card__img" loading="lazy" />
                      <span className="badge badge-gold product-card__grade">
                        {srv.availability || 'Available'}
                      </span>
                      <span className="product-card__cat">{srv.serviceCategory}</span>
                    </div>

                    <div className="product-card__body">
                      <h3 className="product-card__title">
                        {srv.serviceName || srv.serviceCategory}
                      </h3>

                      <div className="product-card__meta">
                        <div className="product-card__meta-row">
                          <UserCheck size={14} color="var(--green-600)" />
                          <span>{srv.providerName}</span>
                        </div>
                        <div className="product-card__meta-row">
                          <MapPin size={14} color="var(--ink-400)" />
                          <span>{srv.location}</span>
                        </div>
                      </div>

                      <div className="product-card__stats">
                        <div className="product-card__price tabular-nums" style={{ fontSize: '1.08rem' }}>
                          {srv.rate}
                        </div>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.8rem', fontWeight: 700, color: 'var(--gold-600)' }}>
                          <Star size={14} fill="currentColor" />
                          {avg ? `${avg} (${count})` : 'New'}
                        </span>
                      </div>

                      <div className="product-card__actions">
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => setSelectedServiceId(srv.id)}
                        >
                          View Details
                        </button>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => openBookingModal(srv)}
                        >
                          Book Service
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {bookingModalOpen && (
        <BookingModal
          services={services}
          bookingForm={bookingForm}
          setBookingForm={setBookingForm}
          bookingConfirmation={bookingConfirmation}
          onSubmit={handleConfirmBooking}
          onClose={() => setBookingModalOpen(false)}
        />
      )}
    </main>
  );
}

function BookingModal({
  services,
  bookingForm,
  setBookingForm,
  bookingConfirmation,
  onSubmit,
  onClose,
}) {
  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" style={{ maxWidth: 560 }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '1.35rem', color: 'var(--forest-900)' }}>
            Service Booking Form
          </h2>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        {bookingConfirmation ? (
          <div style={{ display: 'grid', gap: '0.9rem', textAlign: 'center', padding: '0.5rem 0' }}>
            <div className="empty-state__icon" style={{ margin: '0 auto' }}>
              <CheckCircle2 size={26} color="var(--green-600)" />
            </div>
            <h3 style={{ margin: 0, fontFamily: 'var(--font-display)', color: 'var(--forest-900)' }}>
              Service Booking Confirmed
            </h3>
            <div style={{ background: 'var(--green-50)', border: '1px solid var(--border-green)', borderRadius: 'var(--radius-md)', padding: '1rem', textAlign: 'left', display: 'grid', gap: '0.35rem', fontSize: '0.88rem' }}>
              <div><strong>Booking ID:</strong> <span className="tabular-nums">{bookingConfirmation.id}</span></div>
              <div><strong>Service:</strong> {bookingConfirmation.serviceName}</div>
              <div><strong>Provider:</strong> {bookingConfirmation.providerName}</div>
              <div><strong>Booking Date:</strong> {bookingConfirmation.date}</div>
              <div><strong>Location:</strong> {bookingConfirmation.location}</div>
              <div><strong>Status:</strong> <span className="badge badge-green">{bookingConfirmation.status}</span></div>
            </div>
            <button type="button" className="btn btn-forest" onClick={onClose}>
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={onSubmit} style={{ display: 'grid', gap: '0.9rem' }}>
            <div className="form-group">
              <label className="form-label">Select Service</label>
              {services.length > 0 ? (
                <select
                  className="form-select input-rounded"
                  value={bookingForm.serviceId}
                  onChange={(e) => setBookingForm({ ...bookingForm, serviceId: e.target.value })}
                >
                  {services.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.serviceName || s.serviceCategory} — {s.providerName} ({s.rate})
                    </option>
                  ))}
                  <option value="custom">Request Specific Category</option>
                </select>
              ) : (
                <select
                  className="form-select input-rounded"
                  value={bookingForm.serviceCategory}
                  onChange={(e) => setBookingForm({ ...bookingForm, serviceCategory: e.target.value })}
                >
                  {SERVICE_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.name}>{c.name}</option>
                  ))}
                </select>
              )}
            </div>

            {services.length > 0 && bookingForm.serviceId === 'custom' && (
              <div className="form-group">
                <label className="form-label">Service Category</label>
                <select
                  className="form-select input-rounded"
                  value={bookingForm.serviceCategory}
                  onChange={(e) => setBookingForm({ ...bookingForm, serviceCategory: e.target.value })}
                >
                  {SERVICE_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.name}>{c.name}</option>
                  ))}
                </select>
              </div>
            )}

            <div className="auth-row-2">
              <div className="form-group">
                <label className="form-label">Your Name</label>
                <input
                  required
                  className="form-input input-rounded"
                  value={bookingForm.farmerName}
                  onChange={(e) => setBookingForm({ ...bookingForm, farmerName: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Phone or Email</label>
                <input
                  required
                  className="form-input input-rounded"
                  value={bookingForm.contact}
                  onChange={(e) => setBookingForm({ ...bookingForm, contact: e.target.value })}
                />
              </div>
            </div>

            <div className="auth-row-2">
              <div className="form-group">
                <label className="form-label">Select Booking Date</label>
                <input
                  required
                  type="date"
                  className="form-input input-rounded"
                  value={bookingForm.date}
                  onChange={(e) => setBookingForm({ ...bookingForm, date: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Enter Location</label>
                <input
                  required
                  className="form-input input-rounded"
                  placeholder="Farm / Village / District"
                  value={bookingForm.location}
                  onChange={(e) => setBookingForm({ ...bookingForm, location: e.target.value })}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Describe Requirements</label>
              <textarea
                required
                rows={3}
                className="form-textarea input-rounded"
                placeholder="Acreage, crop type, equipment attachments, or timing preferences..."
                value={bookingForm.requirements}
                onChange={(e) => setBookingForm({ ...bookingForm, requirements: e.target.value })}
              />
            </div>

            <button type="submit" className="btn btn-primary btn-lg">
              Confirm Booking
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
