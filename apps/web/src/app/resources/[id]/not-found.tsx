import Link from 'next/link';

export default function EventNotFound() {
  return (
    <div className="container-page py-20">
      <h1 className="text-3xl font-bold">404: this event does not exist</h1>
      <p className="mt-2 max-w-prose text-muted">It may have been removed by staff, or the link may be incomplete.</p>
      <Link href="/resources" className="btn btn-primary mt-6">
        Browse all events
      </Link>
    </div>
  );
}
