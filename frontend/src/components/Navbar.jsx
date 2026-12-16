import React, { useState, useEffect, useRef } from 'react';
import {
  Leaf,
  Search,
  ShoppingCart,
  Menu,
  X,
  LogOut,
  User,
  LayoutDashboard,
  ChevronDown,
} from 'lucide-react';

const NAV_ITEMS = [
  { id: 'home', label: 'Home' },
  { id: 'marketplace', label: 'Marketplace' },
  { id: 'wholesale', label: 'Wholesale' },
  { id: 'group-buying', label: 'Group Buying' },
  { id: 'pre-harvest', label: 'Pre-Harvest Booking' },
  { id: 'services', label: 'Agricultural Services' },
  { id: 'market-prices', label: 'Market Prices' },
];

const ROLE_DASHBOARD_TARGET = {
  Farmer: { id: 'farmer-dashboard', label: 'Farmer Dashboard' },
  'Consumer/Buyer': { id: 'buyer-dashboard', label: 'Buyer Dashboard' },
  'Retailer/Wholesaler': { id: 'wholesaler-dashboard', label: 'Wholesaler Dashboard' },
  'Agricultural Service Provider': { id: 'service-provider-dashboard', label: 'Provider Dashboard' },
};

export default function Navbar({
  activePage,
  onNavigate,
  searchQuery,
  onSearchChange,
  onSearchSubmit,
  cartCount,
  onOpenCart,
  onOpenAuth,
  currentUser,
  onLogout,
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dashMenuOpen, setDashMenuOpen] = useState(false);
  const dashMenuRef = useRef(null);

  useEffect(() => {
    if (!dashMenuOpen) return undefined;
    const handleClickOutside = (e) => {
      if (dashMenuRef.current && !dashMenuRef.current.contains(e.target)) {
        setDashMenuOpen(false);
      }
    };
    const handleKey = (e) => {
      if (e.key === 'Escape') setDashMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, [dashMenuOpen]);

  const handleNavClick = (pageId) => {
    onNavigate(pageId);
    setMobileOpen(false);
    setDashMenuOpen(false);
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    onSearchSubmit();
    setMobileOpen(false);
  };

  return (
    <>
      <div className="top-strip">
        <div className="container top-strip__inner">
          <div className="top-strip__tagline">
            <Leaf size={14} />
            <span>From Farm to Market, Everything in One Place.</span>
          </div>
          <div className="top-strip__meta">
            <span>
              {currentUser
                ? `Signed in as ${currentUser.name} (${currentUser.role})`
                : 'Connecting Farmers, Buyers, Wholesalers & Agri-Service Providers'}
            </span>
          </div>
        </div>
      </div>

      <header className="navbar">
        <div className="container navbar__inner">
          <button
            type="button"
            className="brand"
            onClick={() => handleNavClick('home')}
            style={{ background: 'none', border: 'none', padding: 0, textAlign: 'left' }}
            aria-label="HarvestHub Home"
          >
            <div className="brand__mark">
              <Leaf size={22} strokeWidth={2.3} />
            </div>
            <div className="brand__text">
              <span className="brand__name">HarvestHub</span>
              <span className="brand__sub">Agri Marketplace</span>
            </div>
          </button>

          <form className="nav-search-form" onSubmit={handleFormSubmit} role="search">
            <Search size={15} className="nav-search-icon" />
            <input
              type="search"
              className="nav-search-input"
              placeholder="Search products, crops, or farmers..."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              aria-label="Search HarvestHub"
            />
          </form>

          <div className="nav-actions">
            {/* Search shortcut button shown only when inline search bar is hidden on smaller viewports */}
            <button
              type="button"
              className="cart-btn nav-search-mobile-btn"
              onClick={() => handleNavClick('marketplace')}
              aria-label="Search Marketplace"
              title="Search Marketplace"
            >
              <Search size={18} />
            </button>

            {/* Dashboards: show only signed-in user's role dashboard when logged in */}
            {currentUser && ROLE_DASHBOARD_TARGET[currentUser.role] ? (
              <div className="nav-auth-desktop">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => handleNavClick(ROLE_DASHBOARD_TARGET[currentUser.role].id)}
                >
                  <LayoutDashboard size={14} />
                  {ROLE_DASHBOARD_TARGET[currentUser.role].label}
                </button>
              </div>
            ) : (
              <div className="nav-auth-desktop" style={{ position: 'relative' }} ref={dashMenuRef}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setDashMenuOpen((prev) => !prev)}
                  aria-expanded={dashMenuOpen}
                  aria-haspopup="menu"
                >
                  <LayoutDashboard size={14} />
                  Dashboards
                  <ChevronDown size={14} />
                </button>

                {dashMenuOpen && (
                  <div
                    style={{
                      position: 'absolute',
                      right: 0,
                      top: 'calc(100% + 8px)',
                      width: 245,
                      background: 'var(--white)',
                      border: '1px solid var(--border-soft)',
                      borderRadius: 'var(--radius-md)',
                      boxShadow: 'var(--shadow-lg)',
                      padding: '0.4rem',
                      display: 'grid',
                      gap: '0.2rem',
                      zIndex: 90,
                    }}
                  >
                    <button
                      type="button"
                      className="nav-link"
                      style={{ textAlign: 'left', width: '100%' }}
                      onClick={() => handleNavClick('farmer-dashboard')}
                    >
                      Farmer Dashboard
                    </button>
                    <button
                      type="button"
                      className="nav-link"
                      style={{ textAlign: 'left', width: '100%' }}
                      onClick={() => handleNavClick('buyer-dashboard')}
                    >
                      Consumer / Buyer Dashboard
                    </button>
                    <button
                      type="button"
                      className="nav-link"
                      style={{ textAlign: 'left', width: '100%' }}
                      onClick={() => handleNavClick('wholesaler-dashboard')}
                    >
                      Retailer &amp; Wholesaler Dashboard
                    </button>
                    <button
                      type="button"
                      className="nav-link"
                      style={{ textAlign: 'left', width: '100%' }}
                      onClick={() => handleNavClick('service-provider-dashboard')}
                    >
                      Service Provider Dashboard
                    </button>
                    <button
                      type="button"
                      className="nav-link"
                      style={{ textAlign: 'left', width: '100%', borderTop: '1px solid var(--border-soft)', marginTop: '0.2rem', paddingTop: '0.55rem' }}
                      onClick={() => handleNavClick('admin-dashboard')}
                    >
                      Admin Dashboard
                    </button>
                  </div>
                )}
              </div>
            )}

            {currentUser ? (
              <div className="nav-auth-bar">
                <span className="badge badge-green" style={{ padding: '0.42rem 0.72rem' }}>
                  <User size={13} />
                  {currentUser.name}
                </span>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={onLogout}
                  title="Log out"
                >
                  <LogOut size={14} />
                </button>
              </div>
            ) : (
              <div className="nav-auth-bar">
                <button
                  type="button"
                  className={`btn btn-sm ${activePage === 'login' ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => handleNavClick('login')}
                >
                  Login
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${activePage === 'register' ? 'btn-primary' : 'btn-forest'}`}
                  onClick={() => {
                    onOpenAuth('register');
                    setMobileOpen(false);
                  }}
                >
                  Register
                </button>
              </div>
            )}

            {currentUser?.role !== 'Farmer' && (
              <button
                type="button"
                className="cart-btn"
                onClick={onOpenCart}
                aria-label={`Open cart with ${cartCount} items`}
              >
                <ShoppingCart size={19} />
                {cartCount > 0 && <span className="cart-btn__badge">{cartCount}</span>}
              </button>
            )}

            <button
              type="button"
              className="mobile-toggle"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        <nav className="navbar__subnav" aria-label="Primary navigation">
          <div className="container">
            <ul className="nav-links">
              {NAV_ITEMS.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    className={`nav-link ${activePage === item.id ? 'nav-link--active' : ''}`}
                    onClick={() => handleNavClick(item.id)}
                    aria-current={activePage === item.id ? 'page' : undefined}
                  >
                    {item.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </nav>

        {mobileOpen && (
          <div className="mobile-menu">
            <div className="container">
              <form
                onSubmit={handleFormSubmit}
                style={{ position: 'relative', marginBottom: '0.85rem' }}
                role="search"
              >
                <Search
                  size={16}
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
                  style={{ paddingLeft: '2.4rem' }}
                  placeholder="Search products or farmers..."
                  value={searchQuery}
                  onChange={(e) => onSearchChange(e.target.value)}
                />
              </form>

              <div className="mobile-menu__links">
                {NAV_ITEMS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`nav-link ${activePage === item.id ? 'nav-link--active' : ''}`}
                    style={{ textAlign: 'left', border: '1px solid var(--border-soft)' }}
                    onClick={() => handleNavClick(item.id)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <div className="mobile-menu__auth" style={{ flexWrap: 'wrap' }}>
                {currentUser && ROLE_DASHBOARD_TARGET[currentUser.role] ? (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    style={{ flex: '1 1 100%' }}
                    onClick={() => handleNavClick(ROLE_DASHBOARD_TARGET[currentUser.role].id)}
                  >
                    <LayoutDashboard size={14} />
                    {ROLE_DASHBOARD_TARGET[currentUser.role].label}
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      style={{ flex: '1 1 30%' }}
                      onClick={() => handleNavClick('farmer-dashboard')}
                    >
                      Farmer Hub
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      style={{ flex: '1 1 30%' }}
                      onClick={() => handleNavClick('buyer-dashboard')}
                    >
                      Buyer Hub
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      style={{ flex: '1 1 46%' }}
                      onClick={() => handleNavClick('wholesaler-dashboard')}
                    >
                      Wholesale Hub
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      style={{ flex: '1 1 46%' }}
                      onClick={() => handleNavClick('service-provider-dashboard')}
                    >
                      Services Hub
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      style={{ flex: '1 1 100%' }}
                      onClick={() => handleNavClick('admin-dashboard')}
                    >
                      Admin Dashboard
                    </button>
                  </>
                )}
                {currentUser ? (
                  <button
                    type="button"
                    className="btn btn-forest"
                    style={{ flex: '1 1 100%' }}
                    onClick={() => {
                      onLogout();
                      setMobileOpen(false);
                    }}
                  >
                    Logout ({currentUser.name})
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      style={{ flex: 1 }}
                      onClick={() => handleNavClick('login')}
                    >
                      Login
                    </button>
                    <button
                      type="button"
                      className="btn btn-forest"
                      style={{ flex: 1 }}
                      onClick={() => {
                        onOpenAuth('register');
                        setMobileOpen(false);
                      }}
                    >
                      Register
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </header>
    </>
  );
}
