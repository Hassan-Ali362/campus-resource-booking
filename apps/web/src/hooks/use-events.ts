'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { EventDto, EventInput, Paginated } from '@campus/shared';
import { api } from '@/lib/api-client';
import { queryKeys, type EventFilters } from '@/lib/query-keys';

export function useEvents(filters: EventFilters, initial?: { events: Paginated<EventDto>; fetchedAt: number }) {
  return useQuery({
    queryKey: queryKeys.eventList(filters),
    queryFn: () => {
      const params = new URLSearchParams({ page: String(filters.page), limit: String(filters.limit), q: filters.q });
      return api<Paginated<EventDto>>(`/api/bff/resources?${params}`);
    },
    initialData: initial?.events,
    initialDataUpdatedAt: initial?.fetchedAt,
    placeholderData: keepPreviousData,
  });
}

/** Starts from the server-rendered event and stays current through `seats:changed`. */
export function useEvent(initial: EventDto) {
  const { data } = useQuery({
    queryKey: queryKeys.event(initial.id),
    queryFn: async () => (await api<{ data: EventDto }>(`/api/bff/resources/${initial.id}`)).data,
    initialData: initial,
  });
  return data;
}

export function useSaveEvent() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id?: string; input: EventInput }) =>
      api<{ data: EventDto }>(id ? `/api/staff/resources/${id}` : '/api/staff/resources', { method: id ? 'PUT' : 'POST', body: input }),
    onSuccess: () => client.invalidateQueries({ queryKey: queryKeys.events }),
  });
}

export function useDeleteEvent() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api<{ data: { id: string } }>(`/api/staff/resources/${id}`, { method: 'DELETE' }),
    onSuccess: () => client.invalidateQueries({ queryKey: queryKeys.events }),
  });
}
