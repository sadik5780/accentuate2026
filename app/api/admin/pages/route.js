import { NextResponse } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase/server';
import { requireAdmin } from '@/lib/admin-guard';

export const runtime = 'nodejs';

export async function POST(req) {
  const guard = await requireAdmin(); if (guard) return guard;
  const b = await req.json().catch(() => null);
  if (!b?.slug || !b?.title) return NextResponse.json({ error: 'MISSING_FIELDS' }, { status: 400 });

  const supabase = createSupabaseAdminClient();
  const { data, error } = await supabase.from('pages').insert({
    slug: b.slug, title: b.title,
    content: b.content || {},
    hero_image_url: b.hero_image_url,
    meta_title: b.meta_title, meta_description: b.meta_description,
    is_published: b.is_published !== false
  }).select('*').single();

  if (error) {
    if (error.code === '23505') return NextResponse.json({ error: 'SLUG_TAKEN' }, { status: 409 });
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ row: data });
}
