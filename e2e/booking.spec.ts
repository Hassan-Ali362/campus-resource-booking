import { expect, test } from '@playwright/test';
import { publishEvent, signIn } from './helpers';

const FOOTER = 'Hassan Ali | Registration No: FA23-BCS-115';

test('student1 signs in, reserves a seat and sees it in the list', async ({ page, request }) => {
  const event = await publishEvent(request, 5);
  await page.goto('/');
  await page.getByRole('main').getByRole('link', { name: 'Sign in' }).click();
  await signIn(page, 'student1');

  await page.getByLabel('Event', { exact: true }).selectOption(event.id);
  await page.getByLabel('Seats', { exact: true }).fill('2');
  await page.getByRole('button', { name: 'Reserve seats' }).click();

  const row = page.getByRole('list', { name: 'Your reservations' }).getByRole('listitem').filter({ hasText: event.title });
  await expect(row).toContainText('2 seats');
  await expect(row).toContainText('Pending');
  await page.reload(); // proves the server stored it
  await expect(row).toHaveCount(1);

  await row.getByRole('button', { name: 'Cancel' }).click();
  await row.getByRole('button', { name: 'Yes, cancel' }).click();
  await expect(row).toContainText('Cancelled');
});

test('a full event shows the API message beside the form and leaves no row behind', async ({ page, request }) => {
  const event = await publishEvent(request, 2);
  await signIn(page, 'student1');
  await page.getByLabel('Event', { exact: true }).selectOption(event.id);
  await page.getByLabel('Seats', { exact: true }).fill('5');
  await page.getByRole('button', { name: 'Reserve seats' }).click();
  await expect(page.getByRole('form', { name: 'Reserve seats' }).getByRole('alert')).toContainText(
    `No seats left for a group of 5: only 2 of 2 remain for “${event.title}”.`,
  );
  await expect(page.getByRole('listitem').filter({ hasText: event.title })).toHaveCount(0);
});

test('staff approval and seat counts arrive live, without reloading', async ({ browser, request }) => {
  const event = await publishEvent(request, 4);
  const [student, staff, visitor] = await Promise.all([browser.newPage(), browser.newPage(), browser.newPage()]);
  await visitor.goto(`/resources/${event.id}`);
  await expect(visitor.getByText('4 of 4 seats left')).toBeVisible();
  await signIn(student, 'student2');
  await signIn(staff, 'staff1');
  await visitor.waitForLoadState('networkidle');

  await student.getByLabel('Event', { exact: true }).selectOption(event.id);
  await student.getByRole('button', { name: 'Reserve seats' }).click();
  await expect(visitor.getByText('3 of 4 seats left')).toBeVisible();

  const staffRow = staff.getByRole('row').filter({ hasText: event.title });
  await staffRow.getByRole('button', { name: 'Confirm' }).click();
  await expect(student.getByRole('listitem').filter({ hasText: event.title })).toContainText('Confirmed');
  await Promise.all([student, staff, visitor].map((page) => page.close()));
});

test('pages and staff data are protected by role', async ({ page, request }) => {
  await page.goto('/dashboard');
  await expect(page).toHaveURL(/\/login\?callbackUrl=%2Fdashboard/);
  await page.goto('/staff');
  await expect(page).toHaveURL(/\/login/);
  expect((await request.get('/api/staff/bookings')).status()).toBe(401);

  await signIn(page, 'student1');
  await page.goto('/staff');
  await expect(page).toHaveURL(/\/dashboard$/);
  expect((await page.request.get('/api/staff/bookings')).status()).toBe(403);

  const session = await (await page.request.get('/api/auth/session')).json();
  expect(session.user.role).toBe('STUDENT');
  expect(JSON.stringify(session)).not.toContain('accessToken');
});

test('only an admin sees accounts and roles', async ({ browser }) => {
  const [admin, staff] = await Promise.all([browser.newPage(), browser.newPage()]);
  await signIn(admin, 'e2e-admin');
  await admin.getByRole('button', { name: 'Accounts' }).click();
  await expect(admin.getByLabel('Role of staff1')).toHaveValue('STAFF');
  await signIn(staff, 'staff1');
  await expect(staff.getByRole('button', { name: 'Accounts' })).toHaveCount(0);
  expect((await staff.request.get('/api/staff/users')).status()).toBe(403);
  await Promise.all([admin.close(), staff.close()]);
});

test('staff create, edit and delete an event', async ({ page }) => {
  await signIn(page, 'staff1');
  await page.getByRole('button', { name: 'Events' }).click();
  await page.getByRole('button', { name: 'New event' }).click();
  await page.getByRole('button', { name: 'Publish event' }).click();
  await expect(page.getByText('Title needs at least 3 characters')).toBeVisible();

  const title = `Staff ${Date.now()}`;
  await page.getByLabel('Title').fill(title);
  await page.getByLabel('Category').fill('Seminar');
  await page.getByLabel('Venue').fill('Hall A');
  await page.getByLabel('Seats', { exact: true }).fill('12');
  // Earlier than every other event, so it is on the first page of the list.
  const soon = new Date(Date.now() + 5 * 3_600_000 + 120_000).toISOString().slice(0, 16);
  await page.getByLabel('Starts (campus time)').fill(soon);
  await page.getByLabel('Ends (campus time)').fill('2030-01-01T12:00');
  await page.getByLabel('Description').fill('Created through the staff console.');
  await page.getByRole('button', { name: 'Publish event' }).click();

  const row = page.getByRole('listitem').filter({ hasText: title });
  await expect(row).toContainText('12 of 12 seats left');
  await row.getByRole('button', { name: `Edit ${title}` }).click();
  await page.getByLabel('Seats', { exact: true }).fill('20');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(row).toContainText('20 of 20 seats left');
  await row.getByRole('button', { name: 'Delete' }).click();
  await row.getByRole('button', { name: 'Yes, delete' }).click();
  await expect(row).toHaveCount(0);
});

test('search, unknown events and the footer', async ({ page, request }) => {
  const event = await publishEvent(request, 7);
  await page.goto('/resources');
  await page.getByRole('searchbox').fill(event.title);
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await expect(page).toHaveURL(/q=E2E/);
  await expect(page.getByRole('article')).toHaveCount(1);
  await expect(page.getByRole('article')).toContainText('7 of 7 seats left');

  const missing = await page.goto('/resources/does-not-exist');
  expect(missing?.status()).toBe(404);
  await expect(page.getByRole('heading', { name: '404: this event does not exist' })).toBeVisible();

  for (const path of ['/', '/resources', `/resources/${event.id}`, '/resources/does-not-exist', '/login', '/no-such-page']) {
    await page.goto(path);
    await expect(page.getByRole('contentinfo')).toContainText(FOOTER);
  }
});
