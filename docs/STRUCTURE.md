# File structure and architecture

## Top level

```
xelar-front/
├── docs/                 # This documentation
├── public/               # Static files served as-is
├── src/
│   ├── app/              # Next.js App Router: routes, layouts, metadata files
│   ├── components/       # React components (UI kit + feature components)
│   ├── fonts/            # next/font/google definitions (one file per family)
│   ├── hooks/            # React hooks: queries, mutations, redux, shared
│   ├── lib/              # Non-React code: API client, services, models, constants, utils
│   ├── store/            # Redux Toolkit store (auth only)
│   └── styles/           # Global SCSS: tokens, mixins, reset
├── next.config.ts        # Next config (also next.config.js with `output: 'standalone'` for Docker)
├── Dockerfile            # Multi-stage build; NEXT_PUBLIC_* are passed as build args
└── tsconfig.json         # strict mode, path alias `@/*` → `src/*`
```

Always import through the alias: `import Button from '@/components/ui/buttons/Button'`. Relative imports are used only inside one component folder (`./components/...`, `../WelcomeSection`).

## `src/app` — routes

```
app/
├── layout.tsx              # Root layout: fonts, global styles, <Providers>, <Toaster>, base metadata
├── providers.tsx           # Client providers: Redux → React Query → AuthProvider
├── page.tsx                # "/" — welcome page (server component, page metadata)
├── robots.ts, sitemap.ts   # SEO metadata routes
├── icon.svg, favicon.ico, apple-icon.png   # Tab / home-screen icons (file convention)
├── auth/
│   ├── (guarded)/          # Route group wrapped in <AuthGuard guestOnly>
│   │   ├── layout.tsx
│   │   ├── page.tsx        # "/auth" → renders _content.tsx
│   │   ├── _content.tsx    # Client page body (sign-in / sign-up)
│   │   ├── auth.scheme.ts  # zod schemas + inferred form types
│   │   ├── auth.motion.ts  # framer-motion variants for the tab switch
│   │   ├── styles.module.scss
│   │   └── discord/        # "/auth/discord"
│   ├── discord/callback/   # "/auth/discord/callback" — OAuth return
│   └── twitch/callback/    # "/auth/twitch/callback"  — Twitch account linking
└── dashboard/
    ├── layout.tsx          # <AuthGuard> + <DashboardShell>
    ├── page.tsx            # Overview
    └── <section>/page.tsx  # one folder per dashboard section, [param] folders for detail pages
```

Route-folder file roles:

| File | Role |
|---|---|
| `page.tsx` | Route entry. Keep it thin: page header + one feature view. Export `metadata` here when the page needs SEO |
| `layout.tsx` | Guards and shells shared by the subtree |
| `_content.tsx` | Client-side page body when the page itself should stay a server component (the `_` prefix keeps it from being a route) |
| `*.scheme.ts` | zod schemas for forms on that page |
| `*.motion.ts` | framer-motion variants / transitions for that page |
| `page.module.scss` / `styles.module.scss` | Page-level styles |

See [PAGES.md](./PAGES.md) for every route.

## `src/components`

```
components/
├── ui/              # Generic, feature-agnostic UI kit (Button, Input, Modal, Table, …)
├── shadcn/          # A few shadcn-style primitives (Tailwind classes) — legacy, used by twitch-subscriptions
├── common/          # Cross-feature behaviour components: AuthGuard, PermissionGuard, ConfirmModal
├── providers/       # StoreProvider, AuthProvider
├── auth/            # Auth page visuals: AuthWrapper, AuthVisual, AuthBgEffects
├── dashboard/       # Dashboard chrome: DashboardShell (sidebar/topbar/mobile nav), user card, nav-data.ts
├── welcome/         # Welcome page sections
├── overview/        # Dashboard overview widgets
├── discord/         # Discord servers, guild dashboard, notification modals (`NotificationForm` — shared body of the add / edit modals)
├── notifications/   # My-notifications view (current user, across servers)
├── streamers/       # Admin: streamers table + detail
├── users/           # Admin: users table + detail
├── roles/           # Admin: roles table + create/edit modal
├── twitch-apps/     # Admin: Twitch apps table + modals
└── twitch-subscriptions/  # Admin: local + raw EventSub subscription tables
```

Rule of thumb: **`ui/` knows nothing about Xelar's domain**; a feature folder (`discord/`, `users/`, …) is named after the domain area or the page it serves.

Sub-components that belong to one parent live inside it:

```
components/welcome/RoadmapSection/
├── index.tsx
├── styles.module.scss
└── components/
    ├── RoadmapRelease/       { index.tsx, RoadmapRelease.d.ts, styles.module.scss }
    ├── RoadmapFeature/
    └── RoadmapStatusBadge/
```

Older feature folders sometimes nest sub-components directly (`CreateRoleModal/PermissionToggle/`) or use `tabs/` (`ProfileModal/tabs/ProfileTab/`). Prefer the `components/` sub-folder for new code; `tabs/` is fine when the children are literally tab panels.

## `src/lib` — non-React code

```
lib/
├── api-client.ts     # Axios instance + interceptors
├── query-client.ts   # TanStack QueryClient: retry / throwOnError / toast policy, typed meta (see Error handling)
├── errors/           # ApiError, toApiError, getErrorMessage, query error policy, response contract checks
├── utils.ts          # cn(), getInitials(), bit-flag helpers
├── guild-visuals.ts  # Discord CDN icon/banner URLs
├── guild-access.ts   # our role on a server (owner/admin/manager), canInviteBot, servers list order
├── seed-gradient.ts  # getSeedGradient(id): stable vivid gradient for banners without an image
├── services/         # One object/class per backend resource: <resource>.service.ts
├── models/           # API request/response types: <area>/<entity>.model.ts (+ index.ts barrel)
└── constants/        # Enums, labels, query keys, page sizes, static content: <area>.ts
```

## `src/hooks`

```
hooks/
├── queries/<area>/use<Thing>Query.ts         # useQuery wrappers
├── mutations/<area>/use<Action>Mutation.ts   # useMutation wrappers (+ toasts + invalidation)
├── redux/                                    # typed useAppDispatch / useAppSelector, selectors
└── shared/                                   # generic hooks: useInView, useMediaQuery, useOnClickOutside,
                                              # useIsAuthenticated, useHasPermission, useNavSections,
                                              # useDebouncedValue, useListSearch, useClampPage, useTableColumns,
                                              # useFavoriteGuilds
```

## Data layer

```
Component ──► use<Thing>Query / use<Action>Mutation ──► <Resource>Service ──► apiClient (Axios) ──► api service
                     │                                                             │
                     └── query keys from lib/constants or the service file         └── unwraps { data } and normalises errors
```

**`apiClient`** (`lib/api-client.ts`)
- Adds `Authorization: Bearer <token>` from `AuthService`.
- On `401` it refreshes the token once, queues parallel requests while refreshing, and dispatches `logout()` if the refresh fails. Refresh tokens are single-use (rotated by the API), and all tabs share one in `localStorage`: if a refresh is refused but another tab has meanwhile stored a newer refresh token (checked again after 750 ms), the refresh is retried once with it (`refreshTokensAcrossTabs`).
- Unwraps the backend envelope `{ status, message, data }` → resolves with **`data` directly**. Service return types are therefore the payload type, not `AxiosResponse`.
- Rejects with an **`ApiError`** (`lib/errors/api-error.ts`) — never a raw Axios error or backend body. `error.message` is always safe to show.

**Services** (`lib/services/*.service.ts`) — thin, typed wrappers, one method per endpoint. Exception: `public.service.ts` is server-only and uses `fetch` with `next.revalidate` (ISR) for unauthenticated `/api/public/*` data on the welcome page; it returns `null` on any failure instead of throwing.

```ts
const StreamersService = {
  getStreamers: async (params?: IStreamersListParams): Promise<IStreamersListResponse> =>
    apiClient.get('/api/streamers', { params }).then(expectList<IStreamersListResponse>('/api/streamers')),
};
export default StreamersService;
```

**Query hooks** — one hook per query, default export, typed generics, key from a constant:

```ts
const useStreamersQuery = (params?: IStreamersListParams) =>
  useQuery<IStreamersListResponse>({
    queryKey: [StreamersQueryKey.List, params],
    queryFn: () => StreamersService.getStreamers(params),
  });
```

Every GET checks the response envelope with `expectList` / `expectArray` / `expectObject` (`lib/errors/contract.ts`). Entities a whole page is built around get a full schema with `parseResponse` (e.g. `guildInfoResponseSchema`): identity fields are required, statistics use `.catch(null)` so a missing or renamed field shows "—" instead of crashing — this is what keeps the page alive when the backend is older than the client. A mismatch becomes an `ApiError` of kind `contract`, so a client deployed ahead of the API fails the *query* (handled below) instead of crashing a component on `undefined.items`.

**Mutation hooks** — own their success toast and invalidate the affected query keys in `onSuccess`. Error toasts are global; a hook only sets `meta: { errorMessage }` (fallback text) or `meta: { errorMode: 'silent' }` (the UI shows the error inline).

## Error handling

```
apiClient ──► ApiError { kind, status, code, message (user-safe), details }
                 │
   queryFn ──────┤  (+ contract checks)                 mutationFn ──► MutationCache.onError ──► toast
                 ▼
   QueryClient defaults (lib/query-client.ts, policy in lib/errors/query-errors.ts)
     retry        network / 5xx only, max 2
     throwOnError first load failed (no data yet) ──► nearest boundary
     onError      data already on screen (background refetch) ──► toast, deduplicated by kind
                 ▼
   AsyncBoundary (section)  →  app/dashboard/error.tsx (page, shell stays)  →  app/error.tsx  →  app/global-error.tsx
```

**`ApiError.kind`**: `network`, `canceled`, `unauthorized`, `forbidden`, `not_found`, `validation`, `business`, `server`, `contract`, `unknown`. Messages and titles per kind: `lib/constants/errors.ts`. The backend's message is shown only for 4xx (`fromServer: true`); 5xx and contract errors always get our own text. A Nest "Cannot GET /api/…" 404 (route missing on an older backend) is classified as `contract`.

**Query `meta.errorMode`**
| Mode | First-load error | Background error | Use for |
|---|---|---|---|
| `boundary` (default) | thrown to the nearest boundary | toast | page / section data |
| `toast` | toast, never thrown | toast | auxiliary data: modals, shell widgets (`useMeQuery`), table cells |
| `silent` | nothing | nothing | the component renders `error` itself |

Never thrown or toasted: `unauthorized` (api-client refreshes or logs out), `canceled`, Discord re-auth codes (rendered as `DiscordReconnectBlocker`).

**Suspense queries** (`useSuspenseQuery`) are used for the main entity of a page (`useUserDetailQuery`, `useDiscordGuildsQuery`, `useDiscordGuildInfoQuery`): `data` is always defined, loading and errors belong to the surrounding `AsyncBoundary`. Paginated tables keep `useQuery` + `placeholderData` so changing pages doesn't re-suspend.

## Auth flow

- `store/slices/authSlice.ts` holds only `status: 'init' | 'guest' | 'authenticated'`. Tokens are in `localStorage` (`access_token`, `refresh_token`) and mirrored in `AuthService`.
- `AuthProvider` dispatches `initAuth()` once on mount → status becomes `guest` or `authenticated`.
- `AuthGuard` (in route layouts) waits while status is `init`, then redirects: dashboard → `/auth` for guests; `guestOnly` (auth pages) → `/dashboard` for signed-in users.
- The current user, including `permissions`, comes from `useMeQuery()` (enabled only when authenticated).
- `PermissionGuard` / `useHasPermission` check `Permission` values; `ADMIN` passes every check. The sidebar hides items via `useNavSections` using `requiredPermissions` in `components/dashboard/nav-data.ts`.
- **OAuth (Discord sign-in, Discord / Twitch linking)** always starts through `useStartOAuthMutation({ provider, intent })` → `lib/oauth.ts` `startOAuth`: the API returns `{ url, state }` (`POST /api/auth/discord/start`, `/discord/link/start`, `/twitch/link/start`), the pending flow `{ provider, intent, state }` is saved in **`sessionStorage`** (`xelar_oauth_pending`), then the tab navigates to `url`. Never link to a provider authorize URL or post a form to the API directly.
- The callback pages call `takePendingOAuth(provider, state)`: it returns the saved flow only if the callback's `state` matches, and clears it either way. No match → `OAUTH_STATE_MISMATCH_MESSAGE` (`lib/constants/oauth.ts`) and no API call. Login vs link comes from the saved flow; `code` and `state` both go to the API, which checks the state once more.

## Styling system

- `src/styles/global.scss` loads `abstracts/` (tokens, typography, radii), `base/_reset.scss` and Tailwind, and sets body background/colour/font.
- **Design tokens** are CSS custom properties on `:root`:
  - `abstracts/_colors.scss` — backgrounds `--bg-0…4`, `--panel`, `--card`, surfaces `--surface…-3`, text `--ink-0` (brightest) … `--ink-3` (dimmest), borders `--line`, `--line-strong`, accent `--accent`, `--accent-2`, `--accent-soft/-softer/-glow/-ink`, neon `--neon`, `--neon-soft/-glow/-gradient`, `--neon-gradient-cta` / `--accent-gradient-cta` (filled buttons with white text), neon indigo `--neon-indigo*`, glass `--glass-tint/-tint-deep/-line/-highlight`, raised surfaces `--surface-popover`, `--surface-raised`, focus `--focus-ring`, `--focus-border`, brand `--twitch`, `--discord`, `--telegram`, `--youtube`, status `--status-ok/-warn/-error`, danger tints `--danger-soft/-ring/-glow`.
  - `abstracts/_field.scss` — SCSS mixins for form fields (`surface`, `hover`, `focus`, `error`, `disabled`, `label`, `placeholder`, `optional-flag`, `popover`, `option`…); `@use` it with a relative path.
  - `abstracts/_typography.scss` — `--font-display` (Space Grotesk), `--font-body` (DM Sans), `--font-mono` (JetBrains Mono), text sizes, weights.
  - `abstracts/_variables.scss` — radii `--radius-sm/md/lg/xl/full`, control heights `--control-height-sm` (38, toolbars / buttons) and `--control-height-md` (40, form fields).
- The theme is **dark only**.
- Breakpoints (`abstracts/_breakpoints.scss`): `sm 576`, `md 768`, `lg 992`, `xl 1200`. A `mq($key)` mixin exists; most modules use plain `@media (max-width: …)` with the same numbers.
- Recurring visual motifs: mono uppercase "eyebrow" labels with a glowing accent dot, accent gradient `linear-gradient(135deg, var(--accent), var(--accent-2))` for highlighted text and primary actions, blurred aura backgrounds (`AuthBgEffects`, `DashboardBgEffects`).

## Browser storage

Per-browser UI preferences live in `localStorage` through `lib/local-storage.ts` (`readStorage` / `writeStorage` / `subscribeStorage` — every access is try/catch, writes notify same-tab subscribers). Hooks read them with `useSyncExternalStore` and a `null` server snapshot, so SSR and hydration render the defaults. Keys use the `xelar:` prefix:

- `xelar:table-columns:<key>` — column picker choice (`useTableColumns`).
- `xelar:favorite-guilds` — JSON array of `IFavoriteGuild` (`{ id, name, iconUrl }`), at most `FAVORITE_GUILDS_LIMIT` (3); helpers in `lib/favorite-guilds.ts`, read / change through `useFavoriteGuilds`. The stored name / logo is refreshed whenever the server page loads.
