import { NextResponse } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase/server';
import { verifyPaymentSignature } from '@/lib/razorpay';

export const runtime = 'nodejs';

export async function POST(req) {
  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: 'INVALID_JSON' }, { status: 400 });

  const { voucherId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = body;
  if (!voucherId || !razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    return NextResponse.json({ error: 'MISSING_FIELDS' }, { status: 400 });
  }

  const supabase = createSupabaseAdminClient();
  const { data: v } = await supabase
    .from('gift_vouchers')
    .select('id, code, razorpay_order_id, payment_status')
    .eq('id', voucherId).maybeSingle();

  if (!v)                              return NextResponse.json({ error: 'NOT_FOUND' }, { status: 404 });
  if (v.razorpay_order_id !== razorpay_order_id)
                                       return NextResponse.json({ error: 'ORDER_MISMATCH' }, { status: 400 });
  if (v.payment_status === 'paid')     return NextResponse.json({ ok: true, code: v.code });

  const ok = verifyPaymentSignature({
    orderId: razorpay_order_id, paymentId: razorpay_payment_id, signature: razorpay_signature
  });
  if (!ok) {
    await supabase.from('gift_vouchers').update({ payment_status: 'failed' }).eq('id', voucherId);
    return NextResponse.json({ error: 'SIGNATURE_INVALID' }, { status: 400 });
  }

  await supabase.from('gift_vouchers').update({
    payment_status: 'paid',
    razorpay_payment_id
  }).eq('id', voucherId);

  return NextResponse.json({ ok: true, code: v.code });
}
