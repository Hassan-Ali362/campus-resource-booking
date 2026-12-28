'use client';

import { useState } from 'react';

interface Props {
  label: string;
  /** Names the consequence, e.g. "Cancel this reservation?" */
  question: string;
  confirmLabel: string;
  pending: boolean;
  onConfirm: () => void;
}

/** Inline confirmation for actions that cannot be undone. */
export function ConfirmButton({ label, question, confirmLabel, pending, onConfirm }: Props) {
  const [asking, setAsking] = useState(false);
  if (!asking) {
    return (
      <button type="button" className="btn btn-secondary btn-small" disabled={pending} onClick={() => setAsking(true)}>
        {pending ? 'Working…' : label}
      </button>
    );
  }
  return (
    <span role="group" aria-label={question} className="inline-flex flex-wrap items-center gap-2">
      <span className="text-sm">{question}</span>
      <button
        type="button"
        autoFocus
        className="btn btn-danger btn-small"
        onClick={() => {
          setAsking(false);
          onConfirm();
        }}
      >
        {confirmLabel}
      </button>
      <button type="button" className="btn btn-secondary btn-small" onClick={() => setAsking(false)}>
        Keep it
      </button>
    </span>
  );
}
