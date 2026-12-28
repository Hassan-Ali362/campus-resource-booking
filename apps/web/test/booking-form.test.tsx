import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReservationDto } from '@campus/shared';
import { BookingForm } from '@/components/booking-form';
import { ReservationList } from '@/components/reservation-list';
import { useMyReservations } from '@/hooks/use-reservations';
import { event, renderWithQuery, reservation } from './fixtures';

const respond = (status: number, body: unknown) => ({ ok: status < 400, status, json: async () => body }) as Response;
const fetchMock = jest.fn<Promise<Response>, [string, RequestInit?]>();
beforeEach(() => {
  fetchMock.mockReset();
  global.fetch = fetchMock as unknown as typeof fetch;
});

/** The form beside the list it updates, as on the dashboard. */
function Dashboard() {
  const { data } = useMyReservations();
  return (
    <>
      <BookingForm events={[event]} />
      {data && <ReservationList reservations={data} />}
    </>
  );
}

/** Holds the POST open so the state in between can be observed. */
async function submitWithHeldResponse() {
  let stored: ReservationDto[] = [reservation];
  let release: (response: Response) => void = () => undefined;
  fetchMock.mockImplementation((_url, init) =>
    init?.method === 'POST' ? new Promise((resolve) => (release = resolve)) : Promise.resolve(respond(200, { data: stored })),
  );
  renderWithQuery(<Dashboard />);
  const list = await screen.findByRole('list', { name: 'Your reservations' });
  expect(within(list).getAllByRole('listitem')).toHaveLength(1);

  await userEvent.selectOptions(screen.getByLabelText('Event'), event.id);
  await userEvent.click(screen.getByRole('button', { name: 'Reserve seats' }));
  await waitFor(() => expect(within(list).getAllByRole('listitem')).toHaveLength(2));
  expect(within(list).getByText('Saving…')).toBeInTheDocument();
  return { list, reply: (response: Response, after = stored) => ((stored = after), release(response)) };
}

describe('BookingForm', () => {
  it('shows validation messages for empty input and sends nothing', async () => {
    renderWithQuery(<BookingForm events={[event]} />);
    await userEvent.clear(screen.getByLabelText('Seats'));
    await userEvent.click(screen.getByRole('button', { name: 'Reserve seats' }));
    expect(screen.getByText('Choose an event', { selector: 'p' })).toBeInTheDocument();
    expect(screen.getByText('Enter how many seats you need')).toBeInTheDocument();
    expect(screen.getByLabelText('Event')).toBeInvalid();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('lists the reservation before the API answers, then keeps the saved one', async () => {
    const { list, reply } = await submitWithHeldResponse();
    const created = { ...reservation, id: 'reservation-2', seats: 1 };
    reply(respond(201, { data: created }), [created, reservation]);
    await waitFor(() => expect(within(list).queryByText('Saving…')).not.toBeInTheDocument());
    expect(within(list).getAllByRole('listitem')).toHaveLength(2);
  });

  it('rolls back on 409 and shows the message from the API beside the form', async () => {
    const { list, reply } = await submitWithHeldResponse();
    reply(respond(409, { error: { code: 'NO_SEATS_LEFT', message: 'No seats left for “Machine Learning Workshop”.' } }));
    const form = screen.getByRole('form', { name: 'Reserve seats' });
    expect(await within(form).findByText('No seats left for “Machine Learning Workshop”.')).toBeInTheDocument();
    expect(within(list).getAllByRole('listitem')).toHaveLength(1);
  });
});
