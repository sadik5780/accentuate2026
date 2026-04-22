import Link from 'next/link';
import { createSupabaseAdminClient } from '@/lib/supabase/server';
import { formatINR } from '@/lib/format';

export const metadata = { title: 'Menus' };
export const revalidate = 60;

async function getMenus() {
  const supabase = createSupabaseAdminClient();
  const { data } = await supabase
    .from('menus')
    .select('id, name, slug, description, price_per_person, course_count, cover_image_url')
    .eq('is_active', true)
    .order('sort_order');
  return data || [];
}

export default async function MenuPage() {
  const menus = await getMenus();
  return (
    <section className="container-x page">
      <div className="page__header">
        <div className="hairline" style={{ margin: '0 auto 1.5rem' }} />
        <div className="page__eyebrow">Menus</div>
        <h1 className="page__title">Curated by the chef</h1>
      </div>

      <div className="menu-grid">
        {menus.map(m => (
          <div key={m.id} className="menu-card">
            {m.cover_image_url ? <img src={m.cover_image_url} alt="" className="menu-card__cover" /> : null}
            <div className="menu-card__head">
              <div>
                <h2 className="menu-card__title">{m.name}</h2>
                {m.course_count ? (
                  <div className="eyebrow" style={{ marginTop: 8 }}>{m.course_count} courses</div>
                ) : null}
              </div>
              <div>
                <div className="menu-card__price">{formatINR(m.price_per_person)}</div>
                <div className="menu-card__per">per person</div>
              </div>
            </div>
            {m.description ? <p className="menu-card__desc">{m.description}</p> : null}
          </div>
        ))}
      </div>

      <div className="text-center" style={{ marginTop: '3.5rem' }}>
        <Link href="/reservation" className="btn btn--primary">Reserve a Table</Link>
      </div>
    </section>
  );
}
