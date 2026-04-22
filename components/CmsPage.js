import { createSupabaseAdminClient } from '@/lib/supabase/server';

export default async function CmsPage({ slug, fallbackTitle }) {
  const supabase = createSupabaseAdminClient();
  const { data: page } = await supabase
    .from('pages')
    .select('title, content, hero_image_url')
    .eq('slug', slug)
    .eq('is_published', true)
    .maybeSingle();

  const title   = page?.title || fallbackTitle || 'Accentuate';
  const hero    = page?.content?.hero || { heading: title, sub: '' };
  const blocks  = Array.isArray(page?.content?.blocks) ? page.content.blocks : [];

  return (
    <section className="container-x page">
      <div className="page__header">
        <div className="hairline" style={{ margin: '0 auto 1.5rem' }} />
        <div className="page__eyebrow">{title}</div>
        <h1 className="page__title">{hero.heading}</h1>
        {hero.sub ? <p className="page__lead">{hero.sub}</p> : null}
      </div>

      {page?.hero_image_url ? (
        <img src={page.hero_image_url} alt="" className="cms-hero-img" />
      ) : null}

      <div className="cms-body">
        {blocks.map((b, i) => <Block key={i} b={b} />)}
        {blocks.length === 0 && !hero.sub ? (
          <p className="text-center text-mute">Content coming soon.</p>
        ) : null}
      </div>
    </section>
  );
}

function Block({ b }) {
  if (!b || !b.type) return null;
  switch (b.type) {
    case 'paragraph': return <p>{b.text}</p>;
    case 'heading':   return <h2>{b.text}</h2>;
    case 'image':     return <img src={b.src} alt={b.alt || ''} />;
    case 'list':      return <ul>{(b.items || []).map((it, i) => <li key={i}>{it}</li>)}</ul>;
    default: return null;
  }
}
