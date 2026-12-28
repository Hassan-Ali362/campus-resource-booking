import type { PageMeta } from '@campus/shared';

/** The parent decides what a page change does: a URL update or local state. */
export function Pagination({ meta, onChange }: { meta: PageMeta; onChange: (page: number) => void }) {
  if (meta.totalPages <= 1) return null;
  return (
    <nav aria-label="Pagination" className="mt-8 flex items-center justify-center gap-4">
      <button type="button" className="btn btn-secondary" disabled={meta.page <= 1} onClick={() => onChange(meta.page - 1)}>
        Previous
      </button>
      <p className="text-sm text-muted">
        Page {meta.page} of {meta.totalPages}
      </p>
      <button type="button" className="btn btn-secondary" disabled={meta.page >= meta.totalPages} onClick={() => onChange(meta.page + 1)}>
        Next
      </button>
    </nav>
  );
}
