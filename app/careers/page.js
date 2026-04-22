import { createSupabaseAdminClient } from '@/lib/supabase/server';
import CareerApplyForm from '@/components/CareerApplyForm';

export const metadata = { title: 'Careers' };
export const revalidate = 60;

async function getOpenings() {
  const supabase = createSupabaseAdminClient();
  const { data } = await supabase
    .from('career_openings').select('*').eq('is_open', true)
    .order('created_at', { ascending: false });
  return data || [];
}

export default async function CareersPage() {
  const openings = await getOpenings();
  return (
    <section className="container-x page">
      <div className="page__header">
        <div className="hairline" style={{ margin: '0 auto 1.5rem' }} />
        <div className="page__eyebrow">Careers</div>
        <h1 className="page__title">Work with us</h1>
      </div>

      <div className="careers-list" style={{ marginBottom: '4rem' }}>
        {openings.length === 0 ? (
          <p className="text-center text-mute">No openings right now. Leave your details below and we'll be in touch.</p>
        ) : openings.map(o => (
          <div key={o.id} className="card-tile">
            <h2 className="card-tile__title">{o.title}</h2>
            <div className="card-tile__meta">{[o.location, o.employment_type].filter(Boolean).join(' · ')}</div>
            {o.description ? <p className="card-tile__body">{o.description}</p> : null}
          </div>
        ))}
      </div>

      <div className="form-card">
        <h3 className="serif text-center" style={{ fontSize: '2rem', marginBottom: '1.5rem' }}>Apply</h3>
        <CareerApplyForm openings={openings} />
      </div>
    </section>
  );
}
