import type { ErrorRequestHandler, RequestHandler } from 'express';
import type { ApiErrorBody } from '@campus/shared';
import { AppError, badRequest, notFound } from '../lib/errors';
import { logger, requestContext } from '../lib/logger';

export const unknownRoute: RequestHandler = () => {
  throw notFound('Route');
};

/** body-parser reports malformed or oversized bodies as errors carrying a 4xx status. */
const isBodyError = (err: unknown): err is { status: number; type: string } =>
  typeof err === 'object' && err !== null && 'type' in err && 'status' in err && Number(err.status) < 500;

export const errorHandler: ErrorRequestHandler = (err: unknown, _req, res, next) => {
  if (res.headersSent) return next(err);

  let failure: AppError;
  if (err instanceof AppError) failure = err;
  else if (isBodyError(err)) failure = badRequest('The request body is not valid JSON');
  else {
    logger.error({ err }, 'unhandled error');
    failure = new AppError(500, 'INTERNAL_ERROR', 'Something went wrong on our side. Try again shortly.');
  }
  if (failure.status < 500) logger.warn({ code: failure.code, status: failure.status }, failure.message);

  const body: ApiErrorBody = {
    error: {
      code: failure.code,
      message: failure.message,
      correlationId: requestContext.getStore()?.correlationId,
      details: failure.details,
    },
  };
  res.status(failure.status).json(body);
};
