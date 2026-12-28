export const CORRELATION_HEADER = 'x-correlation-id';
const SAFE_ID = /^[\w.:-]{1,128}$/;

/** Keeps a well-formed incoming ID, otherwise creates one. */
export const resolveCorrelationId = (incoming: string | null | undefined): string =>
  incoming && SAFE_ID.test(incoming) ? incoming : crypto.randomUUID();
