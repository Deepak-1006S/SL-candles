import { Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { useSettings } from '../context/SettingsContext';
import Seo from '../components/Seo';

export default function About() {
  const { settings } = useSettings();

  return (
    <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8">
      <Seo title="About Us" description={`Learn more about ${settings.businessName} and our handmade candles.`} />

      <div className="text-center">
        <h1 className="section-heading">About {settings.businessName}</h1>
        <p className="mx-auto mt-3 max-w-xl text-brown-600">{settings.tagline}</p>
      </div>

      <div className="mt-12 space-y-6 leading-relaxed text-brown-600">
        <p>
          {settings.businessName} began with a simple idea: candles should feel like a small, warm luxury —
          something handmade, thoughtfully scented, and beautiful enough to be a centerpiece on their own. Every
          candle we make is hand-poured in small batches, using premium soy wax for a clean, even burn and
          carefully selected fragrances that fill a room without overwhelming it.
        </p>
        <p>
          From delicate rose-shaped candles to playful bubble cubes and classic jar candles finished with real
          botanicals, each piece is made with attention to detail — because we believe the little rituals, like
          lighting a candle at the end of the day, deserve something special.
        </p>
        <p>
          We're a small, India-based handmade candle studio, and every order is packed and shipped with care.
          Thank you for supporting a small business — we hope our candles bring warmth and light to your home.
        </p>
      </div>

      <div className="mt-14 rounded-xl2 bg-cream-100 p-8">
        <h2 className="mb-5 font-display text-2xl font-semibold text-brown-800">Get in Touch</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {settings.contactPhone && (
            <a href={`tel:${settings.contactPhone}`} className="flex items-center gap-3 text-brown-700 hover:text-gold-600">
              <Phone className="h-5 w-5 flex-shrink-0 text-gold-500" />
              {settings.contactPhone}
            </a>
          )}
          {settings.whatsappNumber && (
            <a
              href={`https://wa.me/${settings.whatsappNumber.replace(/\D/g, '')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 text-brown-700 hover:text-gold-600"
            >
              <MessageCircle className="h-5 w-5 flex-shrink-0 text-gold-500" />
              WhatsApp: {settings.whatsappNumber}
            </a>
          )}
          {settings.contactEmail && (
            <a href={`mailto:${settings.contactEmail}`} className="flex items-center gap-3 text-brown-700 hover:text-gold-600">
              <Mail className="h-5 w-5 flex-shrink-0 text-gold-500" />
              {settings.contactEmail}
            </a>
          )}
          {settings.businessAddress && (
            <div className="flex items-start gap-3 text-brown-700">
              <MapPin className="mt-0.5 h-5 w-5 flex-shrink-0 text-gold-500" />
              {settings.businessAddress}
            </div>
          )}
          {!settings.contactPhone && !settings.whatsappNumber && !settings.contactEmail && !settings.businessAddress && (
            <p className="text-brown-500">Contact details will be available soon.</p>
          )}
        </div>
      </div>
    </div>
  );
}
