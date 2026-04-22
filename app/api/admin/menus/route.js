import { NextResponse } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase/server';
import { requireAdmin } from '@/lib/admin-guard';

export const runtime = 'nodejs';

export async function POST(req) {
  const guard = await requireAdmin(); if (guard) return guard;
  const b = await req.json().catch(() => null);
  if (!b?.name || !b?.slug || !b?.price_per_person) {
    return NextResponse.json({ error: 'MISSING_FIELDS' }, { status: 400 });
  }

  const supabase = createSupabaseAdminClient();
  const { data, error } = await supabase.from('menus').insert({
    name: b.name, slug: b.slug, description: b.description,
    price_per_person: b.price_per_person,
    course_count: b.course_count,
    cover_image_url: b.cover_image_url,
    is_active: b.is_active !== false,
    sort_order: b.sort_order ?? 0
  }).select('*').single();

  if (error) {
    if (error.code === '23505') return NextResponse.json({ error: 'SLUG_TAKEN' }, { status: 409 });
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ row: data });
}
