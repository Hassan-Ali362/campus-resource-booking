import 'server-only';
import type { NextAuthOptions } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import { loginSchema, type ApiErrorBody, type LoginResponse } from '@campus/shared';
import { CORRELATION_HEADER, resolveCorrelationId } from './correlation';
import { logger } from './logger';
import { apiUrl } from './server-api';

/** Matches the lifetime of the API's access token. */
const SESSION_SECONDS = 8 * 60 * 60;

export const authOptions: NextAuthOptions = {
  session: { strategy: 'jwt', maxAge: SESSION_SECONDS },
  pages: { signIn: '/login' },
  providers: [
    CredentialsProvider({
      name: 'Campus account',
      credentials: { username: { label: 'Username' }, password: { label: 'Password', type: 'password' } },
      async authorize(credentials, request) {
        const input = loginSchema.safeParse(credentials);
        if (!input.success) throw new Error('Enter your username and password');

        const correlationId = resolveCorrelationId(request.headers?.[CORRELATION_HEADER] as string | undefined);
        let response: Response;
        try {
          response = await fetch(apiUrl('/api/v1/auth/login'), {
            method: 'POST',
            headers: { 'content-type': 'application/json', [CORRELATION_HEADER]: correlationId },
            body: JSON.stringify(input.data),
            cache: 'no-store',
          });
        } catch (err) {
          logger.error({ correlationId, err }, 'login endpoint unreachable');
          throw new Error('The sign-in service is unreachable. Try again shortly.');
        }
        if (!response.ok) {
          const body = (await response.json().catch(() => null)) as ApiErrorBody | null;
          throw new Error(body?.error.message ?? 'Sign-in failed. Try again.');
        }
        const { accessToken, user } = (await response.json()) as LoginResponse;
        return { ...user, accessToken };
      },
    }),
  ],
  callbacks: {
    // Stored in the encrypted, HTTP-only session cookie. Only server code can read it.
    jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.username = user.username;
        token.role = user.role;
        token.accessToken = user.accessToken;
        token.accessTokenExpiresAt = Date.now() + SESSION_SECONDS * 1000;
      }
      return token;
    },
    // Sent to the browser: identity and role, never the access token.
    session({ session, token }) {
      session.user = { id: token.id, username: token.username, role: token.role, name: token.name };
      return session;
    },
  },
};
