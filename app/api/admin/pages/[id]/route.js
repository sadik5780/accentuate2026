import { NextResponse } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase/server';
import { requireAdmin } from '@/lib/admin-guard';

export const runtime = 'nodejs';

export async function PATCH(req, { params }) {
  const guard = await requireAdmin(); if (guard) return guard;
  const b = await req.json().catch(() => ({}));

  const supabase = createSupabaseAdminClient();
  const { data, error } = await supabase.from('pages').update({
    slug: b.slug, title: b.title,
    content: b.content ?? undefined,
    hero_image_url: b.hero_image_url,
    meta_title: b.meta_title, meta_description: b.meta_description,
    is_published: b.is_published
  }).eq('id', params.id).select('*').single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ row: data });
}

export async function DELETE(_req, { params }) {
  const guard = await requireAdmin(); if (guard) return guard;
  const supabase = createSupabaseAdminClient();
  const { error } = await supabase.from('pages').delete().eq('id', params.id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
