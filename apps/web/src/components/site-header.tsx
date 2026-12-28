'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { signOut, useSession } from 'next-auth/react';
import { useState } from 'react';
import { isManager } from '@campus/shared';
import { titleCase } from '@/lib/format';
import { MenuIcon, TicketIcon } from './icons';

export function SiteHeader() {
  const pathname = usePathname();
  const { data: session, status } = useSession();
  const [open, setOpen] = useState(false);
  const user = session?.user;

  const links = [
    { href: '/resources', label: 'Events' },
    ...(user?.role === 'STUDENT' ? [{ href: '/dashboard', label: 'My reservations' }] : []),
    ...(isManager(user?.role) ? [{ href: '/staff', label: user?.role === 'ADMIN' ? 'Admin console' : 'Staff console' }] : []),
  ];

  return (
    <header className="border-b border-line bg-surface">
      <div className="container-page flex flex-wrap items-center gap-x-8 py-3">
        <Link href="/" className="flex min-h-11 items-center gap-2.5 text-lg font-bold tracking-tight">
          <span className="grid size-8 place-items-center rounded-lg bg-pine text-marigold">
            <TicketIcon className="size-5" />
          </span>
          CUI Campus Booking
        </Link>
        <button type="button" className="btn btn-secondary btn-small ml-auto sm:hidden" aria-expanded={open} aria-controls="site-nav" onClick={() => setOpen(!open)}>
          <MenuIcon />
          Menu
        </button>
        <nav
          id="site-nav"
          aria-label="Main"
          onClick={() => setOpen(false)}
          className={`${open ? 'flex' : 'hidden'} w-full flex-col gap-1 pt-3 sm:flex sm:w-auto sm:flex-1 sm:flex-row sm:items-center sm:pt-0`}
        >
          {links.map(({ href, label }) => {
            const current = pathname === href || pathname.startsWith(`${href}/`);
            return (
              <Link
                key={href}
                href={href}
                aria-current={current ? 'page' : undefined}
                className={`flex min-h-11 items-center rounded-lg px-3 text-sm font-semibold transition-colors ${current ? 'bg-pine-tint text-pine-dark' : 'text-muted hover:text-ink'}`}
              >
                {label}
              </Link>
            );
          })}
          <div className="flex min-h-11 items-center gap-3 sm:ml-auto">
            {user && (
              <>
                <p className="px-3 text-sm sm:px-0">
                  <span className="font-semibold">{user.username}</span> <span className="text-muted">{titleCase(user.role)}</span>
                </p>
                <button type="button" className="btn btn-secondary btn-small" onClick={() => void signOut({ callbackUrl: '/' })}>
                  Sign out
                </button>
              </>
            )}
            {status === 'unauthenticated' && (
              <Link href="/login" className="btn btn-primary btn-small">
                Sign in
              </Link>
            )}
          </div>
        </nav>
      </div>
    </header>
  );
}
