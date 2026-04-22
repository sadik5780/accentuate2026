import { NextResponse } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase/server';

export const runtime = 'nodejs';

export async function POST(req) {
  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: 'INVALID_JSON' }, { status: 400 });

  const required = ['full_name','email','phone'];
  for (const k of required) {
    if (!body[k] || String(body[k]).trim().length < 2) {
      return NextResponse.json({ error: `MISSING_${k.toUpperCase()}` }, { status: 400 });
    }
  }

  const supabase = createSupabaseAdminClient();
  const { error } = await supabase.from('career_applications').insert({
    opening_id:   body.opening_id || null,
    full_name:    body.full_name,
    email:        body.email,
    phone:        body.phone,
    resume_url:   body.resume_url || null,
    cover_letter: body.cover_letter || null
  });
  if (error) return NextResponse.json({ error: 'INSERT_FAILED' }, { status: 500 });
  return NextResponse.json({ ok: true });
}
