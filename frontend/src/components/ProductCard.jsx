import React from 'react';
import { MapPin, BadgeCheck, ShoppingCart, Eye, Heart, Trash2, Pencil } from 'lucide-react';
import { getBuyerUnitPrice, getBuyerMinQty } from '../data/marketplaceData';

export default function ProductCard({
  product,
  viewMode = 'grid',
  isWishlisted = false,
  isWholesaler = false,
  onToggleWishlist,
  onViewDetails,
  onAddToCart,
  onEditProduct = null,
  onRemoveProduct = null,
}) {
  const mainImage = product.images?.[0] || product.image;
  const verificationLabel = product.farmerVerification || 'Verified Producer';
  const displayPrice = getBuyerUnitPrice(product, isWholesaler);
  const minQty = getBuyerMinQty(product, isWholesaler);

  return (
    <article className={`card product-card ${viewMode === 'list' ? 'product-card--list' : ''}`}>
      <div className="product-card__media">
        <img
          src={mainImage}
          alt={product.name}
          className="product-card__img"
          loading="lazy"
        />
        <span className="badge badge-gold product-card__grade">
          {product.qualityGrade}
        </span>
        <span className="product-card__cat">
          {product.isOrganic ? 'Organic • ' : ''}
          {product.category}
        </span>
        {onToggleWishlist && (
          <button
            type="button"
            className={`wishlist-btn ${isWishlisted ? 'wishlist-btn--active' : ''}`}
            onClick={() => onToggleWishlist(product)}
            aria-label={isWishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
          >
            <Heart size={16} fill={isWishlisted ? 'currentColor' : 'none'} />
          </button>
        )}
      </div>

      <div className="product-card__body">
        <div>
          <h3 className="product-card__title">{product.name}</h3>

          <div className="product-card__meta">
            <div className="product-card__meta-row" style={{ flexWrap: 'wrap' }}>
              <span style={{ fontWeight: 600, color: 'var(--ink-700)' }}>
                {product.farmerName}
              </span>
              <span className="badge badge-green" style={{ padding: '0.18rem 0.5rem', fontSize: '0.68rem' }}>
                <BadgeCheck size={12} />
                {verificationLabel}
              </span>
            </div>
            <div className="product-card__meta-row">
              <MapPin size={14} color="var(--ink-400)" />
              <span>{product.location}</span>
            </div>
          </div>

          {viewMode === 'list' && product.description && (
            <p style={{ margin: '0.6rem 0 0', fontSize: '0.86rem', color: 'var(--ink-600)', lineHeight: 1.5 }}>
              {product.description}
            </p>
          )}
        </div>

        <div>
          <div className="product-card__stats">
            <div>
              <span className="product-card__price tabular-nums">
                ₹{displayPrice.toLocaleString('en-IN')}
              </span>
              <span className="product-card__unit"> / {product.unit}</span>
              {isWholesaler && (
                <div style={{ marginTop: 2, display: 'flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap' }}>
                  <span className="badge badge-green" style={{ fontSize: '0.66rem', padding: '0.12rem 0.45rem' }}>
                    Wholesale Rate
                  </span>
                  <span className="tabular-nums" style={{ fontSize: '0.72rem', color: 'var(--ink-600)', fontWeight: 600 }}>
                    Min: {minQty} {product.unit}
                  </span>
                </div>
              )}
            </div>
            <span className="product-card__qty tabular-nums">
              {Number(product.availableQty).toLocaleString('en-IN')} {product.unit} available
            </span>
          </div>

          <div className="product-card__actions">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              style={!onAddToCart && !onRemoveProduct && !onEditProduct ? { gridColumn: '1 / -1', flex: 1 } : undefined}
              onClick={() => onViewDetails(product)}
            >
              <Eye size={14} />
              View Details
            </button>
            {onAddToCart && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => onAddToCart(product, minQty)}
              >
                <ShoppingCart size={14} />
                Add to Cart
              </button>
            )}
            {onEditProduct && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => onEditProduct(product)}
                aria-label={`Edit ${product.name}`}
              >
                <Pencil size={14} />
                Edit
              </button>
            )}
            {onRemoveProduct && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                style={{
                  color: 'var(--danger-600)',
                  borderColor: '#fecaca',
                  background: '#fef2f2',
                  ...(onEditProduct && !onAddToCart ? { gridColumn: '1 / -1' } : {}),
                }}
                onClick={() => onRemoveProduct(product)}
                aria-label={`Remove ${product.name}`}
              >
                <Trash2 size={14} />
                Remove
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
