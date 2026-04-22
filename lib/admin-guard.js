import { NextResponse } from 'next/server';
import { getCurrentAdmin } from '@/lib/supabase/server';

/**
 * Use at the top of every admin API route.
 *   const guard = await requireAdmin(); if (guard) return guard;
 */
export async function requireAdmin() {
  const admin = await getCurrentAdmin();
  if (!admin) return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 });
  return null;
}
