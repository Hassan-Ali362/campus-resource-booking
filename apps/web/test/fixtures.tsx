import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import type { ReactElement } from 'react';
import type { EventDto, ReservationDto } from '@campus/shared';

export const event: EventDto = {
  id: 'event-1',
  title: 'Machine Learning Workshop',
  description: 'Hands-on session.',
  category: 'Workshop',
  venue: 'CS Lab 4',
  startsAt: '2030-03-01T05:00:00.000Z',
  endsAt: '2030-03-01T08:00:00.000Z',
  capacity: 40,
  seatsAvailable: 12,
  status: 'OPEN',
  createdAt: '2029-01-01T00:00:00.000Z',
  updatedAt: '2029-01-01T00:00:00.000Z',
};

export const reservation: ReservationDto = {
  id: 'reservation-1',
  resourceId: event.id,
  seats: 2,
  status: 'PENDING',
  createdAt: '2029-02-01T00:00:00.000Z',
  updatedAt: '2029-02-01T00:00:00.000Z',
  event: { id: event.id, title: event.title, venue: event.venue, startsAt: event.startsAt },
};

export function renderWithQuery(ui: ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
  return client;
}
