import { NextResponse } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase/server';
import { requireAdmin } from '@/lib/admin-guard';

export const runtime = 'nodejs';

export async function PATCH(req, { params }) {
  const guard = await requireAdmin(); if (guard) return guard;
  const b = await req.json().catch(() => ({}));

  const supabase = createSupabaseAdminClient();
  const { data, error } = await supabase.from('menus').update({
    name: b.name, slug: b.slug, description: b.description,
    price_per_person: b.price_per_person,
    course_count: b.course_count,
    cover_image_url: b.cover_image_url,
    is_active: b.is_active,
    sort_order: b.sort_order
  }).eq('id', params.id).select('*').single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ row: data });
}

export async function DELETE(_req, { params }) {
  const guard = await requireAdmin(); if (guard) return guard;
  const supabase = createSupabaseAdminClient();
  const { error } = await supabase.from('menus').delete().eq('id', params.id);
  if (error) {
    if (error.code === '23503')
      return NextResponse.json({ error: 'MENU_IN_USE' }, { status: 409 });
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
