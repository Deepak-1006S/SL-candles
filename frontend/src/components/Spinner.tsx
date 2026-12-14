export default function Spinner({ className = 'h-6 w-6' }: { className?: string }) {
  return (
    <div
      className={`${className} animate-spin rounded-full border-2 border-beige-300 border-t-gold-500`}
      role="status"
      aria-label="Loading"
    />
  );
}
