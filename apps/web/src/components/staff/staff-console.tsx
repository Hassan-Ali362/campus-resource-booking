'use client';

import { useState } from 'react';
import { EventManager } from './event-manager';
import { ReservationManager } from './reservation-manager';
import { UserManager } from './user-manager';

const sections = [
  { id: 'reservations', label: 'Reservations', adminOnly: false },
  { id: 'events', label: 'Events', adminOnly: false },
  { id: 'users', label: 'Accounts', adminOnly: true },
] as const;
type SectionId = (typeof sections)[number]['id'];

export function StaffConsole({ isAdmin }: { isAdmin: boolean }) {
  const [active, setActive] = useState<SectionId>('reservations');
  return (
    <>
      <div role="group" aria-label="Console section" className="mb-6 flex flex-wrap gap-2 border-b border-line pb-4">
        {sections
          .filter((section) => isAdmin || !section.adminOnly)
          .map(({ id, label }) => (
            <button
              key={id}
              type="button"
              aria-pressed={active === id}
              onClick={() => setActive(id)}
              className={`btn ${active === id ? 'bg-pine-tint text-pine-dark' : 'text-muted hover:text-ink'}`}
            >
              {label}
            </button>
          ))}
      </div>
      {active === 'reservations' && <ReservationManager />}
      {active === 'events' && <EventManager />}
      {active === 'users' && isAdmin && <UserManager />}
    </>
  );
}
