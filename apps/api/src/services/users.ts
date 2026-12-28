import bcrypt from 'bcryptjs';
import type { LoginResponse, Role, UserDto } from '@campus/shared';
import { prisma } from '../lib/db';
import { conflict, notFound, unauthenticated } from '../lib/errors';
import { logger } from '../lib/logger';
import { signAccessToken } from '../lib/tokens';
import { userSelect } from '../middleware/auth';
import { realtime } from '../realtime';

export const BCRYPT_ROUNDS = 12;
// Compared against when the user is unknown, so both failures take the same time.
const dummyHash = bcrypt.hash('no-such-user', BCRYPT_ROUNDS);

export async function login(username: string, password: string): Promise<LoginResponse> {
  const found = await prisma.user.findUnique({ where: { username }, select: { ...userSelect, passwordHash: true } });
  const matches = await bcrypt.compare(password, found?.passwordHash ?? (await dummyHash));
  if (!found || !matches) throw unauthenticated('Incorrect username or password');
  const { passwordHash: _omitted, ...user } = found;
  logger.info({ userId: user.id, role: user.role }, 'login succeeded');
  return { accessToken: signAccessToken(user.id), user };
}

export const listUsers = (): Promise<UserDto[]> => prisma.user.findMany({ select: userSelect, orderBy: { username: 'asc' } });

export async function changeRole(actorId: string, id: string, role: Role): Promise<UserDto> {
  if (actorId === id) throw conflict('OWN_ROLE', 'You cannot change your own role.');
  const { count } = await prisma.user.updateMany({ where: { id }, data: { role } });
  if (count === 0) throw notFound('User');
  realtime.dropUser(id);
  logger.info({ targetUserId: id, role }, 'role changed');
  return prisma.user.findUniqueOrThrow({ where: { id }, select: userSelect });
}
