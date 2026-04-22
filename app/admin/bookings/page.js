import { createSupabaseAdminClient } from '@/lib/supabase/server';
import { formatINR, formatDateLong } from '@/lib/format';
import BookingActions from '@/components/admin/BookingActions';

export const dynamic = 'force-dynamic';

async function getBookings(searchParams) {
  const s = createSupabaseAdminClient();
  let q = s.from('bookings').select(`
    id, reference_code, date, slot, guests_count, guest_names,
    customer_name, customer_email, customer_phone,
    total_amount, payment_status, status, special_requests,
    menus ( name )
  `).order('date', { ascending: false }).order('slot');

  if (searchParams.status) q = q.eq('status', searchParams.status);
  if (searchParams.date)   q = q.eq('date', searchParams.date);
  const { data } = await q.limit(200);
  return data || [];
}

export default async function BookingsPage({ searchParams }) {
  const bookings = await getBookings(searchParams || {});

  return (
    <div>
      <h1 className="admin__title">Bookings</h1>

      <form className="admin-filter" action="/admin/bookings">
        <select name="status" defaultValue={searchParams?.status || ''} className="select">
          <option value="">All statuses</option>
          <option value="pending">Pending</option>
          <option value="confirmed">Confirmed</option>
          <option value="cancelled">Cancelled</option>
          <option value="completed">Completed</option>
        </select>
        <input name="date" type="date" defaultValue={searchParams?.date || ''} className="input" />
        <button className="btn btn--outline">Filter</button>
      </form>

      {bookings.length === 0 ? (
        <p className="text-mute">No bookings.</p>
      ) : bookings.map(b => (
        <details key={b.id} className="admin-booking-item">
          <summary>
            <span className="mono">{b.reference_code}</span>
            <span>{formatDateLong(b.date)} · {b.slot}</span>
            <span>{b.customer_name}</span>
            <span>{b.guests_count} pax</span>
            <span>{formatINR(b.total_amount)}</span>
            <span className={`pill pill--${b.status}`}>{b.status}</span>
            <span className="text-mute" style={{ fontSize: 12 }}>{b.menus?.name}</span>
          </summary>
          <div className="admin-booking-item__body">
            <div className="admin-booking-item__kv">
              <div><span className="admin-booking-item__kv-label">Email: </span>{b.customer_email}</div>
              <div><span className="admin-booking-item__kv-label">Phone: </span>{b.customer_phone}</div>
              <div><span className="admin-booking-item__kv-label">Payment: </span>{b.payment_status}</div>
              {b.special_requests ? (
                <div style={{ marginTop: 8 }}><span className="admin-booking-item__kv-label">Notes: </span>{b.special_requests}</div>
              ) : null}
            </div>
            <div>
              <div className="admin-booking-item__kv-label" style={{ marginBottom: 4 }}>Guests</div>
              <ol style={{ listStyle: 'decimal', paddingLeft: '1.25rem' }}>
                {(b.guest_names || []).map((n, i) => <li key={i}>{n}</li>)}
              </ol>
            </div>
            <div className="admin-booking-item__actions">
              <BookingActions bookingId={b.id} currentStatus={b.status} />
            </div>
          </div>
        </details>
      ))}
    </div>
  );
}
