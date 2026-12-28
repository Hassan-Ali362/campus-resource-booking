'use client';

import { SiteFooter } from '@/components/site-footer';
import './globals.css';

/** Replaces the root layout when that itself fails, so it brings its own footer. */
export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <html lang="en">
      <body className="flex min-h-dvh flex-col font-sans antialiased">
        <main className="container-page flex-1 py-20">
          <h1 className="text-3xl font-bold">Something went wrong</h1>
          <p className="mt-2 text-muted">The site hit an unexpected problem.</p>
          <button type="button" onClick={reset} className="btn btn-primary mt-6">
            Try again
          </button>
        </main>
        <SiteFooter />
      </body>
    </html>
  );
}
