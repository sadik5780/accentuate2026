import { createSupabaseAdminClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

async function getData() {
  const s = createSupabaseAdminClient();
  const [{ data: outdoor }, { data: applications }] = await Promise.all([
    s.from('outdoor_event_requests').select('*').order('created_at', { ascending: false }).limit(100),
    s.from('career_applications')
      .select('id, full_name, email, phone, resume_url, cover_letter, created_at, career_openings ( title )')
      .order('created_at', { ascending: false }).limit(100)
  ]);
  return { outdoor: outdoor || [], applications: applications || [] };
}

export default async function LeadsPage() {
  const { outdoor, applications } = await getData();

  return (
    <div>
      <h1 className="admin__title">Outdoor Event Requests</h1>
      <div className="admin-table-wrap" style={{ marginBottom: '3rem' }}>
        <table className="admin-table admin-table--top-align">
          <thead>
            <tr>
              <th>Name</th><th>Contact</th>
              <th>Event</th><th>Location</th>
              <th>Message</th><th>When</th>
            </tr>
          </thead>
          <tbody>
            {outdoor.length === 0 ? (
              <tr><td colSpan={6} style={{ padding: '1.5rem', textAlign: 'center', color: 'rgba(0,0,0,0.5)' }}>No requests.</td></tr>
            ) : outdoor.map(r => (
              <tr key={r.id}>
                <td>{r.full_name}</td>
                <td><div>{r.email}</div><div className="text-mute" style={{ fontSize: 12 }}>{r.phone}</div></td>
                <td>{r.event_date || '—'}<div className="text-mute" style={{ fontSize: 12 }}>{r.guests_count ? `${r.guests_count} guests` : ''}</div></td>
                <td>{r.location || '—'}</td>
                <td style={{ maxWidth: '28rem', whiteSpace: 'pre-wrap' }}>{r.message || '—'}</td>
                <td className="text-mute" style={{ fontSize: 12 }}>{new Date(r.created_at).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2 className="admin__title" style={{ fontSize: '2rem' }}>Career Applications</h2>
      <div className="admin-table-wrap">
        <table className="admin-table admin-table--top-align">
          <thead>
            <tr>
              <th>Name</th><th>Role</th>
              <th>Contact</th><th>Resume</th>
              <th>Note</th><th>When</th>
            </tr>
          </thead>
          <tbody>
            {applications.length === 0 ? (
              <tr><td colSpan={6} style={{ padding: '1.5rem', textAlign: 'center', color: 'rgba(0,0,0,0.5)' }}>No applications.</td></tr>
            ) : applications.map(a => (
              <tr key={a.id}>
                <td>{a.full_name}</td>
                <td>{a.career_openings?.title || 'General'}</td>
                <td><div>{a.email}</div><div className="text-mute" style={{ fontSize: 12 }}>{a.phone}</div></td>
                <td>{a.resume_url ? <a href={a.resume_url} target="_blank" rel="noreferrer" className="link-btn">Open</a> : '—'}</td>
                <td style={{ maxWidth: '28rem', whiteSpace: 'pre-wrap' }}>{a.cover_letter || '—'}</td>
                <td className="text-mute" style={{ fontSize: 12 }}>{new Date(a.created_at).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
