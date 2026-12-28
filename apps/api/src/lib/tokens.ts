import jwt from 'jsonwebtoken';
import { config } from '../config';

export const ACCESS_TOKEN_TTL_SECONDS = 8 * 60 * 60;
const SOCKET_TICKET_TTL_SECONDS = 60;

/** Audiences keep the two token kinds from being used in place of each other. */
type Audience = 'api' | 'socket';

const sign = (userId: string, audience: Audience, expiresIn: number): string =>
  jwt.sign({}, config.JWT_SECRET, { algorithm: 'HS256', subject: userId, audience, issuer: 'campus-api', expiresIn });

/** Returns the user ID, or null if the token is invalid, expired or meant for another use. */
export function verifyToken(token: string, audience: Audience): string | null {
  try {
    const payload = jwt.verify(token, config.JWT_SECRET, { algorithms: ['HS256'], audience, issuer: 'campus-api' });
    return typeof payload === 'object' && payload.sub ? payload.sub : null;
  } catch {
    return null;
  }
}

export const signAccessToken = (userId: string) => sign(userId, 'api', ACCESS_TOKEN_TTL_SECONDS);
export const signSocketTicket = (userId: string) => sign(userId, 'socket', SOCKET_TICKET_TTL_SECONDS);
