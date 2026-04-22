import { NextResponse } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase/server';
import { createRazorpayOrder } from '@/lib/razorpay';

export const runtime = 'nodejs';

/**
 * POST /api/retail/create-order
 * Enforces max_per_user by summing prior PAID orders + this one,
 * per customer_email + product.
 */
export async function POST(req) {
  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: 'INVALID_JSON' }, { status: 400 });

  const { productId, quantity, customer_name, customer_email, customer_phone, pickup_date } = body;
  if (!productId || !quantity || !customer_name || !customer_email || !customer_phone) {
    return NextResponse.json({ error: 'MISSING_FIELDS' }, { status: 400 });
  }
  const qty = Math.max(1, Number(quantity) | 0);

  const supabase = createSupabaseAdminClient();

  const { data: product } = await supabase
    .from('retail_products')
    .select('id, name, price, stock, max_per_user, is_active')
    .eq('id', productId).maybeSingle();
  if (!product || !product.is_active) return NextResponse.json({ error: 'NOT_FOUND' }, { status: 404 });
  if (product.stock < qty)            return NextResponse.json({ error: 'OUT_OF_STOCK' }, { status: 409 });

  // prior purchases by this email for this product
  const { data: prior } = await supabase
    .from('retail_orders')
    .select('quantity')
    .eq('product_id', productId)
    .eq('customer_email', customer_email)
    .eq('payment_status', 'paid');
  const priorQty = (prior || []).reduce((s, r) => s + r.quantity, 0);
  if (priorQty + qty > product.max_per_user) {
    return NextResponse.json({ error: 'LIMIT_EXCEEDED' }, { status: 409 });
  }

  const amount = product.price * qty;

  let order;
  try {
    order = await createRazorpayOrder({
      amount, receipt: `rt_${Date.now()}`,
      notes: { kind: 'retail', product_id: productId, email: customer_email }
    });
  } catch {
    return NextResponse.json({ error: 'RAZORPAY_FAILED' }, { status: 502 });
  }

  const { data: row, error } = await supabase.from('retail_orders').insert({
    product_id:        productId,
    quantity:          qty,
    unit_price:        product.price,
    total_amount:      amount,
    customer_name, customer_email, customer_phone,
    pickup_date:       pickup_date || null,
    razorpay_order_id: order.id
  }).select('id').single();
  if (error) return NextResponse.json({ error: 'INSERT_FAILED' }, { status: 500 });

  return NextResponse.json({
    orderId: row.id,
    order: { id: order.id, amount: order.amount, currency: order.currency },
    keyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID
  });
}
