import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { AdminLoginClient } from '@/components/AdminLoginClient';
import { SESSION_COOKIE_NAME, verifySessionToken } from '@/lib/session';

export const dynamic = 'force-dynamic';

export default async function AdminLoginPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const session = await verifySessionToken(token);
  if (session) {
    redirect('/admin');
  }
  return <AdminLoginClient />;
}
