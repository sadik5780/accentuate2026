import { NextResponse } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase/server';
import { requireAdmin } from '@/lib/admin-guard';

export const runtime = 'nodejs';

export async function POST(req) {
  const guard = await requireAdmin(); if (guard) return guard;

  const b = await req.json().catch(() => null);
  if (!b || !b.date || !b.slot || !Number.isFinite(Number(b.max_seats))) {
    return NextResponse.json({ error: 'MISSING_FIELDS' }, { status: 400 });
  }

  const supabase = createSupabaseAdminClient();
  const { data, error } = await supabase.from('availability').insert({
    date: b.date, slot: b.slot,
    max_seats: Number(b.max_seats),
    note: b.note || null
  }).select('*').single();

  if (error) {
    if (error.code === '23505')
      return NextResponse.json({ error: 'DUPLICATE_SLOT' }, { status: 409 });
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ row: data });
}
