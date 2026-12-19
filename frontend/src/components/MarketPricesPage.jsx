import React, { useState, useMemo, useEffect } from 'react';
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
  RefreshCw,
  Radio,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { CATEGORIES } from '../data/marketplaceData';

function getDataTypeBadgeStyle(dataType) {
  if (dataType === 'Live APMC Feed' || dataType === 'Verified Market Feed') {
    return 'badge-green';
  }
  return 'badge-gold';
}

function formatInr(value) {
  return `₹${Number(value || 0).toLocaleString('en-IN')}`;
}

export default function MarketPricesPage({
  marketPrices,
  products,
  currentUser,
  onOpenAddPriceModal,
  onSyncMarketPrices,
  onViewProduct,
}) {
  const [cropSearch, setCropSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [locationFilter, setLocationFilter] = useState('All');
  const [marketFilter, setMarketFilter] = useState('All');
  const [dataTypeFilter, setDataTypeFilter] = useState('All');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [selectedCommodity, setSelectedCommodity] = useState(null);
  const [chartCommodity, setChartCommodity] = useState('');
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncNotice, setSyncNotice] = useState(null);

  const isAdmin = currentUser?.role === 'Admin';
  const canRecordPrice =
    currentUser?.role === 'Farmer' ||
    currentUser?.role === 'Retailer/Wholesaler' ||
    currentUser?.role === 'Admin';

  const enrichedPrices = useMemo(() => {
    return marketPrices.map((row) => {
      const commodityLower = String(row.commodity || '').toLowerCase();
      const commodityToken = commodityLower.split(/[\s(]/)[0];
      const matchingProd = products.find(
        (p) =>
          p.name.toLowerCase().includes(commodityLower) ||
          commodityLower.includes(p.name.toLowerCase()) ||
          (commodityToken.length > 2 && p.name.toLowerCase().includes(commodityToken))
      );

      const marketVal = Number(row.mandiAvg || row.marketPrice || 0);
      let hhVal = Number(row.farmPrice || 0);

      if (matchingProd && Number(matchingProd.price) > 0) {
        if (row.unit === 'quintal' && matchingProd.unit === 'kg') {
          hhVal = Math.round(Number(matchingProd.price) * 100);
        } else if (
          row.unit === 'quintal' &&
          (matchingProd.unit === 'ton' || matchingProd.unit === 'tonne')
        ) {
          hhVal = Math.round(Number(matchingProd.price) / 10);
        } else if (row.unit === matchingProd.unit) {
          hhVal = Number(matchingProd.price);
        }
      }

      const rowDate = row.lastUpdated || new Date().toISOString().slice(0, 10);
      const rawHistory =
        Array.isArray(row.priceHistory) && row.priceHistory.length > 0
          ? row.priceHistory.map((pt) => ({
              date: pt.date,
              mandiAvg: Number(pt.mandiAvg || 0),
              farmPrice: Number(pt.farmPrice || hhVal || 0),
            }))
          : [{ date: rowDate, mandiAvg: marketVal, farmPrice: hhVal }];

      return {
        ...row,
        category: row.category || matchingProd?.category || 'Grains',
        location: row.location || row.market || '—',
        marketPrice: marketVal,
        harvesthubPrice: hhVal,
        diff: marketVal - hhVal,
        lastUpdated: rowDate,
        dataSource: row.dataSource || 'HarvestHub Sample Reference Benchmark',
        dataType: row.dataType || 'Sample / Illustrative Data',
        priceHistory: rawHistory,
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
      if (dataTypeFilter !== 'All' && row.dataType !== dataTypeFilter) return false;
      if (dateFrom && row.lastUpdated < dateFrom) return false;
      if (dateTo && row.lastUpdated > dateTo) return false;
      return true;
    });
  }, [
    enrichedPrices,
    cropSearch,
    categoryFilter,
    locationFilter,
    marketFilter,
    dataTypeFilter,
    dateFrom,
    dateTo,
  ]);

  const commodityOptions = useMemo(() => {
    const set = new Set(filteredPrices.map((r) => r.commodity).filter(Boolean));
    return Array.from(set);
  }, [filteredPrices]);

  useEffect(() => {
    if (commodityOptions.length === 0) {
      setChartCommodity('');
    } else if (!commodityOptions.includes(chartCommodity)) {
      setChartCommodity(commodityOptions[0]);
    }
  }, [commodityOptions, chartCommodity]);

  const activeTrendCommodity = selectedCommodity || chartCommodity;

  // Historical trend line chart data using priceHistory (or aggregated date rows)
  const trendData = useMemo(() => {
    const source = activeTrendCommodity
      ? enrichedPrices.filter(
          (r) => r.commodity.toLowerCase() === activeTrendCommodity.toLowerCase()
        )
      : filteredPrices;

    const byDate = new Map();
    source.forEach((row) => {
      const historyPoints =
        Array.isArray(row.priceHistory) && row.priceHistory.length > 0
          ? row.priceHistory
          : [
              {
                date: row.lastUpdated,
                mandiAvg: row.marketPrice,
                farmPrice: row.harvesthubPrice,
              },
            ];

      historyPoints.forEach((pt) => {
        if (!pt?.date) return;
        const existing = byDate.get(pt.date) || {
          mandiSum: 0,
          farmSum: 0,
          count: 0,
        };
        byDate.set(pt.date, {
          mandiSum: existing.mandiSum + Number(pt.mandiAvg || 0),
          farmSum: existing.farmSum + Number(pt.farmPrice || 0),
          count: existing.count + 1,
        });
      });
    });

    return Array.from(byDate.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-12)
      .map(([date, agg]) => ({
        date,
        mandiAvg: Math.round(agg.mandiSum / agg.count),
        farmPrice: Math.round(agg.farmSum / agg.count),
      }));
  }, [enrichedPrices, filteredPrices, activeTrendCommodity]);

  // BarChart comparison: HarvestHub Farm Price vs Mandi Average per commodity
  const productComparisonData = useMemo(() => {
    return filteredPrices.slice(0, 8).map((r) => ({
      name: r.commodity.length > 16 ? `${r.commodity.slice(0, 14)}…` : r.commodity,
      fullCommodity: r.commodity,
      mandiAvg: r.marketPrice,
      farmPrice: r.harvesthubPrice,
    }));
  }, [filteredPrices]);

  // Location-wise Recharts BarChart comparison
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
    return Array.from(byLoc.entries())
      .slice(0, 6)
      .map(([loc, agg]) => ({
        location: loc.split(',')[0],
        fullLocation: loc,
        mandiAvg: Math.round(agg.mSum / agg.count),
        farmPrice: Math.round(agg.hSum / agg.count),
      }));
  }, [filteredPrices]);

  const liveFeedCount = useMemo(
    () => enrichedPrices.filter((r) => r.dataType === 'Live APMC Feed').length,
    [enrichedPrices]
  );

  const resetFilters = () => {
    setCropSearch('');
    setCategoryFilter('All');
    setLocationFilter('All');
    setMarketFilter('All');
    setDataTypeFilter('All');
    setDateFrom('');
    setDateTo('');
  };

  const handleTriggerSync = async () => {
    if (!onSyncMarketPrices || isSyncing) return;
    setIsSyncing(true);
    setSyncNotice(null);
    try {
      const result = await onSyncMarketPrices();
      setSyncNotice(result || null);
    } finally {
      setIsSyncing(false);
    }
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
              Historical price trends, active farmer listing prices, and market source metadata.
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
              <section className="fd-panel">
                <div className="fd-panel__head">
                  <h2 className="fd-panel__title">Market Price Information</h2>
                  <span className={`badge ${getDataTypeBadgeStyle(latestRecord?.dataType)}`}>
                    {latestRecord?.dataType || 'Sample / Illustrative Data'}
                  </span>
                </div>
                {latestRecord ? (
                  <div style={{ display: 'grid', gap: '0.75rem' }}>
                    <div className="pdp-specs-grid">
                      <div>
                        <div className="passport-field__label">Latest Mandi Average</div>
                        <div className="passport-field__value tabular-nums">
                          {formatInr(latestRecord.marketPrice)} / {latestRecord.unit}
                        </div>
                      </div>
                      <div>
                        <div className="passport-field__label">HarvestHub Farm Price</div>
                        <div className="passport-field__value tabular-nums" style={{ color: 'var(--green-600)' }}>
                          {formatInr(latestRecord.harvesthubPrice)} / {latestRecord.unit}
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
                      {latestRecord.minPrice !== null && latestRecord.maxPrice !== null && (
                        <div>
                          <div className="passport-field__label">APMC Min – Max Spread</div>
                          <div className="passport-field__value tabular-nums">
                            {formatInr(latestRecord.minPrice)} – {formatInr(latestRecord.maxPrice)}
                          </div>
                        </div>
                      )}
                      {latestRecord.syncedAt && (
                        <div>
                          <div className="passport-field__label">Last API Sync</div>
                          <div className="passport-field__value tabular-nums">
                            {new Date(latestRecord.syncedAt).toLocaleString()}
                          </div>
                        </div>
                      )}
                    </div>
                    <div style={{ fontSize: '0.86rem', color: 'var(--ink-600)' }}>
                      <strong>Data Source:</strong> {latestRecord.dataSource}
                    </div>
                  </div>
                ) : null}
              </section>

              <section className="fd-panel">
                <div className="fd-panel__head">
                  <h2 className="fd-panel__title">Historical Price Trend</h2>
                  <span className="badge badge-cream">Mandi Avg vs Farm Price</span>
                </div>
                {trendData.length === 0 ? (
                  <p style={{ margin: 0, color: 'var(--ink-600)' }}>
                    No historical trend data points available for this commodity yet.
                  </p>
                ) : (
                  <div style={{ width: '100%', height: 260 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={trendData} margin={{ top: 10, right: 16, left: 0, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                        <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#4b5563' }} />
                        <YAxis tick={{ fontSize: 12, fill: '#4b5563' }} />
                        <Tooltip formatter={(val) => formatInr(val)} />
                        <Legend />
                        <Line
                          type="monotone"
                          dataKey="mandiAvg"
                          name="Mandi Average"
                          stroke="#d99b26"
                          strokeWidth={2.5}
                          dot={{ r: 4 }}
                        />
                        <Line
                          type="monotone"
                          dataKey="farmPrice"
                          name="HarvestHub Farm Price"
                          stroke="#2d7a4f"
                          strokeWidth={2.5}
                          dot={{ r: 4 }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </section>
            </div>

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
                      <th>Mandi Average</th>
                      <th>HarvestHub Price</th>
                      <th>Data Source</th>
                      <th>Feed Type</th>
                    </tr>
                  </thead>
                  <tbody>
                    {historyRows.map((hr) => (
                      <tr key={hr.id}>
                        <td className="tabular-nums">{hr.lastUpdated}</td>
                        <td>{hr.market}</td>
                        <td>{hr.location}</td>
                        <td className="tabular-nums">{formatInr(hr.marketPrice)}/{hr.unit}</td>
                        <td className="tabular-nums" style={{ fontWeight: 700, color: 'var(--green-600)' }}>
                          {formatInr(hr.harvesthubPrice)}/{hr.unit}
                        </td>
                        <td>{hr.dataSource}</td>
                        <td>
                          <span className={`badge ${getDataTypeBadgeStyle(hr.dataType)}`}>
                            {hr.dataType}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="fd-panel">
              <div className="fd-panel__head">
                <h2 className="fd-panel__title">Active Farmer Listing Prices ({matchingFarmerListings.length})</h2>
              </div>
              {matchingFarmerListings.length === 0 ? (
                <p style={{ margin: 0, color: 'var(--ink-600)' }}>
                  No active farmer product listings match &quot;{selectedCommodity}&quot; right now.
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
                            {formatInr(p.price)} / {p.unit}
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
              Compare HarvestHub farm-gate prices with regional APMC mandi benchmarks and historical trends.
            </p>
          </div>
          <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
            {isAdmin && onSyncMarketPrices && (
              <button
                type="button"
                className="btn btn-outline-light"
                onClick={handleTriggerSync}
                disabled={isSyncing}
              >
                <RefreshCw size={16} className={isSyncing ? 'spin' : ''} />
                {isSyncing ? 'Syncing APMC Feed...' : 'Sync Live Mandi Prices'}
              </button>
            )}
            {canRecordPrice && (
              <button type="button" className="btn btn-primary" onClick={onOpenAddPriceModal}>
                <Plus size={16} />
                Record Market Price
              </button>
            )}
          </div>
        </div>
      </section>

      <section className="section section--cream">
        <div className="container" style={{ display: 'grid', gap: '1.5rem' }}>
          {/* Data Source & Integrity Notice */}
          <div className="alert-banner alert-banner--success">
            <ShieldCheck size={19} style={{ flexShrink: 0, marginTop: 1 }} />
            <span>
              <strong>Transparent Price Integrity:</strong> Every row clearly distinguishes{' '}
              <strong>Live APMC Feed</strong> (sourced from data.gov.in AGMARKNET when configured) from{' '}
              <strong>Sample / Illustrative Data</strong>, showing exact data source and last-updated dates ({liveFeedCount} live APMC records currently stored).
            </span>
          </div>

          {syncNotice && (
            <div
              className={`alert-banner ${
                syncNotice.mode === 'live' ? 'alert-banner--success' : ''
              }`}
              role="status"
            >
              <Radio size={18} style={{ flexShrink: 0 }} />
              <span>
                {syncNotice.mode === 'live'
                  ? `Live APMC Sync complete: ${syncNotice.synced} records processed (${syncNotice.inserted} new, ${syncNotice.updated} updated).`
                  : `Fallback Notice: ${syncNotice.reason}`}
              </span>
            </div>
          )}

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
                <label className="form-label">Market / Mandi</label>
                <select className="form-select" value={marketFilter} onChange={(e) => setMarketFilter(e.target.value)}>
                  {markets.map((m) => (
                    <option key={m} value={m}>{m === 'All' ? 'All Markets' : m}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Data Feed</label>
                <select className="form-select" value={dataTypeFilter} onChange={(e) => setDataTypeFilter(e.target.value)}>
                  <option value="All">All Data Sources</option>
                  <option value="Live APMC Feed">Live APMC Feed</option>
                  <option value="Verified Market Feed">Verified Market Feed</option>
                  <option value="Sample / Illustrative Data">Sample / Illustrative Data</option>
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

          {/* 3. Recharts Visualizations */}
          <div className="fd-grid-2">
            {/* BarChart: HarvestHub Farm Price vs Mandi Average per commodity */}
            <section className="fd-panel">
              <div className="fd-panel__head">
                <h2 className="fd-panel__title">HarvestHub Farm Price vs Mandi Average</h2>
                <span className="badge badge-cream">₹ / Unit</span>
              </div>
              {productComparisonData.length === 0 ? (
                <p style={{ margin: 0, color: 'var(--ink-600)' }}>
                  No commodities match the active filters to compare.
                </p>
              ) : (
                <div style={{ width: '100%', height: 290 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={productComparisonData}
                      margin={{ top: 10, right: 16, left: 0, bottom: 20 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis
                        dataKey="name"
                        tick={{ fontSize: 11, fill: '#374151' }}
                        interval={0}
                        angle={-15}
                        textAnchor="end"
                        height={48}
                      />
                      <YAxis tick={{ fontSize: 11, fill: '#4b5563' }} />
                      <Tooltip
                        formatter={(val) => formatInr(val)}
                        labelFormatter={(_label, items) => items?.[0]?.payload?.fullCommodity || _label}
                      />
                      <Legend />
                      <Bar dataKey="mandiAvg" name="Mandi Average" fill="#d99b26" radius={[6, 6, 0, 0]} />
                      <Bar dataKey="farmPrice" name="HarvestHub Farm Price" fill="#2d7a4f" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </section>

            {/* LineChart: Historical Price Trends (priceHistory) */}
            <section className="fd-panel">
              <div className="fd-panel__head" style={{ gap: '0.75rem', flexWrap: 'wrap' }}>
                <h2 className="fd-panel__title">Historical Price Trends</h2>
                {commodityOptions.length > 0 && (
                  <select
                    aria-label="Select commodity for historical trend"
                    className="form-select"
                    style={{ width: 'auto', minWidth: 190, padding: '0.35rem 0.65rem', fontSize: '0.84rem' }}
                    value={chartCommodity}
                    onChange={(e) => setChartCommodity(e.target.value)}
                  >
                    {commodityOptions.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                )}
              </div>
              {trendData.length === 0 ? (
                <p style={{ margin: 0, color: 'var(--ink-600)' }}>
                  Record or sync APMC prices to view historical trends.
                </p>
              ) : (
                <div style={{ width: '100%', height: 290 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={trendData} margin={{ top: 10, right: 16, left: 0, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#4b5563' }} />
                      <YAxis tick={{ fontSize: 11, fill: '#4b5563' }} />
                      <Tooltip formatter={(val) => formatInr(val)} />
                      <Legend />
                      <Line
                        type="monotone"
                        dataKey="mandiAvg"
                        name="Mandi Average"
                        stroke="#d99b26"
                        strokeWidth={2.5}
                        dot={{ r: 4 }}
                      />
                      <Line
                        type="monotone"
                        dataKey="farmPrice"
                        name="HarvestHub Farm Price"
                        stroke="#2d7a4f"
                        strokeWidth={2.5}
                        dot={{ r: 4 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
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
            {locationComparisonData.length === 0 ? (
              <p style={{ margin: 0, color: 'var(--ink-600)' }}>
                Record prices across locations to compare regional markets.
              </p>
            ) : (
              <div style={{ width: '100%', height: 260 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={locationComparisonData} margin={{ top: 10, right: 16, left: 0, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis dataKey="location" tick={{ fontSize: 12, fill: '#374151' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#4b5563' }} />
                    <Tooltip
                      formatter={(val) => formatInr(val)}
                      labelFormatter={(_label, items) => items?.[0]?.payload?.fullLocation || _label}
                    />
                    <Legend />
                    <Bar dataKey="mandiAvg" name="Mandi Average" fill="#d99b26" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="farmPrice" name="HarvestHub Farm Price" fill="#1b4332" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </section>

          {/* 4. Price Comparison Table */}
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
                <h3 className="empty-state__title">No market price entries matched</h3>
                <p className="empty-state__desc">
                  Adjust your filters or wait for an Admin APMC sync to view regional mandi benchmarks.
                </p>
                {canRecordPrice && (
                  <button type="button" className="btn btn-primary" onClick={onOpenAddPriceModal}>
                    <Plus size={16} /> Record Market Price
                  </button>
                )}
              </div>
            ) : (
              <div className="price-table-wrap" style={{ boxShadow: 'none' }}>
                <table className="price-table">
                  <thead>
                    <tr>
                      <th>Commodity</th>
                      <th>Location &amp; Market</th>
                      <th>Mandi Average</th>
                      <th>HarvestHub Farm Price</th>
                      <th>Difference</th>
                      <th>Unit</th>
                      <th>Source &amp; Classification</th>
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
                          <td>
                            <div style={{ fontWeight: 700, color: 'var(--forest-900)' }}>{row.commodity}</div>
                            {row.minPrice !== null && row.maxPrice !== null && (
                              <div style={{ fontSize: '0.75rem', color: 'var(--ink-500)' }}>
                                Range: {formatInr(row.minPrice)}–{formatInr(row.maxPrice)}
                              </div>
                            )}
                          </td>
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontWeight: 600 }}>
                              <MapPin size={13} color="var(--green-600)" /> {row.location}
                            </div>
                            <div style={{ fontSize: '0.78rem', color: 'var(--ink-600)' }}>{row.market}</div>
                          </td>
                          <td className="tabular-nums">{formatInr(row.marketPrice)}</td>
                          <td className="tabular-nums" style={{ fontWeight: 800, color: 'var(--green-600)' }}>
                            {row.harvesthubPrice > 0 ? formatInr(row.harvesthubPrice) : '—'}
                          </td>
                          <td>
                            {row.harvesthubPrice > 0 ? (
                              <span className={`badge ${row.diff >= 0 ? 'badge-green' : 'badge-gold'} tabular-nums`}>
                                {row.diff >= 0 ? <TrendingDown size={13} /> : <TrendingUp size={13} />}
                                {row.diff >= 0
                                  ? `${formatInr(row.diff)} lower (${pct}%)`
                                  : `${formatInr(Math.abs(row.diff))} higher`}
                              </span>
                            ) : (
                              <span className="badge badge-cream">No farm listing</span>
                            )}
                          </td>
                          <td>{row.unit}</td>
                          <td>
                            <div style={{ fontSize: '0.8rem', fontWeight: 600 }}>{row.dataSource}</div>
                            <span
                              className={`badge ${getDataTypeBadgeStyle(row.dataType)}`}
                              style={{ marginTop: 2 }}
                            >
                              {row.dataType}
                            </span>
                          </td>
                          <td className="tabular-nums" style={{ fontSize: '0.84rem' }}>
                            <div>
                              <Calendar size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} />
                              {row.lastUpdated}
                            </div>
                            {row.syncedAt && (
                              <div style={{ fontSize: '0.72rem', color: 'var(--ink-500)' }}>
                                Synced {new Date(row.syncedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </div>
                            )}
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
        </div>
      </section>
    </main>
  );
}
