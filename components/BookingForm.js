'use client';

import { useEffect, useMemo, useState } from 'react';
import { formatINR } from '@/lib/format';

export default function BookingForm({ menus }) {
  const [step, setStep]               = useState(1);
  const [date, setDate]               = useState('');
  const [slot, setSlot]               = useState('');
  const [slots, setSlots]             = useState([]);
  const [loadingSlots, setLoadingSlots]= useState(false);
  const [guestsCount, setGuestsCount] = useState(2);
  const [guestNames, setGuestNames]   = useState(['', '']);
  const [menuId, setMenuId]           = useState('');
  const [contact, setContact]         = useState({ name: '', email: '', phone: '' });
  const [specialRequests, setSpecialRequests] = useState('');
  const [submitting, setSubmitting]   = useState(false);
  const [error, setError]             = useState('');
  const [success, setSuccess]         = useState(null);

  const selectedMenu = useMemo(
    () => menus.find(m => m.id === menuId) || null,
    [menuId, menus]
  );
  const total = selectedMenu ? selectedMenu.price_per_person * guestsCount : 0;

  useEffect(() => {
    setGuestNames(prev => {
      const next = [...prev];
      while (next.length < guestsCount) next.push('');
      next.length = guestsCount;
      return next;
    });
  }, [guestsCount]);

  useEffect(() => {
    if (!date) { setSlots([]); return; }
    let cancel = false;
    setLoadingSlots(true);
    fetch(`/api/availability?date=${date}`)
      .then(r => r.json())
      .then(j => { if (!cancel) setSlots(j.slots || []); })
      .catch(() => { if (!cancel) setSlots([]); })
      .finally(() => { if (!cancel) setLoadingSlots(false); });
    return () => { cancel = true; };
  }, [date]);

  const today = new Date().toISOString().slice(0,10);

  const canStep1 = date && slot && guestsCount >= 1;
  const canStep2 = Boolean(menuId);
  const canStep3 = guestNames.every(n => n.trim().length > 1);
  const canStep4 = contact.name.trim().length >= 2
                && /\S+@\S+\.\S+/.test(contact.email)
                && contact.phone.replace(/\D/g,'').length >= 10;

  async function handlePayAndBook() {
    setSubmitting(true); setError('');
    try {
      const r = await fetch('/api/bookings/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          menuId, date, slot, guestsCount,
          guestNames: guestNames.map(n => n.trim()),
          customer: contact,
          specialRequests: specialRequests || null
        })
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data?.error || 'Could not create order');
      await openRazorpay(data);
    } catch (e) {
      setError(e.message || 'Something went wrong.');
      setSubmitting(false);
    }
  }

  function openRazorpay({ bookingId, order, keyId, menuName }) {
    return new Promise((resolve, reject) => {
      if (typeof window === 'undefined' || !window.Razorpay) {
        reject(new Error('Payment system not ready — refresh and try again.'));
        return;
      }
      const rzp = new window.Razorpay({
        key: keyId,
        amount: order.amount,
        currency: order.currency,
        name: process.env.NEXT_PUBLIC_BRAND_NAME || 'Accentuate',
        description: menuName,
        order_id: order.id,
        prefill: { name: contact.name, email: contact.email, contact: contact.phone },
        theme: { color: '#111111' },
        handler: async (response) => {
          try {
            const v = await fetch('/api/bookings/verify-payment', {
              method: 'POST', headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ bookingId, ...response })
            });
            const vj = await v.json();
            if (!v.ok) throw new Error(vj?.error || 'Payment verification failed');
            setSuccess({ referenceCode: vj.referenceCode });
            resolve();
          } catch (e) { setError(e.message); reject(e); }
          finally { setSubmitting(false); }
        },
        modal: {
          ondismiss: () => {
            setSubmitting(false);
            setError('Payment cancelled. Your seats have been held briefly — complete payment or try again.');
          }
        }
      });
      rzp.on('payment.failed', (resp) => {
        setSubmitting(false);
        setError(resp?.error?.description || 'Payment failed.');
      });
      rzp.open();
    });
  }

  if (success) {
    return (
      <div className="booking">
        <div className="booking__success">
          <div className="hairline" style={{ margin: '0 auto 2rem' }} />
          <h2>Reserved.</h2>
          <p className="text-mute">Your reference:</p>
          <div className="booking__success-ref">{success.referenceCode}</div>
          <p className="booking__success-note">
            A WhatsApp confirmation is on its way. Please save your reference.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="booking">
      <StepIndicator step={step} />

      {error ? <div className="booking__error">{error}</div> : null}

      {step === 1 && (
        <section className="stack-lg">
          <div className="field">
            <label className="label">Date</label>
            <input type="date" min={today} value={date}
              onChange={(e) => { setDate(e.target.value); setSlot(''); }}
              className="input" />
          </div>

          <div className="field">
            <label className="label">Time Slot</label>
            {loadingSlots ? (
              <div className="text-mute" style={{ fontSize: 14 }}>Checking availability…</div>
            ) : slots.length === 0 ? (
              <div className="text-mute" style={{ fontSize: 14 }}>
                {date ? 'No availability for this date.' : 'Select a date to see slots.'}
              </div>
            ) : (
              <div className="booking__slot-row">
                {slots.map(s => (
                  <button key={s.slot} type="button"
                    onClick={() => setSlot(s.slot)}
                    className={`booking__slot-btn${slot === s.slot ? ' is-active' : ''}`}>
                    {s.slot} <small>· {s.seatsLeft} seats</small>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="field">
            <label className="label">Guests</label>
            <div className="booking__count">
              <button type="button" className="booking__count-btn"
                onClick={() => setGuestsCount(c => Math.max(1, c - 1))}>−</button>
              <div className="booking__count-num">{guestsCount}</div>
              <button type="button" className="booking__count-btn"
                onClick={() => setGuestsCount(c => Math.min(20, c + 1))}>+</button>
            </div>
          </div>

          <div className="booking__actions is-end">
            <button type="button" disabled={!canStep1}
              onClick={() => setStep(2)}
              className="btn btn--primary">Continue</button>
          </div>
        </section>
      )}

      {step === 2 && (
        <section className="stack-lg">
          <h2 className="booking__section-title">Select a Menu</h2>
          <div className="booking__menu-list">
            {menus.map(m => (
              <button type="button" key={m.id}
                onClick={() => setMenuId(m.id)}
                className={`booking__menu-card${menuId === m.id ? ' is-active' : ''}`}>
                <div className="booking__menu-row">
                  <div>
                    <div className="booking__menu-name">{m.name}</div>
                    {m.description ? <div className="booking__menu-desc">{m.description}</div> : null}
                    {m.course_count ? <div className="booking__courses">{m.course_count} courses</div> : null}
                  </div>
                  <div>
                    <div className="booking__menu-price">{formatINR(m.price_per_person)}</div>
                    <div className="booking__menu-per">per person</div>
                  </div>
                </div>
              </button>
            ))}
          </div>

          <div className="booking__actions">
            <button type="button" onClick={() => setStep(1)} className="btn btn--outline">Back</button>
            <button type="button" disabled={!canStep2}
              onClick={() => setStep(3)}
              className="btn btn--primary">Continue</button>
          </div>
        </section>
      )}

      {step === 3 && (
        <section className="stack-lg">
          <h2 className="booking__section-title">Guest Names</h2>
          <p className="booking__hint">Enter every guest's name, including your own.</p>

          <div>
            {guestNames.map((name, i) => (
              <div key={i} className="field">
                <label className="label">Guest {i + 1}</label>
                <input type="text" value={name}
                  onChange={(e) => {
                    const next = [...guestNames]; next[i] = e.target.value; setGuestNames(next);
                  }}
                  placeholder="Full name"
                  className="input" />
              </div>
            ))}
          </div>

          <div className="booking__actions">
            <button type="button" onClick={() => setStep(2)} className="btn btn--outline">Back</button>
            <button type="button" disabled={!canStep3}
              onClick={() => setStep(4)}
              className="btn btn--primary">Continue</button>
          </div>
        </section>
      )}

      {step === 4 && (
        <section className="stack-lg">
          <h2 className="booking__section-title">Your Details</h2>

          <div className="field">
            <label className="label">Full Name</label>
            <input className="input" value={contact.name}
              onChange={e => setContact(c => ({ ...c, name: e.target.value }))} />
          </div>
          <div className="field">
            <label className="label">Email</label>
            <input className="input" type="email" value={contact.email}
              onChange={e => setContact(c => ({ ...c, email: e.target.value }))} />
          </div>
          <div className="field">
            <label className="label">WhatsApp Number</label>
            <input className="input" type="tel" placeholder="10-digit mobile"
              value={contact.phone}
              onChange={e => setContact(c => ({ ...c, phone: e.target.value }))} />
          </div>
          <div className="field">
            <label className="label">Special Requests (optional)</label>
            <textarea className="textarea" rows={3}
              value={specialRequests}
              onChange={e => setSpecialRequests(e.target.value)} />
          </div>

          <Summary
            date={date} slot={slot} guestsCount={guestsCount}
            menu={selectedMenu} total={total} />

          <div className="booking__actions">
            <button type="button" onClick={() => setStep(3)} className="btn btn--outline">Back</button>
            <button type="button" disabled={!canStep4 || submitting}
              onClick={handlePayAndBook}
              className="btn btn--primary">
              {submitting ? 'Processing…' : `Pay ${formatINR(total)} & Confirm`}
            </button>
          </div>
        </section>
      )}
    </div>
  );
}

function StepIndicator({ step }) {
  const labels = ['Details', 'Menu', 'Guests', 'Confirm'];
  return (
    <ol className="booking__steps">
      {labels.map((l, i) => {
        const n = i + 1;
        const done   = n < step;
        const active = n === step;
        const cls    = ['booking__step'];
        if (done) cls.push('booking__step--done');
        if (active) cls.push('booking__step--active');
        return (
          <li key={l} className={cls.join(' ')}>
            <span className="booking__step-num">{n}</span>
            <span className="booking__step-label">{l}</span>
            {n < labels.length ? <span className="booking__step-sep" /> : null}
          </li>
        );
      })}
    </ol>
  );
}

function Summary({ date, slot, guestsCount, menu, total }) {
  if (!menu) return null;
  return (
    <div className="booking__summary">
      <div className="booking__summary-label">Summary</div>
      <Row k="Date" v={date} />
      <Row k="Time" v={slot} />
      <Row k="Guests" v={guestsCount} />
      <Row k="Menu" v={menu.name} />
      <Row k="Per person" v={formatINR(menu.price_per_person)} />
      <div className="booking__summary-total">
        <span>Total</span><span>{formatINR(total)}</span>
      </div>
    </div>
  );
}

function Row({ k, v }) {
  return <div className="booking__summary-row"><span className="text-mute">{k}</span><span>{v}</span></div>;
}
