import { NextResponse } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase/server';
import { verifyPaymentSignature } from '@/lib/razorpay';

export const runtime = 'nodejs';

export async function POST(req) {
  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: 'INVALID_JSON' }, { status: 400 });

  const { orderId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = body;
  if (!orderId || !razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    return NextResponse.json({ error: 'MISSING_FIELDS' }, { status: 400 });
  }

  const supabase = createSupabaseAdminClient();
  const { data: row } = await supabase
    .from('retail_orders')
    .select('id, product_id, quantity, razorpay_order_id, payment_status')
    .eq('id', orderId).maybeSingle();
  if (!row) return NextResponse.json({ error: 'NOT_FOUND' }, { status: 404 });
  if (row.razorpay_order_id !== razorpay_order_id)
    return NextResponse.json({ error: 'ORDER_MISMATCH' }, { status: 400 });
  if (row.payment_status === 'paid') return NextResponse.json({ ok: true });

  const ok = verifyPaymentSignature({
    orderId: razorpay_order_id,
    paymentId: razorpay_payment_id,
    signature: razorpay_signature
  });
  if (!ok) {
    await supabase.from('retail_orders').update({ payment_status: 'failed' }).eq('id', orderId);
    return NextResponse.json({ error: 'SIGNATURE_INVALID' }, { status: 400 });
  }

  await supabase.from('retail_orders').update({
    payment_status: 'paid',
    razorpay_payment_id
  }).eq('id', orderId);

  // Decrement stock
  const { data: prod } = await supabase.from('retail_products')
    .select('stock').eq('id', row.product_id).maybeSingle();
  if (prod) {
    await supabase.from('retail_products')
      .update({ stock: Math.max(0, prod.stock - row.quantity) })
      .eq('id', row.product_id);
  }

  return NextResponse.json({ ok: true });
}
