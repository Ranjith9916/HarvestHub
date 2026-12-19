import React from 'react';
import {
  ArrowRight,
  ShieldCheck,
  Sprout,
  MapPin,
  BadgeCheck,
  PackageCheck,
  FileSpreadsheet,
  Handshake,
  Users,
  CalendarClock,
  Tractor,
  Wrench,
  FlaskConical,
  Droplets,
  Plane,
  Truck,
  Settings,
  HeartHandshake,
  Scale,
  Award,
  Layers,
  Headphones,
  Plus,
} from 'lucide-react';
import {
  CATEGORIES,
  SERVICE_CATEGORIES,
  WHY_HARVESTHUB,
  isNearbyLocation,
} from '../data/marketplaceData';
import ProductCard from './ProductCard';

const SERVICE_ICONS = {
  'srv-tractor': Tractor,
  'srv-equipment': Wrench,
  'srv-soil': FlaskConical,
  'srv-irrigation': Droplets,
  'srv-spraying': Plane,
  'srv-transport': Truck,
  'srv-maintenance': Settings,
};

const WHY_ICONS = {
  direct: HeartHandshake,
  pricing: Scale,
  quality: Award,
  bulk: Layers,
  services: Headphones,
};

export default function HomePage({
  products,
  farmers,
  wholesaleRequests,
  groupBuys,
  upcomingHarvests,
  serviceProviders,
  wishlist = [],
  onToggleWishlist,
  onNavigate,
  onSelectCategory,
  onViewProduct,
  onAddToCart,
  onOpenModal,
  onOpenGroupDetails,
  onOpenHarvestBooking,
  onJoinAsFarmer,
  canListProduct = false,
  isWholesaler = false,
  isFarmerUser = false,
  isCustomerUser = false,
  customerLocation = '',
  onEditProduct = null,
  onRemoveProduct = null,
}) {
  const nearbyServiceProviders = isCustomerUser
    ? serviceProviders.filter((sp) => isNearbyLocation(sp.location, customerLocation))
    : serviceProviders;
  return (
    <main>
      {/* 2. Hero Section */}
      <section className="hero">
        <div className="container hero__grid">
          <div>
            <div className="hero__eyebrow">
              <Sprout size={15} color="var(--green-600)" />
              <span>From Farm to Market, Everything in One Place.</span>
            </div>

            <h1 className="hero__title">
              Fresh From Farms.{' '}
              <span className="hero__title-accent">Directly to You.</span>
            </h1>

            <p className="hero__desc">
              HarvestHub connects farmers directly with consumers, retailers, wholesalers, and
              agricultural service providers—enabling direct produce sales, bulk quotations, group
              buying, pre-harvest booking, and essential farm services in one transparent platform.
            </p>

            <div className="hero__actions">
              <button
                type="button"
                className="btn btn-primary btn-lg"
                onClick={() => onNavigate('marketplace')}
              >
                Explore Marketplace
                <ArrowRight size={18} />
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-lg"
                onClick={onJoinAsFarmer}
              >
                <Sprout size={18} color="var(--green-600)" />
                Join as Farmer
              </button>
            </div>
          </div>

          <div className="hero__visual">
            <div className="hero__image-frame">
              <img
                src="/images/hero-farm.jpg"
                alt="Sunlit agricultural farm with freshly harvested produce crates"
                className="hero__image"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 3. Product Categories */}
      <section className="section section--white">
        <div className="container">
          <div className="section-header">
            <div>
              <span className="section-eyebrow">Browse By Category</span>
              <h2 className="section-title">Product Categories</h2>
              <p className="section-subtitle">
                Explore agricultural produce across seven core categories sourced directly from farms.
              </p>
            </div>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => onNavigate('marketplace')}
            >
              Open Marketplace
              <ArrowRight size={16} />
            </button>
          </div>

          <div className="categories-grid">
            {CATEGORIES.map((cat) => {
              const liveCount = products.filter(
                (p) => p.category.toLowerCase() === cat.name.toLowerCase()
              ).length;
              return (
                <button
                  key={cat.id}
                  type="button"
                  className="category-card"
                  onClick={() => onSelectCategory(cat.name)}
                >
                  <div className="category-card__img-wrap">
                    <img src={cat.image} alt={cat.name} className="category-card__img" loading="lazy" />
                  </div>
                  <h3 className="category-card__name">{cat.name}</h3>
                  <span className="category-card__count tabular-nums">
                    {liveCount} {liveCount === 1 ? 'listing' : 'listings'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. Featured Products */}
      <section className="section section--cream">
        <div className="container">
          <div className="section-header">
            <div>
              <span className="section-eyebrow">Direct Farm Listings</span>
              <h2 className="section-title">Featured Products</h2>
              <p className="section-subtitle">
                Fresh produce listings published by farmers with transparent pricing, quality grades, and available stock.
              </p>
            </div>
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
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => onNavigate('marketplace')}
              >
                View Marketplace
              </button>
            </div>
          </div>

          {products.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state__icon">
                <PackageCheck size={24} />
              </div>
              <h3 className="empty-state__title">No products listed yet</h3>
              <p className="empty-state__desc">
                {canListProduct
                  ? 'Publish your first farm produce listing with farmer details, location, unit price, quality grade, and available quantity.'
                  : 'Fresh produce listings from verified farmers will appear here once published.'}
              </p>
              {canListProduct && (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => onOpenModal({ type: 'add-product' })}
                >
                  <Plus size={16} />
                  Add First Product
                </button>
              )}
            </div>
          ) : (
            <div className="products-grid">
              {products.slice(0, 8).map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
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
      </section>

      {/* 5. Verified Farmers Section */}
      <section className="section section--white">
        <div className="container">
          <div className="section-header">
            <div>
              <span className="section-eyebrow">Producer Directory</span>
              <h2 className="section-title">Verified Farmers</h2>
              <p className="section-subtitle">
                Farmers and agricultural collectives registered on HarvestHub with location, verification status, and main crops.
              </p>
            </div>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => onOpenModal({ type: 'add-farmer' })}
            >
              <Plus size={16} />
              Add Farmer Profile
            </button>
          </div>

          {farmers.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state__icon">
                <BadgeCheck size={24} />
              </div>
              <h3 className="empty-state__title">No farmer profiles added yet</h3>
              <p className="empty-state__desc">
                Register a farmer or collective to showcase verification status, farm location, and main crops.
              </p>
              <button
                type="button"
                className="btn btn-forest"
                onClick={() => onOpenModal({ type: 'add-farmer' })}
              >
                <Plus size={16} />
                Register Farmer Profile
              </button>
            </div>
          ) : (
            <div className="farmers-grid">
              {farmers.map((farmer) => (
                <article key={farmer.id} className="card farmer-card">
                  <div className="farmer-card__head">
                    <img
                      src={farmer.image}
                      alt={farmer.name}
                      className="farmer-card__avatar"
                      loading="lazy"
                    />
                    <div>
                      <span className="badge badge-green" style={{ marginBottom: '0.35rem' }}>
                        <BadgeCheck size={13} />
                        {farmer.verificationStatus}
                      </span>
                      <h3 className="farmer-card__name">{farmer.name}</h3>
                      {farmer.farmName && <div className="farmer-card__farm">{farmer.farmName}</div>}
                      <div className="farmer-card__loc">
                        <MapPin size={13} color="var(--green-600)" />
                        <span>{farmer.location}</span>
                      </div>
                    </div>
                  </div>

                  {farmer.bio && <p className="farmer-card__bio">{farmer.bio}</p>}

                  <div>
                    <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-400)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.45rem' }}>
                      Main Crops
                    </div>
                    <div className="farmer-card__crops">
                      {farmer.mainCrops.map((crop) => (
                        <span key={crop} className="badge badge-cream">
                          {crop}
                        </span>
                      ))}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 6. Wholesale Marketplace Section (hidden for Farmer & Buyer accounts) */}
      {!isFarmerUser && !isCustomerUser && (
      <section className="section section--forest">
        <div className="container wholesale-layout">
          <div>
            <span className="section-eyebrow">B2B &amp; Commercial Trade</span>
            <h2 className="section-title">Wholesale Marketplace</h2>
            <p className="section-subtitle">
              Built for retailers, wholesalers, and commercial buyers looking for bulk farm supply, custom quotations, and direct price negotiation.
            </p>

            <div className="wholesale-pillars">
              <div className="wholesale-pillar">
                <div className="wholesale-pillar__icon">
                  <PackageCheck size={20} />
                </div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '1rem' }}>Bulk Purchasing</div>
                  <div style={{ fontSize: '0.86rem', color: 'rgba(255,255,255,0.75)', marginTop: '0.2rem' }}>
                    Source large harvest quantities directly from farms and producer collectives.
                  </div>
                </div>
              </div>

              <div className="wholesale-pillar">
                <div className="wholesale-pillar__icon">
                  <FileSpreadsheet size={20} />
                </div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '1rem' }}>Request Quotations</div>
                  <div style={{ fontSize: '0.86rem', color: 'rgba(255,255,255,0.75)', marginTop: '0.2rem' }}>
                    Submit quantity, grade, and delivery specifications to receive farm-gate quotations.
                  </div>
                </div>
              </div>

              <div className="wholesale-pillar">
                <div className="wholesale-pillar__icon">
                  <Handshake size={20} />
                </div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '1rem' }}>Negotiate Prices</div>
                  <div style={{ fontSize: '0.86rem', color: 'rgba(255,255,255,0.75)', marginTop: '0.2rem' }}>
                    Send target offer prices directly on wholesale lots and agree on contract rates.
                  </div>
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '0.85rem', marginTop: '1.65rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-primary btn-lg"
                onClick={() => onOpenModal({ type: 'wholesale', defaultMode: 'rfq' })}
              >
                Request Quotation
              </button>
              <button
                type="button"
                className="btn btn-outline-light btn-lg"
                onClick={() => onOpenModal({ type: 'wholesale', defaultMode: 'negotiate' })}
              >
                Negotiate Price
              </button>
            </div>
          </div>

          <div className="wholesale-panel">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
              <span className="badge badge-green">Wholesale Desk</span>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => onNavigate('wholesale')}
              >
                Open Wholesale Page →
              </button>
            </div>
            <h3 style={{ margin: '0.35rem 0 0', fontFamily: 'var(--font-display)', fontSize: '1.35rem', color: 'var(--forest-900)' }}>
              Wholesale Quotations &amp; Offers
            </h3>

            {wholesaleRequests.length === 0 ? (
              <div style={{ padding: '2rem 1rem', textAlign: 'center', color: 'var(--ink-600)' }}>
                <p style={{ margin: '0 0 0.9rem', fontSize: '0.92rem' }}>
                  No quotation requests or price negotiations submitted yet.
                </p>
                <button
                  type="button"
                  className="btn btn-forest btn-sm"
                  onClick={() => onOpenModal({ type: 'wholesale', defaultMode: 'rfq' })}
                >
                  Submit First RFQ
                </button>
              </div>
            ) : (
              <div className="wholesale-lots-mini">
                {wholesaleRequests.slice(0, 4).map((req) => (
                  <div key={req.id} className="wholesale-lot-row">
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '0.94rem', color: 'var(--forest-900)' }}>
                        {req.productName}
                      </div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--ink-600)' }}>
                        {req.buyerName} • {req.quantity} {req.unit}
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <span className="badge badge-gold">{req.mode === 'negotiate' ? 'Price Offer' : 'RFQ'}</span>
                      {req.targetPrice && (
                        <div className="tabular-nums" style={{ fontWeight: 700, fontSize: '0.84rem', marginTop: '0.2rem', color: 'var(--forest-900)' }}>
                          ₹{Number(req.targetPrice).toLocaleString('en-IN')}/{req.unit}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
      )}

      {/* 7. Group Buying Section (hidden for Farmer accounts) */}
      {!isFarmerUser && (
      <section className="section section--cream">
        <div className="container">
          <div className="section-header">
            <div>
              <span className="section-eyebrow">Collective Purchasing</span>
              <h2 className="section-title">Group Buying</h2>
              <p className="section-subtitle">
                Pool demand across buyers to meet bulk order quantities and track live participation progress.
              </p>
            </div>
            <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => onOpenModal({ type: 'add-group' })}
              >
                <Plus size={16} />
                Create Group Pool
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => onNavigate('group-buying')}
              >
                View Group Buying
              </button>
            </div>
          </div>

          {groupBuys.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state__icon">
                <Users size={24} />
              </div>
              <h3 className="empty-state__title">No active group buying pools</h3>
              <p className="empty-state__desc">
                Start a group buying pool with a required target quantity so buyers can join together and track progress.
              </p>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => onOpenModal({ type: 'add-group' })}
              >
                <Plus size={16} />
                Start a Group Pool
              </button>
            </div>
          ) : (
            <div className="group-grid">
              {groupBuys.map((gb) => {
                const remainingQty = Math.max(0, gb.requiredQty - gb.joinedQty);
                const pct = Math.min(100, Math.round((gb.joinedQty / Math.max(1, gb.requiredQty)) * 100));
                return (
                  <article key={gb.id} className="card group-card">
                    <div className="group-card__img-wrap">
                      <img src={gb.image} alt={gb.title} className="group-card__img" loading="lazy" />
                      {gb.closingDate && (
                        <span className="group-card__timer">Closes: {gb.closingDate}</span>
                      )}
                    </div>
                    <div className="group-card__body">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span className="badge badge-green">{gb.category}</span>
                        <span style={{ fontSize: '0.78rem', color: 'var(--ink-600)', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                          <Users size={14} /> {gb.membersJoined} joined
                        </span>
                      </div>

                      <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700, color: 'var(--forest-900)', lineHeight: 1.35 }}>
                        {gb.title}
                      </h3>

                      <div style={{ fontSize: '0.8rem', color: 'var(--ink-600)' }}>
                        Farmer: {gb.farmerName}
                      </div>

                      <div className="tabular-nums" style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--forest-900)' }}>
                        ₹{Number(gb.groupPrice).toLocaleString('en-IN')} / {gb.unit}
                      </div>

                      <div>
                        <div className="group-stats" style={{ marginBottom: '0.4rem' }}>
                          <span className="tabular-nums">
                            Joined: <strong>{gb.joinedQty.toLocaleString('en-IN')}</strong> {gb.unit}
                          </span>
                          <span className="tabular-nums">
                            Remaining: <strong>{remainingQty.toLocaleString('en-IN')}</strong> / {gb.requiredQty.toLocaleString('en-IN')} {gb.unit}
                          </span>
                        </div>
                        <div className="progress-track" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
                          <div className="progress-fill" style={{ width: `${pct}%` }} />
                        </div>
                        <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--green-600)', marginTop: '0.35rem' }}>
                          {pct}% filled
                        </div>
                      </div>

                      <button
                        type="button"
                        className="btn btn-primary"
                        style={{ marginTop: 'auto', width: '100%' }}
                        onClick={() => onOpenGroupDetails ? onOpenGroupDetails(gb.id) : onOpenModal({ type: 'group', item: gb })}
                      >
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
      )}

      {/* 8. Upcoming Harvest Section (hidden for Farmer & Buyer accounts) */}
      {!isFarmerUser && !isCustomerUser && (
      <section className="section section--white">
        <div className="container">
          <div className="section-header">
            <div>
              <span className="section-eyebrow">Forward Supply</span>
              <h2 className="section-title">Upcoming Harvests</h2>
              <p className="section-subtitle">
                Schedule upcoming crop harvests and allow buyers to pre-book expected quantities in advance.
              </p>
            </div>
            <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => onOpenModal({ type: 'add-harvest' })}
              >
                <Plus size={16} />
                Add Upcoming Harvest
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => onNavigate('pre-harvest')}
              >
                Pre-Harvest Page
              </button>
            </div>
          </div>

          {upcomingHarvests.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state__icon">
                <CalendarClock size={24} />
              </div>
              <h3 className="empty-state__title">No upcoming harvests scheduled yet</h3>
              <p className="empty-state__desc">
                Add an upcoming crop harvest with expected harvest date and available quantity for advance pre-booking.
              </p>
              <button
                type="button"
                className="btn btn-forest"
                onClick={() => onOpenModal({ type: 'add-harvest' })}
              >
                <Plus size={16} />
                Schedule Harvest
              </button>
            </div>
          ) : (
            <div className="harvest-grid">
              {upcomingHarvests.map((harvest) => (
                <article key={harvest.id} className="card harvest-card">
                  <div className="harvest-card__img-wrap">
                    <img src={harvest.image} alt={harvest.crop} className="harvest-card__img" loading="lazy" />
                    <span className="harvest-card__date">
                      <CalendarClock size={12} style={{ verticalAlign: '-2px', marginRight: 4 }} />
                      {harvest.expectedDate}
                    </span>
                  </div>
                  <div className="harvest-card__body">
                    <h3 style={{ margin: 0, fontSize: '1.02rem', fontWeight: 700, color: 'var(--forest-900)' }}>
                      {harvest.crop}
                    </h3>
                    <div style={{ fontSize: '0.8rem', color: 'var(--ink-600)' }}>
                      {harvest.farmerName} • {harvest.location}
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.35rem', paddingTop: '0.65rem', borderTop: '1px solid var(--border-soft)' }}>
                      <div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--ink-400)' }}>Available Quantity</div>
                        <div className="tabular-nums" style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--forest-900)' }}>
                          {Number(harvest.availableQty).toLocaleString('en-IN')} {harvest.unit}
                        </div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: '0.72rem', color: 'var(--ink-400)' }}>Pre-Book Rate</div>
                        <div className="tabular-nums" style={{ fontWeight: 800, fontSize: '0.95rem', color: 'var(--green-600)' }}>
                          ₹{Number(harvest.preBookPrice).toLocaleString('en-IN')}/{harvest.unit}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-forest btn-sm"
                      style={{ marginTop: 'auto', width: '100%' }}
                      disabled={harvest.availability === 'Closed'}
                      onClick={() => onOpenHarvestBooking ? onOpenHarvestBooking(harvest.id) : onOpenModal({ type: 'prebook', item: harvest })}
                    >
                      {harvest.availability === 'Closed' ? 'Pre-booking Closed' : 'Reserve Now'}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
      )}

      {/* 9. Agricultural Services (hidden for Wholesaler & Buyer accounts) */}
      {!isWholesaler && !isCustomerUser && (
      <section className="section section--warm">
        <div className="container">
          <div className="section-header">
            <div>
              <span className="section-eyebrow">
                {isCustomerUser
                  ? `Nearby Services (${customerLocation || 'Your Area'})`
                  : 'Farm Operations & Logistics'}
              </span>
              <h2 className="section-title">
                {isCustomerUser ? 'Nearby Agricultural Services' : 'Agricultural Services'}
              </h2>
              <p className="section-subtitle">
                {isCustomerUser
                  ? `Showing agricultural services available near ${customerLocation || 'your location'}.`
                  : 'Request or register tractor rentals, equipment rentals, soil testing, irrigation repair, crop spraying, and transport services.'}
              </p>
            </div>
            <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
              {!isCustomerUser && (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => onOpenModal({ type: 'add-service-provider' })}
                >
                  <Plus size={16} />
                  Offer a Service
                </button>
              )}
              <button
                type="button"
                className="btn btn-forest"
                onClick={() => onNavigate('services')}
              >
                {isCustomerUser ? 'View Nearby Services' : 'All Services'}
                <ArrowRight size={16} />
              </button>
            </div>
          </div>

          {isCustomerUser && nearbyServiceProviders.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state__icon">
                <MapPin size={24} />
              </div>
              <h3 className="empty-state__title">
                No agricultural services near &quot;{customerLocation || 'your location'}&quot; yet
              </h3>
              <p className="empty-state__desc">
                Only services in your nearby location are displayed. Open Nearby Services to check another nearby city or district.
              </p>
              <button type="button" className="btn btn-primary" onClick={() => onNavigate('services')}>
                Check Nearby Location
              </button>
            </div>
          ) : (
            <div className="services-grid">
              {SERVICE_CATEGORIES.filter((srv) => {
                if (!isCustomerUser) return true;
                return nearbyServiceProviders.some(
                  (sp) => sp.serviceCategory.toLowerCase() === srv.name.toLowerCase()
                );
              }).map((srv) => {
                const Icon = SERVICE_ICONS[srv.id] || Tractor;
                const providersCount = nearbyServiceProviders.filter(
                  (sp) => sp.serviceCategory.toLowerCase() === srv.name.toLowerCase()
                ).length;
                return (
                  <article key={srv.id} className="card service-card">
                    <div className="service-card__top">
                      <div className="service-card__icon">
                        <Icon size={23} />
                      </div>
                      <span className="badge badge-cream tabular-nums">
                        {providersCount} {isCustomerUser ? 'nearby' : providersCount === 1 ? 'provider' : 'providers'}
                      </span>
                    </div>
                    <div>
                      <h3 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 700, color: 'var(--forest-900)' }}>
                        {srv.name}
                      </h3>
                      <p style={{ margin: '0.4rem 0 0', fontSize: '0.86rem', color: 'var(--ink-600)', lineHeight: 1.55 }}>
                        {srv.summary}
                      </p>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 'auto', paddingTop: '0.75rem', borderTop: '1px solid var(--border-soft)' }}>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => onOpenModal({ type: 'service', item: srv })}
                      >
                        Request Service
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => onNavigate('services')}
                      >
                        View Details
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>
      )}

      {/* 10. Why HarvestHub */}
      <section className="section section--white">
        <div className="container">
          <div className="section-header">
            <div>
              <span className="section-eyebrow">Platform Pillars</span>
              <h2 className="section-title">Why HarvestHub</h2>
              <p className="section-subtitle">
                Everything needed for transparent agricultural commerce in one unified marketplace.
              </p>
            </div>
          </div>

          <div className="why-grid">
            {WHY_HARVESTHUB.map((pillar) => {
              const Icon = WHY_ICONS[pillar.id] || ShieldCheck;
              return (
                <article key={pillar.id} className="why-card">
                  <div className="why-card__icon">
                    <Icon size={21} />
                  </div>
                  <h3 className="why-card__title">{pillar.title}</h3>
                  <p className="why-card__desc">{pillar.description}</p>
                </article>
              );
            })}
          </div>
        </div>
      </section>
    </main>
  );
}
