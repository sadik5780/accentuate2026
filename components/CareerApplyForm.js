'use client';

import { useState } from 'react';

export default function CareerApplyForm({ openings = [] }) {
  const [form, setForm] = useState({
    opening_id: '', full_name: '', email: '', phone: '', cover_letter: '', resume_url: ''
  });
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState('');

  async function submit(e) {
    e.preventDefault();
    setSending(true); setErr('');
    const r = await fetch('/api/leads/career', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form)
    });
    if (r.ok) setSent(true);
    else { const j = await r.json().catch(()=>({})); setErr(j?.error || 'Submission failed'); }
    setSending(false);
  }

  if (sent) return <p className="form-success">Thank you — we'll be in touch.</p>;

  return (
    <form onSubmit={submit} className="form-stack">
      {openings.length > 0 && (
        <div className="field">
          <label className="label">Role</label>
          <select className="select" value={form.opening_id}
            onChange={e => setForm(f => ({ ...f, opening_id: e.target.value }))}>
            <option value="">General application</option>
            {openings.map(o => <option key={o.id} value={o.id}>{o.title}</option>)}
          </select>
        </div>
      )}
      <div className="field"><label className="label">Full name</label>
        <input className="input" required value={form.full_name}
          onChange={e => setForm(f => ({ ...f, full_name: e.target.value }))} /></div>
      <div className="field"><label className="label">Email</label>
        <input className="input" type="email" required value={form.email}
          onChange={e => setForm(f => ({ ...f, email: e.target.value }))} /></div>
      <div className="field"><label className="label">Phone</label>
        <input className="input" type="tel" required value={form.phone}
          onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} /></div>
      <div className="field"><label className="label">Resume URL (Drive / Dropbox link)</label>
        <input className="input" type="url" value={form.resume_url}
          onChange={e => setForm(f => ({ ...f, resume_url: e.target.value }))} /></div>
      <div className="field"><label className="label">A few words</label>
        <textarea className="textarea" rows={4} value={form.cover_letter}
          onChange={e => setForm(f => ({ ...f, cover_letter: e.target.value }))} /></div>
      {err ? <p className="form-error">{err}</p> : null}
      <button className="btn btn--primary btn--block" disabled={sending}>
        {sending ? 'Sending…' : 'Submit'}
      </button>
    </form>
  );
}
