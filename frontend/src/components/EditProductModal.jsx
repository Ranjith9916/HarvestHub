import React, { useState, useEffect } from 'react';
import { X, Save, AlertTriangle, PackagePlus } from 'lucide-react';
import { CATEGORIES } from '../data/marketplaceData';

const UNIT_OPTIONS = ['kg', 'quintal', 'ton', 'tonne', 'piece', 'litre', 'dozen', 'crate'];
const GRADE_OPTIONS = ['A', 'B', 'C', 'Grade A+', 'Grade A', 'Export Grade', 'Certified Organic'];

export default function EditProductModal({ product, onClose, onSave }) {
  const [stockMode, setStockMode] = useState('add');
  const [addQty, setAddQty] = useState('0');
  const [form, setForm] = useState({
    name: '',
    category: CATEGORIES[0].name,
    price: '',
    wholesaleRate: '',
    unit: 'kg',
    availableQty: '0',
    minOrderQty: '1',
    minBulkQty: '',
    qualityGrade: 'A',
    harvestDate: '',
    location: '',
    status: 'active',
    isOrganic: false,
    description: '',
    qualityInfo: '',
  });
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!product) return;
    setStockMode('add');
    setAddQty('0');
    setErrorMsg('');
    setForm({
      name: product.name || '',
      category: product.category || CATEGORIES[0].name,
      price: String(product.price ?? ''),
      wholesaleRate: product.wholesaleRate !== null && product.wholesaleRate !== undefined ? String(product.wholesaleRate) : '',
      unit: product.unit || 'kg',
      availableQty: String(product.availableQty ?? 0),
      minOrderQty: String(product.minOrderQty ?? 1),
      minBulkQty: product.minBulkQty !== null && product.minBulkQty !== undefined ? String(product.minBulkQty) : '',
      qualityGrade: product.qualityGrade || 'A',
      harvestDate: product.harvestDate || '',
      location: product.location || '',
      status: product.status || 'active',
      isOrganic: Boolean(product.isOrganic),
      description: product.description || '',
      qualityInfo: product.qualityInfo || '',
    });
  }, [product]);

  useEffect(() => {
    if (!product) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !isSaving) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [product, isSaving, onClose]);

  if (!product) return null;

  const currentStock = Number(product.availableQty || 0);
  const extraQtyNum = Math.max(0, Number(addQty || 0));
  const exactQtyNum = Math.max(0, Number(form.availableQty || 0));
  const previewStock = stockMode === 'add' ? currentStock + extraQtyNum : exactQtyNum;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    const priceNum = Number(form.price);
    if (!Number.isFinite(priceNum) || priceNum < 0) {
      setErrorMsg('Please enter a valid price (0 or greater).');
      return;
    }

    if (stockMode === 'add' && (!Number.isFinite(extraQtyNum) || extraQtyNum < 0)) {
      setErrorMsg('Extra quantity cannot be negative.');
      return;
    }

    if (stockMode === 'set' && (!Number.isFinite(exactQtyNum) || exactQtyNum < 0)) {
      setErrorMsg('Available quantity cannot be negative.');
      return;
    }

    const minOrderNum = Number(form.minOrderQty);
    if (!Number.isInteger(minOrderNum) || minOrderNum < 1) {
      setErrorMsg('Minimum order quantity must be a whole number (at least 1).');
      return;
    }

    const minBulkNum =
      form.minBulkQty !== '' && form.minBulkQty !== null
        ? Number(form.minBulkQty)
        : null;
    if (minBulkNum !== null && (!Number.isInteger(minBulkNum) || minBulkNum < 1)) {
      setErrorMsg('Minimum wholesale quantity must be a whole number (at least 1).');
      return;
    }

    const wholesaleNum =
      form.wholesaleRate !== '' && form.wholesaleRate !== null
        ? Number(form.wholesaleRate)
        : null;
    if (wholesaleNum !== null && (!Number.isFinite(wholesaleNum) || wholesaleNum < 0)) {
      setErrorMsg('Wholesale rate must be 0 or greater.');
      return;
    }

    const payload = {
      name: form.name.trim(),
      category: form.category,
      price: priceNum,
      wholesaleRate: wholesaleNum,
      unit: form.unit,
      minOrderQty: minOrderNum,
      minBulkQty: minBulkNum,
      qualityGrade: form.qualityGrade,
      harvestDate: form.harvestDate.trim(),
      location: form.location.trim(),
      status: form.status,
      isOrganic: form.isOrganic,
      description: form.description.trim(),
      qualityInfo: form.qualityInfo.trim(),
      ...(stockMode === 'add'
        ? { addQty: extraQtyNum }
        : { availableQty: exactQtyNum }),
    };

    setIsSaving(true);
    try {
      const result = await onSave(product.id, payload);
      if (result && result.ok === false) {
        setErrorMsg(result.error || 'Unable to update product.');
      } else {
        onClose();
      }
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="overlay"
      style={{ zIndex: 145 }}
      onClick={() => !isSaving && onClose()}
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-product-title"
    >
      <div
        className="modal"
        style={{ maxWidth: 680, maxHeight: '90vh', overflowY: 'auto' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '0.75rem',
            marginBottom: '1rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <div
              className="empty-state__icon"
              style={{ width: 38, height: 38, background: 'var(--green-100)', color: 'var(--forest-900)' }}
            >
              <PackagePlus size={18} />
            </div>
            <div>
              <h2
                id="edit-product-title"
                style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '1.3rem', color: 'var(--forest-900)' }}
              >
                Edit Product &amp; Update Stock
              </h2>
              <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--ink-600)' }}>
                Current stock: <strong>{currentStock} {product.unit}</strong>
              </p>
            </div>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onClose}
            disabled={isSaving}
            aria-label="Close modal"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '0.9rem' }}>
          {errorMsg && (
            <div className="alert-banner alert-banner--error" role="alert">
              <AlertTriangle size={16} />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Stock Adjustment Box */}
          <div
            style={{
              padding: '0.85rem 1rem',
              borderRadius: 'var(--radius-md)',
              background: 'var(--cream-50)',
              border: '1px solid var(--border-green)',
              display: 'grid',
              gap: '0.65rem',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
              <strong style={{ fontSize: '0.9rem', color: 'var(--forest-900)' }}>Inventory Quantity Adjustment</strong>
              <div style={{ display: 'flex', gap: '0.4rem' }}>
                <button
                  type="button"
                  className={`btn btn-sm ${stockMode === 'add' ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => setStockMode('add')}
                >
                  + Add Extra Qty
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${stockMode === 'set' ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => setStockMode('set')}
                >
                  Set Exact Qty
                </button>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '0.85rem', alignItems: 'center' }}>
              {stockMode === 'add' ? (
                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label" htmlFor="ep-add-qty">
                    Extra Quantity to Add ({form.unit})
                  </label>
                  <input
                    id="ep-add-qty"
                    type="number"
                    min="0"
                    step="any"
                    className="form-input input-rounded"
                    value={addQty}
                    onChange={(e) => setAddQty(e.target.value)}
                  />
                </div>
              ) : (
                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label" htmlFor="ep-exact-qty">
                    New Total Available Quantity ({form.unit})
                  </label>
                  <input
                    id="ep-exact-qty"
                    type="number"
                    min="0"
                    step="any"
                    className="form-input input-rounded"
                    value={form.availableQty}
                    onChange={(e) => setForm({ ...form, availableQty: e.target.value })}
                  />
                </div>
              )}

              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '0.75rem', color: 'var(--ink-600)' }}>Updated Stock</div>
                <div className="tabular-nums" style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--green-600)' }}>
                  {previewStock} {form.unit}
                </div>
              </div>
            </div>
          </div>

          {/* Name & Category */}
          <div className="auth-row-2">
            <div className="form-group">
              <label className="form-label" htmlFor="ep-name">Product Name</label>
              <input
                id="ep-name"
                required
                className="form-input input-rounded"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="ep-cat">Category</label>
              <select
                id="ep-cat"
                className="form-select input-rounded"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              >
                {CATEGORIES.map((c) => (
                  <option key={c.id} value={c.name}>{c.name}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Pricing & Unit */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))', gap: '0.75rem' }}>
            <div className="form-group">
              <label className="form-label" htmlFor="ep-price">Retail Price (₹)</label>
              <input
                id="ep-price"
                required
                type="number"
                min="0"
                step="any"
                className="form-input input-rounded"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="ep-wholesale">Wholesale Rate (₹)</label>
              <input
                id="ep-wholesale"
                type="number"
                min="0"
                step="any"
                placeholder="Optional"
                className="form-input input-rounded"
                value={form.wholesaleRate}
                onChange={(e) => setForm({ ...form, wholesaleRate: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="ep-unit">Unit</label>
              <select
                id="ep-unit"
                className="form-select input-rounded"
                value={form.unit}
                onChange={(e) => setForm({ ...form, unit: e.target.value })}
              >
                {UNIT_OPTIONS.map((u) => (
                  <option key={u} value={u}>{u}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="ep-min-qty">Min Customer Qty</label>
              <input
                id="ep-min-qty"
                required
                type="number"
                min="1"
                className="form-input input-rounded"
                value={form.minOrderQty}
                onChange={(e) => setForm({ ...form, minOrderQty: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="ep-min-bulk-qty">Min Wholesale Qty</label>
              <input
                id="ep-min-bulk-qty"
                type="number"
                min="1"
                placeholder="Auto (e.g. 10+)"
                className="form-input input-rounded"
                value={form.minBulkQty}
                onChange={(e) => setForm({ ...form, minBulkQty: e.target.value })}
              />
            </div>
          </div>

          {/* Quality, Harvest, Location & Status */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0.75rem' }}>
            <div className="form-group">
              <label className="form-label" htmlFor="ep-grade">Quality Grade</label>
              <select
                id="ep-grade"
                className="form-select input-rounded"
                value={form.qualityGrade}
                onChange={(e) => setForm({ ...form, qualityGrade: e.target.value })}
              >
                {GRADE_OPTIONS.map((g) => (
                  <option key={g} value={g}>{g}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="ep-harvest-date">Harvest Date</label>
              <input
                id="ep-harvest-date"
                type="date"
                className="form-input input-rounded"
                value={form.harvestDate}
                onChange={(e) => setForm({ ...form, harvestDate: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="ep-status">Listing Status</label>
              <select
                id="ep-status"
                className="form-select input-rounded"
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
              >
                <option value="active">Active (Visible)</option>
                <option value="paused">Paused (Hidden)</option>
              </select>
            </div>
          </div>

          <div className="auth-row-2">
            <div className="form-group">
              <label className="form-label" htmlFor="ep-location">Farm Location</label>
              <input
                id="ep-location"
                required
                className="form-input input-rounded"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
              />
            </div>
            <div className="form-group" style={{ display: 'flex', alignItems: 'flex-end', paddingBottom: '0.4rem' }}>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontWeight: 600, fontSize: '0.88rem', color: 'var(--forest-900)' }}>
                <input
                  type="checkbox"
                  checked={form.isOrganic}
                  onChange={(e) => setForm({ ...form, isOrganic: e.target.checked })}
                />
                Certified Organic Produce
              </label>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="ep-desc">Description</label>
            <textarea
              id="ep-desc"
              rows={2}
              className="form-textarea input-rounded"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="ep-quality">Digital Quality Passport Notes</label>
            <input
              id="ep-quality"
              className="form-input input-rounded"
              placeholder="e.g., Pesticide-free, moisture content < 11%, graded & sorted"
              value={form.qualityInfo}
              onChange={(e) => setForm({ ...form, qualityInfo: e.target.value })}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem', marginTop: '0.35rem' }}>
            <button type="button" className="btn btn-secondary" onClick={onClose} disabled={isSaving}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={isSaving}>
              <Save size={16} />
              {isSaving ? 'Saving Changes...' : 'Save Product Updates'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
