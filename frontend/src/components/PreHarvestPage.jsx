import React, { useState, useEffect } from 'react';
import {
  CalendarClock,
  MapPin,
  UserCheck,
  Plus,
  ArrowLeft,
  CheckCircle2,
  Minus,
} from 'lucide-react';

export default function PreHarvestPage({
  upcomingHarvests,
  preBookings,
  onReserveHarvest,
  onOpenAddHarvestModal,
  initialSelectedHarvestId = null,
}) {
  const [selectedHarvestId, setSelectedHarvestId] = useState(initialSelectedHarvestId);
  const [qty, setQty] = useState(10);
  const [buyerForm, setBuyerForm] = useState({
    buyerName: '',
    contact: '',
    location: '',
  });
  const [confirmedReservation, setConfirmedReservation] = useState(null);

  useEffect(() => {
    if (initialSelectedHarvestId) {
      setSelectedHarvestId(initialSelectedHarvestId);
    }
  }, [initialSelectedHarvestId]);

  const selectedHarvest = upcomingHarvests.find((h) => h.id === selectedHarvestId) || null;

  const handleOpenBooking = (harvest) => {
    setSelectedHarvestId(harvest.id);
    setConfirmedReservation(null);
    setQty(Math.min(Math.max(1, Number(harvest.availableQty || 1)), 20));
  };

  if (selectedHarvest) {
    const expectedQty = Number(selectedHarvest.expectedQty || selectedHarvest.availableQty || 0);
    const availableQty = Number(selectedHarvest.availableQty || 0);
    const maxReserve = Math.max(0, availableQty);
    const estimatedTotal = qty * Number(selectedHarvest.preBookPrice || 0);
    const isClosed = selectedHarvest.availability === 'Closed' || availableQty <= 0;
    const cropReservations = preBookings.filter((pb) => pb.harvestId === selectedHarvest.id || pb.crop === selectedHarvest.crop);

    const handleReserveSubmit = async (e) => {
      e.preventDefault();
      if (isClosed || qty <= 0) return;
      const clamped = Math.min(availableQty, qty);
      const reservation = await onReserveHarvest(selectedHarvest, {
        quantity: clamped,
        buyerName: buyerForm.buyerName.trim(),
        contact: buyerForm.contact.trim(),
        location: buyerForm.location.trim(),
      });
      if (reservation) {
        setConfirmedReservation(reservation);
        setBuyerForm({ buyerName: '', contact: '', location: '' });
      }
    };

    return (
      <main>
        <section className="page-banner">
          <div className="container">
            <h1 className="page-banner__title">Pre-Harvest Booking Details</h1>
            <p className="page-banner__sub">
              Review upcoming harvest details and reserve your quantity prior to the expected harvest date.
            </p>
          </div>
        </section>

        <section className="section section--cream">
          <div className="container">
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              style={{ paddingLeft: 0, marginBottom: '1.25rem' }}
              onClick={() => setSelectedHarvestId(null)}
            >
              <ArrowLeft size={16} />
              Back to Upcoming Harvests
            </button>

            <div className="pdp-shell">
              {/* View Harvest Information */}
              <div className="fd-panel" style={{ display: 'grid', gap: '1.1rem' }}>
                <div style={{ borderRadius: 'var(--radius-lg)', overflow: 'hidden', aspectRatio: '16 / 9' }}>
                  <img
                    src={selectedHarvest.image}
                    alt={selectedHarvest.crop}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <span className="badge badge-green">
                    <CalendarClock size={13} /> Expected Harvest: {selectedHarvest.expectedDate}
                  </span>
                  <span className={`badge ${isClosed ? 'badge-cream' : 'badge-gold'}`}>
                    {isClosed ? 'Reservations Closed' : 'Open for Reservation'}
                  </span>
                </div>

                <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '1.65rem', color: 'var(--forest-900)' }}>
                  {selectedHarvest.crop}
                </h2>

                <div style={{ display: 'flex', gap: '1.25rem', flexWrap: 'wrap', fontSize: '0.9rem', color: 'var(--ink-600)' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <UserCheck size={15} color="var(--green-600)" /> {selectedHarvest.farmerName}
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <MapPin size={15} color="var(--green-600)" /> {selectedHarvest.location}
                  </span>
                </div>

                <div className="pdp-specs-grid">
                  <div>
                    <div style={{ fontSize: '0.74rem', color: 'var(--ink-400)', fontWeight: 700, textTransform: 'uppercase' }}>
                      Expected Quantity
                    </div>
                    <div className="tabular-nums" style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--forest-900)', marginTop: 2 }}>
                      {expectedQty.toLocaleString('en-IN')} {selectedHarvest.unit}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.74rem', color: 'var(--ink-400)', fontWeight: 700, textTransform: 'uppercase' }}>
                      Available Reservation Qty
                    </div>
                    <div className="tabular-nums" style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--green-600)', marginTop: 2 }}>
                      {availableQty.toLocaleString('en-IN')} {selectedHarvest.unit}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.74rem', color: 'var(--ink-400)', fontWeight: 700, textTransform: 'uppercase' }}>
                      Estimated Price
                    </div>
                    <div className="tabular-nums" style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--forest-900)', marginTop: 2 }}>
                      ₹{Number(selectedHarvest.preBookPrice).toLocaleString('en-IN')} / {selectedHarvest.unit}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.74rem', color: 'var(--ink-400)', fontWeight: 700, textTransform: 'uppercase' }}>
                      Expected Harvest Date
                    </div>
                    <div className="tabular-nums" style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--forest-900)', marginTop: 2 }}>
                      {selectedHarvest.expectedDate}
                    </div>
                  </div>
                </div>

                {/* Reservation Status List */}
                <div>
                  <h3 style={{ margin: '0 0 0.65rem', fontSize: '1rem', color: 'var(--forest-900)' }}>
                    Reservations for this Harvest ({cropReservations.length})
                  </h3>
                  {cropReservations.length === 0 ? (
                    <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--ink-600)' }}>
                      No reservations recorded for this crop yet.
                    </p>
                  ) : (
                    <div className="price-table-wrap" style={{ boxShadow: 'none' }}>
                      <table className="price-table" style={{ minWidth: 380 }}>
                        <thead>
                          <tr>
                            <th>Buyer</th>
                            <th>Reserved Qty</th>
                            <th>Location</th>
                            <th>Reservation Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {cropReservations.map((r) => (
                            <tr key={r.id}>
                              <td style={{ fontWeight: 600 }}>{r.buyerName}</td>
                              <td className="tabular-nums">{r.quantity} {r.unit}</td>
                              <td>{r.location}</td>
                              <td><span className="badge badge-green">{r.status}</span></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>

              {/* Reservation Form & Confirmation */}
              <div className="fd-panel">
                {confirmedReservation ? (
                  <div style={{ display: 'grid', gap: '1rem', textAlign: 'center', padding: '1rem 0' }}>
                    <div className="empty-state__icon" style={{ margin: '0 auto', width: 58, height: 58 }}>
                      <CheckCircle2 size={28} color="var(--green-600)" />
                    </div>
                    <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', color: 'var(--forest-900)' }}>
                      Pre-Harvest Booking Confirmed
                    </h2>
                    <div style={{ background: 'var(--green-50)', border: '1px solid var(--border-green)', borderRadius: 'var(--radius-lg)', padding: '1.15rem', textAlign: 'left', display: 'grid', gap: '0.45rem', fontSize: '0.9rem' }}>
                      <div><strong>Booking ID:</strong> <span className="tabular-nums">{confirmedReservation.id}</span></div>
                      <div><strong>Crop:</strong> {confirmedReservation.crop}</div>
                      <div><strong>Reserved Quantity:</strong> <span className="tabular-nums">{confirmedReservation.quantity} {confirmedReservation.unit}</span></div>
                      <div><strong>Estimated Total:</strong> <span className="tabular-nums">₹{Number(confirmedReservation.estimatedTotal).toLocaleString('en-IN')}</span></div>
                      <div><strong>Delivery Location:</strong> {confirmedReservation.location}</div>
                      <div><strong>Reservation Status:</strong> <span className="badge badge-green">{confirmedReservation.status}</span></div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => setConfirmedReservation(null)}
                    >
                      Make Another Reservation
                    </button>
                  </div>
                ) : (
                  <>
                    <h2 className="fd-panel__title" style={{ marginBottom: '0.4rem' }}>
                      Reserve Harvest Quantity
                    </h2>
                    <p style={{ margin: '0 0 1rem', fontSize: '0.88rem', color: 'var(--ink-600)' }}>
                      Select your desired quantity and confirm your reservation ahead of harvest day.
                    </p>

                    {isClosed ? (
                      <div className="alert-banner alert-banner--error">
                        <span>Pre-harvest reservations are currently closed or fully booked for this crop.</span>
                      </div>
                    ) : (
                      <form onSubmit={handleReserveSubmit} style={{ display: 'grid', gap: '0.95rem' }}>
                        <div className="form-group">
                          <label className="form-label">Select Quantity ({selectedHarvest.unit})</label>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                            <div style={{ display: 'inline-flex', alignItems: 'center', border: '1px solid var(--border-soft)', borderRadius: 'var(--radius-md)', padding: '0.2rem', background: 'var(--cream-50)' }}>
                              <button
                                type="button"
                                className="btn btn-ghost btn-sm"
                                onClick={() => setQty((prev) => Math.max(1, prev - 1))}
                                aria-label="Decrease quantity"
                              >
                                <Minus size={14} />
                              </button>
                              <input
                                type="number"
                                min="1"
                                max={maxReserve}
                                value={qty}
                                onChange={(e) => {
                                  const v = Number(e.target.value);
                                  if (!Number.isNaN(v)) setQty(Math.max(1, Math.min(maxReserve, v)));
                                }}
                                className="tabular-nums"
                                style={{ width: 64, textAlign: 'center', border: 'none', background: 'transparent', fontWeight: 700 }}
                              />
                              <button
                                type="button"
                                className="btn btn-ghost btn-sm"
                                onClick={() => setQty((prev) => Math.min(maxReserve, prev + 1))}
                                aria-label="Increase quantity"
                              >
                                <Plus size={14} />
                              </button>
                            </div>
                            <span className="tabular-nums" style={{ fontSize: '0.82rem', color: 'var(--ink-600)' }}>
                              Max {availableQty.toLocaleString('en-IN')} {selectedHarvest.unit}
                            </span>
                          </div>
                        </div>

                        <div className="form-group">
                          <label className="form-label">Your Name / Business</label>
                          <input
                            required
                            className="form-input input-rounded"
                            value={buyerForm.buyerName}
                            onChange={(e) => setBuyerForm({ ...buyerForm, buyerName: e.target.value })}
                          />
                        </div>

                        <div className="auth-row-2">
                          <div className="form-group">
                            <label className="form-label">Email or Phone</label>
                            <input
                              required
                              className="form-input input-rounded"
                              value={buyerForm.contact}
                              onChange={(e) => setBuyerForm({ ...buyerForm, contact: e.target.value })}
                            />
                          </div>
                          <div className="form-group">
                            <label className="form-label">Delivery Location</label>
                            <input
                              required
                              className="form-input input-rounded"
                              value={buyerForm.location}
                              onChange={(e) => setBuyerForm({ ...buyerForm, location: e.target.value })}
                            />
                          </div>
                        </div>

                        {/* Reservation Summary */}
                        <div style={{ background: 'var(--cream-50)', border: '1px solid var(--border-soft)', borderRadius: 'var(--radius-md)', padding: '0.95rem', display: 'grid', gap: '0.35rem' }}>
                          <div style={{ fontSize: '0.78rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--ink-400)' }}>
                            Reservation Summary
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.88rem' }}>
                            <span>Crop &amp; Quantity</span>
                            <strong className="tabular-nums">{selectedHarvest.crop} ({qty} {selectedHarvest.unit})</strong>
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.88rem' }}>
                            <span>Expected Harvest Date</span>
                            <strong>{selectedHarvest.expectedDate}</strong>
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.1rem', fontWeight: 800, color: 'var(--forest-900)', marginTop: '0.25rem', paddingTop: '0.45rem', borderTop: '1px solid var(--border-soft)' }}>
                            <span>Estimated Price</span>
                            <span className="tabular-nums">₹{estimatedTotal.toLocaleString('en-IN')}</span>
                          </div>
                        </div>

                        <button type="submit" className="btn btn-forest btn-lg" style={{ width: '100%' }}>
                          Confirm Pre-Harvest Reservation
                        </button>
                      </form>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main>
      <section className="page-banner">
        <div
          className="container"
          style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}
        >
          <div>
            <h1 className="page-banner__title">Pre-Harvest Booking</h1>
            <p className="page-banner__sub">
              Reserve agricultural produce ahead of the expected harvest date directly from farmers.
            </p>
          </div>
          <button type="button" className="btn btn-primary" onClick={onOpenAddHarvestModal}>
            <Plus size={16} />
            Add Upcoming Harvest
          </button>
        </div>
      </section>

      <section className="section section--cream">
        <div className="container">
          {upcomingHarvests.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state__icon">
                <CalendarClock size={24} />
              </div>
              <h3 className="empty-state__title">No upcoming harvests scheduled yet</h3>
              <p className="empty-state__desc">
                Add an upcoming crop harvest with expected harvest date, expected quantity, and estimated price so buyers can reserve in advance.
              </p>
              <button type="button" className="btn btn-forest" onClick={onOpenAddHarvestModal}>
                <Plus size={16} />
                Add Upcoming Harvest
              </button>
            </div>
          ) : (
            <div className="harvest-grid">
              {upcomingHarvests.map((harvest) => {
                const expectedQty = Number(harvest.expectedQty || harvest.availableQty || 0);
                const availableQty = Number(harvest.availableQty || 0);
                const isClosed = harvest.availability === 'Closed' || availableQty <= 0;
                return (
                  <article key={harvest.id} className="card harvest-card">
                    <div className="harvest-card__img-wrap">
                      <img src={harvest.image} alt={harvest.crop} className="harvest-card__img" loading="lazy" />
                      <span className="harvest-card__date">
                        <CalendarClock size={12} style={{ verticalAlign: '-2px', marginRight: 4 }} />
                        {harvest.expectedDate}
                      </span>
                    </div>

                    <div className="harvest-card__body">
                      <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700, color: 'var(--forest-900)' }}>
                        {harvest.crop}
                      </h3>

                      <div style={{ fontSize: '0.8rem', color: 'var(--ink-600)', display: 'grid', gap: '0.2rem' }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <UserCheck size={13} color="var(--green-600)" /> {harvest.farmerName}
                        </span>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <MapPin size={13} color="var(--ink-400)" /> {harvest.location}
                        </span>
                      </div>

                      <div style={{ background: 'var(--cream-50)', padding: '0.65rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-soft)', display: 'grid', gap: '0.25rem', fontSize: '0.78rem', marginTop: '0.25rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span>Expected Qty:</span>
                          <strong className="tabular-nums">{expectedQty.toLocaleString('en-IN')} {harvest.unit}</strong>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--green-600)' }}>
                          <span>Available to Reserve:</span>
                          <strong className="tabular-nums">{availableQty.toLocaleString('en-IN')} {harvest.unit}</strong>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span>Estimated Price:</span>
                          <strong className="tabular-nums">₹{Number(harvest.preBookPrice).toLocaleString('en-IN')}/{harvest.unit}</strong>
                        </div>
                      </div>

                      <button
                        type="button"
                        className="btn btn-forest"
                        style={{ marginTop: 'auto', width: '100%' }}
                        onClick={() => handleOpenBooking(harvest)}
                      >
                        {isClosed ? 'View Details (Closed)' : 'Reserve Now'}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
