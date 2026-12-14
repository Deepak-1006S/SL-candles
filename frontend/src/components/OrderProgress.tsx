import { Check, X } from 'lucide-react';
import type { OrderStatus } from '../types';

const STEPS: OrderStatus[] = ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered'];

export default function OrderProgress({ status }: { status: OrderStatus }) {
  if (status === 'Cancelled') {
    return (
      <div className="flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-red-700">
        <X className="h-5 w-5 flex-shrink-0" />
        <span className="text-sm font-medium">This order has been cancelled.</span>
      </div>
    );
  }

  const currentIndex = STEPS.indexOf(status);

  return (
    <div className="flex items-center">
      {STEPS.map((step, index) => {
        const done = index <= currentIndex;
        const isLast = index === STEPS.length - 1;
        return (
          <div key={step} className={`flex items-center ${isLast ? '' : 'flex-1'}`}>
            <div className="flex flex-col items-center gap-2">
              <div
                className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full border-2 text-xs font-semibold transition-colors ${
                  done
                    ? 'border-gold-500 bg-gold-500 text-white'
                    : 'border-beige-300 bg-white text-brown-400'
                }`}
              >
                {done ? <Check className="h-4 w-4" /> : index + 1}
              </div>
              <span
                className={`hidden text-center text-[11px] font-medium sm:block ${
                  done ? 'text-brown-800' : 'text-brown-400'
                }`}
              >
                {step}
              </span>
            </div>
            {!isLast && (
              <div
                className={`mx-1 h-0.5 flex-1 rounded transition-colors sm:mx-2 ${
                  index < currentIndex ? 'bg-gold-500' : 'bg-beige-300'
                }`}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
