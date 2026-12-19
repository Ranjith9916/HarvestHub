import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  BadgeCheck,
  MapPin,
  Calendar,
  ShoppingCart,
  Zap,
  Plus,
  Minus,
  ShieldCheck,
  Award,
  PackageCheck,
  Star,
  Trash2,
  Pencil,
} from 'lucide-react';
import ProductCard from './ProductCard';
import { getBuyerUnitPrice, getBuyerMinQty } from '../data/marketplaceData';

export default function ProductDetailsPage({
  product,
  allProducts,
  reviews = [],
  onAddReview,
  onBack,
  onAddToCart,
  onBuyNow,
  onViewProduct,
  isWholesaler = false,
  onEditProduct = null,
  onRemoveProduct = null,
}) {
  const images = product?.images?.length ? product.images : [product?.image].filter(Boolean);
  const minQty = getBuyerMinQty(product, isWholesaler);
  const maxQty = Math.max(minQty, Number(product?.availableQty || minQty));

  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [qty, setQty] = useState(minQty);
  const [reviewerName, setReviewerName] = useState('');
  const [rating, setRating] = useState('5');
  const [comment, setComment] = useState('');

  useEffect(() => {
    setSelectedImageIdx(0);
    setQty(getBuyerMinQty(product, isWholesaler));
  }, [product?.id, isWholesaler]);

  if (!product) {
    return (
      <main className="section section--cream">
        <div className="container">
          <div className="empty-state">
            <h2 className="empty-state__title">Product not found</h2>
            <button type="button" className="btn btn-primary" onClick={onBack}>
              Back to Marketplace
            </button>
          </div>
        </div>
      </main>
    );
  }

  const relatedProducts = allProducts
    .filter((p) => p.id !== product.id && p.category === product.category)
    .slice(0, 4);

  const fallbackRelated =
    relatedProducts.length > 0
      ? relatedProducts
      : allProducts.filter((p) => p.id !== product.id).slice(0, 4);

  const verificationLabel = product.farmerVerification || 'Verified Producer';

  return (
    <main>
      <section className="section section--cream" style={{ paddingTop: '2rem' }}>
        <div className="container">
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            style={{ paddingLeft: 0, marginBottom: '1.25rem' }}
            onClick={onBack}
          >
            <ArrowLeft size={16} />
            Back to Marketplace
          </button>

          <div className="pdp-shell">
            {/* Multiple Product Images Gallery */}
            <div className="pdp-gallery">
              <div className="pdp-gallery__main">
                <img
                  src={images[selectedImageIdx] || images[0]}
                  alt={`${product.name} view ${selectedImageIdx + 1}`}
                />
              </div>

              {images.length > 1 && (
                <div className="pdp-gallery__thumbs" role="list" aria-label="Product images">
                  {images.map((imgUrl, idx) => (
                    <button
                      key={`${imgUrl}-${idx}`}
                      type="button"
                      className={`pdp-thumb ${selectedImageIdx === idx ? 'pdp-thumb--active' : ''}`}
                      onClick={() => setSelectedImageIdx(idx)}
                      aria-label={`View image ${idx + 1}`}
                    >
                      <img src={imgUrl} alt={`${product.name} thumbnail ${idx + 1}`} />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Product Details Summary Panel */}
            <div className="pdp-panel">
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                <span className="badge badge-green">{product.category}</span>
                <span className="badge badge-gold">{product.qualityGrade}</span>
                {product.isOrganic && <span className="badge badge-forest">Organic Produce</span>}
              </div>

              <h1
                style={{
                  margin: 0,
                  fontFamily: 'var(--font-display)',
                  fontSize: 'clamp(1.65rem, 2.8vw, 2.2rem)',
                  color: 'var(--forest-900)',
                  lineHeight: 1.15,
                }}
              >
                {product.name}
              </h1>

              <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.75rem', flexWrap: 'wrap' }}>
                <span className="tabular-nums" style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--forest-900)' }}>
                  ₹{getBuyerUnitPrice(product, isWholesaler).toLocaleString('en-IN')}
                </span>
                <span style={{ fontSize: '1rem', color: 'var(--ink-600)', fontWeight: 600 }}>
                  / {product.unit}
                </span>
                {isWholesaler && (
                  <span className="badge badge-green">Wholesale Price</span>
                )}
                <span className="badge badge-green tabular-nums" style={{ marginLeft: 'auto' }}>
                  {Number(product.availableQty).toLocaleString('en-IN')} {product.unit} available
                </span>
              </div>

              <p style={{ margin: 0, fontSize: '0.96rem', color: 'var(--ink-600)', lineHeight: 1.65 }}>
                {product.description || 'Direct farm harvest listing published on HarvestHub.'}
              </p>

              <div className="pdp-specs-grid">
                <div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--ink-400)', fontWeight: 700, textTransform: 'uppercase' }}>
                    Farmer Information
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', marginTop: 4, fontWeight: 700, color: 'var(--forest-900)', flexWrap: 'wrap' }}>
                    <span>{product.farmerName}</span>
                    <span className="badge badge-green" style={{ fontSize: '0.68rem' }}>
                      <BadgeCheck size={12} /> {verificationLabel}
                    </span>
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--ink-400)', fontWeight: 700, textTransform: 'uppercase' }}>
                    Farm Location
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', marginTop: 4, fontWeight: 600, color: 'var(--ink-700)' }}>
                    <MapPin size={15} color="var(--green-600)" />
                    <span>{product.location}</span>
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--ink-400)', fontWeight: 700, textTransform: 'uppercase' }}>
                    Harvest Date
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', marginTop: 4, fontWeight: 600, color: 'var(--ink-700)' }}>
                    <Calendar size={15} color="var(--green-600)" />
                    <span>{product.harvestDate || 'Not specified'}</span>
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--ink-400)', fontWeight: 700, textTransform: 'uppercase' }}>
                    {isWholesaler ? 'Minimum Wholesale Quantity' : 'Minimum Order Quantity'}
                  </div>
                  <div className="tabular-nums" style={{ marginTop: 4, fontWeight: 700, color: 'var(--forest-900)' }}>
                    {minQty} {product.unit}
                  </div>
                </div>
              </div>

              {/* Quantity Selector + Actions (hidden for Farmer accounts) */}
              {(onAddToCart || onBuyNow) && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', flexWrap: 'wrap', paddingTop: '0.4rem' }}>
                  <div>
                    <div style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--ink-600)', marginBottom: '0.3rem' }}>
                      Quantity ({product.unit})
                    </div>
                    <div
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        border: '1px solid var(--border-soft)',
                        borderRadius: 'var(--radius-md)',
                        background: 'var(--cream-50)',
                        padding: '0.2rem',
                      }}
                    >
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => setQty((prev) => Math.max(minQty, prev - 1))}
                        aria-label="Decrease quantity"
                      >
                        <Minus size={15} />
                      </button>
                      <input
                        type="number"
                        min={minQty}
                        max={maxQty}
                        value={qty}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          if (!Number.isNaN(val)) {
                            setQty(Math.max(minQty, Math.min(maxQty, val)));
                          }
                        }}
                        className="tabular-nums"
                        style={{
                          width: 56,
                          textAlign: 'center',
                          border: 'none',
                          background: 'transparent',
                          fontWeight: 700,
                          fontSize: '0.95rem',
                          color: 'var(--forest-900)',
                        }}
                        aria-label="Order quantity"
                      />
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => setQty((prev) => Math.min(maxQty, prev + 1))}
                        aria-label="Increase quantity"
                      >
                        <Plus size={15} />
                      </button>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '0.65rem', flex: 1, minWidth: 240, alignSelf: 'flex-end' }}>
                    {onAddToCart && (
                      <button
                        type="button"
                        className="btn btn-secondary btn-lg"
                        style={{ flex: 1 }}
                        onClick={() => onAddToCart(product, qty)}
                      >
                        <ShoppingCart size={17} />
                        Add to Cart
                      </button>
                    )}
                    {onBuyNow && (
                      <button
                        type="button"
                        className="btn btn-primary btn-lg"
                        style={{ flex: 1 }}
                        onClick={() => onBuyNow(product, qty)}
                      >
                        <Zap size={17} />
                        Buy Now
                      </button>
                    )}
                  </div>
                </div>
              )}

              {(onEditProduct || onRemoveProduct) && (
                <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap', paddingTop: '0.4rem' }}>
                  {onEditProduct && (
                    <button
                      type="button"
                      className="btn btn-primary btn-lg"
                      onClick={() => onEditProduct(product)}
                    >
                      <Pencil size={17} />
                      Edit / Update Stock
                    </button>
                  )}
                  {onRemoveProduct && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-lg"
                      style={{
                        color: 'var(--danger-600)',
                        borderColor: '#fecaca',
                        background: '#fef2f2',
                      }}
                      onClick={() => onRemoveProduct(product)}
                    >
                      <Trash2 size={17} />
                      Remove Product Listing
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Digital Quality Passport */}
          <section className="passport-card" aria-label="Digital Quality Passport">
            <div className="passport-card__head">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <div
                  style={{
                    width: 42,
                    height: 42,
                    borderRadius: 12,
                    background: 'rgba(255,255,255,0.14)',
                    display: 'grid',
                    placeItems: 'center',
                    color: '#a9e5be',
                  }}
                >
                  <ShieldCheck size={22} />
                </div>
                <div>
                  <div style={{ fontSize: '0.74rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: '#a9e5be', fontWeight: 700 }}>
                    Traceability &amp; Lot Record
                  </div>
                  <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '1.4rem', color: '#fff' }}>
                    Digital Quality Passport
                  </h2>
                </div>
              </div>
              <span className="badge badge-gold">
                <Award size={13} />
                {product.qualityGrade}
              </span>
            </div>

            <div className="passport-card__body">
              <div className="passport-grid">
                <div className="passport-field">
                  <div className="passport-field__label">Farmer Information</div>
                  <div className="passport-field__value">{product.farmerName}</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--green-600)', fontWeight: 600, marginTop: 2 }}>
                    {verificationLabel} • {product.location}
                  </div>
                </div>

                <div className="passport-field">
                  <div className="passport-field__label">Harvest Date</div>
                  <div className="passport-field__value">
                    {product.harvestDate || 'Not specified'}
                  </div>
                </div>

                <div className="passport-field">
                  <div className="passport-field__label">Product Grade</div>
                  <div className="passport-field__value">{product.qualityGrade}</div>
                </div>

                <div className="passport-field">
                  <div className="passport-field__label">Available Quantity</div>
                  <div className="passport-field__value tabular-nums">
                    {Number(product.availableQty).toLocaleString('en-IN')} {product.unit}
                  </div>
                </div>
              </div>

              <div className="passport-field">
                <div className="passport-field__label">Quality Information</div>
                <p style={{ margin: '0.35rem 0 0', fontSize: '0.93rem', color: 'var(--ink-700)', lineHeight: 1.6 }}>
                  {product.qualityInfo ||
                    `Graded as ${product.qualityGrade} under ${product.category}. Minimum order quantity: ${minQty} ${product.unit}.`}
                </p>
              </div>

              <div>
                <div className="passport-field__label" style={{ marginBottom: '0.6rem' }}>
                  Product Photographs ({images.length})
                </div>
                <div className="passport-photos">
                  {images.map((imgUrl, idx) => (
                    <img
                      key={`passport-${imgUrl}-${idx}`}
                      src={imgUrl}
                      alt={`${product.name} quality record ${idx + 1}`}
                    />
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* Related Products */}
          <section style={{ marginTop: '3rem' }}>
            <div className="section-header" style={{ marginBottom: '1.5rem' }}>
              <div>
                <span className="section-eyebrow">More From Farms</span>
                <h2 className="section-title" style={{ fontSize: '1.65rem' }}>
                  Related Products
                </h2>
              </div>
            </div>

            {fallbackRelated.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state__icon">
                  <PackageCheck size={22} />
                </div>
                <p className="empty-state__desc">
                  No other farm listings are published yet. Additional listings in {product.category} will appear here automatically.
                </p>
              </div>
            ) : (
              <div className="products-grid">
                {fallbackRelated.map((rel) => (
                  <ProductCard
                    key={rel.id}
                    product={rel}
                    isWholesaler={isWholesaler}
                    onViewDetails={onViewProduct}
                    onAddToCart={onAddToCart}
                    onEditProduct={onEditProduct}
                    onRemoveProduct={onRemoveProduct}
                  />
                ))}
              </div>
            )}
          </section>

          {/* Customer Reviews */}
          <section className="fd-panel" style={{ marginTop: '2.5rem' }}>
            <div className="fd-panel__head">
              <h2 className="fd-panel__title">Customer Reviews</h2>
              <span className="badge badge-cream">
                {reviews.filter((r) => r.productId === product.id).length} reviews
              </span>
            </div>

            <div className="fd-grid-2">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!reviewerName.trim() || !comment.trim() || !onAddReview) return;
                  onAddReview({
                    productId: product.id,
                    productName: product.name,
                    reviewerName: reviewerName.trim(),
                    rating: Number(rating),
                    comment: comment.trim(),
                  });
                  setReviewerName('');
                  setComment('');
                }}
                style={{ display: 'grid', gap: '0.75rem' }}
              >
                <div className="auth-row-2">
                  <div className="form-group">
                    <label className="form-label">Your Name</label>
                    <input
                      required
                      className="form-input"
                      value={reviewerName}
                      onChange={(e) => setReviewerName(e.target.value)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Rating</label>
                    <select className="form-select" value={rating} onChange={(e) => setRating(e.target.value)}>
                      <option value="5">5 - Excellent</option>
                      <option value="4">4 - Good</option>
                      <option value="3">3 - Average</option>
                      <option value="2">2 - Fair</option>
                      <option value="1">1 - Poor</option>
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Review Comment</label>
                  <textarea
                    required
                    rows={2}
                    className="form-textarea"
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                  />
                </div>
                <button type="submit" className="btn btn-primary btn-sm" style={{ justifySelf: 'start' }}>
                  Submit Review
                </button>
              </form>

              <div style={{ display: 'grid', gap: '0.65rem', alignContent: 'start' }}>
                {reviews.filter((r) => r.productId === product.id).length === 0 ? (
                  <p style={{ margin: 0, color: 'var(--ink-600)', fontSize: '0.9rem' }}>
                    No reviews yet for this product.
                  </p>
                ) : (
                  reviews
                    .filter((r) => r.productId === product.id)
                    .map((r) => (
                      <div
                        key={r.id}
                        style={{
                          padding: '0.8rem',
                          borderRadius: 'var(--radius-md)',
                          background: 'var(--cream-50)',
                          border: '1px solid var(--border-soft)',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}>
                          <span>{r.reviewerName}</span>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, color: 'var(--gold-600)' }}>
                            <Star size={13} fill="currentColor" /> {r.rating}/5
                          </span>
                        </div>
                        <p style={{ margin: '0.3rem 0 0', fontSize: '0.86rem', color: 'var(--ink-600)' }}>
                          {r.comment}
                        </p>
                      </div>
                    ))
                )}
              </div>
            </div>
          </section>
        </div>
      </section>
    </main>
  );
}
