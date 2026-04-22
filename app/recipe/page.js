import { createSupabaseAdminClient } from '@/lib/supabase/server';

export const metadata = { title: 'Recipe of the Month' };
export const revalidate = 60;

async function getRecipe() {
  const supabase = createSupabaseAdminClient();
  const { data } = await supabase
    .from('recipe_of_month').select('*')
    .order('month', { ascending: false }).limit(1).maybeSingle();
  return data;
}

export default async function RecipePage() {
  const r = await getRecipe();

  return (
    <section className="container-x page">
      <div className="page__header">
        <div className="hairline" style={{ margin: '0 auto 1.5rem' }} />
        <div className="page__eyebrow">Recipe of the Month</div>
        <h1 className="page__title">{r?.title || 'Coming soon'}</h1>
      </div>

      {!r ? (
        <div className="text-center text-mute">Check back soon for this month's recipe.</div>
      ) : (
        <div style={{ maxWidth: '56rem', margin: '0 auto' }}>
          {r.image_url ? <img src={r.image_url} alt="" className="recipe-cover" /> : null}
          <div className="recipe-grid">
            <div>
              <h2 className="serif" style={{ fontSize: '1.5rem', marginBottom: '0.75rem' }}>Ingredients</h2>
              <ul style={{ listStyle: 'disc', paddingLeft: '1.25rem' }}>
                {(r.ingredients || []).map((i, idx) => <li key={idx}>{i}</li>)}
              </ul>
            </div>
            <div>
              <h2 className="serif" style={{ fontSize: '1.5rem', marginBottom: '0.75rem' }}>Method</h2>
              <ol style={{ listStyle: 'decimal', paddingLeft: '1.25rem' }}>
                {(r.steps || []).map((s, idx) => <li key={idx} style={{ marginBottom: '0.5rem' }}>{s}</li>)}
              </ol>
            </div>
          </div>
          {r.notes ? <p className="text-mute" style={{ marginTop: '2.5rem', fontStyle: 'italic' }}>{r.notes}</p> : null}
        </div>
      )}
    </section>
  );
}
