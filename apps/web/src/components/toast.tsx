'use client';

import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { CheckIcon } from './icons';

type ShowToast = (message: string) => void;
const ToastContext = createContext<ShowToast>(() => undefined);
export const useToast = () => useContext(ToastContext);

const VISIBLE_MS = 5_000;
let nextId = 0;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Array<{ id: number; message: string }>>([]);
  const show = useCallback<ShowToast>((message) => {
    const id = (nextId += 1);
    setToasts((list) => [...list.slice(-2), { id, message }]);
    setTimeout(() => setToasts((list) => list.filter((t) => t.id !== id)), VISIBLE_MS);
  }, []);

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex flex-col items-center gap-2 sm:items-end">
        {toasts.map(({ id, message }) => (
          <p key={id} className="flex max-w-sm items-start gap-2 rounded-lg bg-ink px-4 py-3 text-sm text-white shadow-[0_8px_24px_-8px_rgb(18_38_31/0.5)]">
            <CheckIcon className="mt-0.5 text-marigold" />
            {message}
          </p>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
