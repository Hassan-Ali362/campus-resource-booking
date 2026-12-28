import 'server-only';
import { revalidatePath } from 'next/cache';
import { NextResponse, type NextRequest } from 'next/server';
import type { ApiErrorBody } from '@campus/shared';
import { CORRELATION_HEADER } from './correlation';
import type { LoggedContext } from './logger';
import { apiUrl } from './server-api';

export type PathContext = { params: Promise<{ path: string[] }> };

export function errorResponse(status: number, code: string, message: string, correlationId: string) {
  return NextResponse.json({ error: { code, message, correlationId } } satisfies ApiErrorBody, { status });
}

/** Forwards a request to the API with the caller's token, and refreshes the ISR catalogue after a write. */
export async function forward(
  request: NextRequest,
  path: string,
  accessToken: string | undefined,
  { log, correlationId }: LoggedContext,
): Promise<Response> {
  const headers: Record<string, string> = { [CORRELATION_HEADER]: correlationId };
  if (accessToken) headers.authorization = `Bearer ${accessToken}`;
  const body = request.method === 'GET' ? undefined : await request.text();
  if (body) headers['content-type'] = 'application/json';

  let upstream: Response;
  try {
    upstream = await fetch(apiUrl(`/api/v1/${path}${request.nextUrl.search}`), {
      method: request.method,
      headers,
      body: body || undefined,
      cache: 'no-store',
    });
  } catch (err) {
    log.error({ err }, 'api unreachable');
    return errorResponse(502, 'API_UNREACHABLE', 'The booking service is not responding. Try again shortly.', correlationId);
  }
  if (upstream.ok && request.method !== 'GET') revalidatePath('/resources');
  return new NextResponse(await upstream.text(), {
    status: upstream.status,
    headers: { 'content-type': upstream.headers.get('content-type') ?? 'application/json', 'cache-control': 'no-store' },
  });
}
