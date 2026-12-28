export const ROLES = ['STUDENT', 'STAFF', 'ADMIN'] as const;
export type Role = (typeof ROLES)[number];

/** Roles allowed to manage events and reservations. */
export const MANAGER_ROLES: readonly Role[] = ['STAFF', 'ADMIN'];
export const isManager = (role: Role | undefined): boolean => role === 'STAFF' || role === 'ADMIN';

export const EVENT_STATUSES = ['OPEN', 'CLOSED'] as const;
export type EventStatus = (typeof EVENT_STATUSES)[number];

export const RESERVATION_STATUSES = ['PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED'] as const;
export type ReservationStatus = (typeof RESERVATION_STATUSES)[number];

/** Forward-only lifecycle. COMPLETED and CANCELLED are terminal. */
export const ALLOWED_TRANSITIONS: Readonly<Record<ReservationStatus, readonly ReservationStatus[]>> = {
  PENDING: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['COMPLETED', 'CANCELLED'],
  COMPLETED: [],
  CANCELLED: [],
};

export const canTransition = (from: ReservationStatus, to: ReservationStatus): boolean =>
  ALLOWED_TRANSITIONS[from].includes(to);

/** Every status from which `to` can be reached in one step. */
export const sourcesOf = (to: ReservationStatus): ReservationStatus[] =>
  RESERVATION_STATUSES.filter((from) => canTransition(from, to));

export const MAX_SEATS_PER_RESERVATION = 5;

export interface UserDto {
  id: string;
  username: string;
  name: string;
  role: Role;
}

export interface EventDto {
  id: string;
  title: string;
  description: string;
  category: string;
  venue: string;
  startsAt: string;
  endsAt: string;
  capacity: number;
  seatsAvailable: number;
  status: EventStatus;
  createdAt: string;
  updatedAt: string;
}

export interface ReservationDto {
  id: string;
  resourceId: string;
  seats: number;
  status: ReservationStatus;
  createdAt: string;
  updatedAt: string;
  event: Pick<EventDto, 'id' | 'title' | 'venue' | 'startsAt'>;
}

/** Staff view: adds who made the reservation. */
export interface ManagedReservationDto extends ReservationDto {
  student: Pick<UserDto, 'id' | 'username' | 'name'>;
}

export interface PageMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface Paginated<T> {
  data: T[];
  meta: PageMeta;
}

export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    correlationId?: string;
    details?: Array<{ field: string; message: string }>;
  };
}

export interface LoginResponse {
  accessToken: string;
  user: UserDto;
}
