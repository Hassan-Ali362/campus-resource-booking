import type { ReactNode } from 'react';
import type { ReservationStatus } from '@campus/shared';
import { titleCase } from '@/lib/format';
import { AlertIcon } from './icons';

const statusStyles: Record<ReservationStatus, string> = {
  PENDING: 'bg-marigold-tint text-amber-ink',
  CONFIRMED: 'bg-pine-tint text-pine-dark',
  COMPLETED: 'bg-sky-tint text-sky-ink',
  CANCELLED: 'bg-canvas text-muted line-through decoration-1',
};

export function StatusBadge({ status }: { status: ReservationStatus }) {
  return <span className={`inline-block rounded-md px-2 py-1 text-xs font-semibold ${statusStyles[status]}`}>{titleCase(status)}</span>;
}

export function ErrorNotice({ title, message, onRetry }: { title: string; message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex items-start gap-3 rounded-lg border border-danger/40 bg-danger-tint p-4 text-danger">
      <AlertIcon className="mt-0.5 size-5" />
      <div className="min-w-0 text-sm">
        <p className="font-semibold">{title}</p>
        <p className="mt-0.5 break-words">{message}</p>
        {onRetry && (
          <button type="button" onClick={onRetry} className="btn btn-danger btn-small mt-3">
            Try again
          </button>
        )}
      </div>
    </div>
  );
}

export function EmptyState({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed border-[#a9bbb3] px-6 py-10 text-center">
      <p className="font-semibold">{title}</p>
      <div className="mx-auto mt-1 max-w-md text-sm text-muted">{children}</div>
    </div>
  );
}

export function SkeletonRows({ rows, label }: { rows: number; label: string }) {
  return (
    <div role="status" className="space-y-3">
      <span className="sr-only">{label}</span>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="h-20 animate-pulse rounded-xl bg-line/70" />
      ))}
    </div>
  );
}

export function Field({ label, htmlFor, error, hint, children }: { label: string; htmlFor: string; error?: string; hint?: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-semibold">
        {label}
      </label>
      {children}
      {hint && !error && <p className="mt-1.5 text-sm text-muted">{hint}</p>}
      {error && (
        <p id={`${htmlFor}-error`} role="alert" className="mt-1.5 text-sm font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

/** Links a control to the message rendered by <Field>. */
export const invalidProps = (id: string, error: string | undefined) =>
  error ? ({ 'aria-invalid': true, 'aria-describedby': `${id}-error` } as const) : {};
