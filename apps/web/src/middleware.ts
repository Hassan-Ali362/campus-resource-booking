import { getToken } from 'next-auth/jwt';
import { NextResponse, type NextRequest } from 'next/server';
import { isManager } from '@campus/shared';
import { CORRELATION_HEADER, resolveCorrelationId } from '@/lib/correlation';

const within = (pathname: string, section: string) => pathname === section || pathname.startsWith(`${section}/`);

/** Where a visitor must go instead, or null when the page is theirs to see. */
async function redirectTarget(request: NextRequest): Promise<string | null> {
  const { pathname, search } = request.nextUrl;
  const dashboard = within(pathname, '/dashboard');
  const staff = within(pathname, '/staff');
  if (!dashboard && !staff) return null;

  const token = await getToken({ req: request });
  if (!token || token.accessTokenExpiresAt <= Date.now()) return `/login?callbackUrl=${encodeURIComponent(pathname + search)}`;
  if (staff && !isManager(token.role)) return '/dashboard';
  if (dashboard && isManager(token.role)) return '/staff';
  return null;
}

/** Correlation ID on every request, then page access. Data access is checked again in the handlers and the API. */
export async function middleware(request: NextRequest) {
  const correlationId = resolveCorrelationId(request.headers.get(CORRELATION_HEADER));
  const target = await redirectTarget(request);

  let response: NextResponse;
  if (target) {
    response = NextResponse.redirect(new URL(target, request.url));
  } else {
    const headers = new Headers(request.headers);
    headers.set(CORRELATION_HEADER, correlationId);
    response = NextResponse.next({ request: { headers } });
  }
  response.headers.set(CORRELATION_HEADER, correlationId);
  return response;
}

export const config = { matcher: ['/((?!_next/static|_next/image|favicon.ico|icon.svg).*)'] };
