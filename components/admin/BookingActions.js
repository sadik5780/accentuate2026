'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';

export default function BookingActions({ bookingId, currentStatus }) {
  const router = useRouter();
  const [pending, start] = useTransition();

  async function mutate(status) {
    if (!confirm(`Set booking to "${status}"?`)) return;
    start(async () => {
      await fetch(`/api/admin/bookings/${bookingId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      });
      router.refresh();
    });
  }

  return (
    <div className="admin-row-actions">
      {currentStatus !== 'confirmed' && <button className="btn btn--outline" disabled={pending} onClick={() => mutate('confirmed')}>Mark Confirmed</button>}
      {currentStatus !== 'completed' && <button className="btn btn--outline" disabled={pending} onClick={() => mutate('completed')}>Mark Completed</button>}
      {currentStatus !== 'cancelled' && <button className="btn btn--outline" disabled={pending} onClick={() => mutate('cancelled')}>Cancel (release seats)</button>}
    </div>
  );
}
