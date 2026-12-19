import React, { useState, useMemo } from 'react';
import {
  Search,
  SlidersHorizontal,
  LayoutGrid,
  List,
  Plus,
  PackageCheck,
  Leaf,
  RotateCcw,
} from 'lucide-react';
import { CATEGORIES } from '../data/marketplaceData';
import ProductCard from './ProductCard';

const BASE_GRADES = ['Grade A+', 'Grade A', 'Export Grade', 'Certified Organic'];

export default function MarketplacePage({
  products,
  wishlist = [],
  onToggleWishlist,
  selectedCategory,
  onSelectCategory,
  searchQuery,
  onSearchChange,
  onViewProduct,
  onAddToCart,
  onOpenModal,
  canListProduct = false,
  isWholesaler = false,
  onEditProduct = null,
  onRemoveProduct = null,
}) {
  const [locationFilter, setLocationFilter] = useState('All');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [gradeFilter, setGradeFilter] = useState('All');
  const [organicOnly, setOrganicOnly] = useState(false);
  const [sortBy, setSortBy] = useState('newest');
  const [viewMode, setViewMode] = useState('grid');

  const locations = useMemo(() => {
    const set = new Set(products.map((p) => p.location).filter(Boolean));
    return ['All', ...Array.from(set)];
  }, [products]);

  const grades = useMemo(() => {
    const set = new Set(BASE_GRADES);
    products.forEach((p) => {
      if (p.qualityGrade) set.add(p.qualityGrade);
    });
    return ['All', ...Array.from(set)];
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const minP = minPrice !== '' ? Number(minPrice) : null;
    const maxP = maxPrice !== '' ? Number(maxPrice) : null;

    const list = products.filter((p) => {
      if (
        selectedCategory !== 'All' &&
        p.category.toLowerCase() !== selectedCategory.toLowerCase()
      ) {
        return false;
      }

      if (locationFilter !== 'All' && p.location !== locationFilter) {
        return false;
      }

      if (gradeFilter !== 'All' && p.qualityGrade !== gradeFilter) {
        return false;
      }

      if (
        organicOnly &&
        !p.isOrganic &&
        p.category.toLowerCase() !== 'organic produce' &&
        !p.qualityGrade?.toLowerCase().includes('organic')
      ) {
        return false;
      }

      const priceNum = Number(p.price);
      if (minP !== null && priceNum < minP) return false;
      if (maxP !== null && priceNum > maxP) return false;

      if (q) {
        const matches =
          p.name.toLowerCase().includes(q) ||
          p.farmerName.toLowerCase().includes(q) ||
          p.location.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          (p.qualityInfo || '').toLowerCase().includes(q);
        if (!matches) return false;
      }

      return true;
    });

    const sorted = [...list];
    if (sortBy === 'price-asc') {
      sorted.sort((a, b) => Number(a.price) - Number(b.price));
    } else if (sortBy === 'price-desc') {
      sorted.sort((a, b) => Number(b.price) - Number(a.price));
    } else if (sortBy === 'popularity') {
      sorted.sort((a, b) => (b.cartAdds || 0) - (a.cartAdds || 0));
    } else {
      sorted.sort(
        (a, b) =>
          new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
      );
    }
    return sorted;
  }, [
    products,
    selectedCategory,
    locationFilter,
    gradeFilter,
    organicOnly,
    minPrice,
    maxPrice,
    searchQuery,
    sortBy,
  ]);

  const resetFilters = () => {
    onSelectCategory('All');
    onSearchChange('');
    setLocationFilter('All');
    setMinPrice('');
    setMaxPrice('');
    setGradeFilter('All');
    setOrganicOnly(false);
    setSortBy('newest');
  };

  return (
    <main>
      <section className="page-banner">
        <div
          className="container"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '1rem',
            flexWrap: 'wrap',
          }}
        >
          <div>
            <h1 className="page-banner__title">HarvestHub Marketplace</h1>
            <p className="page-banner__sub">
              Filter by category, farm location, price range, quality grade, and organic status—with verified farmer origins and Digital Quality Passports.
            </p>
          </div>
          {canListProduct && (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => onOpenModal({ type: 'add-product' })}
            >
              <Plus size={16} />
              List a Product
            </button>
          )}
        </div>
      </section>

      <section className="section section--cream">
        <div className="container">
          <div className="market-layout">
            {/* Sidebar Filters */}
            <aside className="market-sidebar" aria-label="Marketplace Filters">
              <div className="market-sidebar__head">
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
                  <SlidersHorizontal size={16} color="var(--green-600)" />
                  <h2 className="market-sidebar__title">Filters</h2>
                </span>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  style={{ padding: '0.25rem 0.5rem', fontSize: '0.78rem' }}
                  onClick={resetFilters}
                >
                  <RotateCcw size={13} />
                  Reset
                </button>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="filter-category">Category</label>
                <select
                  id="filter-category"
                  className="form-select"
                  value={selectedCategory}
                  onChange={(e) => onSelectCategory(e.target.value)}
                >
                  <option value="All">All Categories</option>
                  {CATEGORIES.map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="filter-location">Location</label>
                <select
                  id="filter-location"
                  className="form-select"
                  value={locationFilter}
                  onChange={(e) => setLocationFilter(e.target.value)}
                >
                  {locations.map((loc) => (
                    <option key={loc} value={loc}>
                      {loc === 'All' ? 'All Locations' : loc}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Price Range (₹ / unit)</label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                  <input
                    type="number"
                    min="0"
                    className="form-input"
                    placeholder="Min ₹"
                    value={minPrice}
                    onChange={(e) => setMinPrice(e.target.value)}
                    aria-label="Minimum price"
                  />
                  <input
                    type="number"
                    min="0"
                    className="form-input"
                    placeholder="Max ₹"
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(e.target.value)}
                    aria-label="Maximum price"
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="filter-grade">Quality Grade</label>
                <select
                  id="filter-grade"
                  className="form-select"
                  value={gradeFilter}
                  onChange={(e) => setGradeFilter(e.target.value)}
                >
                  {grades.map((g) => (
                    <option key={g} value={g}>
                      {g === 'All' ? 'All Quality Grades' : g}
                    </option>
                  ))}
                </select>
              </div>

              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.65rem',
                  padding: '0.7rem 0.85rem',
                  borderRadius: 'var(--radius-md)',
                  border: `1px solid ${organicOnly ? 'var(--green-600)' : 'var(--border-soft)'}`,
                  background: organicOnly ? 'var(--green-50)' : 'var(--cream-50)',
                  cursor: 'pointer',
                  fontSize: '0.86rem',
                  fontWeight: 600,
                  color: 'var(--forest-900)',
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
                  <Leaf size={15} color="var(--green-600)" />
                  Organic Produce Only
                </span>
                <input
                  type="checkbox"
                  checked={organicOnly}
                  onChange={(e) => setOrganicOnly(e.target.checked)}
                  style={{ accentColor: 'var(--green-600)', width: 16, height: 16 }}
                />
              </label>
            </aside>

            {/* Main Products Column */}
            <div>
              <div className="market-toolbar">
                <div style={{ position: 'relative', flex: '1 1 240px', maxWidth: 380 }}>
                  <Search
                    size={15}
                    style={{
                      position: 'absolute',
                      left: '0.85rem',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      color: 'var(--ink-400)',
                    }}
                  />
                  <input
                    type="search"
                    className="form-input"
                    style={{ paddingLeft: '2.3rem' }}
                    placeholder="Search products, farmers, locations..."
                    value={searchQuery}
                    onChange={(e) => onSearchChange(e.target.value)}
                    aria-label="Search marketplace products"
                  />
                </div>

                <div className="market-toolbar__controls">
                  <span className="tabular-nums" style={{ fontSize: '0.84rem', color: 'var(--ink-600)', fontWeight: 600 }}>
                    {filteredProducts.length} {filteredProducts.length === 1 ? 'product' : 'products'}
                  </span>

                  <select
                    className="form-select"
                    style={{ width: 'auto', minWidth: 175 }}
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    aria-label="Sort products"
                  >
                    <option value="newest">Sort: Newest</option>
                    <option value="price-asc">Sort: Price (Low to High)</option>
                    <option value="price-desc">Sort: Price (High to Low)</option>
                    <option value="popularity">Sort: Popularity</option>
                  </select>

                  <div className="view-toggle" role="group" aria-label="View layout">
                    <button
                      type="button"
                      className={`view-toggle__btn ${viewMode === 'grid' ? 'view-toggle__btn--active' : ''}`}
                      onClick={() => setViewMode('grid')}
                      aria-label="Grid view"
                      aria-pressed={viewMode === 'grid'}
                    >
                      <LayoutGrid size={16} />
                    </button>
                    <button
                      type="button"
                      className={`view-toggle__btn ${viewMode === 'list' ? 'view-toggle__btn--active' : ''}`}
                      onClick={() => setViewMode('list')}
                      aria-label="List view"
                      aria-pressed={viewMode === 'list'}
                    >
                      <List size={16} />
                    </button>
                  </div>
                </div>
              </div>

              {filteredProducts.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-state__icon">
                    <PackageCheck size={24} />
                  </div>
                  <h3 className="empty-state__title">
                    {products.length === 0
                      ? 'No products listed in the marketplace yet'
                      : 'No products matched your selected filters'}
                  </h3>
                  <p className="empty-state__desc">
                    {products.length === 0
                      ? canListProduct
                        ? 'List a farm product with photographs, quality grade, harvest date, and available stock to populate the marketplace.'
                        : 'Fresh farm produce listings from verified farmers will appear here soon.'
                      : 'Try adjusting your price range, category, grade, or search keywords.'}
                  </p>
                  <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
                    {canListProduct && (
                      <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() => onOpenModal({ type: 'add-product' })}
                      >
                        <Plus size={16} />
                        List a Product
                      </button>
                    )}
                    {products.length > 0 && (
                      <button type="button" className="btn btn-secondary" onClick={resetFilters}>
                        Reset Filters
                      </button>
                    )}
                  </div>
                </div>
              ) : viewMode === 'grid' ? (
                <div
                  className="products-grid"
                  style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))' }}
                >
                  {filteredProducts.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      viewMode="grid"
                      isWholesaler={isWholesaler}
                      isWishlisted={wishlist.some((w) => w.id === product.id)}
                      onToggleWishlist={onToggleWishlist}
                      onViewDetails={onViewProduct}
                      onAddToCart={onAddToCart}
                      onEditProduct={onEditProduct}
                      onRemoveProduct={onRemoveProduct}
                    />
                  ))}
                </div>
              ) : (
                <div className="products-list">
                  {filteredProducts.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      viewMode="list"
                      isWholesaler={isWholesaler}
                      isWishlisted={wishlist.some((w) => w.id === product.id)}
                      onToggleWishlist={onToggleWishlist}
                      onViewDetails={onViewProduct}
                      onAddToCart={onAddToCart}
                      onEditProduct={onEditProduct}
                      onRemoveProduct={onRemoveProduct}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
