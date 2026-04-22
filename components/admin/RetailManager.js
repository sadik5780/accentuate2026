'use client';

import { useState } from 'react';
import { formatINR, slugify } from '@/lib/format';

const BLANK = {
  id: null, name: '', slug: '', description: '', price_rupees: 500,
  image_url: '', stock: 10, max_per_user: 1, is_active: true
};

export default function RetailManager({ initialProducts, orders }) {
  const [rows, setRows] = useState(initialProducts);
  const [edit, setEdit] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr]   = useState('');

  function openNew()   { setEdit({ ...BLANK }); }
  function openEdit(r) { setEdit({ ...r, price_rupees: r.price / 100 }); }

  async function save() {
    setBusy(true); setErr('');
    const payload = {
      name: edit.name, slug: edit.slug || slugify(edit.name),
      description: edit.description,
      price: Math.round(Number(edit.price_rupees) * 100),
      image_url: edit.image_url,
      stock: Number(edit.stock),
      max_per_user: Number(edit.max_per_user),
      is_active: !!edit.is_active
    };
    const url = edit.id ? `/api/admin/retail/${edit.id}` : '/api/admin/retail';
    const method = edit.id ? 'PATCH' : 'POST';
    const r = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    const j = await r.json();
    setBusy(false);
    if (!r.ok) { setErr(j?.error || 'Save failed'); return; }
    setRows(rs => edit.id ? rs.map(x => x.id === j.row.id ? j.row : x) : [...rs, j.row]);
    setEdit(null);
  }

  async function remove(id) {
    if (!confirm('Delete product?')) return;
    const r = await fetch(`/api/admin/retail/${id}`, { method: 'DELETE' });
    if (r.ok) setRows(rs => rs.filter(x => x.id !== id));
    else { const j = await r.json().catch(()=>({})); alert(j?.error || 'Delete failed'); }
  }

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <h2 className="admin__subtitle" style={{ marginBottom: 0 }}>Products</h2>
        <button onClick={openNew} className="btn btn--primary">+ New Product</button>
      </div>

      <div className="admin-table-wrap" style={{ marginBottom: '2.5rem' }}>
        <table className="admin-table">
          <thead>
            <tr>
              <th>Name</th><th>Price</th>
              <th>Stock</th><th>Max / user</th>
              <th>Active</th><th className="is-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr><td colSpan={6} style={{ padding: '1.5rem', textAlign: 'center', color: 'rgba(0,0,0,0.5)' }}>No products.</td></tr>
            ) : rows.map(r => (
              <tr key={r.id}>
                <td>{r.name}<div className="text-mute" style={{ fontSize: 12 }}>/{r.slug}</div></td>
                <td>{formatINR(r.price)}</td>
                <td>{r.stock}</td>
                <td>{r.max_per_user}</td>
                <td>{r.is_active ? 'Yes' : 'No'}</td>
                <td className="is-right" style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
                  <button onClick={() => openEdit(r)} className="link-btn">Edit</button>
                  <button onClick={() => remove(r.id)} className="link-btn link-btn--danger">Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2 className="admin__subtitle">Recent orders</h2>
      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Customer</th><th>Qty</th>
              <th>Total</th><th>Payment</th>
              <th>Pickup</th><th>Placed</th>
            </tr>
          </thead>
          <tbody>
            {orders.length === 0 ? (
              <tr><td colSpan={6} style={{ padding: '1.5rem', textAlign: 'center', color: 'rgba(0,0,0,0.5)' }}>No orders yet.</td></tr>
            ) : orders.map(o => (
              <tr key={o.id}>
                <td>{o.customer_name}<div className="text-mute" style={{ fontSize: 12 }}>{o.customer_email}</div></td>
                <td>{o.quantity}</td>
                <td>{formatINR(o.total_amount)}</td>
                <td>{o.payment_status}</td>
                <td>{o.pickup_date || '—'}</td>
                <td className="text-mute">{new Date(o.created_at).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {edit ? (
        <div className="modal-scrim" onClick={() => setEdit(null)}>
          <div className="modal" style={{ maxWidth: '32rem' }} onClick={e => e.stopPropagation()}>
            <h2 className="modal__title" style={{ marginBottom: '1rem' }}>{edit.id ? 'Edit product' : 'New product'}</h2>
            <div className="form-stack">
              <Field label="Name" val={edit.name} onChange={v => setEdit(s => ({ ...s, name: v, slug: s.slug || slugify(v) }))} />
              <Field label="Slug" val={edit.slug} onChange={v => setEdit(s => ({ ...s, slug: v }))} />
              <Field label="Description" val={edit.description} onChange={v => setEdit(s => ({ ...s, description: v }))} textarea />
              <Field label="Price (₹)" type="number" val={edit.price_rupees}
                onChange={v => setEdit(s => ({ ...s, price_rupees: v }))} />
              <Field label="Image URL" val={edit.image_url}
                onChange={v => setEdit(s => ({ ...s, image_url: v }))} />
              <Field label="Stock" type="number" val={edit.stock}
                onChange={v => setEdit(s => ({ ...s, stock: v }))} />
              <Field label="Max per user" type="number" val={edit.max_per_user}
                onChange={v => setEdit(s => ({ ...s, max_per_user: v }))} />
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
