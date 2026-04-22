'use client';

import { useState } from 'react';

export default function OutdoorRequestForm() {
  const [form, setForm] = useState({
    full_name: '', email: '', phone: '',
    event_date: '', guests_count: '', location: '', message: ''
  });
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [err, setErr] = useState('');

  async function submit(e) {
    e.preventDefault();
    setSending(true); setErr('');
    const r = await fetch('/api/leads/outdoor', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...form,
        guests_count: form.guests_count ? Number(form.guests_count) : null,
        event_date: form.event_date || null
      })
    });
    if (r.ok) setSent(true);
    else { const j = await r.json().catch(()=>({})); setErr(j?.error || 'Submission failed'); }
    setSending(false);
  }

  if (sent) return <p className="form-success">Thank you — we'll be in touch shortly.</p>;

  return (
    <form onSubmit={submit} className="form-stack">
      <div className="field"><label className="label">Full name</label>
        <input className="input" required value={form.full_name}
          onChange={e => setForm(f => ({ ...f, full_name: e.target.value }))} /></div>
      <div className="form-grid-2">
        <div className="field"><label className="label">Email</label>
          <input className="input" required type="email" value={form.email}
            onChange={e => setForm(f => ({ ...f, email: e.target.value }))} /></div>
        <div className="field"><label className="label">Phone</label>
          <input className="input" required type="tel" value={form.phone}
            onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} /></div>
      </div>
      <div className="form-grid-2">
        <div className="field"><label className="label">Event date</label>
          <input className="input" type="date" value={form.event_date}
            onChange={e => setForm(f => ({ ...f, event_date: e.target.value }))} /></div>
        <div className="field"><label className="label">Guests</label>
          <input className="input" type="number" min="1" value={form.guests_count}
            onChange={e => setForm(f => ({ ...f, guests_count: e.target.value }))} /></div>
      </div>
      <div className="field"><label className="label">Location</label>
        <input className="input" value={form.location}
          onChange={e => setForm(f => ({ ...f, location: e.target.value }))} /></div>
      <div className="field"><label className="label">Tell us about your event</label>
        <textarea className="textarea" rows={4} value={form.message}
          onChange={e => setForm(f => ({ ...f, message: e.target.value }))} /></div>
      {err ? <p className="form-error">{err}</p> : null}
      <button className="btn btn--primary btn--block" disabled={sending}>
        {sending ? 'Sending…' : 'Submit Request'}
      </button>
    </form>
  );
}
