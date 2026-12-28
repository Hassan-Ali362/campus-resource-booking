/** Saves page screenshots to evidence/screens. Usage: node scripts/screenshots.cjs [baseUrl] */
const { mkdirSync } = require('node:fs');
const path = require('node:path');
const { chromium } = require('@playwright/test');

const base = process.argv[2] ?? 'http://localhost:3001';
const out = path.join(__dirname, '../evidence/screens');

async function main() {
  mkdirSync(out, { recursive: true });
  const browser = await chromium.launch({ channel: process.platform === 'win32' ? 'msedge' : undefined });
  const open = async (viewport) => (await browser.newContext({ baseURL: base, viewport })).newPage();
  const shot = (page, name) => page.screenshot({ path: path.join(out, `${name}.png`), fullPage: true });
  const signIn = async (page, username) => {
    await page.goto('/login');
    await page.getByLabel('Username').fill(username);
    await page.getByLabel('Password').fill('pass1234');
    await page.getByRole('button', { name: 'Sign in' }).click();
    await page.waitForURL(/dashboard|staff/);
  };

  const page = await open({ width: 1280, height: 800 });
  await page.goto('/');
  await shot(page, '01-landing');
  await page.goto('/resources', { waitUntil: 'networkidle' });
  await shot(page, '02-events');
  await page.getByRole('article').getByRole('link').last().click();
  await page.getByRole('link', { name: 'Sign in to reserve seats' }).waitFor();
  await shot(page, '03-event-detail');
  await page.goto('/resources/unknown');
  await shot(page, '04-custom-404');
  await signIn(page, 'student1');
  const reserve = async (title, seats) => {
    const index = await page.locator('#resourceId option', { hasText: title }).evaluate((option) => option.index);
    await page.getByLabel('Event', { exact: true }).selectOption({ index });
    await page.getByLabel('Seats', { exact: true }).fill(String(seats));
    await page.getByRole('button', { name: 'Reserve seats' }).click();
  };
  await reserve('Machine Learning', 2);
  await page.getByText('Reserved. Staff will review it shortly.').waitFor();
  await reserve('CV Clinic', 5); // more than its 3 seats
  await page.getByText('Reservation not possible').waitFor();
  await shot(page, '05-dashboard-409');

  const phone = await open({ width: 390, height: 844 });
  await phone.goto('/resources', { waitUntil: 'networkidle' });
  await shot(phone, '06-events-mobile');

  const staff = await open({ width: 1280, height: 800 });
  await signIn(staff, 'staff1');
  await staff.getByRole('table').waitFor();
  await shot(staff, '07-staff-reservations');
  await staff.getByRole('button', { name: 'Events' }).click();
  await staff.getByRole('button', { name: 'New event' }).click();
  await shot(staff, '08-staff-events');
  await browser.close();
}
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
