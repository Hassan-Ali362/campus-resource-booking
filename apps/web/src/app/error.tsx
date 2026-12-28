'use client';

import { ErrorNotice } from '@/components/ui';

/** A full reload also recovers from a script that failed to download, which `reset()` cannot. */
export default function ErrorPage() {
  return (
    <div className="container-page py-20">
      <h1 className="mb-6 text-3xl font-bold">This page could not be loaded</h1>
      <ErrorNotice
        title="Part of the page did not arrive"
        message="Your reservations are safe. Check your connection, then load the page again."
        onRetry={() => window.location.reload()}
      />
    </div>
  );
}
