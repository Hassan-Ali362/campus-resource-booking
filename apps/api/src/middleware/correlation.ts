import { randomUUID } from 'node:crypto';
import type { RequestHandler } from 'express';
import { logger, requestContext } from '../lib/logger';

export const CORRELATION_HEADER = 'x-correlation-id';
// Restricting the alphabet stops callers from injecting text into logs or headers.
const SAFE_ID = /^[\w.:-]{1,128}$/;

export const correlation: RequestHandler = (req, res, next) => {
  const incoming = req.get(CORRELATION_HEADER);
  const correlationId = incoming && SAFE_ID.test(incoming) ? incoming : randomUUID();
  res.setHeader(CORRELATION_HEADER, correlationId);

  requestContext.run({ correlationId }, () => {
    const startedAt = performance.now();
    const request = { method: req.method, path: req.path };
    logger.info(request, 'request received');
    // Re-entered explicitly because 'close' can fire outside the async context.
    res.on('close', () =>
      requestContext.run({ correlationId }, () =>
        logger.info(
          { ...request, status: res.statusCode, durationMs: Math.round(performance.now() - startedAt) },
          res.writableFinished ? 'request completed' : 'request aborted',
        ),
      ),
    );
    next();
  });
};
