import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Flame, Instagram, Leaf, Quote, Sparkles, Truck } from 'lucide-react';
import { fetchProducts } from '../api/products';
import type { Product } from '../types';
import ProductCard from '../components/ProductCard';
import ProductGridSkeleton from '../components/ProductGridSkeleton';
import Seo from '../components/Seo';
import { useSettings } from '../context/SettingsContext';

const TESTIMONIALS = [
  {
    name: 'Priya R.',
    text: 'The Bloom Rose candle looks even prettier in person. Burns evenly and the fragrance isn’t overpowering — perfect for my living room.',
  },
  {
    name: 'Ananya K.',
    text: 'Ordered the Sweetheart Candle duo for an anniversary gift. Beautifully packaged and the delivery was quick. Will be back for more!',
  },
  {
    name: 'Meera S.',
    text: 'I love that these are genuinely handmade. You can tell from the finish and the scent throw. My new favorite candle brand.',
  },
];

export default function Home() {
  const [featured, setFeatured] = useState<Product[]>([]);
  const [bestSellers, setBestSellers] = useState<Product[]>([]);
  const [newArrivals, setNewArrivals] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const { settings } = useSettings();

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      fetchProducts({ featured: true, limit: 4 }),
      fetchProducts({ bestSeller: true, limit: 4 }),
      fetchProducts({ newArrival: true, limit: 4 }),
    ])
      .then(([featuredRes, bestRes, newRes]) => {
        if (!active) return;
        setFeatured(featuredRes.items);
        setBestSellers(bestRes.items);
        setNewArrivals(newRes.items);
      })
      .catch(() => {
        // Homepage degrades gracefully to showing no sections if the API
        // is unreachable; the user can still navigate to /shop.
      })
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  return (
    <div>
      <Seo
        title="Premium Handcrafted Candles"
        description="Hand-poured soy candles crafted with love. Shop jar candles, floral candles, decorative candles and gift sets from SL Handmade Candles."
      />

      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-b from-cream-200 via-cream-100 to-ivory">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-2 lg:px-8 lg:py-32">
          <div className="fade-in text-center lg:text-left">
            <span className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/70 px-4 py-1.5 text-xs font-medium uppercase tracking-widest text-gold-600">
              <Sparkles className="h-3.5 w-3.5" /> Handcrafted in small batches
            </span>
            <h1 className="font-display text-4xl font-semibold leading-tight text-brown-800 sm:text-5xl lg:text-6xl">
              {settings.businessName}
            </h1>
            <p className="mx-auto mt-4 max-w-md text-lg text-brown-600 lg:mx-0">{settings.tagline}</p>
            <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-center lg:justify-start">
              <Link to="/shop" className="btn-primary w-full sm:w-auto">
                Shop Now <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/about" className="btn-secondary w-full sm:w-auto">
                Our Story
              </Link>
            </div>
          </div>
          <div className="relative mx-auto aspect-square w-full max-w-md overflow-hidden rounded-xl2 shadow-soft lg:max-w-none">
            {featured[0]?.images[0]?.url ? (
              <img
                src={featured[0].images[0].url}
                alt={featured[0].name}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-beige-200">
                <Flame className="h-16 w-16 text-gold-400" />
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Value props */}
      <section className="border-y border-beige-200 bg-white">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 py-10 sm:grid-cols-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Leaf className="h-6 w-6 flex-shrink-0 text-gold-500" />
            <div>
              <p className="font-medium text-brown-800">Natural Soy Wax</p>
              <p className="text-sm text-brown-500">Clean-burning & long-lasting</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Flame className="h-6 w-6 flex-shrink-0 text-gold-500" />
            <div>
              <p className="font-medium text-brown-800">Hand-Poured</p>
              <p className="text-sm text-brown-500">Crafted in small batches</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Truck className="h-6 w-6 flex-shrink-0 text-gold-500" />
            <div>
              <p className="font-medium text-brown-800">Pan-India Delivery</p>
              <p className="text-sm text-brown-500">
                Free shipping above {settings.currency === 'INR' ? '₹' : ''}
                {settings.freeShippingThreshold}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Featured */}
      {(loading || featured.length > 0) && (
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="mb-8 flex items-end justify-between">
            <h2 className="section-heading">Featured Collection</h2>
            <Link to="/shop" className="hidden text-sm font-medium text-gold-600 hover:underline sm:inline">
              View all
            </Link>
          </div>
          {loading ? (
            <ProductGridSkeleton count={4} />
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-6 lg:grid-cols-4">
              {featured.map((p) => (
                <ProductCard key={p._id} product={p} />
              ))}
            </div>
          )}
        </section>
      )}

      {/* Best sellers */}
      {!loading && bestSellers.length > 0 && (
        <section className="bg-cream-100 py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mb-8 flex items-end justify-between">
              <h2 className="section-heading">Best Sellers</h2>
              <Link to="/shop?bestSeller=true" className="hidden text-sm font-medium text-gold-600 hover:underline sm:inline">
                View all
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-6 lg:grid-cols-4">
              {bestSellers.map((p) => (
                <ProductCard key={p._id} product={p} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* New arrivals */}
      {!loading && newArrivals.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="mb-8 flex items-end justify-between">
            <h2 className="section-heading">New Arrivals</h2>
            <Link to="/shop?newArrival=true" className="hidden text-sm font-medium text-gold-600 hover:underline sm:inline">
              View all
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-6 lg:grid-cols-4">
            {newArrivals.map((p) => (
              <ProductCard key={p._id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* About teaser */}
      <section className="bg-brown-800 py-16 text-cream-100">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
          <div>
            <h2 className="font-display text-3xl font-semibold sm:text-4xl">About {settings.businessName}</h2>
            <p className="mt-4 leading-relaxed text-cream-200">
              Every candle is hand-poured in small batches using premium soy wax and thoughtfully chosen
              fragrances. From our hands to your home, we pour care into every piece so it can bring warmth,
              light, and a little bit of luxury to your everyday moments.
            </p>
            <Link to="/about" className="btn-gold mt-6 inline-flex">
              Learn More <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="aspect-square overflow-hidden rounded-xl2 bg-brown-700" />
            <div className="mt-8 aspect-square overflow-hidden rounded-xl2 bg-brown-700" />
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <h2 className="section-heading mb-10 text-center">What Our Customers Say</h2>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
          {TESTIMONIALS.map((t) => (
            <div key={t.name} className="card p-6">
              <Quote className="mb-3 h-6 w-6 text-gold-400" />
              <p className="text-sm leading-relaxed text-brown-600">&ldquo;{t.text}&rdquo;</p>
              <p className="mt-4 text-sm font-semibold text-brown-800">{t.name}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Instagram */}
      {settings.instagramUrl && (
        <section className="bg-cream-100 py-14">
          <div className="mx-auto max-w-3xl px-4 text-center sm:px-6 lg:px-8">
            <Instagram className="mx-auto mb-3 h-8 w-8 text-gold-500" />
            <h2 className="font-display text-2xl font-semibold text-brown-800">Follow us on Instagram</h2>
            <p className="mt-2 text-brown-600">See behind-the-scenes of every pour, plus new launches first.</p>
            <a
              href={settings.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary mt-5 inline-flex"
            >
              @{settings.businessName.replace(/\s+/g, '')}
            </a>
          </div>
        </section>
      )}

      {/* Newsletter */}
      <section className="border-t border-beige-200 bg-white py-14">
        <div className="mx-auto max-w-2xl px-4 text-center sm:px-6 lg:px-8">
          <h2 className="font-display text-2xl font-semibold text-brown-800">Join Our Newsletter</h2>
          <p className="mt-2 text-brown-600">Be the first to know about new collections and offers.</p>
          <NewsletterForm />
        </div>
      </section>
    </div>
  );
}

function NewsletterForm() {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    // No backend newsletter service is configured yet; we simply confirm
    // interest locally rather than pretending to submit to a real list.
    setSubmitted(true);
  };

  if (submitted) {
    return <p className="mt-5 text-sm font-medium text-gold-600">Thanks! We&apos;ll be in touch soon.</p>;
  }

  return (
    <form onSubmit={handleSubmit} className="mx-auto mt-5 flex max-w-md flex-col gap-2 sm:flex-row">
      <input
        type="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="Enter your email"
        className="input-field"
      />
      <button type="submit" className="btn-primary whitespace-nowrap">
        Subscribe
      </button>
    </form>
  );
}
