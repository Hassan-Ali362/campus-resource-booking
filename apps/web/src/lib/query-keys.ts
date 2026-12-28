import type { ReservationStatus } from '@campus/shared';

export interface EventFilters {
  page: number;
  limit: number;
  q: string;
}
export interface ReservationFilters {
  page: number;
  resourceId: string;
  status: ReservationStatus | '';
}

export const queryKeys = {
  events: ['events'] as const,
  eventLists: ['events', 'list'] as const,
  eventList: (filters: EventFilters) => ['events', 'list', filters] as const,
  event: (id: string) => ['events', 'detail', id] as const,
  reservations: ['reservations'] as const,
  myReservations: ['reservations', 'mine'] as const,
  managedReservations: (filters: ReservationFilters) => ['reservations', 'managed', filters] as const,
  users: ['users'] as const,
};
