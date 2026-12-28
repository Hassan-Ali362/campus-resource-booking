import { AsyncLocalStorage } from 'node:async_hooks';
import pino from 'pino';
import { config } from '../config';

export interface RequestContext {
  correlationId: string;
}

/** Carries the correlation ID through every async call made while handling a request. */
export const requestContext = new AsyncLocalStorage<RequestContext>();

export const logger = pino({
  level: config.LOG_LEVEL,
  base: { service: 'campus-api' },
  timestamp: pino.stdTimeFunctions.isoTime,
  formatters: { level: (label) => ({ level: label }) },
  // Runs for every line, so no call site can forget the correlation ID.
  mixin: () => ({ ...requestContext.getStore() }),
  redact: {
    paths: ['password', 'passwordHash', 'accessToken', 'token', 'authorization', '*.password', '*.passwordHash', '*.accessToken', '*.token', '*.authorization'],
    censor: '[redacted]',
  },
});
