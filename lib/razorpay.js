import Razorpay from 'razorpay';
import crypto from 'node:crypto';

let _instance = null;

export function razorpay() {
  if (_instance) return _instance;
  _instance = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET
  });
  return _instance;
}

/**
 * Verify a checkout callback (order_id + payment_id + signature).
 * Returns true iff the HMAC-SHA256 signature matches.
 */
export function verifyPaymentSignature({ orderId, paymentId, signature }) {
  if (!orderId || !paymentId || !signature) return false;
  const expected = crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');
  // Length-constant comparison
  try {
    return crypto.timingSafeEqual(
      Buffer.from(expected, 'hex'),
      Buffer.from(signature, 'hex')
    );
  } catch {
    return false;
  }
}

/**
 * Create a Razorpay order.
 * @param {object} p
 * @param {number} p.amount  amount in paise
 * @param {string} p.receipt
 * @param {object} [p.notes]
 */
export async function createRazorpayOrder({ amount, receipt, notes = {} }) {
  return razorpay().orders.create({
    amount,
    currency: 'INR',
    receipt,
    payment_capture: 1,
    notes
  });
}
