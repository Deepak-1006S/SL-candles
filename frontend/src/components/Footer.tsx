import { Link } from 'react-router-dom';
import { Instagram, Mail, MapPin, Phone } from 'lucide-react';
import { useSettings } from '../context/SettingsContext';

export default function Footer() {
  const { settings } = useSettings();
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-beige-200 bg-cream-100">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <h3 className="mb-3 font-display text-2xl font-semibold text-brown-800">
              {settings.businessName}
            </h3>
            <p className="text-sm leading-relaxed text-brown-600">{settings.tagline}</p>
            {settings.instagramUrl && (
              <a
                href={settings.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex items-center gap-2 text-sm text-brown-700 hover:text-gold-600"
              >
                <Instagram className="h-4 w-4" /> Follow us on Instagram
              </a>
            )}
          </div>

          <div>
            <h4 className="mb-3 text-sm font-semibold uppercase tracking-wider text-brown-800">Shop</h4>
            <ul className="space-y-2 text-sm text-brown-600">
              <li>
                <Link to="/shop" className="hover:text-gold-600">
                  All Candles
                </Link>
              </li>
              <li>
                <Link to="/shop?bestSeller=true" className="hover:text-gold-600">
                  Best Sellers
                </Link>
              </li>
              <li>
                <Link to="/shop?newArrival=true" className="hover:text-gold-600">
                  New Arrivals
                </Link>
              </li>
              <li>
                <Link to="/track-order" className="hover:text-gold-600">
                  Track Order
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="mb-3 text-sm font-semibold uppercase tracking-wider text-brown-800">Company</h4>
            <ul className="space-y-2 text-sm text-brown-600">
              <li>
                <Link to="/about" className="hover:text-gold-600">
                  About Us
                </Link>
              </li>
              <li>
                <Link to="/cart" className="hover:text-gold-600">
                  Your Cart
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="mb-3 text-sm font-semibold uppercase tracking-wider text-brown-800">Contact</h4>
            <ul className="space-y-2.5 text-sm text-brown-600">
              {settings.contactPhone && (
                <li className="flex items-center gap-2">
                  <Phone className="h-4 w-4 flex-shrink-0 text-gold-500" />
                  <a href={`tel:${settings.contactPhone}`} className="hover:text-gold-600">
                    {settings.contactPhone}
                  </a>
                </li>
              )}
              {settings.contactEmail && (
                <li className="flex items-center gap-2">
                  <Mail className="h-4 w-4 flex-shrink-0 text-gold-500" />
                  <a href={`mailto:${settings.contactEmail}`} className="hover:text-gold-600 break-all">
                    {settings.contactEmail}
                  </a>
                </li>
              )}
              {settings.businessAddress && (
                <li className="flex items-start gap-2">
                  <MapPin className="mt-0.5 h-4 w-4 flex-shrink-0 text-gold-500" />
                  <span>{settings.businessAddress}</span>
                </li>
              )}
              {!settings.contactPhone && !settings.contactEmail && !settings.businessAddress && (
                <li className="text-brown-500">Contact details coming soon.</li>
              )}
            </ul>
          </div>
        </div>

        <div className="mt-10 border-t border-beige-300 pt-6 text-center text-xs text-brown-500">
          &copy; {year} {settings.businessName}. All rights reserved.
        </div>
      </div>
    </footer>
  );
}
