import { expect, test, type Page, type Route } from '@playwright/test';

/**
 * JSON mode of the notification message editor (Edit modal on /dashboard/notifications).
 * Every request goes to the API from the browser, so the whole backend is mocked with `page.route`.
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

const notification = (id: string, messagePayload: unknown) => ({
  id,
  channelId: 'chan-1',
  guildId: 'guild-row',
  guild: { discordGuildId: 'guild-1' },
  costType: 'personal',
  cost: 0,
  status: 'active',
  messagePayload,
  isDisabled: false,
  gameFilters: [],
  createdAt: '2026-11-01T10:00:00.000Z',
  lastSentAt: null,
  streamerEvent: {
    event: 'stream.online',
    streamer: { broadcasterId: 'b1', twitchLogin: id, displayName: `Streamer ${id}`, profileImageUrl: null },
  },
});

interface IApiMock {
  /** Bodies of PATCH requests that updated a bot notification. */
  patches: Record<string, unknown>[];
  unmocked: string[];
}

const mockApi = async (page: Page): Promise<IApiMock> => {
  const state: IApiMock = { patches: [], unmocked: [] };
  const ok = (route: Route, data: unknown) =>
    route.fulfill({ contentType: 'application/json', body: JSON.stringify({ status: true, data }) });
  const list = (items: unknown[]) => ({ items, meta: { count: items.length } });

  await page.route(/\/api\//, async (route) => {
    const request = route.request();
    const { pathname } = new URL(request.url());
    const method = request.method();

    if (pathname === '/api/auth/me') {
      return ok(route, {
        id: 'u1', displayName: 'Tester', discordId: 'd1', twitchLogin: null,
        allowPersonalSubscriptions: false, balance: 10, roles: [], permissions: [],
      });
    }
    if (pathname === '/api/twitch-notifications/bot' && method === 'GET') {
      return ok(route, list([notification('simple', SIMPLE_PAYLOAD), notification('multi', MULTI_EMBED_PAYLOAD)]));
    }
    if (pathname === '/api/twitch-notifications/webhook' && method === 'GET') return ok(route, list([]));
    if (/^\/api\/twitch-notifications\/discord\/[^/]+$/.test(pathname) && method === 'PATCH') {
      state.patches.push(request.postDataJSON() as Record<string, unknown>);
      return ok(route, {});
    }
    if (pathname.endsWith('/channels')) {
      return ok(route, [{ id: 'chan-1', name: 'general', position: 0, parentId: null, topic: null, type: 0 }]);
    }
    if (pathname.endsWith('/roles')) return ok(route, []);
    if (pathname === '/api/twitch/games') return ok(route, []);
    if (pathname === '/api/discord/guilds') {
      return ok(route, [{
        id: 'guild-1', name: 'Test server', icon: null, banner: null, owner: true, permissions: '8', features: [],
        memberCount: 10, presenceCount: 2, balance: 0, notificationCount: 2, hasBot: true,
      }]);
    }

    state.unmocked.push(`${method} ${pathname}`);
    return route.fulfill({ status: 404, contentType: 'application/json', body: '{"status":false,"message":"not mocked"}' });
  });

  return state;
};

const openEdit = async (page: Page, streamer: string) => {
  const row = page.getByRole('row').filter({ hasText: `Streamer ${streamer}` });
  await expect(row).toBeVisible();
  const edit = row.getByRole('button', { name: 'Edit' });
  if (await edit.count()) {
    await edit.click();
  } else {
    await row.getByRole('button', { name: /actions/i }).click();
    await page.getByRole('menuitem', { name: 'Edit' }).click();
  }
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('heading', { name: 'Edit Notification' })).toBeVisible();
  return dialog;
};

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('access_token', 'e2e-access');
    localStorage.setItem('refresh_token', 'e2e-refresh');
  });
});

test('a payload the form can show opens in the visual editor and converts to JSON', async ({ page }) => {
  const api = await mockApi(page);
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
  const api = await mockApi(page);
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
  await mockApi(page);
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
  const api = await mockApi(page);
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
  await mockApi(page);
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
  await mockApi(page);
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
