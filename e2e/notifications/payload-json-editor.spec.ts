import { expect, test } from '@playwright/test';
import { mockApi, notification, openEdit, signIn } from './api-mock';

/**
 * JSON mode of the notification message editor (Edit modal on /dashboard/notifications).
 */

const SIMPLE_PAYLOAD = {
  content: '${streamerName} is live',
  embeds: [{ title: '${streamTitle}', color: 5793266, timestamp: '${startedAt}' }],
};

// Two embeds and a fixed timestamp: the visual editor can't show this payload.
const MULTI_EMBED_PAYLOAD = {
  content: 'Two cards',
  embeds: [
    { title: 'First', timestamp: '2026-01-01T00:00:00.000Z' },
    { title: 'Second' },
  ],
};

const NOTIFICATIONS = [notification('simple', SIMPLE_PAYLOAD), notification('multi', MULTI_EMBED_PAYLOAD)];

test.beforeEach(async ({ page }) => {
  await signIn(page);
});

test('a payload the form can show opens in the visual editor and converts to JSON', async ({ page }) => {
  const api = await mockApi(page, { botNotifications: NOTIFICATIONS });
  await page.goto('/dashboard/notifications');
  const dialog = await openEdit(page, 'simple');

  await expect(dialog.getByRole('tab', { name: 'Visual' })).toHaveAttribute('aria-selected', 'true');
  await expect(dialog.getByLabel('Embed title')).toHaveValue('${streamTitle}');

  await dialog.getByRole('tab', { name: 'JSON' }).click();

  const editor = dialog.getByLabel('Message payload');
  await expect(editor).toBeVisible();
  expect(JSON.parse(await editor.inputValue())).toEqual(SIMPLE_PAYLOAD);
  await expect(dialog.getByLabel('Embed title')).toHaveCount(0);
  expect(api.unmocked).toEqual([]);
});

test('a payload the form cannot show opens in JSON mode and saves unchanged', async ({ page }) => {
  const api = await mockApi(page, { botNotifications: NOTIFICATIONS });
  await page.goto('/dashboard/notifications');
  const dialog = await openEdit(page, 'multi');

  await expect(dialog.getByRole('tab', { name: 'JSON' })).toHaveAttribute('aria-selected', 'true');
  const editor = dialog.getByLabel('Message payload');
  expect(JSON.parse(await editor.inputValue())).toEqual(MULTI_EMBED_PAYLOAD);

  await dialog.getByRole('button', { name: 'Save Changes' }).click();

  await expect.poll(() => api.patches.length).toBe(1);
  expect(api.patches[0].payload).toEqual(MULTI_EMBED_PAYLOAD);
  expect(api.unmocked).toEqual([]);
});

test('switching JSON → visual asks before dropping what the form cannot show', async ({ page }) => {
  await mockApi(page, { botNotifications: NOTIFICATIONS });
  await page.goto('/dashboard/notifications');
  const dialog = await openEdit(page, 'multi');

  await dialog.getByRole('tab', { name: 'Visual' }).click();

  const notice = dialog.getByRole('complementary').filter({ hasText: "can't show part of this payload" });
  await expect(notice).toContainText('embeds[1]');
  await expect(notice).toContainText('embeds[0].timestamp');
  await expect(dialog.getByRole('tab', { name: 'JSON' })).toHaveAttribute('aria-selected', 'true');

  await notice.getByRole('button', { name: 'Keep JSON' }).click();
  await expect(notice).toHaveCount(0);
  await expect(dialog.getByLabel('Message payload')).toBeVisible();

  await dialog.getByRole('tab', { name: 'Visual' }).click();
  await dialog.getByRole('button', { name: 'Switch and drop' }).click();

  await expect(dialog.getByRole('tab', { name: 'Visual' })).toHaveAttribute('aria-selected', 'true');
  await expect(dialog.getByLabel('Embed title')).toHaveValue('First');
});

test('invalid JSON is reported with its position and blocks saving', async ({ page }) => {
  const api = await mockApi(page, { botNotifications: NOTIFICATIONS });
  await page.goto('/dashboard/notifications');
  const dialog = await openEdit(page, 'multi');

  const editor = dialog.getByLabel('Message payload');
  await editor.fill('{\n  "content": "hi",\n  oops\n}');
  await editor.blur();

  await expect(dialog.getByText(/Invalid JSON at line 3, column 3/)).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Format' })).toBeDisabled();

  await dialog.getByRole('tab', { name: 'Visual' }).click();
  await expect(dialog.getByText("Can't switch to the visual editor")).toBeVisible();

  await dialog.getByRole('button', { name: 'Save Changes' }).click();
  await expect(dialog.getByRole('alert')).toContainText('Message JSON');
  expect(api.patches).toEqual([]);
});

test('schema problems are listed per path; variables insert at the cursor', async ({ page }) => {
  await mockApi(page, { botNotifications: NOTIFICATIONS });
  await page.goto('/dashboard/notifications');
  const dialog = await openEdit(page, 'multi');

  const editor = dialog.getByLabel('Message payload');
  await editor.fill('{"content":"x","username":"Bot","embeds":[{"title":"t","video":{}}]}');
  await editor.blur();

  await expect(dialog.getByText('unsupported key "username" (username / avatar_url work for webhooks only)')).toBeVisible();
  await expect(dialog.getByText('embeds[0]: unsupported key "video"')).toBeVisible();

  await editor.fill('{"content":""}');
  await editor.evaluate((el: HTMLTextAreaElement) => el.setSelectionRange(12, 12));
  await dialog.getByRole('button', { name: '${streamTitle}' }).click();

  await expect(editor).toHaveValue('{"content":"${streamTitle}"}');
  await expect(dialog.getByText('Valid payload')).toBeVisible();

  await dialog.getByRole('button', { name: 'Format' }).click();
  await expect(editor).toHaveValue('{\n  "content": "${streamTitle}"\n}');
});

test('JSON editor block', async ({ page }) => {
  await mockApi(page, { botNotifications: NOTIFICATIONS });
  await page.goto('/dashboard/notifications');
  const dialog = await openEdit(page, 'multi');
  await page.addStyleTag({ content: 'nextjs-portal { display: none !important; }' });

  const editor = dialog.getByLabel('Message payload');
  await editor.fill('{\n  "content": "${streamerName} is live",\n  "tts": true\n}');
  await editor.blur();

  const segment = dialog.locator('[data-segment="message"]');
  await segment.scrollIntoViewIfNeeded();
  await expect(segment).toHaveScreenshot('payload-json-editor.png');
});
