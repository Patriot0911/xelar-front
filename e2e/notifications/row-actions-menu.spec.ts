import { expect, test } from '@playwright/test';
import { mockApi, notification, openRowMenu, signIn } from './api-mock';

/** Row actions of the notification tables: one "more actions" menu per row (/dashboard/notifications). */

const PAYLOAD = { content: '${streamerName} is live' };
const NOTIFICATIONS = [
  notification('active', PAYLOAD),
  notification('paused', PAYLOAD, { isDisabled: true }),
];

const webhook = (id: string, guild: { discordGuildId: string } | null) => ({
  ...notification(id, PAYLOAD, { guild }),
  type: 'discord',
});

test.beforeEach(async ({ page }) => {
  await signIn(page);
});

test('every action lives in one menu per row, destructive last', async ({ page }) => {
  const api = await mockApi(page, { botNotifications: NOTIFICATIONS });
  await page.goto('/dashboard/notifications');

  const row = page.getByRole('row').filter({ hasText: 'Streamer active' });
  await expect(row).toBeVisible();
  // No inline icon buttons any more — only the menu trigger.
  await expect(row.getByRole('button')).toHaveCount(1);

  const { menu } = await openRowMenu(page, 'active');
  await expect(menu.getByRole('menuitem')).toHaveText(['Edit', 'Duplicate', 'Pause', 'Delete']);
  await expect(menu.getByRole('separator')).toHaveCount(1);
  expect(api.unmocked).toEqual([]);
});

test('a paused row says so and offers Resume', async ({ page }) => {
  await mockApi(page, { botNotifications: NOTIFICATIONS });
  await page.goto('/dashboard/notifications');

  const row = page.getByRole('row').filter({ hasText: 'Streamer paused' });
  await expect(row.getByText('paused', { exact: true })).toBeVisible();

  const { menu } = await openRowMenu(page, 'paused');
  await expect(menu.getByRole('menuitem', { name: 'Resume' })).toBeVisible();
  await expect(menu.getByRole('menuitem', { name: 'Pause' })).toHaveCount(0);
});

test('Pause sends only isDisabled and confirms with a toast', async ({ page }) => {
  const api = await mockApi(page, { botNotifications: NOTIFICATIONS });
  await page.goto('/dashboard/notifications');

  const { menu } = await openRowMenu(page, 'active');
  await menu.getByRole('menuitem', { name: 'Pause' }).click();

  await expect.poll(() => api.patches).toEqual([{ isDisabled: true }]);
  await expect(page.getByText('Notification paused')).toBeVisible();
  await expect(menu).toBeHidden();
});

test('Duplicate opens the create form pre-filled from the row', async ({ page }) => {
  const api = await mockApi(page, { botNotifications: NOTIFICATIONS });
  await page.goto('/dashboard/notifications');

  const { menu } = await openRowMenu(page, 'active');
  await menu.getByRole('menuitem', { name: 'Duplicate' }).click();

  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('heading', { name: 'Duplicate Notification' })).toBeVisible();
  await expect(dialog.getByText('Streamer active')).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Create Copy' })).toBeVisible();
  expect(api.unmocked).toEqual([]);
});

test('a personal webhook (no server) has no Duplicate', async ({ page }) => {
  await mockApi(page, {
    botNotifications: [],
    webhookNotifications: [webhook('guildhook', { discordGuildId: 'guild-1' }), webhook('personal', null)],
  });
  await page.goto('/dashboard/notifications');
  await page.getByRole('tab', { name: /Webhooks/ }).click();

  let { menu } = await openRowMenu(page, 'guildhook');
  await expect(menu.getByRole('menuitem', { name: 'Duplicate' })).toBeVisible();
  await page.keyboard.press('Escape');

  ({ menu } = await openRowMenu(page, 'personal'));
  await expect(menu.getByRole('menuitem')).toHaveText(['Edit', 'Pause', 'Delete']);
});

test('Delete asks for confirmation first', async ({ page }) => {
  await mockApi(page, { botNotifications: NOTIFICATIONS });
  await page.goto('/dashboard/notifications');

  const { menu } = await openRowMenu(page, 'active');
  await menu.getByRole('menuitem', { name: 'Delete' }).click();

  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.getByRole('dialog').getByRole('button', { name: 'Delete' })).toBeVisible();
});

test('the menu works from the keyboard and returns focus to its trigger', async ({ page }) => {
  await mockApi(page, { botNotifications: NOTIFICATIONS });
  await page.goto('/dashboard/notifications');

  const trigger = page.getByRole('button', { name: 'Actions for Streamer active' });
  await trigger.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('menuitem', { name: 'Edit' })).toBeFocused();

  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('menuitem', { name: 'Duplicate' })).toBeFocused();

  await page.keyboard.press('Escape');
  await expect(page.getByRole('menu')).toBeHidden();
  await expect(trigger).toBeFocused();
});

test('open row menu', async ({ page }) => {
  await mockApi(page, { botNotifications: NOTIFICATIONS });
  await page.goto('/dashboard/notifications');
  await page.addStyleTag({ content: 'nextjs-portal { display: none !important; }' });

  const { menu } = await openRowMenu(page, 'active');
  await expect(menu).toHaveScreenshot('row-actions-menu.png');
});

test('rows with the menu trigger and a paused status', async ({ page }) => {
  await mockApi(page, { botNotifications: NOTIFICATIONS });
  await page.goto('/dashboard/notifications');
  await page.addStyleTag({ content: 'nextjs-portal { display: none !important; }' });

  const table = page.getByRole('table');
  await expect(table.getByRole('row').filter({ hasText: 'Streamer paused' })).toBeVisible();
  await expect(table).toHaveScreenshot('notification-rows.png');
});
