import { z } from 'zod';
import { EVENT_STATUSES, MAX_SEATS_PER_RESERVATION, RESERVATION_STATUSES, ROLES } from './domain';

export const loginSchema = z.object({
  username: z.string().trim().min(1, 'Enter your username').max(50),
  password: z.string().min(1, 'Enter your password').max(72),
});

const eventFields = z.object({
  title: z.string().trim().min(3, 'Title needs at least 3 characters').max(120),
  description: z.string().trim().min(10, 'Description needs at least 10 characters').max(2000),
  category: z.string().trim().min(2, 'Enter a category').max(40),
  venue: z.string().trim().min(2, 'Enter a venue').max(120),
  startsAt: z.iso.datetime({ offset: true, message: 'Choose a start date and time' }),
  endsAt: z.iso.datetime({ offset: true, message: 'Choose an end date and time' }),
  capacity: z.number({ message: 'Enter the number of seats' }).int('Seats must be a whole number').min(1, 'At least 1 seat').max(5000),
  status: z.enum(EVENT_STATUSES),
});

/** POST and PUT: the full representation. */
export const eventInputSchema = eventFields
  .extend({ status: z.enum(EVENT_STATUSES).default('OPEN') })
  .refine((e) => new Date(e.endsAt) > new Date(e.startsAt), {
    path: ['endsAt'],
    message: 'The end must be after the start',
  });
export type EventInput = z.output<typeof eventInputSchema>;

/** PATCH: any non-empty subset. Date order is checked against the stored row. */
export const eventPatchSchema = eventFields
  .partial()
  .refine((e) => Object.keys(e).length > 0, { message: 'Send at least one field to change' });
export type EventPatch = z.output<typeof eventPatchSchema>;

export const reservationInputSchema = z.object({
  resourceId: z.string({ message: 'Choose an event' }).trim().min(1, 'Choose an event').max(64),
  seats: z
    .number({ message: 'Enter how many seats you need' })
    .int('Seats must be a whole number')
    .min(1, 'Reserve at least 1 seat')
    .max(MAX_SEATS_PER_RESERVATION, `You can reserve up to ${MAX_SEATS_PER_RESERVATION} seats at once`),
});
export type ReservationInput = z.output<typeof reservationInputSchema>;

export const statusUpdateSchema = z.object({ status: z.enum(RESERVATION_STATUSES) });
export const roleUpdateSchema = z.object({ role: z.enum(ROLES) });

const pageFields = {
  page: z.coerce.number().int().min(1).max(100_000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(9),
};
export const eventListQuerySchema = z.object({ ...pageFields, q: z.string().trim().max(100).default('') });
export type EventListQuery = z.output<typeof eventListQuerySchema>;

export const reservationListQuerySchema = z.object({
  ...pageFields,
  limit: pageFields.limit.default(20),
  status: z.enum(RESERVATION_STATUSES).optional(),
  resourceId: z.string().max(64).optional(),
});
export type ReservationListQuery = z.output<typeof reservationListQuerySchema>;
