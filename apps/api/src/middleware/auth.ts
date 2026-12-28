import type { Request, RequestHandler } from 'express';
import type { Role, UserDto } from '@campus/shared';
import { prisma } from '../lib/db';
import { forbidden, unauthenticated } from '../lib/errors';
import { verifyToken } from '../lib/tokens';

declare module 'express-serve-static-core' {
  interface Request {
    user?: UserDto;
  }
}

export const userSelect = { id: true, username: true, name: true, role: true } as const;

/**
 * The role is read from the database on each request instead of being trusted
 * from the token, so a role change takes effect immediately.
 */
const authenticate: RequestHandler = async (req, _res, next) => {
  const [scheme, token] = (req.get('authorization') ?? '').split(' ');
  const userId = scheme === 'Bearer' && token ? verifyToken(token, 'api') : null;
  const user = userId ? await prisma.user.findUnique({ where: { id: userId }, select: userSelect }) : null;
  if (!user) throw unauthenticated('Your session is missing or has expired. Sign in again.');
  req.user = user;
  next();
};

const allow = (roles: readonly Role[]): RequestHandler => (req, _res, next) => {
  if (!roles.includes(currentUser(req).role)) throw forbidden(`Only ${roles.join(' or ')} accounts can do this`);
  next();
};

/** 401 without a valid token, 403 with the wrong role. */
export const requireRole = (...roles: Role[]): RequestHandler[] => [authenticate, allow(roles)];
export const requireLogin: RequestHandler[] = [authenticate];

export function currentUser(req: Request): UserDto {
  if (!req.user) throw unauthenticated();
  return req.user;
}
