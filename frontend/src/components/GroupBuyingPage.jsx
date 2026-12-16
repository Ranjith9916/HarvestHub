import React, { useState, useEffect } from 'react';
import {
  Users,
  Calendar,
  MapPin,
  UserCheck,
  Plus,
  ArrowLeft,
  CheckCircle2,
  PackageCheck,
} from 'lucide-react';

function getGroupStatus(gb) {
  if (gb.joinedQty >= gb.requiredQty) return 'Target Reached';
  const pct = (gb.joinedQty / Math.max(1, gb.requiredQty)) * 100;
  if (pct >= 75) return 'Filling Fast';
  return 'Open';
}

export default function GroupBuyingPage({
  groupBuys,
  onJoinGroup,
  onOpenCreateModal,
  initialSelectedGroupId = null,
}) {
  const [selectedGroupId, setSelectedGroupId] = useState(initialSelectedGroupId);
  const [joinForm, setJoinForm] = useState({
    buyerName: '',
    contact: '',
    quantity: '10',
    location: '',
  });
  const [joinConfirmation, setJoinConfirmation] = useState('');

  useEffect(() => {
    if (initialSelectedGroupId) {
      setSelectedGroupId(initialSelectedGroupId);
    }
  }, [initialSelectedGroupId]);

  const selectedGroup = groupBuys.find((g) => g.id === selectedGroupId) || null;

  const handleSelectGroup = (gb) => {
    setSelectedGroupId(gb.id);
    setJoinConfirmation('');
    const remaining = Math.max(0, gb.requiredQty - gb.joinedQty);
    setJoinForm((prev) => ({
      ...prev,
      quantity: String(Math.min(remaining || 1, 25)),
    }));
  };

  if (selectedGroup) {
    const remainingQty = Math.max(0, selectedGroup.requiredQty - selectedGroup.joinedQty);
    const pct = Math.min(
      100,
      Math.round((selectedGroup.joinedQty / Math.max(1, selectedGroup.requiredQty)) * 100)
    );
    const statusLabel = getGroupStatus(selectedGroup);
    const contribQty = Math.max(0, Number(joinForm.quantity || 0));
    const estimatedTotal = contribQty * Number(selectedGroup.groupPrice || 0);
    const participants = selectedGroup.participants || [];

    const handleJoinSubmit = (e) => {
      e.preventDefault();
      if (contribQty <= 0 || remainingQty <= 0) return;
      const clampedQty = Math.min(remainingQty, contribQty);
      onJoinGroup(selectedGroup.id, {
        buyerName: joinForm.buyerName.trim(),
        contact: joinForm.contact.trim(),
        quantity: clampedQty,
        location: joinForm.location.trim(),
      });
      setJoinConfirmation(
        `Joined "${selectedGroup.title}" with ${clampedQty} ${selectedGroup.unit} (Estimated total: ₹${(
          clampedQty * Number(selectedGroup.groupPrice)
        ).toLocaleString('en-IN')}).`
      );
      setJoinForm({ buyerName: '', contact: '', quantity: '10', location: '' });
    };

    return (
      <main>
        <section className="page-banner">
          <div className="container">
            <h1 className="page-banner__title">Group Buying Details</h1>
            <p className="page-banner__sub">
              Combine your order with other buyers to meet the farmer&apos;s minimum order quantity and unlock bulk pricing.
            </p>
          </div>
        </section>

        <section className="section section--cream">
          <div className="container">
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              style={{ paddingLeft: 0, marginBottom: '1.25rem' }}
              onClick={() => setSelectedGroupId(null)}
            >
              <ArrowLeft size={16} />
              Back to Group Buying Pools
            </button>

            <div className="pdp-shell">
              {/* Group Information */}
              <div className="fd-panel" style={{ display: 'grid', gap: '1.15rem' }}>
                <div style={{ borderRadius: 'var(--radius-lg)', overflow: 'hidden', aspectRatio: '16 / 9' }}>
                  <img
                    src={selectedGroup.image}
                    alt={selectedGroup.title}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <span className="badge badge-green">{selectedGroup.category}</span>
                  <span className="badge badge-gold">Group Status: {statusLabel}</span>
                </div>

                <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '1.65rem', color: 'var(--forest-900)' }}>
                  {selectedGroup.title}
                </h2>

                <div style={{ display: 'flex', gap: '1.25rem', flexWrap: 'wrap', fontSize: '0.88rem', color: 'var(--ink-600)' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <UserCheck size={15} color="var(--green-600)" /> {selectedGroup.farmerName}
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <MapPin size={15} color="var(--green-600)" /> {selectedGroup.location}
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <Calendar size={15} color="var(--green-600)" /> Closes: {selectedGroup.closingDate || 'Open until filled'}
                  </span>
                </div>

                <div>
                  <div className="group-stats" style={{ marginBottom: '0.45rem' }}>
                    <span className="tabular-nums">
                      Already Joined: <strong>{selectedGroup.joinedQty.toLocaleString('en-IN')}</strong> {selectedGroup.unit}
                    </span>
                    <span className="tabular-nums">
                      Total Required: <strong>{selectedGroup.requiredQty.toLocaleString('en-IN')}</strong> {selectedGroup.unit}
                    </span>
                  </div>
                  <div className="progress-track">
                    <div className="progress-fill" style={{ width: `${pct}%` }} />
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', fontWeight: 700, color: 'var(--green-600)', marginTop: '0.4rem' }}>
                    <span>{pct}% filled</span>
                    <span className="tabular-nums">Available Quantity: {remainingQty.toLocaleString('en-IN')} {selectedGroup.unit}</span>
                  </div>
                </div>

                <div className="pdp-specs-grid">
                  <div>
                    <div style={{ fontSize: '0.74rem', color: 'var(--ink-400)', fontWeight: 700, textTransform: 'uppercase' }}>
                      Price Per Unit
                    </div>
                    <div className="tabular-nums" style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--forest-900)', marginTop: 2 }}>
                      ₹{Number(selectedGroup.groupPrice).toLocaleString('en-IN')} / {selectedGroup.unit}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.74rem', color: 'var(--ink-400)', fontWeight: 700, textTransform: 'uppercase' }}>
                      Current Participants
                    </div>
                    <div className="tabular-nums" style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--forest-900)', marginTop: 2 }}>
                      {selectedGroup.membersJoined}
                    </div>
                  </div>
                </div>

                {/* Participant List */}
                <div>
                  <h3 style={{ margin: '0 0 0.65rem', fontSize: '1rem', color: 'var(--forest-900)' }}>
                    Participant List ({participants.length})
                  </h3>
                  {participants.length === 0 ? (
                    <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--ink-600)' }}>
                      No buyers have joined this group pool yet. Be the first to contribute.
                    </p>
                  ) : (
                    <div className="price-table-wrap" style={{ boxShadow: 'none' }}>
                      <table className="price-table" style={{ minWidth: 380 }}>
                        <thead>
                          <tr>
                            <th>Buyer</th>
                            <th>Contribution</th>
                            <th>Location</th>
                            <th>Joined</th>
                          </tr>
                        </thead>
                        <tbody>
                          {participants.map((pt) => (
                            <tr key={pt.id}>
                              <td style={{ fontWeight: 600 }}>{pt.buyerName}</td>
                              <td className="tabular-nums">{pt.quantity} {selectedGroup.unit}</td>
                              <td>{pt.location || '—'}</td>
                              <td className="tabular-nums">{pt.joinedAt}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>

              {/* Join Group Form */}
              <div className="fd-panel">
                <h2 className="fd-panel__title" style={{ marginBottom: '0.4rem' }}>
                  Join Group Pool
                </h2>
                <p style={{ margin: '0 0 1rem', fontSize: '0.88rem', color: 'var(--ink-600)' }}>
                  Enter your contribution quantity to reserve your share at the group bulk price.
                </p>

                {joinConfirmation && (
                  <div className="alert-banner alert-banner--success" style={{ marginBottom: '1rem' }}>
                    <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: 1 }} />
                    <span>{joinConfirmation}</span>
                  </div>
                )}

                {remainingQty === 0 ? (
                  <div className="alert-banner alert-banner--success">
                    <CheckCircle2 size={18} />
                    <span>This group buying pool has reached 100% of its required quantity.</span>
                  </div>
                ) : (
                  <form onSubmit={handleJoinSubmit} style={{ display: 'grid', gap: '0.95rem' }}>
                    <div className="form-group">
                      <label className="form-label">Your Name / Organization</label>
                      <input
                        required
                        className="form-input input-rounded"
                        value={joinForm.buyerName}
                        onChange={(e) => setJoinForm({ ...joinForm, buyerName: e.target.value })}
                      />
                    </div>

                    <div className="form-group">
                      <label className="form-label">Email or Mobile</label>
                      <input
                        required
                        className="form-input input-rounded"
                        value={joinForm.contact}
                        onChange={(e) => setJoinForm({ ...joinForm, contact: e.target.value })}
                      />
                    </div>

                    <div className="auth-row-2">
                      <div className="form-group">
                        <label className="form-label">
                          Contribution Quantity ({selectedGroup.unit})
                        </label>
                        <input
                          required
                          type="number"
                          min="1"
                          max={remainingQty}
                          className="form-input input-rounded"
                          value={joinForm.quantity}
                          onChange={(e) => setJoinForm({ ...joinForm, quantity: e.target.value })}
                        />
                      </div>

                      <div className="form-group">
                        <label className="form-label">Delivery Location</label>
                        <input
                          required
                          className="form-input input-rounded"
                          placeholder="City / Hub"
                          value={joinForm.location}
                          onChange={(e) => setJoinForm({ ...joinForm, location: e.target.value })}
                        />
                      </div>
                    </div>

                    <div style={{ background: 'var(--green-50)', border: '1px solid var(--border-green)', borderRadius: 'var(--radius-md)', padding: '0.95rem', display: 'grid', gap: '0.35rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.86rem', color: 'var(--ink-600)' }}>
                        <span>Group Price Per Unit</span>
                        <span className="tabular-nums">₹{Number(selectedGroup.groupPrice).toLocaleString('en-IN')} / {selectedGroup.unit}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.12rem', fontWeight: 800, color: 'var(--forest-900)' }}>
                        <span>Estimated Price</span>
                        <span className="tabular-nums">₹{estimatedTotal.toLocaleString('en-IN')}</span>
                      </div>
                    </div>

                    <button type="submit" className="btn btn-primary btn-lg" style={{ width: '100%' }}>
                      Confirm &amp; Join Group
                    </button>
                  </form>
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
            <h1 className="page-banner__title">Group Buying</h1>
            <p className="page-banner__sub">
              Combine orders with other buyers to meet a farmer&apos;s minimum bulk quantity and access wholesale farm-gate rates.
            </p>
          </div>
          <button type="button" className="btn btn-primary" onClick={onOpenCreateModal}>
            <Plus size={16} />
            Create Group Pool
          </button>
        </div>
      </section>

      <section className="section section--cream">
        <div className="container">
          {groupBuys.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state__icon">
                <Users size={24} />
              </div>
              <h3 className="empty-state__title">No group buying pools available yet</h3>
              <p className="empty-state__desc">
                Create a group buying pool with a farmer&apos;s required bulk quantity, unit price, and closing date so buyers can combine orders.
              </p>
              <button type="button" className="btn btn-primary" onClick={onOpenCreateModal}>
                <Plus size={16} />
                Create Group Pool
              </button>
            </div>
          ) : (
            <div className="group-grid">
              {groupBuys.map((gb) => {
                const remainingQty = Math.max(0, gb.requiredQty - gb.joinedQty);
                const pct = Math.min(100, Math.round((gb.joinedQty / Math.max(1, gb.requiredQty)) * 100));
                const statusLabel = getGroupStatus(gb);
                return (
                  <article key={gb.id} className="card group-card">
                    <div className="group-card__img-wrap">
                      <img src={gb.image} alt={gb.title} className="group-card__img" loading="lazy" />
                      <span className="group-card__timer">
                        Closes: {gb.closingDate || 'Open'}
                      </span>
                    </div>

                    <div className="group-card__body">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                        <span className="badge badge-green">{gb.category}</span>
                        <span className="badge badge-gold">{statusLabel}</span>
                      </div>

                      <h3 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 700, color: 'var(--forest-900)', lineHeight: 1.35 }}>
                        {gb.title}
                      </h3>

                      <div style={{ fontSize: '0.82rem', color: 'var(--ink-600)', display: 'flex', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
                        <span>Farmer: <strong>{gb.farmerName}</strong></span>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                          <Users size={13} /> {gb.membersJoined} participants
                        </span>
                      </div>

                      <div className="tabular-nums" style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--forest-900)' }}>
                        ₹{Number(gb.groupPrice).toLocaleString('en-IN')}{' '}
                        <span style={{ fontSize: '0.84rem', fontWeight: 500, color: 'var(--ink-600)' }}>
                          / {gb.unit}
                        </span>
                      </div>

                      <div style={{ background: 'var(--cream-50)', padding: '0.7rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-soft)', display: 'grid', gap: '0.3rem', fontSize: '0.78rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span>Total Required:</span>
                          <strong className="tabular-nums">{gb.requiredQty.toLocaleString('en-IN')} {gb.unit}</strong>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span>Already Joined:</span>
                          <strong className="tabular-nums">{gb.joinedQty.toLocaleString('en-IN')} {gb.unit}</strong>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--green-600)' }}>
                          <span>Remaining Quantity:</span>
                          <strong className="tabular-nums">{remainingQty.toLocaleString('en-IN')} {gb.unit}</strong>
                        </div>
                      </div>

                      <div>
                        <div className="progress-track" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
                          <div className="progress-fill" style={{ width: `${pct}%` }} />
                        </div>
                        <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--green-600)', marginTop: '0.35rem' }}>
                          {pct}% of minimum bulk order reached
                        </div>
                      </div>

                      <button
                        type="button"
                        className="btn btn-primary"
                        style={{ marginTop: 'auto', width: '100%' }}
                        onClick={() => handleSelectGroup(gb)}
                      >
                        <PackageCheck size={16} />
                        Join Group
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
