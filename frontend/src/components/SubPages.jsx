import React from 'react';
import {
  PackageCheck,
  FileSpreadsheet,
  Handshake,
  Plus,
} from 'lucide-react';
import { getWholesalePrice, getWholesaleMinQty } from '../data/marketplaceData';

export function WholesalePage({ products, wholesaleRequests, onOpenModal, canListProduct = false }) {
  return (
    <main>
      <section className="page-banner">
        <div className="container" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
          <div>
            <h1 className="page-banner__title">Wholesale Marketplace</h1>
            <p className="page-banner__sub">
              Bulk purchasing, quotation requests (RFQs), and direct price negotiation for commercial buyers and wholesalers.
            </p>
          </div>
          <div style={{ display: 'flex', gap: '0.65rem' }}>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => onOpenModal({ type: 'wholesale', defaultMode: 'rfq' })}
            >
              Request Quotation
            </button>
            <button
              type="button"
              className="btn btn-outline-light"
              onClick={() => onOpenModal({ type: 'wholesale', defaultMode: 'negotiate' })}
            >
              Negotiate Price
            </button>
          </div>
        </div>
      </section>

      <section className="section section--cream">
        <div className="container">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1.25rem', marginBottom: '2rem' }}>
            <div className="card" style={{ padding: '1.35rem' }}>
              <PackageCheck size={24} color="var(--green-600)" />
              <h3 style={{ margin: '0.65rem 0 0.3rem', color: 'var(--forest-900)' }}>Bulk Purchasing</h3>
              <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--ink-600)' }}>
                Buy bulk quantities directly from listed farmer harvests.
              </p>
            </div>
            <div className="card" style={{ padding: '1.35rem' }}>
              <FileSpreadsheet size={24} color="var(--green-600)" />
              <h3 style={{ margin: '0.65rem 0 0.3rem', color: 'var(--forest-900)' }}>Request Quotations</h3>
              <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--ink-600)' }}>
                Submit bulk product quantities and specifications to receive direct quotes.
              </p>
            </div>
            <div className="card" style={{ padding: '1.35rem' }}>
              <Handshake size={24} color="var(--green-600)" />
              <h3 style={{ margin: '0.65rem 0 0.3rem', color: 'var(--forest-900)' }}>Negotiate Prices</h3>
              <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--ink-600)' }}>
                Propose target rates directly on listed wholesale lots.
              </p>
            </div>
          </div>

          <h2 style={{ fontFamily: 'var(--font-display)', color: 'var(--forest-900)', marginBottom: '1rem' }}>
            Available Bulk Lots
          </h2>
          {products.length === 0 ? (
            <div className="empty-state" style={{ marginBottom: '2rem' }}>
              <h3 className="empty-state__title">No wholesale lots listed yet</h3>
              <p className="empty-state__desc">
                {canListProduct
                  ? 'List a product in the marketplace or submit a custom wholesale quotation request.'
                  : 'Submit a custom wholesale quotation request and verified farmers will respond with bulk pricing.'}
              </p>
              {canListProduct && (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => onOpenModal({ type: 'add-product' })}
                >
                  <Plus size={16} />
                  List Wholesale Product
                </button>
              )}
            </div>
          ) : (
            <div className="price-table-wrap" style={{ marginBottom: '2rem' }}>
              <table className="price-table">
                <thead>
                  <tr>
                    <th>Product &amp; Grade</th>
                    <th>Farmer / Location</th>
                    <th>Available Stock</th>
                    <th>Wholesale Price</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((prod) => (
                    <tr key={prod.id}>
                      <td>
                        <div style={{ fontWeight: 700, color: 'var(--forest-900)' }}>{prod.name}</div>
                        <span className="badge badge-gold">{prod.qualityGrade}</span>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{prod.farmerName}</div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--ink-600)' }}>{prod.location}</div>
                      </td>
                      <td className="tabular-nums" style={{ fontWeight: 700 }}>
                        <div>{Number(prod.availableQty).toLocaleString('en-IN')} {prod.unit}</div>
                        <div style={{ fontSize: '0.76rem', color: 'var(--ink-600)', fontWeight: 500 }}>
                          Min Bulk: {getWholesaleMinQty(prod)} {prod.unit}
                        </div>
                      </td>
                      <td className="tabular-nums" style={{ fontWeight: 700, color: 'var(--green-600)' }}>
                        ₹{getWholesalePrice(prod).toLocaleString('en-IN')} / {prod.unit}
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '0.45rem' }}>
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => onOpenModal({ type: 'wholesale', defaultMode: 'rfq', item: { name: prod.name, unit: prod.unit } })}
                          >
                            Request Quote
                          </button>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => onOpenModal({ type: 'wholesale', defaultMode: 'negotiate', item: { name: prod.name, unit: prod.unit } })}
                          >
                            Negotiate
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <h2 style={{ fontFamily: 'var(--font-display)', color: 'var(--forest-900)', marginBottom: '1rem' }}>
            Submitted Quotation Requests &amp; Offers
          </h2>
          {wholesaleRequests.length === 0 ? (
            <div className="empty-state">
              <p className="empty-state__desc">No quotation requests or negotiations submitted yet.</p>
            </div>
          ) : (
            <div className="price-table-wrap">
              <table className="price-table">
                <thead>
                  <tr>
                    <th>Type</th>
                    <th>Product</th>
                    <th>Buyer / Organization</th>
                    <th>Quantity</th>
                    <th>Target Price</th>
                  </tr>
                </thead>
                <tbody>
                  {wholesaleRequests.map((req) => (
                    <tr key={req.id}>
                      <td>
                        <span className="badge badge-green">
                          {req.mode === 'negotiate' ? 'Price Negotiation' : 'Quotation Request'}
                        </span>
                      </td>
                      <td style={{ fontWeight: 700 }}>{req.productName}</td>
                      <td>{req.buyerName}</td>
                      <td className="tabular-nums">{req.quantity} {req.unit}</td>
                      <td className="tabular-nums">
                        {req.targetPrice ? `₹${Number(req.targetPrice).toLocaleString('en-IN')}/${req.unit}` : 'Open Quote'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
