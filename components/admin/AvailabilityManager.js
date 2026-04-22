'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function AvailabilityManager({ initial }) {
  const router = useRouter();
  const [rows, setRows] = useState(initial);
  const [form, setForm] = useState({ date: '', slot: '19:00', max_seats: 8, note: '' });
  const [busy, setBusy] = useState(false);
  const [err, setErr]   = useState('');

  async function addSlot(e) {
    e.preventDefault(); setBusy(true); setErr('');
    const r = await fetch('/api/admin/availability', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        date: form.date, slot: form.slot,
        max_seats: Number(form.max_seats),
        note: form.note || null
      })
    });
    const j = await r.json();
    setBusy(false);
    if (!r.ok) { setErr(j?.error || 'Failed'); return; }
    setRows(rs => [...rs, j.row].sort((a, b) => a.date.localeCompare(b.date) || a.slot.localeCompare(b.slot)));
    setForm(f => ({ ...f, note: '' }));
  }

  async function patch(id, fields) {
    const r = await fetch(`/api/admin/availability/${id}`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(fields)
    });
    if (r.ok) {
      const j = await r.json();
      setRows(rs => rs.map(x => x.id === id ? j.row : x));
    }
  }

  async function remove(id) {
    if (!confirm('Delete this slot?')) return;
    const r = await fetch(`/api/admin/availability/${id}`, { method: 'DELETE' });
    if (r.ok) setRows(rs => rs.filter(x => x.id !== id));
    else router.refresh();
  }

  return (
    <>
      <form onSubmit={addSlot} style={{ display: 'grid', gap: '0.75rem', gridTemplateColumns: 'repeat(5, 1fr)', marginBottom: '2rem', padding: '1rem', background: '#f1ead9', border: '1px solid rgba(0,0,0,0.12)' }}>
        <input type="date" className="input" required value={form.date}
          onChange={e => setForm(f => ({ ...f, date: e.target.value }))} />
        <input type="text" className="input" placeholder="Slot e.g. 19:00" required value={form.slot}
          onChange={e => setForm(f => ({ ...f, slot: e.target.value }))} />
        <input type="number" min="1" className="input" placeholder="Max seats" required value={form.max_seats}
          onChange={e => setForm(f => ({ ...f, max_seats: e.target.value }))} />
        <input type="text" className="input" placeholder="Note (optional)" value={form.note}
          onChange={e => setForm(f => ({ ...f, note: e.target.value }))} />
        <button className="btn btn--primary" disabled={busy}>{busy ? 'Adding…' : 'Add slot'}</button>
      </form>
      {err ? <p className="form-error" style={{ marginBottom: '1rem' }}>{err}</p> : null}

      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Date</th><th>Slot</th>
              <th>Max</th><th>Booked</th>
              <th>Blocked</th><th>Note</th>
              <th className="is-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr><td colSpan={7} style={{ padding: '1.5rem', textAlign: 'center', color: 'rgba(0,0,0,0.5)' }}>No upcoming slots.</td></tr>
            ) : rows.map(r => (
              <tr key={r.id}>
                <td>{r.date}</td>
                <td>{r.slot}</td>
                <td>
                  <input type="number" defaultValue={r.max_seats} min={r.booked_seats}
                    style={{ width: '5rem', border: 0, borderBottom: '1px solid rgba(0,0,0,0.2)', background: 'transparent', padding: '0.25rem 0' }}
                    onBlur={e => {
                      const v = Number(e.target.value);
                      if (v !== r.max_seats) patch(r.id, { max_seats: v });
                    }} />
                </td>
                <td>{r.booked_seats}</td>
                <td>
                  <input type="checkbox" defaultChecked={r.is_blocked}
                    onChange={e => patch(r.id, { is_blocked: e.target.checked })} />
                </td>
                <td className="text-mute">{r.note || '—'}</td>
                <td className="is-right">
                  <button onClick={() => remove(r.id)} className="link-btn link-btn--danger">Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
