import Link from 'next/link';
import { createSupabaseAdminClient } from '@/lib/supabase/server';
import { formatINR } from '@/lib/format';

export const dynamic = 'force-dynamic';

async function getStats() {
  const s = createSupabaseAdminClient();
  const today = new Date().toISOString().slice(0, 10);

  const [{ count: confirmedCount }, { count: pendingCount }, { data: revenueRows }, { data: upcoming }] =
    await Promise.all([
      s.from('bookings').select('*', { count: 'exact', head: true }).eq('status', 'confirmed'),
      s.from('bookings').select('*', { count: 'exact', head: true }).eq('status', 'pending'),
      s.from('bookings').select('total_amount').eq('payment_status', 'paid'),
      s.from('bookings')
        .select('id, reference_code, date, slot, guests_count, customer_name, total_amount')
        .eq('status', 'confirmed').gte('date', today)
        .order('date').limit(5)
    ]);

  const revenue = (revenueRows || []).reduce((sum, r) => sum + (r.total_amount || 0), 0);
  return { confirmedCount, pendingCount, revenue, upcoming: upcoming || [] };
}

export default async function AdminHome() {
  const { confirmedCount, pendingCount, revenue, upcoming } = await getStats();

  return (
    <div>
      <h1 className="admin__title">Overview</h1>

      <div className="admin-stats">
        <Stat label="Confirmed bookings" value={confirmedCount ?? 0} />
        <Stat label="Pending bookings"   value={pendingCount ?? 0} />
        <Stat label="Total revenue"      value={formatINR(revenue)} />
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <h2 className="admin__subtitle" style={{ marginBottom: 0 }}>Upcoming</h2>
        <Link href="/admin/bookings" style={{ fontSize: 14, textDecoration: 'underline' }}>All bookings →</Link>
      </div>

      {upcoming.length === 0 ? (
        <p className="text-mute" style={{ fontSize: 14 }}>No upcoming reservations.</p>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Ref</th><th>Date</th><th>Slot</th>
                <th>Guest</th><th>Pax</th><th className="is-right">Amount</th>
              </tr>
            </thead>
            <tbody>
              {upcoming.map(b => (
                <tr key={b.id}>
                  <td style={{ fontFamily: 'ui-monospace, Menlo, monospace', fontSize: 12 }}>{b.reference_code}</td>
                  <td>{b.date}</td>
                  <td>{b.slot}</td>
                  <td>{b.customer_name}</td>
                  <td>{b.guests_count}</td>
                  <td className="is-right">{formatINR(b.total_amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div className="admin-stat">
      <div className="admin-stat__label">{label}</div>
      <div className="admin-stat__value">{value}</div>
    </div>
  );
}
