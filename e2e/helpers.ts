import { randomUUID } from 'node:crypto';
import { expect, type APIRequestContext, type Page } from '@playwright/test';
import { ADMIN_PASSWORD, API_URL } from '../playwright.config';

export async function signIn(page: Page, username: string): Promise<void> {
  await page.goto('/login');
  await page.getByLabel('Username').fill(username);
  await page.getByLabel('Password').fill(username === 'e2e-admin' ? ADMIN_PASSWORD : 'pass1234');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(username.startsWith('student') ? /\/dashboard$/ : /\/staff$/);
}

/** Publishes a fresh event through the real API, so runs never depend on leftover seats. */
export async function publishEvent(request: APIRequestContext, capacity: number): Promise<{ id: string; title: string }> {
  const login = await request.post(`${API_URL}/api/v1/auth/login`, { data: { username: 'staff1', password: 'pass1234' } });
  const { accessToken } = await login.json();
  const day = 86_400_000;
  const response = await request.post(`${API_URL}/api/v1/resources`, {
    headers: { authorization: `Bearer ${accessToken}` },
    data: {
      title: `E2E ${randomUUID().slice(0, 8)}`,
      description: 'Published by the end-to-end tests.',
      category: 'Workshop',
      venue: 'Test Hall',
      startsAt: new Date(Date.now() + day).toISOString(),
      endsAt: new Date(Date.now() + 2 * day).toISOString(),
      capacity,
    },
  });
  expect(response.status()).toBe(201);
  return (await response.json()).data;
}
