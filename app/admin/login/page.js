'use client';

import { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';

export const dynamic = 'force-dynamic';

function LoginInner() {
  const router = useRouter();
  const sp = useSearchParams();
  const redirect = sp.get('redirect') || '/admin';
  const initialErr = sp.get('error') === 'not_admin' ? 'Your account is not an admin.' : '';

  const [email, setEmail] = useState('');
  const [password, setPw] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr]   = useState(initialErr);

  async function submit(e) {
    e.preventDefault(); setBusy(true); setErr('');
    const supabase = createSupabaseBrowserClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) { setErr(error.message); setBusy(false); return; }
    router.replace(redirect);
    router.refresh();
  }

  return (
    <div style={{ minHeight: 'calc(100vh - 81px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1.5rem' }}>
      <form onSubmit={submit} className="form-card form-stack" style={{ padding: '2rem', background: 'var(--cream, #f1ead9)', border: '1px solid rgba(0,0,0,0.1)' }}>
        <div className="text-center" style={{ marginBottom: '1.5rem' }}>
          <div className="hairline" style={{ margin: '0 auto 1rem' }} />
          <div className="eyebrow">Admin</div>
          <h1 className="serif" style={{ fontSize: '1.875rem', marginTop: '0.5rem' }}>Sign in</h1>
        </div>
        <div className="field"><label className="label">Email</label>
          <input className="input" type="email" value={email} onChange={e => setEmail(e.target.value)} required /></div>
        <div className="field"><label className="label">Password</label>
          <input className="input" type="password" value={password} onChange={e => setPw(e.target.value)} required /></div>
        {err ? <p className="form-error">{err}</p> : null}
        <button className="btn btn--primary btn--block" disabled={busy}>
          {busy ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
    </div>
  );
}

export default function LoginPage() {
  return <Suspense fallback={null}><LoginInner /></Suspense>;
}
