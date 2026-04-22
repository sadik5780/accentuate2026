import Link from 'next/link';
import { createSupabaseAdminClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export default async function Page() {
  const s = createSupabaseAdminClient();
  const { data } = await s.from('pages').select('id, slug, title, is_published, updated_at').order('slug');

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <h1 className="admin__title" style={{ marginBottom: 0 }}>Pages (CMS)</h1>
        <Link href="/admin/pages/new" className="btn btn--primary">+ New Page</Link>
      </div>

      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Slug</th><th>Title</th><th>Published</th><th>Updated</th><th />
            </tr>
          </thead>
          <tbody>
            {(data || []).map(p => (
              <tr key={p.id}>
                <td style={{ fontFamily: 'ui-monospace, Menlo, monospace', fontSize: 12 }}>/{p.slug}</td>
                <td>{p.title}</td>
                <td>{p.is_published ? 'Yes' : 'No'}</td>
                <td className="text-mute">{new Date(p.updated_at).toLocaleString()}</td>
                <td className="is-right"><Link href={`/admin/pages/${p.slug}`} className="link-btn">Edit</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
