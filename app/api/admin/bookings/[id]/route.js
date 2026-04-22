import { NextResponse } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase/server';
import { requireAdmin } from '@/lib/admin-guard';

export const runtime = 'nodejs';

const ALLOWED = new Set(['pending', 'confirmed', 'cancelled', 'completed']);

export async function PATCH(req, { params }) {
  const guard = await requireAdmin(); if (guard) return guard;

  const body = await req.json().catch(() => null);
  if (!body || !ALLOWED.has(body.status)) {
    return NextResponse.json({ error: 'INVALID_STATUS' }, { status: 400 });
  }

  const supabase = createSupabaseAdminClient();
  const { data: booking } = await supabase
    .from('bookings').select('id, date, slot, guests_count, status')
    .eq('id', params.id).maybeSingle();
  if (!booking) return NextResponse.json({ error: 'NOT_FOUND' }, { status: 404 });

  // Cancellation should free seats. Re-confirming after a cancel should re-reserve.
  if (body.status === 'cancelled' && booking.status !== 'cancelled') {
    await supabase.rpc('release_seats', {
      p_date: booking.date, p_slot: booking.slot, p_seats: booking.guests_count
    });
  }
  if (body.status === 'confirmed' && booking.status === 'cancelled') {
    const { error: rerr } = await supabase.rpc('reserve_seats', {
      p_date: booking.date, p_slot: booking.slot, p_seats: booking.guests_count
    });
    if (rerr) return NextResponse.json({ error: 'NO_SEATS_TO_RECONFIRM' }, { status: 409 });
  }

  const { error } = await supabase.from('bookings').update({ status: body.status }).eq('id', params.id);
  if (error) return NextResponse.json({ error: 'UPDATE_FAILED' }, { status: 500 });

  return NextResponse.json({ ok: true });
}
