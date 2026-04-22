import { NextResponse } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase/server';
import { verifyPaymentSignature } from '@/lib/razorpay';
import { verifyPaymentSchema } from '@/lib/validators';
import { sendBookingConfirmation } from '@/lib/interakt';
import { formatINR, formatDateLong } from '@/lib/format';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * POST /api/bookings/verify-payment
 *
 * Called by the browser after Razorpay checkout succeeds.
 * Steps:
 *   1. Verify HMAC signature (server-side, never trust client)
 *   2. Flip booking → confirmed / paid
 *   3. Fire WhatsApp confirmation (best-effort; failure does NOT fail the request)
 *   4. On signature failure: mark booking failed, release seats
 */
export async function POST(req) {
  let body;
  try { body = await req.json(); }
  catch { return NextResponse.json({ error: 'INVALID_JSON' }, { status: 400 }); }

  const parsed = verifyPaymentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'VALIDATION_FAILED', issues: parsed.error.issues },
      { status: 400 }
    );
  }
  const {
    bookingId,
    razorpay_order_id: orderId,
    razorpay_payment_id: paymentId,
    razorpay_signature: signature
  } = parsed.data;

  const supabase = createSupabaseAdminClient();

  // Load booking + menu name
  const { data: booking, error: loadErr } = await supabase
    .from('bookings')
    .select(`
      id, reference_code, customer_name, customer_email, customer_phone,
      date, slot, guests_count, guest_names, total_amount,
      razorpay_order_id, payment_status, status,
      menus ( name )
    `)
    .eq('id', bookingId)
    .maybeSingle();

  if (loadErr || !booking) {
    return NextResponse.json({ error: 'BOOKING_NOT_FOUND' }, { status: 404 });
  }
  if (booking.razorpay_order_id !== orderId) {
    return NextResponse.json({ error: 'ORDER_MISMATCH' }, { status: 400 });
  }
  if (booking.payment_status === 'paid') {
    return NextResponse.json({ ok: true, alreadyPaid: true, referenceCode: booking.reference_code });
  }

  // 1. verify signature
  const ok = verifyPaymentSignature({ orderId, paymentId, signature });
  if (!ok) {
    await supabase.from('bookings').update({
      payment_status: 'failed',
      status: 'cancelled',
      razorpay_payment_id: paymentId,
      razorpay_signature: signature
    }).eq('id', bookingId);
    await supabase.rpc('release_seats', {
      p_date: booking.date, p_slot: booking.slot, p_seats: booking.guests_count
    });
    return NextResponse.json({ error: 'SIGNATURE_INVALID' }, { status: 400 });
  }

  // 2. confirm
  const { error: updErr } = await supabase.from('bookings').update({
    payment_status: 'paid',
    status: 'confirmed',
    razorpay_payment_id: paymentId,
    razorpay_signature: signature
  }).eq('id', bookingId);

  if (updErr) {
    return NextResponse.json({ error: 'UPDATE_FAILED', detail: updErr.message }, { status: 500 });
  }

  // 3. WhatsApp — best-effort, never fail the booking on a messaging error
  try {
    await sendBookingConfirmation({
      phone:         booking.customer_phone,
      customerName:  booking.customer_name,
      referenceCode: booking.reference_code,
      dateLabel:     formatDateLong(booking.date),
      slot:          booking.slot,
      menuName:      booking.menus?.name || 'Chef\'s Menu',
      guestCount:    booking.guests_count,
      guestNames:    booking.guest_names,
      totalLabel:    formatINR(booking.total_amount)
    });
  } catch (e) {
    console.error('[interakt] booking confirmation failed', e?.body || e?.message || e);
  }

  return NextResponse.json({
    ok: true,
    referenceCode: booking.reference_code
  });
}
