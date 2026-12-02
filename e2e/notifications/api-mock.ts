import { expect, type Page, type Route } from '@playwright/test';

/**
 * Mocked API for the signed-in notification pages. Every request goes from the browser, so `page.route`
 * covers the whole backend; an endpoint that isn't listed answers 404 and is recorded in `unmocked`.
 */

export const notification = (
  id: string,
  messagePayload: unknown,
  overrides: Record<string, unknown> = {},
) => ({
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
  ...overrides,
});

export interface IApiMock {
  /** Bodies of PATCH requests that updated a bot notification, in order. */
  patches: Record<string, unknown>[];
  /** `METHOD /path` of requests nothing mocked. */
  unmocked: string[];
}

export const mockApi = async (
  page: Page,
  {
    botNotifications,
    webhookNotifications = [],
  }: {
    botNotifications: ReturnType<typeof notification>[];
    webhookNotifications?: Record<string, unknown>[];
  },
): Promise<IApiMock> => {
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
      return ok(route, list(botNotifications));
    }
    if (pathname === '/api/twitch-notifications/webhook' && method === 'GET') return ok(route, list(webhookNotifications));
    if (/^\/api\/twitch-notifications\/discord\/[^/]+$/.test(pathname) && method === 'PATCH') {
      state.patches.push(request.postDataJSON() as Record<string, unknown>);
      return ok(route, {});
    }
    if (pathname.endsWith('/channels')) {
      return ok(route, [{ id: 'chan-1', name: 'general', position: 0, parentId: null, topic: null, type: 0 }]);
    }
    if (pathname.endsWith('/roles')) return ok(route, []);
    if (pathname === '/api/twitch/games') return ok(route, []);
    if (/^\/api\/twitch\/[^/]+\/allow-personal-subscriptions$/.test(pathname)) return ok(route, { allowed: false });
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

/** Opens the row's actions menu. */
export const openRowMenu = async (page: Page, streamer: string) => {
  const row = page.getByRole('row').filter({ hasText: `Streamer ${streamer}` });
  await expect(row).toBeVisible();
  await row.getByRole('button', { name: `Actions for Streamer ${streamer}` }).click();
  const menu = page.getByRole('menu');
  await expect(menu).toBeVisible();
  return { row, menu };
};

export const openEdit = async (page: Page, streamer: string) => {
  const { menu } = await openRowMenu(page, streamer);
  await menu.getByRole('menuitem', { name: 'Edit' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('heading', { name: 'Edit Notification' })).toBeVisible();
  return dialog;
};


export const signIn = async (page: Page) => {
  await page.addInitScript(() => {
    localStorage.setItem('access_token', 'e2e-access');
    localStorage.setItem('refresh_token', 'e2e-refresh');
  });
};
