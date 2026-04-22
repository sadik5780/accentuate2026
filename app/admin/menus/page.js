import { createSupabaseAdminClient } from '@/lib/supabase/server';
import MenusManager from '@/components/admin/MenusManager';

export const dynamic = 'force-dynamic';

export default async function Page() {
  const s = createSupabaseAdminClient();
  const { data } = await s.from('menus').select('*').order('sort_order');
  return (
    <div>
      <h1 className="admin__title">Menus</h1>
      <MenusManager initial={data || []} />
    </div>
  );
}
