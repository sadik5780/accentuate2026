import { createSupabaseAdminClient } from '@/lib/supabase/server';
import AvailabilityManager from '@/components/admin/AvailabilityManager';

export const dynamic = 'force-dynamic';

async function getUpcomingAvailability() {
  const today = new Date().toISOString().slice(0, 10);
  const s = createSupabaseAdminClient();
  const { data } = await s.from('availability')
    .select('id, date, slot, max_seats, booked_seats, is_blocked, note')
    .gte('date', today).order('date').order('slot').limit(500);
  return data || [];
}

export default async function Page() {
  const rows = await getUpcomingAvailability();
  return (
    <div>
      <h1 className="admin__title">Availability</h1>
      <p className="text-mute" style={{ fontSize: 14, marginBottom: '1.5rem' }}>
        Add, block, and manage bookable slots. booked_seats is updated automatically when customers reserve.
      </p>
      <AvailabilityManager initial={rows} />
    </div>
  );
}
