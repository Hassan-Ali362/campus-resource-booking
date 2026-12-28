import { getServerSession } from 'next-auth';
import { getToken } from 'next-auth/jwt';
import { isManager } from '@campus/shared';
import { authOptions } from '@/lib/auth-options';
import { withRequestLog } from '@/lib/logger';
import { errorResponse, forward, type PathContext } from '@/lib/proxy';

const MANAGER_CALLS = [
  /^POST resources$/,
  /^(PUT|PATCH|DELETE) resources\/[\w-]+$/,
  /^GET resources\/[\w-]+\/bookings$/,
  /^GET bookings$/,
  /^PATCH bookings\/[\w-]+\/status$/,
];
const ADMIN_CALLS = [/^GET users$/, /^PATCH users\/[\w-]+\/role$/];

/**
 * Second role check. The middleware guards the /staff page; this guards the
 * data, so calling the endpoint directly gains nothing. The API checks again.
 */
const handler = withRequestLog(async (request, context, { params }: PathContext) => {
  const role = (await getServerSession(authOptions))?.user.role;
  if (!role) return errorResponse(401, 'UNAUTHENTICATED', 'Sign in to continue', context.correlationId);

  const path = (await params).path.join('/');
  const call = `${request.method} ${path}`;
  const adminCall = ADMIN_CALLS.some((rule) => rule.test(call));
  if (!isManager(role) || (adminCall && role !== 'ADMIN')) {
    context.log.warn({ role }, 'staff data refused');
    return errorResponse(403, 'FORBIDDEN', 'Your role does not allow this action', context.correlationId);
  }
  if (!adminCall && !MANAGER_CALLS.some((rule) => rule.test(call))) {
    return errorResponse(404, 'NOT_FOUND', 'Route not found', context.correlationId);
  }
  const token = await getToken({ req: request });
  return forward(request, path, token?.accessToken, context);
});

export { handler as DELETE, handler as GET, handler as PATCH, handler as POST, handler as PUT };
