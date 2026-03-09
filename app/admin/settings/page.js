import { redirect } from 'next/navigation';
import AdminSecuritySettings from '@/components/admin/AdminSecuritySettings';
import { requireAdmin } from '@/lib/request';

export const metadata = {
  title: 'Security Settings | Ulio Admin',
  robots: {
    index: false,
    follow: false
  }
};

export default async function AdminSettingsPage() {
  const session = await requireAdmin();

  if (!session) {
    redirect('/ulio/dev');
  }

  return <AdminSecuritySettings sessionEmail={session.email || ''} />;
}
