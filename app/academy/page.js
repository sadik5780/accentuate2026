import { createSupabaseAdminClient } from '@/lib/supabase/server';
import { formatINR } from '@/lib/format';

export const metadata = { title: 'Academy' };
export const revalidate = 60;

async function getCourses() {
  const supabase = createSupabaseAdminClient();
  const { data } = await supabase
    .from('academy_courses')
    .select('*').eq('is_active', true)
    .order('created_at', { ascending: false });
  return data || [];
}

export default async function AcademyPage() {
  const courses = await getCourses();
  return (
    <section className="container-x page">
      <div className="page__header">
        <div className="hairline" style={{ margin: '0 auto 1.5rem' }} />
        <div className="page__eyebrow">Academy</div>
        <h1 className="page__title">Learn with us</h1>
      </div>

      {courses.length === 0 ? (
        <div className="text-center text-mute">New workshops coming soon.</div>
      ) : (
        <div className="academy-grid">
          {courses.map(c => (
            <article key={c.id} className="card-tile">
              {c.image_url ? <img src={c.image_url} alt="" className="card-tile__img" /> : null}
              <h2 className="card-tile__title">{c.title}</h2>
              <div className="card-tile__meta">
                {c.duration} {c.price ? ` · ${formatINR(c.price)}` : ''}
              </div>
              {c.description ? <p className="card-tile__body">{c.description}</p> : null}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
