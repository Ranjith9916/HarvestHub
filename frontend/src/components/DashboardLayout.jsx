import React, { useState, useEffect } from 'react';
import { Leaf, Menu, X, ArrowLeft, Home } from 'lucide-react';

export default function DashboardLayout({
  workspaceTitle,
  sidebarLabel,
  sidebarItems,
  activeTab,
  onSelectTab,
  headerSubtitle,
  headerActions,
  backLabel = 'Back to Storefront',
  onBack,
  onHome,
  children,
}) {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  useEffect(() => {
    if (!mobileSidebarOpen) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape') setMobileSidebarOpen(false);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [mobileSidebarOpen]);

  const handleTabClick = (tabId) => {
    onSelectTab(tabId);
    setMobileSidebarOpen(false);
  };

  const activeItemLabel =
    sidebarItems.find((i) => i.id === activeTab)?.label || workspaceTitle;

  return (
    <div className="fd-shell">
      {mobileSidebarOpen && (
        <div
          className="overlay"
          style={{ zIndex: 105 }}
          onClick={() => setMobileSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fd-sidebar ${mobileSidebarOpen ? 'fd-sidebar--open' : ''}`}
        aria-label={sidebarLabel}
      >
        <div className="fd-sidebar__brand">
          <div className="brand__mark" style={{ width: 36, height: 36 }}>
            <Leaf size={19} />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1.12rem', color: '#fff' }}>
              HarvestHub
            </div>
            <div style={{ fontSize: '0.7rem', color: '#9ce0b5', fontWeight: 600 }}>
              {workspaceTitle}
            </div>
          </div>
          {mobileSidebarOpen && (
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(false)}
              style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer', padding: '0.25rem' }}
              aria-label="Close sidebar"
            >
              <X size={18} />
            </button>
          )}
        </div>

        <nav className="fd-nav" aria-label={sidebarLabel}>
          {(onHome || onBack) && (
            <button
              type="button"
              className="fd-nav__item"
              onClick={() => {
                setMobileSidebarOpen(false);
                (onHome || onBack)();
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.6rem' }}>
                <Home size={17} />
                <span>Home</span>
              </span>
            </button>
          )}
          {sidebarItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              activeTab === item.id ||
              (item.activeMatches && item.activeMatches.includes(activeTab));
            return (
              <button
                key={item.id}
                type="button"
                className={`fd-nav__item ${isActive ? 'fd-nav__item--active' : ''}`}
                onClick={() => handleTabClick(item.id)}
                aria-current={isActive ? 'page' : undefined}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.6rem' }}>
                  <Icon size={17} />
                  <span>{item.label}</span>
                </span>
                {item.badge > 0 && <span className="fd-nav__badge">{item.badge}</span>}
              </button>
            );
          })}
        </nav>

        <div style={{ marginTop: 'auto', paddingTop: '1rem', borderTop: '1px solid rgba(255,255,255,0.1)' }}>
          <button type="button" className="fd-nav__item" onClick={onBack}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.6rem' }}>
              <ArrowLeft size={17} />
              <span>{backLabel}</span>
            </span>
          </button>
        </div>
      </aside>

      <div className="fd-main">
        <header className="fd-topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <button
              type="button"
              className="mobile-toggle fd-mobile-menu-btn"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Open navigation sidebar"
              aria-expanded={mobileSidebarOpen}
            >
              <Menu size={20} />
            </button>
            <div>
              <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '1.35rem', color: 'var(--forest-900)' }}>
                {activeItemLabel}
              </h1>
              {headerSubtitle && (
                <div style={{ fontSize: '0.78rem', color: 'var(--ink-600)' }}>
                  {headerSubtitle}
                </div>
              )}
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
            {headerActions}
          </div>
        </header>

        <main className="fd-content">{children}</main>
      </div>
    </div>
  );
}
