import Link from 'next/link';
import { headers } from 'next/headers';
import SignOutButton from '@/components/admin/SignOutButton';
import { getCurrentAdmin } from '@/lib/supabase/server';

export const metadata = { title: 'Admin' };
export const dynamic = 'force-dynamic';

const sections = [
  { href: '/admin',              label: 'Overview'    },
  { href: '/admin/bookings',     label: 'Bookings'    },
  { href: '/admin/availability', label: 'Availability'},
  { href: '/admin/menus',        label: 'Menus'       },
  { href: '/admin/pages',        label: 'Pages (CMS)' },
  { href: '/admin/retail',       label: 'Retail Shop' },
  { href: '/admin/leads',        label: 'Leads'       }
];

export default async function AdminLayout({ children }) {
  const pathname = headers().get('x-invoke-path') || '';
  const isLogin  = pathname.includes('/admin/login');
  const admin    = isLogin ? null : await getCurrentAdmin();

  if (isLogin) return <>{children}</>;

  return (
    <div className="admin">
      <aside className="admin__sidebar">
        <div className="admin__brand">Admin</div>
        {sections.map(s => (
          <Link key={s.href} href={s.href} className="admin__nav-link">{s.label}</Link>
        ))}
        <div className="admin__footer">
          <div className="admin__footer-email">{admin?.email}</div>
          <SignOutButton />
        </div>
      </aside>
      <section className="admin__main">{children}</section>
    </div>
  );
}
