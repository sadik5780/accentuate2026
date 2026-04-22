import { NextResponse } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase/server';
import { createRazorpayOrder } from '@/lib/razorpay';
import { createOrderSchema } from '@/lib/validators';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * POST /api/bookings/create-order
 *
 * 1. Validate input
 * 2. Load the menu (price source of truth — never trust client price)
 * 3. Reserve seats atomically (db raises NOT_ENOUGH_SEATS / SLOT_BLOCKED)
 * 4. Create a Razorpay order
 * 5. Insert booking row (pending / pending)
 * 6. Return { bookingId, order, keyId, amount } for checkout
 *
 * On any step failure after seats are reserved, we release them.
 */
export async function POST(req) {
  let body;
  try { body = await req.json(); }
  catch { return NextResponse.json({ error: 'INVALID_JSON' }, { status: 400 }); }

  const parsed = createOrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'VALIDATION_FAILED', issues: parsed.error.issues },
      { status: 400 }
    );
  }
  const { menuId, date, slot, guestsCount, guestNames, customer, specialRequests } = parsed.data;

  const supabase = createSupabaseAdminClient();

  // 2. menu
  const { data: menu, error: menuErr } = await supabase
    .from('menus')
    .select('id, name, price_per_person, is_active')
    .eq('id', menuId)
    .maybeSingle();
  if (menuErr || !menu || !menu.is_active) {
    return NextResponse.json({ error: 'MENU_NOT_FOUND' }, { status: 404 });
  }

  const pricePerPerson = menu.price_per_person;
  const totalAmount    = pricePerPerson * guestsCount;

  // 3. reserve seats
  const { error: reserveErr } = await supabase.rpc('reserve_seats', {
    p_date: date, p_slot: slot, p_seats: guestsCount
  });
  if (reserveErr) {
    const msg = reserveErr.message || '';
    if (msg.includes('NOT_ENOUGH_SEATS')) return NextResponse.json({ error: 'NOT_ENOUGH_SEATS' }, { status: 409 });
    if (msg.includes('SLOT_BLOCKED'))     return NextResponse.json({ error: 'SLOT_BLOCKED' },     { status: 409 });
    if (msg.includes('SLOT_NOT_AVAILABLE'))return NextResponse.json({ error: 'SLOT_NOT_AVAILABLE'},{ status: 409 });
    return NextResponse.json({ error: 'RESERVE_FAILED', detail: msg }, { status: 500 });
  }

  // 4. Razorpay order
  let order;
  try {
    order = await createRazorpayOrder({
      amount: totalAmount,
      receipt: `bk_${Date.now()}`,
      notes: {
        menu_id: menu.id,
        date, slot,
        guests: String(guestsCount),
        email: customer.email
      }
    });
  } catch (e) {
    await supabase.rpc('release_seats', { p_date: date, p_slot: slot, p_seats: guestsCount });
    return NextResponse.json({ error: 'RAZORPAY_ORDER_FAILED' }, { status: 502 });
  }

  // 5. booking row
  const { data: booking, error: insertErr } = await supabase
    .from('bookings').insert({
      customer_name:    customer.name,
      customer_email:   customer.email,
      customer_phone:   customer.phone,
      date, slot,
      guests_count:     guestsCount,
      guest_names:      guestNames,
      menu_id:          menu.id,
      price_per_person: pricePerPerson,
      total_amount:     totalAmount,
      razorpay_order_id: order.id,
      payment_status:   'pending',
      status:           'pending',
      special_requests: specialRequests || null
    })
    .select('id, reference_code')
    .single();

  if (insertErr) {
    await supabase.rpc('release_seats', { p_date: date, p_slot: slot, p_seats: guestsCount });
    return NextResponse.json({ error: 'BOOKING_INSERT_FAILED', detail: insertErr.message }, { status: 500 });
  }

  return NextResponse.json({
    bookingId:    booking.id,
    referenceCode: booking.reference_code,
    order: { id: order.id, amount: order.amount, currency: order.currency },
    keyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
    menuName: menu.name
  });
}
