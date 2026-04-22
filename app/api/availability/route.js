import { NextResponse } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase/server';

export const runtime = 'nodejs';

/**
 * GET /api/availability?date=YYYY-MM-DD
 *
 * Returns the open slots for that date (max_seats > booked_seats,
 * not blocked). Returned fields match what the booking form needs.
 */
export async function GET(req) {
  const { searchParams } = new URL(req.url);
  const date = searchParams.get('date');
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return NextResponse.json({ error: 'INVALID_DATE' }, { status: 400 });
  }

  const supabase = createSupabaseAdminClient();
  const { data, error } = await supabase
    .from('availability')
    .select('slot, max_seats, booked_seats, is_blocked')
    .eq('date', date)
    .order('slot');

  if (error) return NextResponse.json({ error: 'QUERY_FAILED' }, { status: 500 });

  const slots = (data || [])
    .filter(r => !r.is_blocked && r.max_seats - r.booked_seats > 0)
    .map(r => ({
      slot: r.slot,
      seatsLeft: r.max_seats - r.booked_seats
    }));

  return NextResponse.json({ date, slots });
}
