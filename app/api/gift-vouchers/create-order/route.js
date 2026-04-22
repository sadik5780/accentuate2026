import { NextResponse } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase/server';
import { createRazorpayOrder } from '@/lib/razorpay';

export const runtime = 'nodejs';

export async function POST(req) {
  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: 'INVALID_JSON' }, { status: 400 });

  const amount = Number(body.amount);
  if (!Number.isInteger(amount) || amount < 50000) {
    return NextResponse.json({ error: 'AMOUNT_TOO_LOW' }, { status: 400 });
  }
  if (!body.purchaser_name || !body.purchaser_email) {
    return NextResponse.json({ error: 'MISSING_FIELDS' }, { status: 400 });
  }

  const supabase = createSupabaseAdminClient();
  let order;
  try {
    order = await createRazorpayOrder({
      amount, receipt: `gv_${Date.now()}`,
      notes: { kind: 'gift_voucher', purchaser: body.purchaser_email }
    });
  } catch {
    return NextResponse.json({ error: 'RAZORPAY_FAILED' }, { status: 502 });
  }

  const { data: voucher, error } = await supabase.from('gift_vouchers').insert({
    amount,
    purchaser_name:  body.purchaser_name,
    purchaser_email: body.purchaser_email,
    recipient_name:  body.recipient_name  || null,
    recipient_email: body.recipient_email || null,
    message:         body.message || null,
    razorpay_order_id: order.id
  }).select('id, code').single();

  if (error) return NextResponse.json({ error: 'INSERT_FAILED' }, { status: 500 });

  return NextResponse.json({
    voucherId: voucher.id,
    order: { id: order.id, amount: order.amount, currency: order.currency },
    keyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID
  });
}
