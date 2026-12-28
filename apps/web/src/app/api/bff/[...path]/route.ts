import { getToken } from 'next-auth/jwt';
import { withRequestLog } from '@/lib/logger';
import { errorResponse, forward, type PathContext } from '@/lib/proxy';

/** The only calls the browser may make here. Staff calls go through /api/staff. */
const ALLOWED = [
  /^GET resources(\/[\w-]+)?$/,
  /^GET bookings\/mine$/,
  /^POST bookings$/,
  /^PATCH bookings\/[\w-]+\/cancel$/,
  /^POST auth\/socket-ticket$/,
];

const handler = withRequestLog(async (request, context, { params }: PathContext) => {
  const path = (await params).path.join('/');
  if (!ALLOWED.some((rule) => rule.test(`${request.method} ${path}`))) {
    return errorResponse(404, 'NOT_FOUND', 'Route not found', context.correlationId);
  }
  const token = await getToken({ req: request });
  return forward(request, path, token?.accessToken, context);
});

export { handler as GET, handler as PATCH, handler as POST };
