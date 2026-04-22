import { NextResponse } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase/server';
import { requireAdmin } from '@/lib/admin-guard';

export const runtime = 'nodejs';

export async function PATCH(req, { params }) {
  const guard = await requireAdmin(); if (guard) return guard;
  const b = await req.json().catch(() => ({}));

  const patch = {};
  if (typeof b.max_seats === 'number') patch.max_seats = b.max_seats;
  if (typeof b.is_blocked === 'boolean') patch.is_blocked = b.is_blocked;
  if (typeof b.note === 'string')      patch.note = b.note;

  if (Object.keys(patch).length === 0)
    return NextResponse.json({ error: 'NO_FIELDS' }, { status: 400 });

  const supabase = createSupabaseAdminClient();
  const { data, error } = await supabase.from('availability').update(patch)
    .eq('id', params.id).select('*').single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ row: data });
}

export async function DELETE(_req, { params }) {
  const guard = await requireAdmin(); if (guard) return guard;
  const supabase = createSupabaseAdminClient();
  const { data: row } = await supabase.from('availability')
    .select('booked_seats').eq('id', params.id).maybeSingle();
  if (row && row.booked_seats > 0)
    return NextResponse.json({ error: 'HAS_BOOKINGS' }, { status: 409 });

  const { error } = await supabase.from('availability').delete().eq('id', params.id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
