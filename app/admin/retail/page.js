import { createSupabaseAdminClient } from '@/lib/supabase/server';
import RetailManager from '@/components/admin/RetailManager';

export const dynamic = 'force-dynamic';

export default async function Page() {
  const s = createSupabaseAdminClient();
  const { data: products } = await s.from('retail_products').select('*').order('name');
  const { data: orders   } = await s.from('retail_orders')
    .select('id, customer_name, customer_email, product_id, quantity, total_amount, payment_status, pickup_date, created_at')
    .order('created_at', { ascending: false }).limit(100);

  return (
    <div>
      <h1 className="admin__title">Retail Shop</h1>
      <RetailManager initialProducts={products || []} orders={orders || []} />
    </div>
  );
}
