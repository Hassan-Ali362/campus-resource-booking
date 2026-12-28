'use client';

import { useState } from 'react';
import { eventInputSchema, EVENT_STATUSES, type EventDto } from '@campus/shared';
import { useSaveEvent } from '@/hooks/use-events';
import { fromLocalInput, titleCase, toLocalInput } from '@/lib/format';
import { ErrorNotice, Field, invalidProps } from '../ui';

const FIELDS = ['title', 'description', 'category', 'venue', 'startsAt', 'endsAt', 'capacity', 'status'] as const;
type FieldName = (typeof FIELDS)[number];
type Values = Record<FieldName, string>;

const initialValues = (event?: EventDto): Values => ({
  title: event?.title ?? '',
  description: event?.description ?? '',
  category: event?.category ?? '',
  venue: event?.venue ?? '',
  startsAt: event ? toLocalInput(event.startsAt) : '',
  endsAt: event ? toLocalInput(event.endsAt) : '',
  capacity: event ? String(event.capacity) : '',
  status: event?.status ?? 'OPEN',
});

export function EventForm({ event, onDone }: { event?: EventDto; onDone: () => void }) {
  const [values, setValues] = useState(() => initialValues(event));
  const [errors, setErrors] = useState<Partial<Record<FieldName, string>>>({});
  const save = useSaveEvent();

  const bind = (name: FieldName) => ({
    id: name,
    className: 'control',
    value: values[name],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setValues({ ...values, [name]: e.target.value }),
    ...invalidProps(name, errors[name]),
  });

  function submit(formEvent: React.FormEvent) {
    formEvent.preventDefault();
    const input = eventInputSchema.safeParse({
      ...values,
      startsAt: fromLocalInput(values.startsAt),
      endsAt: fromLocalInput(values.endsAt),
      capacity: values.capacity === '' ? undefined : Number(values.capacity),
    });
    if (!input.success) {
      const messageFor = (name: FieldName) => input.error.issues.find((i) => i.path[0] === name)?.message;
      setErrors(Object.fromEntries(FIELDS.map((name) => [name, messageFor(name)])));
      return;
    }
    setErrors({});
    save.mutate({ id: event?.id, input: input.data }, { onSuccess: onDone });
  }

  return (
    <form noValidate onSubmit={submit} aria-label={event ? `Edit ${event.title}` : 'New event'} className="panel mb-6 grid gap-4 p-6 sm:grid-cols-2">
      <h2 className="text-xl font-bold sm:col-span-2">{event ? 'Edit event' : 'New event'}</h2>
      <Field label="Title" htmlFor="title" error={errors.title}>
        <input {...bind('title')} autoFocus />
      </Field>
      <Field label="Category" htmlFor="category" error={errors.category}>
        <input {...bind('category')} />
      </Field>
      <Field label="Venue" htmlFor="venue" error={errors.venue}>
        <input {...bind('venue')} />
      </Field>
      <Field label="Seats" htmlFor="capacity" error={errors.capacity}>
        <input {...bind('capacity')} type="number" min={1} inputMode="numeric" />
      </Field>
      <Field label="Starts (campus time)" htmlFor="startsAt" error={errors.startsAt}>
        <input {...bind('startsAt')} type="datetime-local" />
      </Field>
      <Field label="Ends (campus time)" htmlFor="endsAt" error={errors.endsAt}>
        <input {...bind('endsAt')} type="datetime-local" />
      </Field>
      <div className="sm:col-span-2">
        <Field label="Description" htmlFor="description" error={errors.description}>
          <textarea {...bind('description')} rows={4} />
        </Field>
      </div>
      <Field label="Reservations" htmlFor="status" error={errors.status} hint="A closed event stays listed but takes no reservations">
        <select {...bind('status')}>
          {EVENT_STATUSES.map((status) => (
            <option key={status} value={status}>
              {titleCase(status)}
            </option>
          ))}
        </select>
      </Field>
      {save.error && (
        <div className="sm:col-span-2">
          <ErrorNotice title="Event not saved" message={save.error.message} />
        </div>
      )}
      <div className="flex gap-3 sm:col-span-2">
        <button type="submit" className="btn btn-primary" disabled={save.isPending}>
          {save.isPending ? 'Saving…' : event ? 'Save changes' : 'Publish event'}
        </button>
        <button type="button" className="btn btn-secondary" onClick={onDone}>
          Discard
        </button>
      </div>
    </form>
  );
}
