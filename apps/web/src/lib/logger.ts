import 'server-only';
import pino, { type Logger } from 'pino';
import type { NextRequest } from 'next/server';
import { CORRELATION_HEADER, resolveCorrelationId } from './correlation';

export const logger = pino({
  level: process.env.LOG_LEVEL ?? 'info',
  base: { service: 'campus-web' },
  timestamp: pino.stdTimeFunctions.isoTime,
  formatters: { level: (label) => ({ level: label }) },
  redact: { paths: ['password', 'accessToken', 'token', '*.password', '*.accessToken', '*.token'], censor: '[redacted]' },
});

export interface LoggedContext {
  log: Logger;
  correlationId: string;
}

/**
 * Wraps a route handler: gives it a child logger bound to the correlation ID
 * chosen by the middleware, and logs the start and end of the request.
 */
export function withRequestLog<Args extends unknown[]>(
  handler: (request: NextRequest, context: LoggedContext, ...args: Args) => Promise<Response>,
) {
  return async (request: NextRequest, ...args: Args): Promise<Response> => {
    const correlationId = resolveCorrelationId(request.headers.get(CORRELATION_HEADER));
    const log = logger.child({ correlationId });
    const fields = { method: request.method, path: request.nextUrl.pathname };
    const startedAt = performance.now();
    log.info(fields, 'request received');
    try {
      const response = await handler(request, { log, correlationId }, ...args);
      log.info({ ...fields, status: response.status, durationMs: Math.round(performance.now() - startedAt) }, 'request completed');
      return response;
    } catch (err) {
      log.error({ ...fields, err }, 'request failed');
      throw err;
    }
  };
}
