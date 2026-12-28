import { render, screen } from '@testing-library/react';
import { EventCard } from '@/components/event-card';
import { event } from './fixtures';

describe('EventCard', () => {
  it('shows how many seats are available and links to the event', () => {
    render(<EventCard event={event} />);
    expect(screen.getByText('12 of 40 seats left')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: event.title })).toHaveAttribute('href', '/resources/event-1');
  });

  it('says so when no seats are left', () => {
    render(<EventCard event={{ ...event, seatsAvailable: 0 }} />);
    expect(screen.getByText('No seats left')).toBeInTheDocument();
  });

  it('says so when staff closed reservations, even with seats free', () => {
    render(<EventCard event={{ ...event, status: 'CLOSED' }} />);
    expect(screen.getByText('Reservations closed')).toBeInTheDocument();
  });
});
