'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { EventDto, ManagedReservationDto, Paginated, ReservationDto, ReservationStatus } from '@campus/shared';
import { api } from '@/lib/api-client';
import { queryKeys, type ReservationFilters } from '@/lib/query-keys';

const OPTIMISTIC_PREFIX = 'optimistic-';
export const isOptimistic = (reservation: ReservationDto) => reservation.id.startsWith(OPTIMISTIC_PREFIX);

export function useMyReservations() {
  return useQuery({
    queryKey: queryKeys.myReservations,
    queryFn: async () => (await api<{ data: ReservationDto[] }>('/api/bff/bookings/mine')).data,
  });
}

let sequence = 0;

/** Optimistic create: the reservation is listed at once and removed again if the API refuses it. */
export function useCreateReservation() {
  const client = useQueryClient();
  const key = queryKeys.myReservations;

  return useMutation({
    mutationFn: async ({ event, seats }: { event: EventDto; seats: number }) =>
      (await api<{ data: ReservationDto }>('/api/bff/bookings', { method: 'POST', body: { resourceId: event.id, seats } })).data,

    onMutate: async ({ event, seats }) => {
      // A refetch already in flight would overwrite the temporary row.
      await client.cancelQueries({ queryKey: key });
      const previous = client.getQueryData<ReservationDto[]>(key);
      const now = new Date().toISOString();
      const temporary: ReservationDto = {
        id: `${OPTIMISTIC_PREFIX}${(sequence += 1)}`,
        resourceId: event.id,
        seats,
        status: 'PENDING',
        createdAt: now,
        updatedAt: now,
        event: { id: event.id, title: event.title, venue: event.venue, startsAt: event.startsAt },
      };
      // With no list loaded there is nothing to update; onSettled fetches it.
      if (previous) client.setQueryData<ReservationDto[]>(key, [temporary, ...previous]);
      return { previous, temporaryId: temporary.id };
    },

    onError: (_error, _input, context) => {
      if (context?.previous) client.setQueryData(key, context.previous);
    },

    // The live update may have delivered the real row already, so drop both before adding it.
    onSuccess: (created, _input, { temporaryId }) => {
      client.setQueryData<ReservationDto[]>(key, (list) =>
        list && [created, ...list.filter((r) => r.id !== temporaryId && r.id !== created.id)],
      );
    },

    onSettled: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: queryKeys.reservations }),
        client.invalidateQueries({ queryKey: queryKeys.events }),
      ]),
  });
}

export function useCancelReservation() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api<{ data: ReservationDto }>(`/api/bff/bookings/${id}/cancel`, { method: 'PATCH' }),
    onSettled: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: queryKeys.reservations }),
        client.invalidateQueries({ queryKey: queryKeys.events }),
      ]),
  });
}

/** Filtering by event uses the nested URI /resources/:id/bookings. */
export function useManagedReservations(filters: ReservationFilters) {
  return useQuery({
    queryKey: queryKeys.managedReservations(filters),
    queryFn: () => {
      const params = new URLSearchParams({ page: String(filters.page), limit: '15' });
      if (filters.status) params.set('status', filters.status);
      const base = filters.resourceId ? `/api/staff/resources/${filters.resourceId}/bookings` : '/api/staff/bookings';
      return api<Paginated<ManagedReservationDto>>(`${base}?${params}`);
    },
    placeholderData: keepPreviousData,
  });
}

export function useSetReservationStatus() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: ReservationStatus }) =>
      api<{ data: ManagedReservationDto }>(`/api/staff/bookings/${id}/status`, { method: 'PATCH', body: { status } }),
    onSettled: () => client.invalidateQueries({ queryKey: queryKeys.reservations }),
  });
}
