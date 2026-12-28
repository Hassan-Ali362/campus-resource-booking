import type { EventStatus, ReservationDto } from './domain';

/** Names are part of the exam contract: `seats:changed` is the Variant 1 live event. */
export const REALTIME = {
  seatsChanged: 'seats:changed',
  eventChanged: 'event:changed',
  reservationChanged: 'reservation:changed',
} as const;

export interface SeatsChangedPayload {
  eventId: string;
  seatsAvailable: number;
  capacity: number;
  status: EventStatus;
}
export interface EventChangedPayload {
  eventId: string;
  action: 'created' | 'updated' | 'deleted';
}
export interface ReservationChangedPayload {
  action: 'created' | 'status-changed';
  reservation: ReservationDto;
}

export interface ServerToClientEvents {
  'seats:changed': (payload: SeatsChangedPayload) => void;
  'event:changed': (payload: EventChangedPayload) => void;
  'reservation:changed': (payload: ReservationChangedPayload) => void;
}
