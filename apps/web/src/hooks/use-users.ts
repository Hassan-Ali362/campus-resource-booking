'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Role, UserDto } from '@campus/shared';
import { api } from '@/lib/api-client';
import { queryKeys } from '@/lib/query-keys';

export const useUsers = () =>
  useQuery({ queryKey: queryKeys.users, queryFn: async () => (await api<{ data: UserDto[] }>('/api/staff/users')).data });

export function useChangeRole() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, role }: { id: string; role: Role }) =>
      api<{ data: UserDto }>(`/api/staff/users/${id}/role`, { method: 'PATCH', body: { role } }),
    onSettled: () => client.invalidateQueries({ queryKey: queryKeys.users }),
  });
}
