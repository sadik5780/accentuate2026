'use client';

import { useState } from 'react';
import { formatINR } from '@/lib/format';

const PRESETS = [250000, 500000, 1000000, 2500000]; // paise

export default function GiftVoucherForm() {
  const [amount, setAmount] = useState(500000);
  const [custom, setCustom] = useState('');
  const [form, setForm] = useState({
    purchaser_name: '', purchaser_email: '',
    recipient_name: '', recipient_email: '', message: ''
  });
  const [busy, setBusy] = useState(false);
  const [success, setSuccess] = useState(null);
  const [err, setErr] = useState('');

  const effectiveAmount = custom ? Math.round(Number(custom) * 100) : amount;

  async function pay() {
    setBusy(true); setErr('');
    try {
      const r = await fetch('/api/gift-vouchers/create-order', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount: effectiveAmount, ...form })
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j?.error || 'Failed');

      if (!window.Razorpay) throw new Error('Payment not ready — refresh.');

      const rzp = new window.Razorpay({
        key: j.keyId,
        amount: j.order.amount,
        currency: j.order.currency,
        order_id: j.order.id,
        name: process.env.NEXT_PUBLIC_BRAND_NAME || 'Accentuate',
        description: 'Gift Voucher',
        prefill: { name: form.purchaser_name, email: form.purchaser_email },
        theme: { color: '#111111' },
        handler: async (resp) => {
          const v = await fetch('/api/gift-vouchers/verify-payment', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ voucherId: j.voucherId, ...resp })
          });
          const vj = await v.json();
          if (!v.ok) { setErr(vj?.error || 'Verify failed'); setBusy(false); return; }
          setSuccess({ code: vj.code });
          setBusy(false);
        },
        modal: { ondismiss: () => setBusy(false) }
      });
      rzp.open();
    } catch (e) { setErr(e.message); setBusy(false); }
  }

  if (success) {
    return (
      <div className="text-center">
        <div className="hairline" style={{ margin: '0 auto 1.5rem' }} />
        <p className="text-mute">Voucher code</p>
        <div className="serif" style={{ fontSize: '1.875rem', marginTop: '0.5rem', letterSpacing: '0.2em' }}>{success.code}</div>
        <p className="text-mute" style={{ marginTop: '1rem', fontSize: 14 }}>
          We've emailed this to you and the recipient.
        </p>
      </div>
    );
  }

  const canSubmit = form.purchaser_name && /\S+@\S+\.\S+/.test(form.purchaser_email) && effectiveAmount >= 50000;

  return (
    <div className="form-stack">
      <div className="field">
        <label className="label">Amount</label>
        <div className="amount-row">
          {PRESETS.map(p => (
            <button key={p} type="button"
              onClick={() => { setAmount(p); setCustom(''); }}
              className={`amount-btn${!custom && amount === p ? ' is-active' : ''}`}>
              {formatINR(p)}
            </button>
          ))}
          <input className="amount-input" type="number" min="500" step="100"
            placeholder="Custom ₹" value={custom}
            onChange={e => setCustom(e.target.value)} />
        </div>
      </div>

      <div className="form-grid-2">
        <div className="field"><label className="label">Your name</label>
          <input className="input" value={form.purchaser_name}
            onChange={e => setForm(f => ({ ...f, purchaser_name: e.target.value }))} /></div>
        <div className="field"><label className="label">Your email</label>
          <input className="input" type="email" value={form.purchaser_email}
            onChange={e => setForm(f => ({ ...f, purchaser_email: e.target.value }))} /></div>
        <div className="field"><label className="label">Recipient name</label>
          <input className="input" value={form.recipient_name}
            onChange={e => setForm(f => ({ ...f, recipient_name: e.target.value }))} /></div>
        <div className="field"><label className="label">Recipient email</label>
          <input className="input" type="email" value={form.recipient_email}
            onChange={e => setForm(f => ({ ...f, recipient_email: e.target.value }))} /></div>
      </div>
      <div className="field"><label className="label">Message (optional)</label>
        <textarea className="textarea" rows={3} value={form.message}
          onChange={e => setForm(f => ({ ...f, message: e.target.value }))} /></div>

      {err ? <p className="form-error">{err}</p> : null}
      <button onClick={pay} disabled={!canSubmit || busy} className="btn btn--primary btn--block">
        {busy ? 'Processing…' : `Pay ${formatINR(effectiveAmount)}`}
      </button>
    </div>
  );
}
