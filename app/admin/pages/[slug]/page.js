import { notFound } from 'next/navigation';
import { createSupabaseAdminClient } from '@/lib/supabase/server';
import PageEditor from '@/components/admin/PageEditor';

export const dynamic = 'force-dynamic';

export default async function EditPage({ params }) {
  const s = createSupabaseAdminClient();
  const { data } = await s.from('pages').select('*').eq('slug', params.slug).maybeSingle();
  if (!data) notFound();
  return (
    <div>
      <h1 className="admin__title">Edit: {data.title}</h1>
      <PageEditor page={data} />
    </div>
  );
}
