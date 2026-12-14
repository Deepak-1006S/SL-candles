import type { LucideIcon } from 'lucide-react';
import { PackageSearch } from 'lucide-react';

interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: React.ReactNode;
}

export default function EmptyState({ icon: Icon = PackageSearch, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl2 border border-dashed border-beige-300 bg-cream-50 px-6 py-16 text-center">
      <Icon className="mb-4 h-12 w-12 text-gold-400" />
      <h3 className="font-display text-xl font-semibold text-brown-800">{title}</h3>
      {description && <p className="mt-1.5 max-w-sm text-sm text-brown-500">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
