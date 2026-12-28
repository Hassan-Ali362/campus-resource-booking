'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useSession } from 'next-auth/react';
import { useEffect } from 'react';
import { io, type Socket } from 'socket.io-client';
import { REALTIME, type EventDto, type Paginated, type SeatsChangedPayload, type ServerToClientEvents } from '@campus/shared';
import { useToast } from '@/components/toast';
import { api } from '@/lib/api-client';
import { queryKeys } from '@/lib/query-keys';

const SOCKET_URL = process.env.NEXT_PUBLIC_API_BASE_URL;
const RETRY_MS = 5_000;

/** One socket per tab. Visitors get public seat updates; signed-in users also get their own reservations. */
export function useRealtime(): void {
  const client = useQueryClient();
  const toast = useToast();
  const { data: session, status } = useSession();
  const userId = session?.user.id;

  useEffect(() => {
    if (!SOCKET_URL || status === 'loading') return;

    const socket: Socket<ServerToClientEvents> = io(SOCKET_URL, {
      transports: ['websocket'], // the API does not offer long polling
      // Called for every connection attempt, so each one gets a fresh short-lived ticket.
      auth: (send) => {
        if (!userId) return send({});
        api<{ ticket: string }>('/api/bff/auth/socket-ticket', { method: 'POST' }).then(send, () => send({ ticket: '' }));
      },
    });
    let retry: ReturnType<typeof setTimeout> | undefined;
    const reconnectSoon = () => {
      // `active` means Socket.IO is already retrying on its own.
      if (!socket.active) retry = setTimeout(() => socket.connect(), RETRY_MS);
    };

    let connectedBefore = false;
    socket.on('connect', () => {
      if (connectedBefore) void client.invalidateQueries(); // catch up on what was missed
      connectedBefore = true;
    });
    socket.on('connect_error', reconnectSoon);
    socket.on('disconnect', (reason) => {
      if (reason === 'io server disconnect') reconnectSoon();
    });

    socket.on(REALTIME.seatsChanged, ({ eventId, ...seats }: SeatsChangedPayload) => {
      const patch = (event: EventDto): EventDto => (event.id === eventId ? { ...event, ...seats } : event);
      client.setQueriesData<Paginated<EventDto>>({ queryKey: queryKeys.eventLists }, (page) => page && { ...page, data: page.data.map(patch) });
      client.setQueryData<EventDto>(queryKeys.event(eventId), (event) => event && patch(event));
    });
    socket.on(REALTIME.eventChanged, () => void client.invalidateQueries({ queryKey: queryKeys.events }));
    socket.on(REALTIME.reservationChanged, ({ action, reservation }) => {
      void client.invalidateQueries({ queryKey: queryKeys.reservations });
      if (session?.user.role === 'STUDENT' && action === 'status-changed') {
        toast(`Your reservation for ${reservation.event.title} is now ${reservation.status.toLowerCase()}.`);
      }
    });

    return () => {
      clearTimeout(retry);
      socket.disconnect();
    };
  }, [client, toast, status, userId, session?.user.role]);
}
