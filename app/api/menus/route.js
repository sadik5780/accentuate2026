import { NextResponse } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase/server';

export async function GET() {
  const supabase = createSupabaseAdminClient();
  const { data, error } = await supabase
    .from('menus')
    .select('id, name, slug, description, price_per_person, course_count, cover_image_url')
    .eq('is_active', true)
    .order('sort_order');

  if (error) return NextResponse.json({ error: 'QUERY_FAILED' }, { status: 500 });
  return NextResponse.json({ menus: data });
}
