import { Router } from 'express';
import { ipKeyGenerator, rateLimit } from 'express-rate-limit';
import { loginSchema } from '@campus/shared';
import { AppError } from '../lib/errors';
import { parseBody } from '../lib/http';
import { RedisRateLimitStore } from '../lib/rate-limit-store';
import { signSocketTicket } from '../lib/tokens';
import { currentUser, requireLogin } from '../middleware/auth';
import { login } from '../services/users';

export function authRoutes(): Router {
  const router = Router();

  // Keyed by address and username: the web server signs in on behalf of
  // everyone, so an address alone would lock out all users together.
  const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    skipSuccessfulRequests: true,
    store: new RedisRateLimitStore('login'),
    passOnStoreError: true, // signing in must not depend on Redis
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    keyGenerator: (req) => `${ipKeyGenerator(req.ip ?? '')}|${String(req.body?.username ?? '').trim().slice(0, 50)}`,
    handler: () => {
      throw new AppError(429, 'TOO_MANY_ATTEMPTS', 'Too many failed sign-ins. Try again in 15 minutes.');
    },
  });

  router.post('/login', loginLimiter, async (req, res) => {
    const { username, password } = parseBody(loginSchema, req);
    res.json(await login(username, password));
  });

  /** Short-lived credential for the browser's socket, so the access token never leaves the web server. */
  router.post('/socket-ticket', ...requireLogin, (req, res) => {
    res.json({ ticket: signSocketTicket(currentUser(req).id) });
  });

  return router;
}
