/**
 * Interakt WhatsApp client.
 *
 * Interakt uses pre-approved message templates. Create one called
 * `booking_confirmation` in the Interakt dashboard with body variables
 * in this order:
 *   {{1}} customer name
 *   {{2}} reference code
 *   {{3}} date (e.g. 12 May 2026)
 *   {{4}} slot
 *   {{5}} menu name
 *   {{6}} guest count
 *   {{7}} guest names (comma joined)
 *   {{8}} total (e.g. ₹10,000)
 *
 * Docs: https://www.interakt.shop/resource-center/send-whatsapp-messages-using-interakt-api/
 */

const INTERAKT_ENDPOINT = 'https://api.interakt.ai/v1/public/message/';

function normalisePhone(raw) {
  // Strip non-digits. Default to India (+91) if 10 digits given.
  const digits = String(raw || '').replace(/\D/g, '');
  if (digits.length === 10) return { countryCode: '+91', phoneNumber: digits };
  if (digits.length > 10) {
    const cc = digits.slice(0, digits.length - 10);
    const n  = digits.slice(-10);
    return { countryCode: `+${cc}`, phoneNumber: n };
  }
  throw new Error('INVALID_PHONE');
}

async function interaktRequest(payload) {
  const res = await fetch(INTERAKT_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Basic ${process.env.INTERAKT_API_KEY}`
    },
    body: JSON.stringify(payload)
  });
  const text = await res.text();
  let body; try { body = JSON.parse(text); } catch { body = { raw: text }; }
  if (!res.ok || body?.result === false) {
    const err = new Error('INTERAKT_REQUEST_FAILED');
    err.status = res.status;
    err.body = body;
    throw err;
  }
  return body;
}

export async function sendBookingConfirmation({
  phone,
  customerName,
  referenceCode,
  dateLabel,
  slot,
  menuName,
  guestCount,
  guestNames,
  totalLabel
}) {
  const { countryCode, phoneNumber } = normalisePhone(phone);

  return interaktRequest({
    countryCode,
    phoneNumber,
    type: 'Template',
    callbackData: referenceCode,
    template: {
      name: process.env.INTERAKT_BOOKING_TEMPLATE || 'booking_confirmation',
      languageCode: process.env.INTERAKT_TEMPLATE_LANGUAGE || 'en',
      bodyValues: [
        customerName,
        referenceCode,
        dateLabel,
        slot,
        menuName,
        String(guestCount),
        Array.isArray(guestNames) ? guestNames.join(', ') : String(guestNames || ''),
        totalLabel
      ]
    }
  });
}
