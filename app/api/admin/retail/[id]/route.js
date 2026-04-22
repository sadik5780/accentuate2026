import { NextResponse } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase/server';
import { requireAdmin } from '@/lib/admin-guard';

export const runtime = 'nodejs';

export async function PATCH(req, { params }) {
  const guard = await requireAdmin(); if (guard) return guard;
  const b = await req.json().catch(() => ({}));
  const supabase = createSupabaseAdminClient();
  const { data, error } = await supabase.from('retail_products').update({
    name: b.name, slug: b.slug, description: b.description,
    price: b.price, image_url: b.image_url,
    stock: b.stock, max_per_user: b.max_per_user,
    is_active: b.is_active
  }).eq('id', params.id).select('*').single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ row: data });
}

export async function DELETE(_req, { params }) {
  const guard = await requireAdmin(); if (guard) return guard;
  const supabase = createSupabaseAdminClient();
  const { error } = await supabase.from('retail_products').delete().eq('id', params.id);
  if (error) {
    if (error.code === '23503')
      return NextResponse.json({ error: 'PRODUCT_IN_USE' }, { status: 409 });
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
