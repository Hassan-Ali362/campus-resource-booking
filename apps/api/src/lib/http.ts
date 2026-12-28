import type { Request } from 'express';
import type { z } from 'zod';
import type { PageMeta } from '@campus/shared';
import { AppError, badRequest } from './errors';

const detailsOf = (error: z.ZodError) =>
  error.issues.map((issue) => ({ field: issue.path.join('.') || 'body', message: issue.message }));

/** Well-formed JSON that breaks a field rule is a 422. */
export function parseBody<S extends z.ZodType>(schema: S, req: Request): z.output<S> {
  const result = schema.safeParse(req.body ?? {});
  if (result.success) return result.data;
  const details = detailsOf(result.error);
  throw new AppError(422, 'VALIDATION_FAILED', details[0]?.message ?? 'Validation failed', details);
}

/** An unusable query string is a 400. */
export function parseQuery<S extends z.ZodType>(schema: S, req: Request): z.output<S> {
  const result = schema.safeParse(req.query);
  if (result.success) return result.data;
  throw badRequest('Invalid query parameters', detailsOf(result.error));
}

export const idParam = (req: Request): string => String(req.params.id);

export const pageMeta = (page: number, limit: number, total: number): PageMeta => ({
  page,
  limit,
  total,
  totalPages: Math.max(1, Math.ceil(total / limit)),
});
