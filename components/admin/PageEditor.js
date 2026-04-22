'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function PageEditor({ page }) {
  const router = useRouter();
  const isNew = !page.id;
  const [slug, setSlug]       = useState(page.slug || '');
  const [title, setTitle]     = useState(page.title || '');
  const [hero, setHero]       = useState(page.hero_image_url || '');
  const [metaT, setMetaT]     = useState(page.meta_title || '');
  const [metaD, setMetaD]     = useState(page.meta_description || '');
  const [pub, setPub]         = useState(page.is_published !== false);
  const [json, setJson]       = useState(JSON.stringify(page.content || {}, null, 2));
  const [busy, setBusy]       = useState(false);
  const [err, setErr]         = useState('');

  async function save() {
    setBusy(true); setErr('');
    let parsed;
    try { parsed = JSON.parse(json); }
    catch { setErr('Invalid JSON in content'); setBusy(false); return; }

    const payload = {
      slug, title, content: parsed,
      hero_image_url: hero || null,
      meta_title: metaT || null,
      meta_description: metaD || null,
      is_published: pub
    };
    const url = isNew ? '/api/admin/pages' : `/api/admin/pages/${page.id}`;
    const method = isNew ? 'POST' : 'PATCH';
    const r = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    setBusy(false);
    if (!r.ok) { const j = await r.json().catch(()=>({})); setErr(j?.error || 'Save failed'); return; }
    router.push('/admin/pages'); router.refresh();
  }

  async function remove() {
    if (!isNew && confirm('Delete this page?')) {
      const r = await fetch(`/api/admin/pages/${page.id}`, { method: 'DELETE' });
      if (r.ok) { router.push('/admin/pages'); router.refresh(); }
    }
  }

  return (
    <div className="form-stack" style={{ maxWidth: '48rem' }}>
      <div className="form-grid-2">
        <div className="field"><label className="label">Slug</label>
          <input className="input" value={slug} onChange={e => setSlug(e.target.value)} /></div>
        <div className="field"><label className="label">Title</label>
          <input className="input" value={title} onChange={e => setTitle(e.target.value)} /></div>
      </div>
      <div className="field"><label className="label">Hero image URL</label>
        <input className="input" value={hero} onChange={e => setHero(e.target.value)} /></div>
      <div className="form-grid-2">
        <div className="field"><label className="label">Meta title</label>
          <input className="input" value={metaT} onChange={e => setMetaT(e.target.value)} /></div>
        <div className="field"><label className="label">Meta description</label>
          <input className="input" value={metaD} onChange={e => setMetaD(e.target.value)} /></div>
      </div>
      <label style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', fontSize: 14 }}>
        <input type="checkbox" checked={pub} onChange={e => setPub(e.target.checked)} /> Published
      </label>
      <div className="field">
        <label className="label">Content (JSON)</label>
        <p className="text-mute" style={{ fontSize: 12, marginBottom: '0.5rem' }}>
          Shape: <code style={{ background: '#f1ead9', padding: '0 4px' }}>{`{ "hero": {...}, "blocks": [{"type":"paragraph","text":"…"}, ...] }`}</code>
        </p>
        <textarea className="textarea" style={{ fontFamily: 'ui-monospace, Menlo, monospace', fontSize: 12 }} rows={16}
          value={json} onChange={e => setJson(e.target.value)} />
      </div>
      {err ? <p className="form-error">{err}</p> : null}
      <div style={{ display: 'flex', gap: '0.75rem' }}>
        <button className="btn btn--primary" disabled={busy} onClick={save}>{busy ? 'Saving…' : 'Save'}</button>
        {!isNew && <button className="btn btn--danger" onClick={remove}>Delete</button>}
      </div>
    </div>
  );
}
