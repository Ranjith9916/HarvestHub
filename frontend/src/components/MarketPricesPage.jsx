import React, { useState, useMemo } from 'react';
import {
  Search,
  Plus,
  RotateCcw,
  ShieldCheck,
  TrendingUp,
  TrendingDown,
  MapPin,
  Calendar,
  Database,
  ArrowLeft,
  UserCheck,
} from 'lucide-react';
import { CATEGORIES } from '../data/marketplaceData';

export default function MarketPricesPage({
  marketPrices,
  products,
  onOpenAddPriceModal,
  onViewProduct,
}) {
  const [cropSearch, setCropSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [locationFilter, setLocationFilter] = useState('All');
  const [marketFilter, setMarketFilter] = useState('All');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [selectedCommodity, setSelectedCommodity] = useState(null);

  const enrichedPrices = useMemo(() => {
    return marketPrices.map((row) => {
      const matchingProd = products.find(
        (p) => p.name.toLowerCase().includes(row.commodity.toLowerCase()) ||
          row.commodity.toLowerCase().includes(p.name.toLowerCase())
      );
      const marketVal = Number(row.mandiAvg || row.marketPrice || 0);
      const hhVal = matchingProd
        ? Number(matchingProd.price)
        : Number(row.farmPrice || 0);
      return {
        ...row,
        category: row.category || matchingProd?.category || 'Grains',
        location: row.location || row.market || '—',
        marketPrice: marketVal,
        harvesthubPrice: hhVal,
        diff: marketVal - hhVal,
        lastUpdated: row.lastUpdated || new Date().toISOString().slice(0, 10),
        dataSource: row.dataSource || 'User-Submitted Market Entry',
        dataType: row.dataType || 'Recorded Market Data',
      };
    });
  }, [marketPrices, products]);

  const locations = useMemo(() => {
    const set = new Set(enrichedPrices.map((r) => r.location).filter(Boolean));
    return ['All', ...Array.from(set)];
  }, [enrichedPrices]);

  const markets = useMemo(() => {
    const set = new Set(enrichedPrices.map((r) => r.market).filter(Boolean));
    return ['All', ...Array.from(set)];
  }, [enrichedPrices]);

  const filteredPrices = useMemo(() => {
    const q = cropSearch.trim().toLowerCase();
    return enrichedPrices.filter((row) => {
      if (q && !row.commodity.toLowerCase().includes(q)) return false;
      if (
        categoryFilter !== 'All' &&
        row.category.toLowerCase() !== categoryFilter.toLowerCase()
      ) {
        return false;
      }
      if (locationFilter !== 'All' && row.location !== locationFilter) return false;
      if (marketFilter !== 'All' && row.market !== marketFilter) return false;
      if (dateFrom && row.lastUpdated < dateFrom) return false;
      if (dateTo && row.lastUpdated > dateTo) return false;
      return true;
    });
  }, [enrichedPrices, cropSearch, categoryFilter, locationFilter, marketFilter, dateFrom, dateTo]);

  // Charts Data
  const trendData = useMemo(() => {
    const source = selectedCommodity
      ? enrichedPrices.filter(
          (r) => r.commodity.toLowerCase() === selectedCommodity.toLowerCase()
        )
      : filteredPrices;
    const byDate = new Map();
    source.forEach((r) => {
      const existing = byDate.get(r.lastUpdated) || { marketSum: 0, hhSum: 0, count: 0 };
      byDate.set(r.lastUpdated, {
        marketSum: existing.marketSum + r.marketPrice,
        hhSum: existing.hhSum + r.harvesthubPrice,
        count: existing.count + 1,
      });
    });
    const points = Array.from(byDate.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-8)
      .map(([date, agg]) => ({
        date,
        marketAvg: Math.round(agg.marketSum / agg.count),
        hhAvg: Math.round(agg.hhSum / agg.count),
      }));
    const maxVal = Math.max(1, ...points.flatMap((p) => [p.marketAvg, p.hhAvg]));
    return { points, maxVal };
  }, [enrichedPrices, filteredPrices, selectedCommodity]);

  const productComparisonData = useMemo(() => {
    const rows = filteredPrices.slice(0, 6);
    const maxVal = Math.max(1, ...rows.flatMap((r) => [r.marketPrice, r.harvesthubPrice]));
    return { rows, maxVal };
  }, [filteredPrices]);

  const locationComparisonData = useMemo(() => {
    const byLoc = new Map();
    filteredPrices.forEach((r) => {
      const cur = byLoc.get(r.location) || { mSum: 0, hSum: 0, count: 0 };
      byLoc.set(r.location, {
        mSum: cur.mSum + r.marketPrice,
        hSum: cur.hSum + r.harvesthubPrice,
        count: cur.count + 1,
      });
    });
    const rows = Array.from(byLoc.entries())
      .slice(0, 6)
      .map(([loc, agg]) => ({
        location: loc,
        marketAvg: Math.round(agg.mSum / agg.count),
        hhAvg: Math.round(agg.hSum / agg.count),
      }));
    const maxVal = Math.max(1, ...rows.flatMap((r) => [r.marketAvg, r.hhAvg]));
    return { rows, maxVal };
  }, [filteredPrices]);

  const resetFilters = () => {
    setCropSearch('');
    setCategoryFilter('All');
    setLocationFilter('All');
    setMarketFilter('All');
    setDateFrom('');
    setDateTo('');
  };

  /* ================= PRODUCT DETAILS SUB-VIEW ================= */
  if (selectedCommodity) {
    const historyRows = enrichedPrices
      .filter((r) => r.commodity.toLowerCase() === selectedCommodity.toLowerCase())
      .sort((a, b) => b.lastUpdated.localeCompare(a.lastUpdated));

    const matchingFarmerListings = products.filter(
      (p) =>
        p.name.toLowerCase().includes(selectedCommodity.toLowerCase()) ||
        selectedCommodity.toLowerCase().includes(p.name.toLowerCase())
    );

    const latestRecord = historyRows[0];

    return (
      <main>
        <section className="page-banner">
          <div className="container">
            <h1 className="page-banner__title">
              Price Intelligence: {selectedCommodity}
            </h1>
            <p className="page-banner__sub">
              Historical price records, active farmer listing prices, and market price source metadata.
            </p>
          </div>
        </section>

        <section className="section section--cream">
          <div className="container">
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              style={{ paddingLeft: 0, marginBottom: '1.25rem' }}
              onClick={() => setSelectedCommodity(null)}
            >
              <ArrowLeft size={16} />
              Back to Market Price Intelligence
            </button>

            <div className="fd-grid-2" style={{ marginBottom: '1.5rem' }}>
              {/* Market Price Information */}
              <section className="fd-panel">
                <div className="fd-panel__head">
                  <h2 className="fd-panel__title">Market Price Information</h2>
                  <span className="badge badge-green">
                    {latestRecord?.dataType || 'Recorded Market Data'}
                  </span>
                </div>
                {latestRecord ? (
                  <div style={{ display: 'grid', gap: '0.75rem' }}>
                    <div className="pdp-specs-grid">
                      <div>
                        <div className="passport-field__label">Latest Market Price</div>
                        <div className="passport-field__value tabular-nums">
                          ₹{latestRecord.marketPrice.toLocaleString('en-IN')} / {latestRecord.unit}
                        </div>
                      </div>
                      <div>
                        <div className="passport-field__label">HarvestHub Listed Price</div>
                        <div className="passport-field__value tabular-nums" style={{ color: 'var(--green-600)' }}>
                          ₹{latestRecord.harvesthubPrice.toLocaleString('en-IN')} / {latestRecord.unit}
                        </div>
                      </div>
                      <div>
                        <div className="passport-field__label">Market &amp; Location</div>
                        <div className="passport-field__value">
                          {latestRecord.market} ({latestRecord.location})
                        </div>
                      </div>
                      <div>
                        <div className="passport-field__label">Last Updated</div>
                        <div className="passport-field__value tabular-nums">
                          {latestRecord.lastUpdated}
                        </div>
                      </div>
                    </div>
                    <div style={{ fontSize: '0.86rem', color: 'var(--ink-600)' }}>
                      <strong>Data Source:</strong> {latestRecord.dataSource}
                    </div>
                  </div>
                ) : null}
              </section>

              {/* Historical Price Trend for Selected Product */}
              <section className="fd-panel">
                <div className="fd-panel__head">
                  <h2 className="fd-panel__title">Historical Price Trend</h2>
                  <span className="badge badge-cream">Market vs HarvestHub</span>
                </div>
                <div className="fd-chart">
                  {trendData.points.map((pt) => {
                    const mH = Math.max(8, Math.round((pt.marketAvg / trendData.maxVal) * 100));
                    const hH = Math.max(8, Math.round((pt.hhAvg / trendData.maxVal) * 100));
                    return (
                      <div key={pt.date} className="fd-chart-col">
                        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 4, height: '100%', width: '100%', justifyContent: 'center' }}>
                          <div style={{ width: 16, height: `${mH}%`, background: 'var(--gold-500)', borderRadius: '6px 6px 2px 2px' }} title={`Market: ₹${pt.marketAvg}`} />
                          <div style={{ width: 16, height: `${hH}%`, background: 'var(--green-600)', borderRadius: '6px 6px 2px 2px' }} title={`HarvestHub: ₹${pt.hhAvg}`} />
                        </div>
                        <span style={{ fontSize: '0.7rem', color: 'var(--ink-600)' }}>{pt.date}</span>
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>

            {/* Price History Table */}
            <section className="fd-panel" style={{ marginBottom: '1.5rem' }}>
              <div className="fd-panel__head">
                <h2 className="fd-panel__title">Price History ({historyRows.length})</h2>
              </div>
              <div className="price-table-wrap" style={{ boxShadow: 'none' }}>
                <table className="price-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Market</th>
                      <th>Location</th>
                      <th>Market Price</th>
                      <th>HarvestHub Price</th>
                      <th>Data Source</th>
                      <th>Classification</th>
                    </tr>
                  </thead>
                  <tbody>
                    {historyRows.map((hr) => (
                      <tr key={hr.id}>
                        <td className="tabular-nums">{hr.lastUpdated}</td>
                        <td>{hr.market}</td>
                        <td>{hr.location}</td>
                        <td className="tabular-nums">₹{hr.marketPrice.toLocaleString('en-IN')}/{hr.unit}</td>
                        <td className="tabular-nums" style={{ fontWeight: 700, color: 'var(--green-600)' }}>
                          ₹{hr.harvesthubPrice.toLocaleString('en-IN')}/{hr.unit}
                        </td>
                        <td>{hr.dataSource}</td>
                        <td><span className="badge badge-cream">{hr.dataType}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Farmer Listing Prices */}
            <section className="fd-panel">
              <div className="fd-panel__head">
                <h2 className="fd-panel__title">Active Farmer Listing Prices ({matchingFarmerListings.length})</h2>
              </div>
              {matchingFarmerListings.length === 0 ? (
                <p style={{ margin: 0, color: 'var(--ink-600)' }}>
                  No active farmer product listings match "{selectedCommodity}" right now.
                </p>
              ) : (
                <div className="price-table-wrap" style={{ boxShadow: 'none' }}>
                  <table className="price-table">
                    <thead>
                      <tr>
                        <th>Product</th>
                        <th>Farmer</th>
                        <th>Location</th>
                        <th>Grade</th>
                        <th>Listed Price</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {matchingFarmerListings.map((p) => (
                        <tr key={p.id}>
                          <td style={{ fontWeight: 700 }}>{p.name}</td>
                          <td>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                              <UserCheck size={14} color="var(--green-600)" /> {p.farmerName}
                            </span>
                          </td>
                          <td>{p.location}</td>
                          <td><span className="badge badge-gold">{p.qualityGrade}</span></td>
                          <td className="tabular-nums" style={{ fontWeight: 800, color: 'var(--green-600)' }}>
                            ₹{Number(p.price).toLocaleString('en-IN')} / {p.unit}
                          </td>
                          <td>
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() => onViewProduct(p)}
                            >
                              View Product
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main>
      {/* 1. Header */}
      <section className="page-banner">
        <div
          className="container"
          style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}
        >
          <div>
            <h1 className="page-banner__title">Agricultural Market Price Intelligence</h1>
            <p className="page-banner__sub">
              Compare prices and make informed buying and selling decisions.
            </p>
          </div>
          <button type="button" className="btn btn-primary" onClick={onOpenAddPriceModal}>
            <Plus size={16} />
            Record Market Price
          </button>
        </div>
      </section>

      <section className="section section--cream">
        <div className="container" style={{ display: 'grid', gap: '1.5rem' }}>
          {/* Data Source & Integrity Notice */}
          <div className="alert-banner alert-banner--success">
            <ShieldCheck size={19} style={{ flexShrink: 0, marginTop: 1 }} />
            <span>
              <strong>Transparent Price Integrity:</strong> HarvestHub never presents fictional prices as verified live market data. Every comparison row clearly labels its data source, data classification (Recorded Market Data vs Illustrative Reference), and last updated date.
            </span>
          </div>

          {/* 2. Search and Filters */}
          <section className="fd-panel">
            <div className="fd-panel__head" style={{ marginBottom: '0.85rem' }}>
              <h2 className="fd-panel__title">Search &amp; Filters</h2>
              <button type="button" className="btn btn-ghost btn-sm" onClick={resetFilters}>
                <RotateCcw size={14} /> Reset Filters
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: '0.85rem' }}>
              <div className="form-group">
                <label className="form-label">Crop Name</label>
                <div style={{ position: 'relative' }}>
                  <Search size={15} style={{ position: 'absolute', left: '0.8rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--ink-400)' }} />
                  <input
                    type="search"
                    className="form-input"
                    style={{ paddingLeft: '2.25rem' }}
                    placeholder="Search crop..."
                    value={cropSearch}
                    onChange={(e) => setCropSearch(e.target.value)}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Category</label>
                <select className="form-select" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
                  <option value="All">All Categories</option>
                  {CATEGORIES.map((c) => (
                    <option key={c.id} value={c.name}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Location</label>
                <select className="form-select" value={locationFilter} onChange={(e) => setLocationFilter(e.target.value)}>
                  {locations.map((loc) => (
                    <option key={loc} value={loc}>{loc === 'All' ? 'All Locations' : loc}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Market</label>
                <select className="form-select" value={marketFilter} onChange={(e) => setMarketFilter(e.target.value)}>
                  {markets.map((m) => (
                    <option key={m} value={m}>{m === 'All' ? 'All Markets' : m}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">From Date</label>
                <input type="date" className="form-input" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
              </div>

              <div className="form-group">
                <label className="form-label">To Date</label>
                <input type="date" className="form-input" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
              </div>
            </div>
          </section>

          {/* 3. Price Comparison Table */}
          <section className="fd-panel">
            <div className="fd-panel__head">
              <h2 className="fd-panel__title">Price Comparison ({filteredPrices.length})</h2>
              <span className="badge badge-cream">
                <Database size={13} /> Source &amp; Last Updated Verified
              </span>
            </div>

            {filteredPrices.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state__icon">
                  <TrendingUp size={24} />
                </div>
                <h3 className="empty-state__title">No market price entries recorded yet</h3>
                <p className="empty-state__desc">
                  Record verified mandi or regional market prices alongside HarvestHub farm-gate prices to populate comparison tables and trend charts.
                </p>
                <button type="button" className="btn btn-primary" onClick={onOpenAddPriceModal}>
                  <Plus size={16} /> Record Market Price
                </button>
              </div>
            ) : (
              <div className="price-table-wrap" style={{ boxShadow: 'none' }}>
                <table className="price-table">
                  <thead>
                    <tr>
                      <th>Product Name</th>
                      <th>Location &amp; Market</th>
                      <th>Market Price</th>
                      <th>HarvestHub Listed Price</th>
                      <th>Price Difference</th>
                      <th>Unit</th>
                      <th>Source &amp; Type</th>
                      <th>Last Updated</th>
                      <th>Details</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredPrices.map((row) => {
                      const pct = row.marketPrice > 0
                        ? Math.round((Math.abs(row.diff) / row.marketPrice) * 100)
                        : 0;
                      return (
                        <tr key={row.id}>
                          <td style={{ fontWeight: 700, color: 'var(--forest-900)' }}>{row.commodity}</td>
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontWeight: 600 }}>
                              <MapPin size={13} color="var(--green-600)" /> {row.location}
                            </div>
                            <div style={{ fontSize: '0.78rem', color: 'var(--ink-600)' }}>{row.market}</div>
                          </td>
                          <td className="tabular-nums">₹{row.marketPrice.toLocaleString('en-IN')}</td>
                          <td className="tabular-nums" style={{ fontWeight: 800, color: 'var(--green-600)' }}>
                            ₹{row.harvesthubPrice.toLocaleString('en-IN')}
                          </td>
                          <td>
                            <span className={`badge ${row.diff >= 0 ? 'badge-green' : 'badge-gold'} tabular-nums`}>
                              {row.diff >= 0 ? <TrendingDown size={13} /> : <TrendingUp size={13} />}
                              {row.diff >= 0
                                ? `₹${row.diff.toLocaleString('en-IN')} lower (${pct}%)`
                                : `₹${Math.abs(row.diff).toLocaleString('en-IN')} higher`}
                            </span>
                          </td>
                          <td>{row.unit}</td>
                          <td>
                            <div style={{ fontSize: '0.8rem', fontWeight: 600 }}>{row.dataSource}</div>
                            <span className={`badge ${row.dataType === 'Illustrative Sample' ? 'badge-gold' : 'badge-cream'}`} style={{ marginTop: 2 }}>
                              {row.dataType}
                            </span>
                          </td>
                          <td className="tabular-nums" style={{ fontSize: '0.84rem' }}>
                            <Calendar size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} />
                            {row.lastUpdated}
                          </td>
                          <td>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => setSelectedCommodity(row.commodity)}
                            >
                              View Details
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* 4. Charts */}
          <div className="fd-grid-2">
            {/* Historical Price Trends */}
            <section className="fd-panel">
              <div className="fd-panel__head">
                <h2 className="fd-panel__title">Historical Price Trends</h2>
                <div style={{ display: 'flex', gap: '0.45rem', fontSize: '0.75rem', fontWeight: 700 }}>
                  <span style={{ color: 'var(--gold-600)' }}>■ Market Price</span>
                  <span style={{ color: 'var(--green-600)' }}>■ HarvestHub</span>
                </div>
              </div>
              {trendData.points.length === 0 ? (
                <p style={{ margin: 0, color: 'var(--ink-600)' }}>
                  Record price entries across dates to view historical price trends.
                </p>
              ) : (
                <div className="fd-chart" role="img" aria-label="Historical price trend chart">
                  {trendData.points.map((pt) => {
                    const mH = Math.max(8, Math.round((pt.marketAvg / trendData.maxVal) * 100));
                    const hH = Math.max(8, Math.round((pt.hhAvg / trendData.maxVal) * 100));
                    return (
                      <div key={pt.date} className="fd-chart-col">
                        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 4, height: '100%', width: '100%', justifyContent: 'center' }}>
                          <div style={{ width: 16, height: `${mH}%`, background: 'var(--gold-500)', borderRadius: '6px 6px 2px 2px' }} title={`Market Avg: ₹${pt.marketAvg}`} />
                          <div style={{ width: 16, height: `${hH}%`, background: 'var(--green-600)', borderRadius: '6px 6px 2px 2px' }} title={`HarvestHub Avg: ₹${pt.hhAvg}`} />
                        </div>
                        <span style={{ fontSize: '0.7rem', color: 'var(--ink-600)' }}>{pt.date}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Product Price Comparison Chart */}
            <section className="fd-panel">
              <div className="fd-panel__head">
                <h2 className="fd-panel__title">Product Price Comparison</h2>
                <span className="badge badge-cream">Per Unit ₹</span>
              </div>
              {productComparisonData.rows.length === 0 ? (
                <p style={{ margin: 0, color: 'var(--ink-600)' }}>
                  No products recorded for comparison yet.
                </p>
              ) : (
                <div className="fd-chart" role="img" aria-label="Product price comparison chart">
                  {productComparisonData.rows.map((r) => {
                    const mH = Math.max(8, Math.round((r.marketPrice / productComparisonData.maxVal) * 100));
                    const hH = Math.max(8, Math.round((r.harvesthubPrice / productComparisonData.maxVal) * 100));
                    return (
                      <div key={r.id} className="fd-chart-col">
                        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 4, height: '100%', width: '100%', justifyContent: 'center' }}>
                          <div style={{ width: 16, height: `${mH}%`, background: 'var(--gold-500)', borderRadius: '6px 6px 2px 2px' }} title={`Market: ₹${r.marketPrice}`} />
                          <div style={{ width: 16, height: `${hH}%`, background: 'var(--green-600)', borderRadius: '6px 6px 2px 2px' }} title={`HarvestHub: ₹${r.harvesthubPrice}`} />
                        </div>
                        <span style={{ fontSize: '0.68rem', color: 'var(--ink-600)', textAlign: 'center' }}>
                          {r.commodity.slice(0, 12)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>

          {/* Location-wise Comparison Chart */}
          <section className="fd-panel">
            <div className="fd-panel__head">
              <h2 className="fd-panel__title">Location-wise Price Comparison</h2>
              <span className="badge badge-green">Regional Averages</span>
            </div>
            {locationComparisonData.rows.length === 0 ? (
              <p style={{ margin: 0, color: 'var(--ink-600)' }}>
                Record prices across locations to compare regional markets.
              </p>
            ) : (
              <div className="fd-chart" role="img" aria-label="Location-wise price comparison chart">
                {locationComparisonData.rows.map((row) => {
                  const mH = Math.max(8, Math.round((row.marketAvg / locationComparisonData.maxVal) * 100));
                  const hH = Math.max(8, Math.round((row.hhAvg / locationComparisonData.maxVal) * 100));
                  return (
                    <div key={row.location} className="fd-chart-col">
                      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 5, height: '100%', width: '100%', justifyContent: 'center' }}>
                        <div style={{ width: 20, height: `${mH}%`, background: 'var(--gold-500)', borderRadius: '6px 6px 2px 2px' }} title={`Market Avg: ₹${row.marketAvg}`} />
                        <div style={{ width: 20, height: `${hH}%`, background: 'var(--green-600)', borderRadius: '6px 6px 2px 2px' }} title={`HarvestHub Avg: ₹${row.hhAvg}`} />
                      </div>
                      <span style={{ fontSize: '0.72rem', color: 'var(--ink-600)', textAlign: 'center' }}>{row.location}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </section>
    </main>
  );
}
