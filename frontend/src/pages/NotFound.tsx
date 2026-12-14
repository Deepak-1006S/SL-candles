import { Link } from 'react-router-dom';
import { Flame } from 'lucide-react';
import Seo from '../components/Seo';

export default function NotFound() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center px-4 text-center">
      <Seo title="Page Not Found" />
      <Flame className="mb-4 h-14 w-14 text-gold-400" />
      <h1 className="font-display text-4xl font-semibold text-brown-800">404</h1>
      <p className="mt-2 text-brown-600">The page you're looking for doesn't exist.</p>
      <Link to="/" className="btn-primary mt-6">
        Back to Home
      </Link>
    </div>
  );
}
