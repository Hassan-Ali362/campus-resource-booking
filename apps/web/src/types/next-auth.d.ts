import type { Role } from '@campus/shared';
import type { DefaultSession } from 'next-auth';

declare module 'next-auth' {
  interface User {
    username: string;
    role: Role;
    accessToken: string;
  }
  /** The access token is deliberately absent: the browser can read the session. */
  interface Session {
    user: { id: string; username: string; role: Role } & DefaultSession['user'];
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    id: string;
    username: string;
    role: Role;
    accessToken: string;
    /** Epoch milliseconds. */
    accessTokenExpiresAt: number;
  }
}
