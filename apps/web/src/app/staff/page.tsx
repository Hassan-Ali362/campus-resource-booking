import type { Metadata } from 'next';
import { getServerSession } from 'next-auth';
import { redirect } from 'next/navigation';
import { isManager } from '@campus/shared';
import { StaffConsole } from '@/components/staff/staff-console';
import { authOptions } from '@/lib/auth-options';

export const metadata: Metadata = { title: 'Staff console' };

/**
 * SSR through the session cookie. The role is verified here again, so the page
 * is safe even if the middleware is misconfigured or bypassed.
 */
export default async function StaffPage() {
  const user = (await getServerSession(authOptions))?.user;
  if (!user) redirect('/login?callbackUrl=/staff');
  if (!isManager(user.role)) redirect('/dashboard');

  return (
    <div className="container-page py-10">
      <h1 className="text-3xl font-bold">{user.role === 'ADMIN' ? 'Admin console' : 'Staff console'}</h1>
      <p className="mt-1 mb-6 text-muted">
        {user.role === 'ADMIN' ? 'Events, reservations and account roles.' : 'Events and reservations.'} Changes reach students immediately.
      </p>
      <StaffConsole isAdmin={user.role === 'ADMIN'} />
    </div>
  );
}
