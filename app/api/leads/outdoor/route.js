import { NextResponse } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase/server';

export const runtime = 'nodejs';

export async function POST(req) {
  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: 'INVALID_JSON' }, { status: 400 });

  if (!body.full_name || !body.email || !body.phone) {
    return NextResponse.json({ error: 'MISSING_FIELDS' }, { status: 400 });
  }

  const supabase = createSupabaseAdminClient();
  const { error } = await supabase.from('outdoor_event_requests').insert({
    full_name:    body.full_name,
    email:        body.email,
    phone:        body.phone,
    event_date:   body.event_date   || null,
    guests_count: body.guests_count || null,
    location:     body.location     || null,
    message:      body.message      || null
  });
  if (error) return NextResponse.json({ error: 'INSERT_FAILED' }, { status: 500 });
  return NextResponse.json({ ok: true });
}
