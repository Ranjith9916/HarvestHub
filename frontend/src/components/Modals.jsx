import React, { useState, useEffect } from 'react';
import {
  X,
  ShoppingCart,
  Trash2,
  Plus,
  Minus,
  ShieldCheck,
  MapPin,
  Calendar,
  CheckCircle2,
  Leaf,
} from 'lucide-react';
import {
  CATEGORIES,
  SERVICE_CATEGORIES,
  PRODUCT_IMAGE_PRESETS,
  FARMER_IMAGE_PRESETS,
} from '../data/marketplaceData';

export function CartDrawer({
  isOpen,
  onClose,
  items,
  onUpdateQty,
  onRemove,
  onProceedToCheckout,
}) {
  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const subtotal = items.reduce((sum, item) => sum + Number(item.price) * item.qty, 0);

  return (
    <div className="overlay overlay--drawer" onClick={onClose}>
      <aside
        className="drawer"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Shopping Cart"
      >
        <div className="drawer__head">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <ShoppingCart size={20} color="var(--forest-900)" />
            <h2 style={{ margin: 0, fontSize: '1.15rem', fontFamily: 'var(--font-display)' }}>
              Your Cart ({items.reduce((s, i) => s + i.qty, 0)})
            </h2>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onClose}
            aria-label="Close Cart"
          >
            <X size={18} />
          </button>
        </div>

        <div className="drawer__body">
          {items.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--ink-600)' }}>
              <ShoppingCart size={36} color="var(--ink-400)" style={{ margin: '0 auto 0.85rem' }} />
              <p style={{ margin: 0, fontWeight: 600, color: 'var(--forest-900)' }}>
                Your cart is empty
              </p>
              <p style={{ margin: '0.4rem 0 0', fontSize: '0.88rem' }}>
                Add products from the marketplace to place an order.
              </p>
            </div>
          ) : (
            <div style={{ display: 'grid', gap: '0.9rem' }}>
              {items.map((item) => (
                <div
                  key={item.id}
                  style={{
                    display: 'flex',
                    gap: '0.85rem',
                    padding: '0.85rem',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--border-soft)',
                    background: 'var(--cream-50)',
                  }}
                >
                  <img
                    src={item.image}
                    alt={item.name}
                    style={{ width: 68, height: 68, borderRadius: 10, objectFit: 'cover', flexShrink: 0 }}
                  />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: '0.92rem', color: 'var(--forest-900)' }}>
                      {item.name}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--ink-600)', marginTop: '0.15rem' }}>
                      {item.farmerName} • ₹{Number(item.price).toLocaleString('en-IN')} / {item.unit}
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        marginTop: '0.6rem',
                      }}
                    >
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          style={{ padding: '0.28rem 0.5rem' }}
                          onClick={() => onUpdateQty(item.id, item.qty - 1)}
                          aria-label="Decrease quantity"
                        >
                          <Minus size={13} />
                        </button>
                        <span className="tabular-nums" style={{ fontWeight: 700, minWidth: 22, textAlign: 'center', fontSize: '0.88rem' }}>
                          {item.qty}
                        </span>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          style={{ padding: '0.28rem 0.5rem' }}
                          onClick={() => onUpdateQty(item.id, item.qty + 1)}
                          aria-label="Increase quantity"
                        >
                          <Plus size={13} />
                        </button>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                        <span className="tabular-nums" style={{ fontWeight: 700, color: 'var(--forest-900)' }}>
                          ₹{(Number(item.price) * item.qty).toLocaleString('en-IN')}
                        </span>
                        <button
                          type="button"
                          onClick={() => onRemove(item.id)}
                          style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--danger-600)' }}
                          aria-label="Remove item"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {items.length > 0 && (
          <div className="drawer__foot">
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem', fontSize: '1.1rem', fontWeight: 800, color: 'var(--forest-900)' }}>
              <span>Subtotal</span>
              <span className="tabular-nums">₹{subtotal.toLocaleString('en-IN')}</span>
            </div>
            <button
              type="button"
              className="btn btn-primary btn-lg"
              style={{ width: '100%' }}
              onClick={onProceedToCheckout}
            >
              Proceed to Checkout
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}

export function ProductDetailModal({ product, onClose, onAddToCart, onRequestWholesale }) {
  const [qty, setQty] = useState(1);

  if (!product) return null;

  return (
    <div className="overlay" onClick={onClose} role="dialog" aria-modal="true" aria-label={titles[type] || 'HarvestHub'}>
      <div className="modal" style={{ maxWidth: 760 }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem', marginBottom: '1rem' }}>
          <div>
            <span className="badge badge-green">{product.category}</span>
            <h2 style={{ margin: '0.45rem 0 0', fontFamily: 'var(--font-display)', fontSize: '1.65rem', color: 'var(--forest-900)' }}>
              {product.name}
            </h2>
          </div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Close modal">
            <X size={20} />
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1.5rem' }}>
          <div>
            <img
              src={product.image}
              alt={product.name}
              style={{ width: '100%', aspectRatio: '4 / 3', objectFit: 'cover', borderRadius: 'var(--radius-lg)' }}
            />
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '0.85rem' }}>
              <span className="badge badge-gold">{product.qualityGrade}</span>
              <span className="badge badge-cream tabular-nums">
                {Number(product.availableQty).toLocaleString('en-IN')} {product.unit} available
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <div style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--forest-900)' }} className="tabular-nums">
              ₹{Number(product.price).toLocaleString('en-IN')}{' '}
              <span style={{ fontSize: '0.92rem', fontWeight: 500, color: 'var(--ink-600)' }}>
                / {product.unit}
              </span>
            </div>

            {product.description && (
              <p style={{ margin: 0, fontSize: '0.92rem', color: 'var(--ink-600)', lineHeight: 1.6 }}>
                {product.description}
              </p>
            )}

            <div style={{ padding: '0.85rem', borderRadius: 'var(--radius-md)', background: 'var(--cream-50)', border: '1px solid var(--border-soft)', display: 'grid', gap: '0.4rem', fontSize: '0.85rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <ShieldCheck size={15} color="var(--green-600)" />
                <strong>Farmer:</strong> {product.farmerName}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <MapPin size={15} color="var(--green-600)" />
                <strong>Location:</strong> {product.location}
              </div>
              {product.wholesaleRate && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                  <Calendar size={15} color="var(--green-600)" />
                  <strong>Wholesale Rate:</strong> ₹{Number(product.wholesaleRate).toLocaleString('en-IN')} / {product.unit}
                </div>
              )}
            </div>

            <div style={{ display: 'flex', gap: '0.65rem', marginTop: 'auto', flexWrap: 'wrap' }}>
              <div style={{ display: 'inline-flex', alignItems: 'center', border: '1px solid var(--border-soft)', borderRadius: 'var(--radius-md)', padding: '0.2rem' }}>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setQty(Math.max(1, qty - 1))}>
                  <Minus size={14} />
                </button>
                <span className="tabular-nums" style={{ minWidth: 32, textAlign: 'center', fontWeight: 700 }}>{qty}</span>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setQty(qty + 1)}>
                  <Plus size={14} />
                </button>
              </div>
              <button
                type="button"
                className="btn btn-primary"
                style={{ flex: 1 }}
                onClick={() => {
                  onAddToCart(product, qty);
                  onClose();
                }}
              >
                <ShoppingCart size={16} />
                Add to Cart
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  onClose();
                  onRequestWholesale(product);
                }}
              >
                Request Quote
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ActionModal({ modalState, onClose, onSubmitAction }) {
  const [form, setForm] = useState({
    name: '',
    contact: '',
    password: '',
    role: 'Buyer / Consumer',
    // Product fields
    productName: '',
    category: CATEGORIES[0].name,
    farmerName: '',
    farmerVerification: 'Verified Producer',
    location: '',
    harvestDate: '',
    price: '',
    wholesaleRate: '',
    unit: 'kg',
    qualityGrade: 'Grade A+',
    availableQty: '',
    minOrderQty: '1',
    isOrganic: false,
    qualityInfo: '',
    image: PRODUCT_IMAGE_PRESETS[0].value,
    images: [],
    description: '',
    // Farmer fields
    farmName: '',
    verificationStatus: 'Verified Producer',
    mainCrops: '',
    bio: '',
    farmerImage: FARMER_IMAGE_PRESETS[0].value,
    // Group / Prebook / Wholesale / Service / Price fields
    title: '',
    requiredQty: '',
    groupPrice: '',
    closingDate: '',
    regularPrice: '',
    crop: '',
    expectedDate: '',
    preBookPrice: '',
    quantity: '',
    targetPrice: '',
    serviceCategory: SERVICE_CATEGORIES[0].name,
    serviceName: '',
    providerName: '',
    rate: '',
    equipment: '',
    date: '',
    commodity: '',
    market: '',
    farmPrice: '',
    mandiAvg: '',
    dataSource: '',
    dataType: 'Recorded Market Data',
    lastUpdated: new Date().toISOString().slice(0, 10),
    notes: '',
  });

  const [modalError, setModalError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    setModalError('');
    setIsSubmitting(false);
    if (!modalState) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [modalState, onClose]);

  if (!modalState) return null;

  const { type, item, defaultMode } = modalState;

  const handleImageUpload = (e, fieldKey) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    if (fieldKey === 'images') {
      Promise.all(
        files.map(
          (file) =>
            new Promise((resolve) => {
              const reader = new FileReader();
              reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : null);
              reader.readAsDataURL(file);
            })
        )
      ).then((results) => {
        const valid = results.filter(Boolean);
        if (valid.length > 0) {
          setForm((prev) => ({
            ...prev,
            image: valid[0],
            images: [...prev.images, ...valid],
          }));
        }
      });
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setForm((prev) => ({ ...prev, [fieldKey]: reader.result }));
      }
    };
    reader.readAsDataURL(files[0]);
  };

  const togglePresetGalleryImage = (presetUrl) => {
    setForm((prev) => {
      const exists = prev.images.includes(presetUrl);
      const next = exists
        ? prev.images.filter((u) => u !== presetUrl)
        : [...prev.images, presetUrl];
      return {
        ...prev,
        image: next[0] || prev.image,
        images: next,
      };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setModalError('');
    setIsSubmitting(true);
    try {
      const result = await onSubmitAction({ type, item, defaultMode, form });
      if (result?.ok === false) {
        setModalError(result.error || 'Action failed. Please review your entries.');
        return;
      }
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  const titles = {
    auth:
      defaultMode === 'register'
        ? 'Register on HarvestHub'
        : defaultMode === 'farmer'
          ? 'Join HarvestHub as a Farmer'
          : 'Login to HarvestHub',
    'add-product': 'List Agricultural Product',
    'add-farmer': 'Add Verified Farmer Profile',
    'add-group': 'Create Group Buying Pool',
    'add-harvest': 'Add Upcoming Harvest',
    'add-price': 'Add Market Price Entry',
    'add-service-provider': 'Register Agricultural Service',
    wholesale:
      defaultMode === 'negotiate'
        ? 'Negotiate Wholesale Price'
        : 'Request Wholesale Quotation',
    group: `Join Group Pool: ${item?.title || ''}`,
    prebook: `Pre-Book Harvest: ${item?.crop || ''}`,
    service: `Request Service: ${item?.name || ''}`,
    info: item?.title || 'HarvestHub Information',
  };

  return (
    <div className="overlay" onClick={onClose} role="dialog" aria-modal="true" aria-label={titles[type] || 'HarvestHub'}>
      <div className="modal" style={{ maxWidth: 580 }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
            <div
              style={{
                width: 34,
                height: 34,
                borderRadius: 10,
                background: 'var(--green-100)',
                color: 'var(--forest-900)',
                display: 'grid',
                placeItems: 'center',
              }}
            >
              <Leaf size={18} />
            </div>
            <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '1.35rem', color: 'var(--forest-900)' }}>
              {titles[type] || 'HarvestHub'}
            </h2>
          </div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        {type === 'info' ? (
          <div style={{ display: 'grid', gap: '1rem', color: 'var(--ink-600)', fontSize: '0.93rem', lineHeight: 1.65 }}>
            <p style={{ margin: 0 }}>{item?.body}</p>
            {item?.allowMessage ? (
              <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '0.8rem' }}>
                <div className="form-group">
                  <label className="form-label">Your Name</label>
                  <input required className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Email or Phone</label>
                  <input required className="form-input" value={form.contact} onChange={(e) => setForm({ ...form, contact: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Message</label>
                  <textarea required rows={3} className="form-textarea" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
                </div>
                <button type="submit" className="btn btn-primary">Send Message</button>
              </form>
            ) : (
              <button type="button" className="btn btn-forest" onClick={onClose}>
                Close
              </button>
            )}
          </div>
        ) : (
          <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '0.9rem' }}>
            {modalError && (
              <div
                style={{
                  padding: '0.7rem 0.9rem',
                  borderRadius: 'var(--radius-md)',
                  background: '#fef2f2',
                  border: '1px solid #fecaca',
                  color: '#991b1b',
                  fontSize: '0.85rem',
                  fontWeight: 600,
                }}
              >
                {modalError}
              </div>
            )}
            {type === 'auth' && (
              <>
                {(defaultMode === 'register' || defaultMode === 'farmer') && (
                  <>
                    <div className="form-group">
                      <label className="form-label">Account Role</label>
                      <select
                        className="form-select"
                        value={defaultMode === 'farmer' ? 'Farmer / Producer' : form.role}
                        onChange={(e) => setForm({ ...form, role: e.target.value })}
                      >
                        <option>Buyer / Consumer</option>
                        <option>Farmer / Producer</option>
                        <option>Retailer / Wholesaler</option>
                        <option>Agricultural Service Provider</option>
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Full Name</label>
                      <input required className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                    </div>
                  </>
                )}

                <div className="form-group">
                  <label className="form-label">Email or Phone</label>
                  <input required className="form-input" value={form.contact} onChange={(e) => setForm({ ...form, contact: e.target.value })} />
                </div>

                <div className="form-group">
                  <label className="form-label">Password</label>
                  <input required type="password" className="form-input" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
                </div>

                {defaultMode === 'farmer' && (
                  <>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                      <div className="form-group">
                        <label className="form-label">Farm Location</label>
                        <input required className="form-input" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Main Crops (comma-separated)</label>
                        <input required className="form-input" value={form.mainCrops} onChange={(e) => setForm({ ...form, mainCrops: e.target.value })} />
                      </div>
                    </div>
                  </>
                )}
              </>
            )}

            {type === 'add-product' && (
              <>
                <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '0.75rem' }}>
                  <div className="form-group">
                    <label className="form-label">Product Name</label>
                    <input required className="form-input" value={form.productName} onChange={(e) => setForm({ ...form, productName: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Category</label>
                    <select className="form-select" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                      {CATEGORIES.map((c) => (
                        <option key={c.id} value={c.name}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                  <div className="form-group">
                    <label className="form-label">Farmer Name</label>
                    <input required className="form-input" value={form.farmerName} onChange={(e) => setForm({ ...form, farmerName: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Farmer Verification</label>
                    <select className="form-select" value={form.farmerVerification} onChange={(e) => setForm({ ...form, farmerVerification: e.target.value })}>
                      <option>Verified Producer</option>
                      <option>Certified Organic</option>
                      <option>FPO Verified</option>
                      <option>Pending Verification</option>
                    </select>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                  <div className="form-group">
                    <label className="form-label">Farm Location</label>
                    <input required className="form-input" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Harvest Date</label>
                    <input required type="date" className="form-input" value={form.harvestDate} onChange={(e) => setForm({ ...form, harvestDate: e.target.value })} />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.75rem' }}>
                  <div className="form-group">
                    <label className="form-label">Price (₹)</label>
                    <input required type="number" min="1" className="form-input" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Unit</label>
                    <select className="form-select" value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })}>
                      <option value="kg">kg</option>
                      <option value="quintal">quintal</option>
                      <option value="tonne">tonne</option>
                      <option value="litre">litre</option>
                      <option value="dozen">dozen</option>
                      <option value="crate">crate</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Available Quantity</label>
                    <input required type="number" min="1" className="form-input" value={form.availableQty} onChange={(e) => setForm({ ...form, availableQty: e.target.value })} />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.75rem' }}>
                  <div className="form-group">
                    <label className="form-label">Quality Grade</label>
                    <select className="form-select" value={form.qualityGrade} onChange={(e) => setForm({ ...form, qualityGrade: e.target.value })}>
                      <option>Grade A+</option>
                      <option>Grade A</option>
                      <option>Export Grade</option>
                      <option>Certified Organic</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Min Order Qty</label>
                    <input required type="number" min="1" className="form-input" value={form.minOrderQty} onChange={(e) => setForm({ ...form, minOrderQty: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Wholesale Rate (₹)</label>
                    <input type="number" min="1" className="form-input" value={form.wholesaleRate} onChange={(e) => setForm({ ...form, wholesaleRate: e.target.value })} />
                  </div>
                </div>

                <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.86rem', fontWeight: 600, color: 'var(--forest-900)', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={form.isOrganic}
                    onChange={(e) => setForm({ ...form, isOrganic: e.target.checked })}
                    style={{ accentColor: 'var(--green-600)', width: 16, height: 16 }}
                  />
                  Certified Organic Produce
                </label>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                  <div className="form-group">
                    <label className="form-label">Primary Image Preset</label>
                    <select className="form-select" value={form.image} onChange={(e) => setForm({ ...form, image: e.target.value })}>
                      {PRODUCT_IMAGE_PRESETS.map((p) => (
                        <option key={p.value} value={p.value}>{p.label}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Upload Multiple Photos</label>
                    <input type="file" multiple accept="image/*" className="form-input" onChange={(e) => handleImageUpload(e, 'images')} />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Add Additional Gallery Photos ({form.images.length} selected)</label>
                  <div className="service-chips">
                    {PRODUCT_IMAGE_PRESETS.map((p) => {
                      const active = form.images.includes(p.value);
                      return (
                        <button
                          key={p.value}
                          type="button"
                          className={`service-chip ${active ? 'service-chip--selected' : ''}`}
                          onClick={() => togglePresetGalleryImage(p.value)}
                        >
                          {p.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Digital Quality Passport Info</label>
                  <input className="form-input" placeholder="Moisture %, grading standard, storage, residue-free notes" value={form.qualityInfo} onChange={(e) => setForm({ ...form, qualityInfo: e.target.value })} />
                </div>

                <div className="form-group">
                  <label className="form-label">Product Description</label>
                  <textarea rows={2} className="form-textarea" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
                </div>
              </>
            )}

            {type === 'add-farmer' && (
              <>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                  <div className="form-group">
                    <label className="form-label">Farmer Name</label>
                    <input required className="form-input" value={form.farmerName} onChange={(e) => setForm({ ...form, farmerName: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Farm / Collective Name</label>
                    <input className="form-input" value={form.farmName} onChange={(e) => setForm({ ...form, farmName: e.target.value })} />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                  <div className="form-group">
                    <label className="form-label">Location</label>
                    <input required className="form-input" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Verification Status</label>
                    <select className="form-select" value={form.verificationStatus} onChange={(e) => setForm({ ...form, verificationStatus: e.target.value })}>
                      <option>Verified Producer</option>
                      <option>Certified Organic</option>
                      <option>FPO Verified</option>
                      <option>Pending Verification</option>
                    </select>
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Main Crops (comma-separated)</label>
                  <input required className="form-input" value={form.mainCrops} onChange={(e) => setForm({ ...form, mainCrops: e.target.value })} />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                  <div className="form-group">
                    <label className="form-label">Portrait Preset</label>
                    <select className="form-select" value={form.farmerImage} onChange={(e) => setForm({ ...form, farmerImage: e.target.value })}>
                      {FARMER_IMAGE_PRESETS.map((p) => (
                        <option key={p.value} value={p.value}>{p.label}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Or Upload Farmer Photo</label>
                    <input type="file" accept="image/*" className="form-input" onChange={(e) => handleImageUpload(e, 'farmerImage')} />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Farm Overview</label>
                  <textarea rows={2} className="form-textarea" value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} />
                </div>
              </>
            )}

            {type === 'add-group' && (
              <>
                <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '0.75rem' }}>
                  <div className="form-group">
                    <label className="form-label">Group Purchase Title</label>
                    <input required className="form-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Category</label>
                    <select className="form-select" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                      {CATEGORIES.map((c) => (
                        <option key={c.id} value={c.name}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                  <div className="form-group">
                    <label className="form-label">Farmer / Supplier</label>
                    <input required className="form-input" value={form.farmerName} onChange={(e) => setForm({ ...form, farmerName: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Location</label>
                    <input required className="form-input" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.75rem' }}>
                  <div className="form-group">
                    <label className="form-label">Required Quantity</label>
                    <input required type="number" min="1" className="form-input" value={form.requiredQty} onChange={(e) => setForm({ ...form, requiredQty: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Unit</label>
                    <select className="form-select" value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })}>
                      <option value="kg">kg</option>
                      <option value="quintal">quintal</option>
                      <option value="dozen">dozen</option>
                      <option value="litre">litre</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Group Price (₹)</label>
                    <input required type="number" min="1" className="form-input" value={form.groupPrice} onChange={(e) => setForm({ ...form, groupPrice: e.target.value })} />
                  </div>
                </div>

                <div className="auth-row-2">
                  <div className="form-group">
                    <label className="form-label">Group Closing Date</label>
                    <input type="date" className="form-input" value={form.closingDate} onChange={(e) => setForm({ ...form, closingDate: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Product Image</label>
                    <select className="form-select" value={form.image} onChange={(e) => setForm({ ...form, image: e.target.value })} >
                      {PRODUCT_IMAGE_PRESETS.map((p) => (
                        <option key={p.value} value={p.value}>{p.label}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </>
            )}

            {type === 'add-harvest' && (
              <>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                  <div className="form-group">
                    <label className="form-label">Crop</label>
                    <input required className="form-input" value={form.crop} onChange={(e) => setForm({ ...form, crop: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Expected Harvest Date</label>
                    <input required type="date" className="form-input" value={form.expectedDate} onChange={(e) => setForm({ ...form, expectedDate: e.target.value })} />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                  <div className="form-group">
                    <label className="form-label">Farmer Name</label>
                    <input required className="form-input" value={form.farmerName} onChange={(e) => setForm({ ...form, farmerName: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Location</label>
                    <input required className="form-input" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.75rem' }}>
                  <div className="form-group">
                    <label className="form-label">Available Quantity</label>
                    <input required type="number" min="1" className="form-input" value={form.availableQty} onChange={(e) => setForm({ ...form, availableQty: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Unit</label>
                    <select className="form-select" value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })}>
                      <option value="kg">kg</option>
                      <option value="quintal">quintal</option>
                      <option value="dozen">dozen</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Pre-Book Price (₹)</label>
                    <input required type="number" min="1" className="form-input" value={form.preBookPrice} onChange={(e) => setForm({ ...form, preBookPrice: e.target.value })} />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Crop Image</label>
                  <select className="form-select" value={form.image} onChange={(e) => setForm({ ...form, image: e.target.value })}>
                    {PRODUCT_IMAGE_PRESETS.map((p) => (
                      <option key={p.value} value={p.value}>{p.label}</option>
                    ))}
                  </select>
                </div>
              </>
            )}

            {type === 'add-price' && (
              <>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                  <div className="form-group">
                    <label className="form-label">Crop / Product Name</label>
                    <input required className="form-input" placeholder="e.g., Vine Tomatoes" value={form.commodity} onChange={(e) => setForm({ ...form, commodity: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Category</label>
                    <select className="form-select" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                      {CATEGORIES.map((c) => (
                        <option key={c.id} value={c.name}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                  <div className="form-group">
                    <label className="form-label">Location (District / City)</label>
                    <input required className="form-input" placeholder="e.g., Mandya" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Market / Mandi Name</label>
                    <input required className="form-input" placeholder="e.g., Mandya APMC" value={form.market} onChange={(e) => setForm({ ...form, market: e.target.value })} />
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.75rem' }}>
                  <div className="form-group">
                    <label className="form-label">HarvestHub Price (₹)</label>
                    <input required type="number" min="1" className="form-input" value={form.farmPrice} onChange={(e) => setForm({ ...form, farmPrice: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Market Price (₹)</label>
                    <input required type="number" min="1" className="form-input" value={form.mandiAvg} onChange={(e) => setForm({ ...form, mandiAvg: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Unit</label>
                    <select className="form-select" value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })}>
                      <option value="kg">kg</option>
                      <option value="quintal">quintal</option>
                      <option value="ton">ton</option>
                      <option value="dozen">dozen</option>
                      <option value="litre">litre</option>
                    </select>
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.75rem' }}>
                  <div className="form-group">
                    <label className="form-label">Data Source</label>
                    <input required className="form-input" placeholder="e.g., APMC Bulletin" value={form.dataSource} onChange={(e) => setForm({ ...form, dataSource: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Data Classification</label>
                    <select className="form-select" value={form.dataType} onChange={(e) => setForm({ ...form, dataType: e.target.value })}>
                      <option value="Recorded Market Data">Recorded Market Data</option>
                      <option value="Illustrative Sample">Illustrative Sample</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Last Updated Date</label>
                    <input required type="date" className="form-input" value={form.lastUpdated} onChange={(e) => setForm({ ...form, lastUpdated: e.target.value })} />
                  </div>
                </div>
              </>
            )}

            {type === 'add-service-provider' && (
              <>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                  <div className="form-group">
                    <label className="form-label">Service Name</label>
                    <input required className="form-input" placeholder="e.g., 55 HP Tractor Rental" value={form.serviceName} onChange={(e) => setForm({ ...form, serviceName: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Service Category</label>
                    <select className="form-select" value={form.serviceCategory} onChange={(e) => setForm({ ...form, serviceCategory: e.target.value })}>
                      {SERVICE_CATEGORIES.map((s) => (
                        <option key={s.id} value={s.name}>{s.name}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                  <div className="form-group">
                    <label className="form-label">Provider Name</label>
                    <input required className="form-input" value={form.providerName} onChange={(e) => setForm({ ...form, providerName: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Starting Price (e.g., ₹800 / hour)</label>
                    <input required className="form-input" value={form.rate} onChange={(e) => setForm({ ...form, rate: e.target.value })} />
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                  <div className="form-group">
                    <label className="form-label">Location</label>
                    <input required className="form-input" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Available Equipment</label>
                    <input className="form-input" placeholder="Optional equipment details" value={form.equipment} onChange={(e) => setForm({ ...form, equipment: e.target.value })} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea rows={2} className="form-textarea" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
                </div>
              </>
            )}

            {(type === 'wholesale' || type === 'group' || type === 'prebook' || type === 'service') && (
              <>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                  <div className="form-group">
                    <label className="form-label">Your Name / Organization</label>
                    <input required className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Email or Phone</label>
                    <input required className="form-input" value={form.contact} onChange={(e) => setForm({ ...form, contact: e.target.value })} />
                  </div>
                </div>

                {type === 'wholesale' && (
                  <div className="form-group">
                    <label className="form-label">Crop / Product Name</label>
                    <input
                      required
                      className="form-input"
                      value={form.productName || item?.name || ''}
                      onChange={(e) => setForm({ ...form, productName: e.target.value })}
                    />
                  </div>
                )}

                {type !== 'service' ? (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                    <div className="form-group">
                      <label className="form-label">Quantity ({item?.unit || 'kg'})</label>
                      <input required type="number" min="1" className="form-input" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} />
                    </div>
                    {type === 'wholesale' ? (
                      <div className="form-group">
                        <label className="form-label">Target Price (₹ / unit)</label>
                        <input
                          required={defaultMode === 'negotiate'}
                          type="number"
                          min="1"
                          className="form-input"
                          value={form.targetPrice}
                          onChange={(e) => setForm({ ...form, targetPrice: e.target.value })}
                        />
                      </div>
                    ) : (
                      <div className="form-group">
                        <label className="form-label">Delivery Location</label>
                        <input required className="form-input" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
                      </div>
                    )}
                  </div>
                ) : (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                    <div className="form-group">
                      <label className="form-label">Preferred Date</label>
                      <input required type="date" className="form-input" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Farm Location</label>
                      <input required className="form-input" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
                    </div>
                  </div>
                )}

                <div className="form-group">
                  <label className="form-label">Notes / Specifications</label>
                  <textarea rows={2} className="form-textarea" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
                </div>
              </>
            )}

            <button type="submit" className="btn btn-primary btn-lg" disabled={isSubmitting}>
              <CheckCircle2 size={18} />
              {type === 'auth'
                ? defaultMode === 'login'
                  ? 'Sign In'
                  : 'Create Account'
                : type === 'add-product'
                  ? 'Publish Product'
                  : type === 'add-farmer'
                    ? 'Save Farmer Profile'
                    : type === 'add-group'
                      ? 'Create Group Pool'
                      : type === 'add-harvest'
                        ? 'Publish Upcoming Harvest'
                        : type === 'add-price'
                          ? 'Save Price Entry'
                          : type === 'add-service-provider'
                            ? 'Publish Service Offering'
                            : type === 'group'
                              ? 'Confirm & Join Group'
                              : type === 'prebook'
                                ? 'Confirm Pre-Booking'
                                : type === 'service'
                                  ? 'Submit Service Request'
                                  : 'Submit Wholesale Request'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
