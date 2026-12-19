import React from 'react';
import { Leaf } from 'lucide-react';

export default function Footer({
  onNavigate,
  onOpenInfo,
  isWholesaler = false,
  isFarmerUser = false,
  isCustomerUser = false,
}) {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer__grid">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '0.9rem' }}>
              <div
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 11,
                  background: 'var(--green-600)',
                  display: 'grid',
                  placeItems: 'center',
                  color: '#fff',
                }}
              >
                <Leaf size={20} />
              </div>
              <div>
                <div
                  style={{
                    fontFamily: 'var(--font-display)',
                    fontSize: '1.25rem',
                    fontWeight: 700,
                    color: '#fff',
                    lineHeight: 1.1,
                  }}
                >
                  HarvestHub
                </div>
                <div style={{ fontSize: '0.72rem', color: '#9ce0b5', fontWeight: 600 }}>
                  From Farm to Market, Everything in One Place.
                </div>
              </div>
            </div>

            <p style={{ margin: 0, fontSize: '0.88rem', lineHeight: 1.6, color: 'rgba(255,255,255,0.72)', maxWidth: '34ch' }}>
              Digital agricultural marketplace connecting farmers, consumers, retailers,
              wholesalers, and agricultural service providers.
            </p>
          </div>

          <div>
            <h4 className="footer__heading">About</h4>
            <ul className="footer__list">
              <li>
                <button type="button" className="footer__link" onClick={() => onOpenInfo('about')}>
                  About HarvestHub
                </button>
              </li>
              <li>
                <button type="button" className="footer__link" onClick={() => onNavigate('home')}>
                  Verified Farmers
                </button>
              </li>
              <li>
                <button type="button" className="footer__link" onClick={() => onNavigate('market-prices')}>
                  Market Prices
                </button>
              </li>
              <li>
                <button type="button" className="footer__link" onClick={() => onNavigate('login')}>
                  Login
                </button>
              </li>
              <li>
                <button type="button" className="footer__link" onClick={() => onNavigate('register')}>
                  Register
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="footer__heading">Marketplace</h4>
            <ul className="footer__list">
              <li>
                <button type="button" className="footer__link" onClick={() => onNavigate('marketplace')}>
                  Browse Products
                </button>
              </li>
              {!isFarmerUser && (
                <>
                  {!isCustomerUser && (
                    <li>
                      <button type="button" className="footer__link" onClick={() => onNavigate('wholesale')}>
                        Wholesale Marketplace
                      </button>
                    </li>
                  )}
                  <li>
                    <button type="button" className="footer__link" onClick={() => onNavigate('group-buying')}>
                      Group Buying
                    </button>
                  </li>
                  {!isCustomerUser && (
                    <li>
                      <button type="button" className="footer__link" onClick={() => onNavigate('pre-harvest')}>
                        Pre-Harvest Booking
                      </button>
                    </li>
                  )}
                </>
              )}
            </ul>
          </div>

          {!isWholesaler && !isCustomerUser && (
          <div>
            <h4 className="footer__heading">Services</h4>
            <ul className="footer__list">
              <li>
                <button type="button" className="footer__link" onClick={() => onNavigate('services')}>
                  Tractor &amp; Equipment Rental
                </button>
              </li>
              <li>
                <button type="button" className="footer__link" onClick={() => onNavigate('services')}>
                  Soil Testing
                </button>
              </li>
              <li>
                <button type="button" className="footer__link" onClick={() => onNavigate('services')}>
                  Irrigation Repair &amp; Spraying
                </button>
              </li>
              <li>
                <button type="button" className="footer__link" onClick={() => onNavigate('services')}>
                  Transportation
                </button>
              </li>
            </ul>
          </div>
          )}

          <div>
            <h4 className="footer__heading">Support &amp; Legal</h4>
            <ul className="footer__list">
              <li>
                <button type="button" className="footer__link" onClick={() => onOpenInfo('contact')}>
                  Contact
                </button>
              </li>
              <li>
                <button type="button" className="footer__link" onClick={() => onOpenInfo('help')}>
                  Help and Support
                </button>
              </li>
              <li>
                <button type="button" className="footer__link" onClick={() => onOpenInfo('terms')}>
                  Terms and Privacy
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="footer__bottom">
          <span>© {new Date().getFullYear()} HarvestHub. All rights reserved.</span>
          <span>From Farm to Market, Everything in One Place.</span>
        </div>
      </div>
    </footer>
  );
}
