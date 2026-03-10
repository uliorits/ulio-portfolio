import { redirect } from 'next/navigation';
import AdminDashboard from '@/components/admin/AdminDashboard';
import { requireAdmin } from '@/lib/request';
import { getAdminSnapshot } from '@/lib/services';

export const metadata = {
  title: 'Projects | Ulio Admin',
  robots: {
    index: false,
    follow: false
  }
};

export default async function AdminProjectsPage() {
  const session = await requireAdmin();

  if (!session) {
    redirect('/ulio/dev');
  }

  const snapshot = await getAdminSnapshot();
  const safeSnapshot = JSON.parse(JSON.stringify(snapshot));

  return <AdminDashboard initialData={safeSnapshot} sessionEmail={session.email || ''} />;
}
