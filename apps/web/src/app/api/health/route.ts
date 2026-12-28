import { NextResponse } from 'next/server';
import { CORRELATION_HEADER } from '@/lib/correlation';
import { withRequestLog } from '@/lib/logger';
import { apiUrl } from '@/lib/server-api';

export const dynamic = 'force-dynamic';

const API_TIMEOUT_MS = 8_000;
type State = 'up' | 'down' | 'unknown';
interface ApiHealth {
  status: string;
  dependencies: { database: State; redis: State };
}

/** 200 while the API is reachable and healthy, otherwise 503. */
export const GET = withRequestLog(async (_request, { log, correlationId }) => {
  const dependencies: Record<'api' | 'database' | 'redis', State> = { api: 'down', database: 'unknown', redis: 'unknown' };
  let status = 'unhealthy';
  let healthy = false;
  try {
    const response = await fetch(apiUrl('/api/health'), {
      headers: { [CORRELATION_HEADER]: correlationId },
      cache: 'no-store',
      signal: AbortSignal.timeout(API_TIMEOUT_MS),
    });
    const body = (await response.json()) as ApiHealth;
    dependencies.api = 'up';
    dependencies.database = body.dependencies.database;
    dependencies.redis = body.dependencies.redis;
    status = body.status;
    healthy = response.ok;
    log.info({ dependencies }, 'api health checked');
  } catch (err) {
    log.error({ err }, 'api health check failed');
  }
  return NextResponse.json(
    { status, uptime: Math.round(process.uptime()), timestamp: new Date().toISOString(), dependencies },
    { status: healthy ? 200 : 503, headers: { 'cache-control': 'no-store' } },
  );
});
