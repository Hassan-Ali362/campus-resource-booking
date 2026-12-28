'use client';

import { useSession } from 'next-auth/react';
import { ROLES, type Role } from '@campus/shared';
import { useChangeRole, useUsers } from '@/hooks/use-users';
import { titleCase } from '@/lib/format';
import { ErrorNotice, SkeletonRows } from '../ui';

/** Admin only. */
export function UserManager() {
  const { data: session } = useSession();
  const { data, error, isPending, refetch } = useUsers();
  const change = useChangeRole();

  return (
    <section aria-label="Accounts">
      <p className="mb-4 max-w-prose text-sm text-muted">The API applies a new role immediately. The person sees their new menu after signing in again.</p>
      {change.error && (
        <div className="mb-4">
          <ErrorNotice title="Role not changed" message={change.error.message} />
        </div>
      )}
      {isPending && <SkeletonRows rows={3} label="Loading accounts" />}
      {error && !data && <ErrorNotice title="Accounts could not be loaded" message={error.message} onRetry={() => void refetch()} />}
      {data && (
        <ul className="panel divide-y divide-line">
          {data.map((user) => (
            <li key={user.id} className="flex flex-wrap items-center gap-4 p-4">
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{user.name}</p>
                <p className="text-sm text-muted">{user.username}</p>
              </div>
              {user.id === session?.user.id ? (
                <p className="text-sm text-muted">{titleCase(user.role)} (you)</p>
              ) : (
                <select
                  aria-label={`Role of ${user.username}`}
                  className="control w-36"
                  value={user.role}
                  disabled={change.isPending}
                  onChange={(e) => change.mutate({ id: user.id, role: e.target.value as Role })}
                >
                  {ROLES.map((role) => (
                    <option key={role} value={role}>
                      {titleCase(role)}
                    </option>
                  ))}
                </select>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
