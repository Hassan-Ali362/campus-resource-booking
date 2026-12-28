import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = { title: 'Page not found' };

export default function NotFound() {
  return (
    <div className="container-page py-20">
      <h1 className="text-3xl font-bold">404: page not found</h1>
      <p className="mt-2 max-w-prose text-muted">There is nothing at this address. Check the link, or start from one of these pages.</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link href="/resources" className="btn btn-primary">
          Browse events
        </Link>
        <Link href="/" className="btn btn-secondary">
          Go to the home page
        </Link>
      </div>
    </div>
  );
}
