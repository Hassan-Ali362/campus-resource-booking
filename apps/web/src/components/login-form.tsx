'use client';

import { useRouter } from 'next/navigation';
import { getSession, signIn } from 'next-auth/react';
import { useState } from 'react';
import { isManager, loginSchema } from '@campus/shared';
import { ErrorNotice, Field, invalidProps } from './ui';

/** Only same-site paths, so a crafted link cannot send users elsewhere after they sign in. */
function safeCallback(): string | null {
  const value = new URLSearchParams(window.location.search).get('callbackUrl');
  if (!value) return null;
  const url = new URL(value, window.location.origin);
  return url.origin === window.location.origin ? url.pathname + url.search : null;
}

export function LoginForm() {
  const router = useRouter();
  const [errors, setErrors] = useState<{ username?: string; password?: string; form?: string }>({});
  const [pending, setPending] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const input = loginSchema.safeParse(Object.fromEntries(new FormData(event.currentTarget)));
    if (!input.success) {
      const messageFor = (field: string) => input.error.issues.find((i) => i.path[0] === field)?.message;
      setErrors({ username: messageFor('username'), password: messageFor('password') });
      return;
    }
    setErrors({});
    setPending(true);
    const result = await signIn('credentials', { ...input.data, redirect: false }).catch(() => undefined);
    if (!result?.ok) {
      setErrors({ form: result?.error ?? 'Sign-in is unavailable right now. Try again shortly.' });
      setPending(false);
      return;
    }
    const role = (await getSession())?.user.role;
    router.replace(safeCallback() ?? (isManager(role) ? '/staff' : '/dashboard'));
  }

  return (
    <form noValidate onSubmit={submit} method="post" className="space-y-4">
      <Field label="Username" htmlFor="username" error={errors.username}>
        <input id="username" name="username" autoComplete="username" autoCapitalize="none" className="control" {...invalidProps('username', errors.username)} />
      </Field>
      <Field label="Password" htmlFor="password" error={errors.password}>
        <input id="password" name="password" type="password" autoComplete="current-password" className="control" {...invalidProps('password', errors.password)} />
      </Field>
      {errors.form && <ErrorNotice title="You are not signed in" message={errors.form} />}
      <button type="submit" className="btn btn-primary w-full" disabled={pending}>
        {pending ? 'Signing in…' : 'Sign in'}
      </button>
    </form>
  );
}
