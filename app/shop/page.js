import { createSupabaseAdminClient } from '@/lib/supabase/server';
import ShopList from '@/components/ShopList';
import RazorpayScript from '@/components/RazorpayScript';

export const metadata = { title: 'Shop' };
export const revalidate = 60;

async function getProducts() {
  const supabase = createSupabaseAdminClient();
  const { data } = await supabase
    .from('retail_products')
    .select('id, name, slug, description, price, image_url, stock, max_per_user')
    .eq('is_active', true);
  return data || [];
}

export default async function ShopPage() {
  const products = await getProducts();
  return (
    <>
      <RazorpayScript />
      <section className="container-x page">
        <div className="page__header">
          <div className="hairline" style={{ margin: '0 auto 1.5rem' }} />
          <div className="page__eyebrow">Shop</div>
          <h1 className="page__title">Retail · Pickup only</h1>
          <p className="page__lead">
            Small batches, limited per guest. Collect from our kitchen.
          </p>
        </div>
        <ShopList products={products} />
      </section>
    </>
  );
}
