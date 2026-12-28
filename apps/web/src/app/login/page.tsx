import type { Metadata } from 'next';
import { LoginForm } from '@/components/login-form';

export const metadata: Metadata = { title: 'Sign in' };

/** SSG shell; only the form runs in the browser. */
export default function LoginPage() {
  return (
    <div className="container-page grid place-items-center py-16">
      <div className="panel w-full max-w-md p-6 sm:p-8">
        <h1 className="text-2xl font-bold">Sign in</h1>
        <p className="mt-1 mb-6 text-muted">Use your campus account. Students reserve seats; staff manage events.</p>
        <LoginForm />
      </div>
    </div>
  );
}
