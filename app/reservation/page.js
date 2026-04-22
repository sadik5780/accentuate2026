import BookingForm from '@/components/BookingForm';
import RazorpayScript from '@/components/RazorpayScript';
import { createSupabaseAdminClient } from '@/lib/supabase/server';

export const metadata = { title: 'Reservation' };
export const dynamic = 'force-dynamic';

async function getMenus() {
  const supabase = createSupabaseAdminClient();
  const { data } = await supabase
    .from('menus')
    .select('id, name, description, price_per_person, course_count')
    .eq('is_active', true)
    .order('sort_order');
  return data || [];
}

export default async function ReservationPage() {
  const menus = await getMenus();

  return (
    <>
      <RazorpayScript />
      <section className="container-x page">
        <div className="page__header">
          <div className="hairline" style={{ margin: '0 auto 1.5rem' }} />
          <div className="page__eyebrow">Reserve</div>
          <h1 className="page__title">A seat at the table</h1>
          <p className="page__lead">Reservations are confirmed once payment is received.</p>
        </div>

        {menus.length === 0 ? (
          <div className="text-center text-mute">
            No menus are currently available. Please check back shortly.
          </div>
        ) : (
          <BookingForm menus={menus} />
        )}
      </section>
    </>
  );
}
