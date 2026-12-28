'use client';

import { MutationCache, QueryCache, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SessionProvider, signOut } from 'next-auth/react';
import { useState, type ReactNode } from 'react';
import { useRealtime } from '@/hooks/use-realtime';
import { ApiError } from '@/lib/api-client';
import { ToastProvider } from './toast';

/** The API no longer accepts this session, so return to the login page. */
const onError = (error: Error) => {
  if (error instanceof ApiError && error.status === 401) void signOut({ callbackUrl: '/login' });
};

const createClient = () =>
  new QueryClient({
    queryCache: new QueryCache({ onError }),
    mutationCache: new MutationCache({ onError }),
    defaultOptions: {
      queries: {
        staleTime: 10_000,
        // A 4xx answer will not change by asking again.
        retry: (failures, error) => failures < 2 && !(error instanceof ApiError && error.status >= 400 && error.status < 500),
      },
    },
  });

function Realtime() {
  useRealtime();
  return null;
}

export function Providers({ children }: { children: ReactNode }) {
  const [client] = useState(createClient);
  return (
    <SessionProvider>
      <QueryClientProvider client={client}>
        <ToastProvider>
          <Realtime />
          {children}
        </ToastProvider>
      </QueryClientProvider>
    </SessionProvider>
  );
}
