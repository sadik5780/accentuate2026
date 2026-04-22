'use client';

import { useState } from 'react';
import { formatINR } from '@/lib/format';

export default function ShopList({ products }) {
  const [active, setActive] = useState(null);

  return (
    <>
      <div className="shop-grid">
        {products.length === 0 && (
          <div className="text-center text-mute" style={{ gridColumn: '1 / -1' }}>
            No products available right now.
          </div>
        )}
        {products.map(p => (
          <article key={p.id} className="shop-card">
            {p.image_url ? <img src={p.image_url} alt="" className="shop-card__img" /> : null}
            <h3 className="shop-card__title">{p.name}</h3>
            {p.description ? <p className="shop-card__desc">{p.description}</p> : <div style={{ flex: 1 }} />}
            <div className="shop-card__meta">
              <div className="shop-card__price">{formatINR(p.price)}</div>
              <div className="shop-card__cap">Max {p.max_per_user} / guest</div>
            </div>
            <button className="btn btn--primary" style={{ marginTop: '1rem' }}
              onClick={() => setActive(p)} disabled={p.stock === 0}>
              {p.stock === 0 ? 'Sold Out' : 'Order'}
            </button>
          </article>
        ))}
      </div>

      {active ? <OrderModal product={active} onClose={() => setActive(null)} /> : null}
    </>
  );
}

function OrderModal({ product, onClose }) {
  const [form, setForm] = useState({
    quantity: 1, customer_name: '', customer_email: '', customer_phone: '', pickup_date: ''
  });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [ok, setOk] = useState(false);

  const total = product.price * form.quantity;

  async function checkout() {
    setBusy(true); setErr('');
    try {
      const r = await fetch('/api/retail/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId: product.id, ...form, quantity: Number(form.quantity) })
      });
      const j = await r.json();
      if (!r.ok) {
        if (j.error === 'LIMIT_EXCEEDED')
          throw new Error(`Limit is ${product.max_per_user} per guest; you've already ordered your allowance.`);
        if (j.error === 'OUT_OF_STOCK') throw new Error('Out of stock.');
        throw new Error(j.error || 'Failed');
      }

      if (!window.Razorpay) throw new Error('Payment not ready — refresh.');
      const rzp = new window.Razorpay({
        key: j.keyId,
        amount: j.order.amount,
        currency: j.order.currency,
        order_id: j.order.id,
        name: process.env.NEXT_PUBLIC_BRAND_NAME || 'Accentuate',
        description: product.name,
        prefill: { name: form.customer_name, email: form.customer_email, contact: form.customer_phone },
        theme: { color: '#111111' },
        handler: async (resp) => {
          const v = await fetch('/api/retail/verify-payment', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ orderId: j.orderId, ...resp })
          });
          if (v.ok) setOk(true);
          else { const vj = await v.json().catch(()=>({})); setErr(vj?.error || 'Verify failed'); }
          setBusy(false);
        },
        modal: { ondismiss: () => setBusy(false) }
      });
      rzp.open();
    } catch (e) { setErr(e.message); setBusy(false); }
  }

  return (
    <div className="modal-scrim" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        {ok ? (
          <div className="text-center">
            <div className="hairline" style={{ margin: '0 auto 1.5rem' }} />
            <div className="serif" style={{ fontSize: '1.5rem' }}>Order placed.</div>
            <p className="text-mute" style={{ marginTop: '0.5rem', fontSize: 14 }}>
              You'll receive pickup details by WhatsApp.
            </p>
            <button className="btn btn--primary btn--block" style={{ marginTop: '1.5rem' }} onClick={onClose}>Close</button>
          </div>
        ) : (
          <>
            <div className="modal__head">
              <h3 className="modal__title">{product.name}</h3>
              <button onClick={onClose} className="modal__close">×</button>
            </div>
            <div className="form-stack">
              <div className="field"><label className="label">Quantity (max {product.max_per_user})</label>
                <input type="number" min="1" max={product.max_per_user}
                  className="input" value={form.quantity}
                  onChange={e => setForm(f => ({ ...f, quantity: Math.max(1, Math.min(product.max_per_user, Number(e.target.value) || 1)) }))} /></div>
              <div className="field"><label className="label">Full name</label>
                <input className="input" value={form.customer_name}
                  onChange={e => setForm(f => ({ ...f, customer_name: e.target.value }))} /></div>
              <div className="field"><label className="label">Email</label>
                <input className="input" type="email" value={form.customer_email}
                  onChange={e => setForm(f => ({ ...f, customer_email: e.target.value }))} /></div>
              <div className="field"><label className="label">WhatsApp</label>
                <input className="input" type="tel" value={form.customer_phone}
                  onChange={e => setForm(f => ({ ...f, customer_phone: e.target.value }))} /></div>
              <div className="field"><label className="label">Pickup date</label>
                <input className="input" type="date" value={form.pickup_date}
                  onChange={e => setForm(f => ({ ...f, pickup_date: e.target.value }))} /></div>
              <div className="kv-row">
                <span className="kv-label">Total</span>
                <span className="kv-value">{formatINR(total)}</span>
              </div>
              {err ? <p className="form-error">{err}</p> : null}
              <button className="btn btn--primary btn--block" disabled={busy} onClick={checkout}>
                {busy ? 'Processing…' : `Pay ${formatINR(total)}`}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
