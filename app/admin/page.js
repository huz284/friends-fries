import AdminApp from '@/components/AdminApp';
import { redirect } from 'next/navigation';
import { getAdminSession } from '@/lib/auth';
export const metadata = { title: 'Admin | FRIEND FRIES' };
export default async function Page() {
  if (!await getAdminSession()) redirect('/admin/login');
  return <AdminApp />;
}
