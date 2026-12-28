import Link from 'next/link';
import { DateBlock } from '@/components/event-bits';
import { StatusBadge } from '@/components/ui';

/** SSG: identical for every visitor, so it is rendered once at build time. */
export const dynamic = 'force-static';

const features = [
  ['Seats you can trust', 'Counts update on every open page the moment someone reserves or cancels. Two people can never take the same last seat.'],
  ['Every step visible', 'A reservation starts as pending, becomes confirmed when staff approve it, and is completed after the event.'],
  ['Private to you', 'Your reservations are visible only to you and the staff who run the event.'],
  ['One place for staff', 'Publish events, adjust capacity and work through reservations in a single console.'],
] as const;

export default function LandingPage() {
  return (
    <>
      <section className="bg-pine text-white">
        <div className="container-page grid items-center gap-12 py-16 lg:grid-cols-[1.2fr_1fr] lg:py-24">
          <div>
            <h1 className="text-4xl leading-[1.05] font-bold sm:text-6xl">Your seat at every campus event</h1>
            <p className="mt-5 max-w-xl text-lg text-[#d3e8df]">
              Browse what is on at COMSATS University Islamabad, see how many seats are left right now, and reserve yours in under a minute.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/resources" className="btn bg-marigold text-ink hover:bg-white">
                Browse events
              </Link>
              <Link href="/login" className="btn border border-[#7fb5a2] text-white hover:bg-pine-dark">
                Sign in
              </Link>
            </div>
          </div>
          <figure className="mx-auto w-full max-w-sm">
            <div className="flex rounded-xl bg-white text-ink shadow-[0_24px_48px_-20px_rgb(0_0_0/0.5)]">
              <div className="flex-1 p-6">
                <DateBlock iso="2027-02-18T05:00:00Z" />
                <p className="mt-5 text-xl leading-tight font-bold">Machine Learning Workshop</p>
                <p className="mt-1 text-sm text-muted">CS Lab 4, 10:00</p>
                <div className="mt-5">
                  <StatusBadge status="CONFIRMED" />
                </div>
              </div>
              <div className="grid w-24 place-content-center border-l-2 border-dashed border-line text-center">
                <span className="text-4xl font-bold text-pine">2</span>
                <span className="text-sm text-muted">seats</span>
              </div>
            </div>
            <figcaption className="mt-3 text-center text-sm text-[#d3e8df]">An example of a confirmed reservation</figcaption>
          </figure>
        </div>
      </section>

      <section className="container-page grid gap-10 py-16 lg:grid-cols-[1fr_2fr] lg:py-20">
        <h2 className="text-3xl font-bold">What the service does for you</h2>
        <dl className="divide-y divide-line border-y border-line">
          {features.map(([title, text]) => (
            <div key={title} className="grid gap-1 py-5 sm:grid-cols-[14rem_1fr] sm:gap-6">
              <dt className="font-bold">{title}</dt>
              <dd className="max-w-prose text-muted">{text}</dd>
            </div>
          ))}
        </dl>
      </section>
    </>
  );
}
