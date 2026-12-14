import crypto from 'crypto';

/**
 * Generates a human-friendly, unique order number such as SLHC-20261212-7F3K9.
 * Not sequential/guessable, so it can be safely combined with a phone number
 * for order tracking without leaking volume information.
 */
export function generateOrderNumber() {
  const date = new Date();
  const datePart = `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}${String(
    date.getDate()
  ).padStart(2, '0')}`;
  const randomPart = crypto.randomBytes(4).toString('hex').toUpperCase().slice(0, 5);
  return `SLHC-${datePart}-${randomPart}`;
}
