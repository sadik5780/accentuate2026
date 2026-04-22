'use client';

import { useState } from 'react';
import { formatINR, slugify } from '@/lib/format';

const BLANK = {
  id: null, name: '', slug: '', description: '', price_per_person_rupees: 2500,
  course_count: '', cover_image_url: '', is_active: true, sort_order: 0
};

export default function MenusManager({ initial }) {
  const [rows, setRows] = useState(initial);
  const [edit, setEdit] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr]   = useState('');

  function openNew() { setEdit({ ...BLANK }); }
  function openEdit(r) {
    setEdit({ ...r, price_per_person_rupees: r.price_per_person / 100, course_count: r.course_count ?? '' });
  }

  async function save() {
    setBusy(true); setErr('');
    const payload = {
      name: edit.name,
      slug: edit.slug || slugify(edit.name),
      description: edit.description || null,
      price_per_person: Math.round(Number(edit.price_per_person_rupees) * 100),
      course_count: edit.course_count ? Number(edit.course_count) : null,
      cover_image_url: edit.cover_image_url || null,
      is_active: !!edit.is_active,
      sort_order: Number(edit.sort_order) || 0
    };
    const url = edit.id ? `/api/admin/menus/${edit.id}` : '/api/admin/menus';
    const method = edit.id ? 'PATCH' : 'POST';
    const r = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    const j = await r.json();
    setBusy(false);
    if (!r.ok) { setErr(j?.error || 'Save failed'); return; }
    setRows(rs => edit.id ? rs.map(x => x.id === j.row.id ? j.row : x) : [...rs, j.row]);
    setEdit(null);
  }

  async function remove(id) {
    if (!confirm('Delete this menu? Existing bookings keep their menu_id.')) return;
    const r = await fetch(`/api/admin/menus/${id}`, { method: 'DELETE' });
    if (r.ok) setRows(rs => rs.filter(x => x.id !== id));
    else { const j = await r.json().catch(()=>({})); alert(j?.error || 'Delete failed'); }
  }

  return (
    <>
      <button onClick={openNew} className="btn btn--primary" style={{ marginBottom: '1.5rem' }}>+ New Menu</button>

      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Name</th><th>Price / pax</th>
              <th>Courses</th><th>Active</th>
              <th>Sort</th><th className="is-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(r => (
              <tr key={r.id}>
                <td>{r.name}<div className="text-mute" style={{ fontSize: 12 }}>/{r.slug}</div></td>
                <td>{formatINR(r.price_per_person)}</td>
                <td>{r.course_count ?? '—'}</td>
                <td>{r.is_active ? 'Yes' : 'No'}</td>
                <td>{r.sort_order}</td>
                <td className="is-right" style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
                  <button onClick={() => openEdit(r)} className="link-btn">Edit</button>
                  <button onClick={() => remove(r.id)} className="link-btn link-btn--danger">Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {edit ? (
        <div className="modal-scrim" onClick={() => setEdit(null)}>
          <div className="modal" style={{ maxWidth: '32rem' }} onClick={e => e.stopPropagation()}>
            <h2 className="modal__title" style={{ marginBottom: '1rem' }}>{edit.id ? 'Edit menu' : 'New menu'}</h2>
            <div className="form-stack">
              <Field label="Name" val={edit.name} onChange={v => setEdit(s => ({ ...s, name: v, slug: s.slug || slugify(v) }))} />
              <Field label="Slug" val={edit.slug} onChange={v => setEdit(s => ({ ...s, slug: v }))} />
              <Field label="Description" val={edit.description} onChange={v => setEdit(s => ({ ...s, description: v }))} textarea />
              <Field label="Price per person (₹)" type="number" val={edit.price_per_person_rupees}
                onChange={v => setEdit(s => ({ ...s, price_per_person_rupees: v }))} />
              <Field label="Course count" type="number" val={edit.course_count}
                onChange={v => setEdit(s => ({ ...s, course_count: v }))} />
              <Field label="Cover image URL" val={edit.cover_image_url}
                onChange={v => setEdit(s => ({ ...s, cover_image_url: v }))} />
              <Field label="Sort order" type="number" val={edit.sort_order}
                onChange={v => setEdit(s => ({ ...s, sort_order: v }))} />
              <label style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', fontSize: 14 }}>
                <input type="checkbox" checked={!!edit.is_active}
                  onChange={e => setEdit(s => ({ ...s, is_active: e.target.checked }))} /> Active
              </label>
            </div>
            {err ? <p className="form-error" style={{ marginTop: '0.5rem' }}>{err}</p> : null}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '1.5rem' }}>
              <button className="btn btn--outline" onClick={() => setEdit(null)}>Cancel</button>
              <button className="btn btn--primary" disabled={busy} onClick={save}>{busy ? 'Saving…' : 'Save'}</button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}

function Field({ label, val, onChange, type = 'text', textarea = false }) {
  return (
    <div className="field">
      <label className="label">{label}</label>
      {textarea
        ? <textarea className="textarea" rows={3} value={val ?? ''} onChange={e => onChange(e.target.value)} />
        : <input className="input" type={type} value={val ?? ''} onChange={e => onChange(e.target.value)} />}
    </div>
  );
}
