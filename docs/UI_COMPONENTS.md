# UI components

Shared building blocks. **Check this list before creating a new component.** Each component's props are declared in its `ComponentName.d.ts` — that file is the source of truth; this document summarises them.

- `src/components/ui/` — the generic UI kit (no domain knowledge).
- `src/components/common/` — cross-feature behaviour (guards, confirm dialog).
- `src/components/auth/` — visuals shared by auth pages and reused on the welcome page.
- `src/components/shadcn/` — legacy Tailwind primitives; do not extend, prefer `ui/`.

Import paths follow the folder: `import Button from '@/components/ui/buttons/Button'`.

---

## Buttons — `ui/buttons/`

Shared types: `ui/buttons/buttons.d.ts` (`IButtonProps`, `IBaseButtonProps`, `ILinkButtonProps`, `IExternalButtonProps`, `ButtonVariant`, `ButtonSize`, `LinkButtonVariant`).

### `Button`
A `<button type="button">` with variants and loading state. Extends all native button attributes.

| Prop | Type | Default |
|---|---|---|
| `variant` | `'primary' \| 'secondary' \| 'ghost' \| 'danger' \| 'neon' \| 'neon-external'` — see the table below. Both neon variants carry their own toolbar geometry (`--control-height-sm`, `--radius-sm`, 13px) and ignore `size` — don't resize them via `className` | `'primary'` |
| `size` | `'sm'` 30px · `'md'` 38px (= `--control-height-sm`) · `'lg'` 44px | `'md'` |
| `isLoading` | `boolean` — shows a spinner, disables, sets `aria-busy` | `false` |
| `leftIcon` / `rightIcon` | `ReactNode` | — |

```tsx
<Button isLoading={mutation.isPending} rightIcon={<LuArrowRight size={15} />} onClick={submit}>
  Save
</Button>
```
For form submission, `type="submit"` must be passed explicitly.

Which variant for which action (pages and modals alike):

| Action | Variant | Look |
|---|---|---|
| Main commit of a view / modal (Save, Create, Add, Load) — one per view | `neon` | filled `--neon-gradient-cta`, white text ≥ 4.5:1 |
| Action that leaves the app (OAuth connect, invite bot, provider console) | `neon-external` | outlined indigo neon |
| Cancel / secondary action | `secondary` | glass (`--glass-tint`), neon border on hover |
| Destructive commit (Delete, Block, Revoke, Unlink, Sign out) | `danger` | outlined, error tone (`--danger-*`) |
| Inline utility with text (Add field, Keep) | `ghost` (usually `size="sm"`) | frameless until hovered |
| Calm filled action where neon would be too loud (auth submit) | `primary` | `--accent-gradient-cta` |
| Icon-only utility (remove, clear, show secret) | `IconButton` (`danger` for removal) | — |

### `LinkButton`
Navigation that looks like a button. Internal `href` → `next/link`; `http(s)://` → `<a target="_blank" rel="noreferrer">`. Extends anchor attributes.

| Prop | Type | Default |
|---|---|---|
| `href` | `string` (required) | — |
| `variant` | `'primary'` (accent gradient) \| `'outline'` | `'primary'` |
| `size` | `'sm' \| 'md' \| 'lg'` | `'md'` |
| `leftIcon` / `rightIcon` | `ReactNode` — the right icon nudges right on hover | — |

Use `LinkButton` for navigation, `Button` for actions. Never nest a `<button>` inside a link.

### `IconButton`
Square icon-only button for compact inline actions (edit pencil, add plus). Extends native button attributes except `children`.

| Prop | Type | Default |
|---|---|---|
| `icon` | `ReactNode` (required) | — |
| `label` | `string` (required) — used as `aria-label` and `title` | — |
| `variant` | `'default' \| 'accent' \| 'danger'` — hover colour | `'default'` |
| `size` | `'sm'` (26px) \| `'md'` (32px) | `'sm'` |

```tsx
<IconButton icon={<LuPencil size={13} />} label="Edit balance" variant="accent" onClick={open} />
```

### `DiscordButton`
Full-width Discord-branded button (logo + label + arrow). Props: native button attributes + `label` (default `"Continue with Discord"`). Used inside a POST `<form>` for Discord OAuth.

### `ExternalButton`
Link to an external site (`target="_blank"`), styled as `Button variant="neon-external"` with a trailing external-link icon. Props: `href`, `label`. Use it for every "leave the app" action in a page header (Discord "Invite Bot", "Twitch Dev Console").

---

## Form controls

All form controls share one recipe — `styles/abstracts/_field.scss` (`@use '…/styles/abstracts/field'`): a glass field a little darker than the surface (`--glass-tint`), `--line-strong` border, neon focus (`--focus-border` + `--focus-ring`), error = `--danger-ring` border + soft red ring. Mono caps label in `--ink-1`, optional "Optional" chip, hint, error. **Typed / picked values** (inputs, textareas, the message editor, select value and options, search boxes) all use `field.value-text` — `--font-body` 13px, no letter-spacing; mono is for labels and secondary meta (logins, codes) only.

**One state model for every field box** — `@include field.control`, driven by data attributes:

| State | Trigger | Look |
|---|---|---|
| idle | — | `--line-strong` border, `--glass-tint` |
| hover | `:hover` | `--glass-line` border |
| valid | `data-state="valid"` — changed by the user, not empty, checked (left / submitted), no error | `--ok-ring` (green) border |
| focus / open | `:focus-within`, `data-open="true"` (a select list or search results are open) | `--focus-border` + `--focus-ring`, deeper tint |
| error | `data-state="error"` — has an error and was touched / changed / submitted | `--danger-ring` + soft red ring (also while focused) |
| disabled | `data-disabled="true"` | no border, `--surface` |

Priority: disabled > error > focus / open > valid > hover > idle. The "when" is computed once in `lib/field-feedback.ts` (`getFieldFeedback`) — `FormInput`, `FormSelect`, `FormTextarea`, `MentionEditor` and the notification search fields all use it; a select / search-pick marks the field touched (`field.onBlur()`) so it validates on pick. Custom fields include `field.control` and set the same attributes instead of copying values.

### `Input` — `ui/Input`
Controlled-agnostic `<input>` with decoration. Extends native input attributes.

| Prop | Purpose |
|---|---|
| `label`, `hint` | Text above / below the field |
| `error` | Error message (shows error state) |
| `touched` | Shows the "valid" state |
| `icon`, `onIconClick` | Trailing icon button (e.g. show password) |
| `hideOptionalFlag`, `hideHintOnError`, `hideErrorMessage` | Display toggles |

### `FormInput<TForm>` — `ui/FormInput`
`Input` bound to react-hook-form via `useController`. Requires a surrounding `<FormProvider>`. `name` is type-checked against the form type.

```tsx
<FormProvider {...methods}>
  <FormInput<TSignInForm> name="email" label="Email" type="email" required hideErrorMessage />
</FormProvider>
```
It decides `touched` / `error` itself (error shown after submit, or once the field is dirty / has a value).

### `FormTextarea<TForm>` — `ui/FormTextarea`
Same idea for `<textarea>`: `label`, `name`, `hint`, `hideErrorMessage` + native attributes.

### `Select<O>` — `ui/Select`
Custom dropdown (portal-rendered list, optional search). Compound component:

| Part | Role |
|---|---|
| `Select.Trigger` | The closed control (rendered by `Select` itself) |
| `Select.Selected` | Render-prop for the selected value: `{(option) => …}` |
| `Select.Area` | The dropdown panel |
| `Select.Option` | Render-prop for each option |
| `Select.Search` | Search input (when `searchable`) |

Main props (`ISelectProps<O>`): `options: O[]`, `value`, `onChange(value)`, `label`, `hint`, `error`, `placeholder`, `required`, `disabled`, `searchable`, `filterOption(option, search)`. Options extend `ISelectOption<T, K> = { value: T; label: K }` (`ui/Select/context.ts`).

### `FormSelect<TForm, O>` — `ui/FormSelect`
`Select` bound to react-hook-form. Same compound parts (`FormSelect.Selected`, `.Area`, `.Option`).

```tsx
<FormSelect<TCreateTwitchAppForm, ISelectOption> name="type" label="Type" required options={options}>
  <FormSelect.Selected>{(item) => <TwitchAppTypeOption item={item} />}</FormSelect.Selected>
  <FormSelect.Area>
    <FormSelect.Option>{(item) => <TwitchAppTypeOption item={item} />}</FormSelect.Option>
  </FormSelect.Area>
</FormSelect>
```

### `InfoItem` — `ui/InfoItem`
Label/value pair (`<dt>`/`<dd>`) for detail pages, rendered inside a `<dl>` grid; empty values show “—”. Props: `label`, `children` (value), `mono` (monospace value), `action` (node next to the label, e.g. an edit button), `fullWidth`. Used by the user and streamer detail pages.

### `ListToolbar` — `ui/ListToolbar`
The bar above every list/table: `start` (filters, `Tabs`) left, `end` (`SearchInput`, other controls) right; stacks under 576px. Owns the spacing to the table (16px) and the control height `--control-height-sm` (38px) that `SearchInput` and `Tabs` share — any new toolbar control must use that token so the bar never changes height between pages. Don't build ad-hoc `.toolbar` divs or put a form `Input` in a toolbar.

```tsx
<ListToolbar
  start={<Tabs items={tabs} value={tab} onChange={setTab} />}
  end={<SearchInput value={value} onChange={setValue} label="Search users" isSearching={isFetching && !isLoading} />}
/>
```

### `SearchInput` — `ui/SearchInput`
Compact toolbar search: leading icon (spinner while `isSearching`), clear button, Escape clears, full width under 576px. Controlled: `value`, `onChange(value)`, `placeholder`, `label` (a11y name), `isSearching`, `className` + native input attributes. Pair it with `useListSearch` (`hooks/shared`), which debounces the term (300 ms) and resets paging:

```tsx
const [page, setPage] = useState(1);
const { value, setValue, search } = useListSearch(() => setPage(1));
const { data, isLoading, isFetching } = useUsersQuery({ page, pageSize, search });

<SearchInput value={value} onChange={setValue} isSearching={isFetching && !isLoading} />
```

### `Switch` — `ui/Switch`
Toggle for turning a feature / setting on. On = neon gradient track with glow. Props: `checked`, `onChange(checked)`, `label`, `hint`, `disabled`, `variant` (`'row'` default — a glass field-like row; `'inline'` — just the track + a small mono label, for options inside a form block), `className`. Name it so that **on means active** ("Enabled", not "Disable …") — invert the value at the API boundary if the backend stores the negative.

### `Checkbox` — `ui/Checkbox`
Neon checkbox for picking items (permissions, "Inline" on an embed field). Visually hidden native input, so keyboard and `register(name)` work: pass `checked`/`onChange` or spread `register`. Props: native input attributes + `label`, `hint`, `className`. Use `Switch` for turning a feature on, `Checkbox` for selecting items.

---

## Overlays

### `Modal` — `ui/Modal`
Portal + overlay, framer-motion enter/exit, closes on `Escape` and overlay click, locks body scroll.

| Prop | Type |
|---|---|
| `isOpen` | `boolean` |
| `onClose` | `() => void` |
| `isLoading` | `boolean` — shows the loader over the content |
| `size` | `'sm'` 420 · `'md'` 520 (default) · `'lg'` 640 · `'xl'` 760 — max width; always full width below it. `sm` for confirms and small value edits, `lg` for long segmented forms (notification add / edit) |
| `className` | `string` — extends the shell (same specificity as the base class) |

The shell is a solid raised panel (`--surface-raised` + a faint neon radial and a neon hairline on top), not glass — there is no imagery under it. The dialog gets `aria-labelledby` from the header title; motion respects `prefers-reduced-motion`.

Parts:
- `Modal.ModalHeader` — `title` (`<h2>`), optional `description`. No eyebrow / category line above the title. Renders a close (×) button in its own fixed column on the right, so long titles / descriptions wrap before it and never run under it.
- `Modal.CloseButton` — the same × (uses the modal's `onClose` from context). Use it only in modals with a custom header instead of `ModalHeader` (e.g. `ProfileModal`).
- `Modal.ModalBody` — renders a `<form>`; accepts form attributes (`onSubmit`). `scrollable` caps it at the viewport height and scrolls — use it for long forms; it shows scroll shadows at the top / bottom edge while there is more content that way (`hooks/shared/useScrollEdges`, also usable for other scroll areas).
- `Modal.ModalFooter` — action row: `secondary` Cancel, then the commit (`neon`, or `danger` for destructive). Put a footer `ErrorSummary` (see `NotificationForm`) first — it takes the free space on the left.

`IModalBaseProps` (`isOpen`, `onClose`) is the base for every feature modal's props.

### `AsyncBoundary` — `common/AsyncBoundary`
Error boundary (Next `unstable_catchError`) + `Suspense` + TanStack `QueryErrorResetBoundary` for one independent part of a page. Retry resets failed queries and re-renders the children.

| Prop | Purpose |
|---|---|
| `loading?` | Suspense fallback; default `<Loading type="block" />`, `null` for none |
| `renderError?(error, retry)` | Custom fallback for specific errors; return `undefined` to use `ErrorFallback` |
| `compact?` | Smaller error state for sections |

```tsx
<AsyncBoundary
  loading={<Loading type="block" tone="discord" title="Loading servers" />}
  renderError={(error) => (isDiscordAuthError(error) ? <DiscordReconnectBlocker /> : undefined)}
>
  <DiscordGuildGrid />
</AsyncBoundary>
```

### `ErrorFallback` — `common/ErrorFallback`
Turns any caught error into an `ErrorState`: title and text by `ApiError.kind`, retry hidden for errors a retry can't fix (404, 403, validation, business), technical details in development only. Props: `error`, `onRetry?`, `actions?`, `compact?`, `className?`. Used by `AsyncBoundary` and the route `error.tsx` files.

### `ActionsMenu` — `ui/ActionsMenu`
"More actions" dropdown on Radix DropdownMenu (keyboard navigation, portal, collision handling) with a glass trigger.

| Prop | Purpose |
|---|---|
| `items: IActionsMenuItem[]` | `{ key, label, icon?, description?, variant?: 'default' \| 'danger', disabled?, separatorBefore?, onSelect }` — `icon` is an icon component (rendered at 15px) or an element; `separatorBefore` puts a divider above the item (keep destructive items last, after a divider) |
| `label?` | Accessible name of the trigger (default "More actions") |
| `triggerText?` | Text next to the "…" icon; omit for icon-only |
| `align?` | `'start' \| 'end'` (default `end`) |
| `size?` | `md` (default): glass 36px trigger for heroes / headers; `sm`: quiet 28px trigger for table rows |

### `ConfirmModal` — `common/ConfirmModal`
Ready-made confirmation dialog (`size="sm"`): `title`, `description`, `isOpen`, `isLoading`, `onConfirm`, `onCancel`, `onClose`, `confirmLabel` (default "Confirm"), `confirmVariant` (default `neon`). For anything destructive pass `confirmVariant="danger"` and a verb label ("Delete", "Block user", "Revoke").

### `EditValuesModal<TForm, TResult>` — `common/EditValuesModal`
Reusable "edit a few values" dialog. The caller describes the fields, passes a zod schema and initial values, and receives the **parsed** values in `onSubmit`. The form remounts on every open, so it always starts from `defaultValues`. Enter submits; the submit button is disabled until the form is valid and dirty.

| Prop | Purpose |
|---|---|
| `isOpen`, `onClose`, `isLoading` | Modal state (`isLoading` → overlay + button spinner) |
| `title`, `description?` | Header copy |
| `fields: IEditValueField<TForm>[]` | `{ name, label, type?: 'text' \| 'number', hint?, placeholder?, min?, max?, step? }` |
| `schema: ZodType<TResult, TForm>` | Validation; may transform (e.g. string → number) |
| `defaultValues` | Initial raw values (`TForm`) |
| `submitLabel?` | Default `"Save"` |
| `onSubmit(values: TResult)` | Called with parsed values; close the modal from the mutation's `onSuccess` |

`TForm` is what the inputs hold (strings for number inputs), `TResult` is the schema output. Keep the schema in a `*.scheme.ts` and export both `z.input` and `z.output` types:

```tsx
<EditValuesModal<TUserBalanceForm, TUserBalanceValues>
  isOpen={isOpen}
  onClose={close}
  title="Edit balance"
  fields={BALANCE_FIELDS}
  schema={userBalanceSchema}
  defaultValues={{ balance: '12.0' }}
  isLoading={mutation.isPending}
  onSubmit={({ balance }) => mutation.mutate({ userId, payload: { balance } }, { onSuccess: close })}
/>
```

### `PortalDropdown` — `ui/PortalDropdown`
Renders `children` in a portal (`position: fixed`) aligned to `anchorRef` while `isOpen`, tracking scroll / resize; opens upwards when there's less than `maxHeight` (default 260) below the anchor and more room above (`data-placement="top" | "bottom"` on the wrapper). Props: `anchorRef`, `isOpen`, `children`, `contentRef` (the wrapper — add it to `useOnClickOutside`, which accepts an array of refs, since the content is outside the anchor's tree), `offset` (default 6), `maxHeight`, `onScrollOutside` (called when anything outside the dropdown scrolls — pass the close handler to dismiss instead of following the anchor; scrolling the dropdown itself is ignored). Used by `Select` (closes on outside scroll) (`SelectArea`); use it for any popover that must escape `overflow: hidden` or a scrolling container such as a modal body.

---

## Data display

### `Table<T>` — `ui/Table`
Context-driven table. Configure with props, render with parts.

| Prop | Purpose |
|---|---|
| `columns: ITableColumn<T>[]` | `{ key, title, dataBind?, render?(row, i), width?, align?, className?, hideable?, defaultVisible?, pickerLabel? }` — the last three only matter with `columnsVisibility` |
| `data: T[]`, `rowKey` | Rows and key (`keyof T` or `(row) => string`) |
| `actions?: ITableAction<T>[]` | Row actions: `{ key, icon, label, variant?, disabled?, hidden?(row), separatorBefore?, onClick(row) }`. `hidden` leaves an action out for a row (e.g. Pause vs Resume); `separatorBefore` draws a divider above it in the menu |
| `actionsVariant?: 'inline' \| 'menu'` | `inline` (default): an icon button per action. `menu`: one "…" `ActionsMenu` (`size="sm"`) per row with every action as an item — use it once a row has more than ~3 actions (notification tables). Clicks in the actions cell, including menu items in the portal, never reach `onRowClick` |
| `actionsLabel?: (row) => string` | Accessible name of a row's menu trigger, e.g. `Actions for ${name}` (default "More actions") |
| `isLoading`, `skeletonRows` (default `pageSize`, else 5) | Skeleton rows while loading |
| `pageSize` | Rows per page of a paginated table — the same value as `TablePagination`'s `pageSize`. Default for `skeletonRows` and `minRows`. |
| `minRows` (default `pageSize`, else `skeletonRows`) | Height the body always reserves, in rows: a short page is padded with non-interactive filler rows, and the empty / custom-loading state stretches to the same height — so the table never jumps between loading, empty and pages. Every body row is at least `--table-row-height` (49px) tall. |
| `emptyText` / `emptyComponent` / `loadingComponent` | States |
| `onRowClick(row)` | Makes rows clickable |
| `columnsVisibility?: ITableColumnsVisibility` | Optional column picker (from `useTableColumns`): a "Columns" button in the header's trailing cell (above row actions) with a checkbox per column + "Reset to default"; a neon dot on the button means the choice differs from the defaults. Hidden columns aren't rendered. `hideable: false` columns are always shown and not listed; the last visible column can't be switched off. |

```tsx
<Table<IUserListItem> columns={columns} data={data?.items ?? []} rowKey="id" isLoading={isLoading} pageSize={PAGE_SIZE}>
  <Table.Header />
  <Table.Body />
</Table>
<TablePagination page={page} pageSize={PAGE_SIZE} total={data?.meta.count ?? 0} onChange={setPage} />
```
Define `columns` as a module-level constant typed `ITableColumn<Row>[]`. For a paginated table pass `pageSize={PAGE_SIZE}` — the same constant as `TablePagination` (it sets `skeletonRows` and `minRows`), always render the `Table` (let it show loading / empty itself) and always render `TablePagination`, so the block keeps one height.

**Column picker** — `useTableColumns(storageKey, columns)` (`hooks/shared`) keeps the choice in `localStorage` (`xelar:table-columns:<storageKey>`, only deviations from `defaultVisible` are stored, so new columns show up with their default). No stored value → defaults; no `storageKey` → returns `undefined` and the table has no picker. Make the key unique per table **and** per entity, e.g. `getGuildNotificationsColumnsKey(guildId, type)` → `guild:<id>:bot-notifications`. Keep the primary identifying column `hideable: false`.
```tsx
const columnsVisibility = useTableColumns(columnsStorageKey, columns); // columns must be stable (module constant / useMemo)
<Table<Row> columns={columns} columnsVisibility={columnsVisibility} … />
```

### `Tabs<T>` — `ui/Tabs`
Segmented tabs (`role="tablist"`): `items: { key: T; label; count?; icon? }[]`, `value: T`, `onChange(key)`, `label` (accessible name), `fullWidth` (equal tabs across the container — a mutually exclusive choice inside a form, e.g. Bot / Webhook), `className`. Below 576px the tabs stretch to the full width (each tab `flex: 1`).

### `StatCard` — `ui/StatCard`
Metric tile: `label` (mono eyebrow), `value`, optional `sub`, `className`.

---

## Layout and typography

### `PageHeader` — `ui/PageHeader`
Dashboard page header: `eyebrow` (with accent dot), `title` (`h1`), optional `count` chip, `description`, `actions` (right side), `children` (extra right-side content).

### `Panel` — `ui/Panel`
Solid section container for dashboard pages (`--card` background, `--line` border, `--radius-md`). Use it for every content block on a detail page so sections look the same.

| Prop | Purpose |
|---|---|
| `title?` | Mono uppercase heading (`h2`) |
| `titleId?` | `id` for the heading; the section gets `aria-labelledby` |
| `actions?` | Right side of the header (tabs, buttons). Below 576px the header stacks and actions stretch to full width |
| `className`, `children` | |

```tsx
<Panel title="Activity" titleId="user-activity-title" actions={<Tabs … />}>
  …
</Panel>
```

### `HeroBanner` — `ui/HeroBanner`
Wide banner for detail-page heroes: `imageUrl` if given (falls back on load error), otherwise a gradient from `getSeedGradient(seed)` with a light/neon pattern. The bottom fades into the page so overlapping content stays readable; children render on top. Props: `seed` (required), `imageUrl?`, `fadeInto?` (CSS colour the bottom dissolves into completely, e.g. `var(--panel)`, so the banner flows into the surface below), `className`, `children`. No border by design.

### `SectionTabs<T>` — `ui/SectionTabs`
Page-level section tabs with a neon underline and optional icons (`role="tablist"`). Props: `items: { key: T; label; icon? }[]`, `value`, `onChange`, `label` (accessible name), `className`. Stretches to full width under 576px; scrolls horizontally if it doesn't fit. For a secondary switch inside a section use `Tabs`.

### `PageContent` — `ui/PageContent`
Padded content container under `PageHeader`.

### `SectionHeading` — `ui/SectionHeading`
Heading block for marketing-style sections: `eyebrow`, `title` (ReactNode), `description`, `align: 'left' | 'center'`, `as: 'h1' | 'h2' | 'h3'` (default `h2`), `id` (put it on the heading for `aria-labelledby`), `className`.

### `AnimatedHeight` — `ui/AnimatedHeight`
Animates its own height to match its content (ResizeObserver + framer-motion). Wrap content that changes size, e.g. an `AnimatePresence` swap. Clips vertically only while animating. Props: `transition`, `className`.

### `XelarLogo` — `ui/logos/XelarLogo`
Gradient "X" + "elar" wordmark + glowing dot. `responsive` (default `true`) collapses it to "X" between 900–1180px (dashboard sidebar range); pass `responsive={false}` elsewhere.

### `WorkspaceCard` — `ui/WorkspaceCard`
"Active workspace" card (gradient "X" mark + server name). Currently not rendered anywhere — kept for the dashboard sidebar.

### `Notice` — `ui/Notice`
Highlighted "important to know" block (rules, prerequisites, limits) above the content it explains — not a toast and not an error. Props: `title`, `children` (a sentence or a `<ul>`; `<strong>` is highlighted), `tone` (`'info'` neon — default, `'warning'` amber), `icon`, `className`.
```tsx
<Notice title="Who can add Xelar to a server">
  <ul><li>Discord lets you invite a bot only with the <strong>Manage Server</strong> permission…</li></ul>
</Notice>
```

### `ErrorState` — `ui/ErrorState`
Presentational error block (counterpart of `Loading type="block"`): icon, `title`, `description`, optional "Try again" button and `actions`. Domain-agnostic — for API errors use `ErrorFallback`.

| Prop | Type | Default |
|---|---|---|
| `title` | `string` (required) | — |
| `description` | `string` | — |
| `variant` | `'error' \| 'offline' \| 'not-found' \| 'forbidden'` — icon and tone | `'error'` |
| `onRetry`, `retryLabel` | show the retry button | label `"Try again"` |
| `actions` | `ReactNode` — extra buttons/links | — |
| `details` | `string` — collapsed technical details | — |
| `compact` | smaller min-height for sections | `false` |

### `Loading` — `ui/Loading`
The one loader for every waiting state (ring spinner from the OAuth callback screens). Renders `role="status"`; when there is no visible text it adds a screen-reader label.

| Prop | Type | Default |
|---|---|---|
| `type` | `'spinner'` — bare ring (buttons, overlays, small slots) · `'inline'` — small ring + label in a row (table cells) · `'block'` — centred ring + title/description filling a content area (page / section loading, min-height 220px) · `'card'` — glowing card with ring + title/description (full-screen flows like OAuth callbacks) | `'spinner'` |
| `tone` | `'accent' \| 'discord' \| 'twitch'` — ring and glow colour | `'accent'` |
| `size` | `'sm' \| 'md' \| 'lg'` | per type: `inline` → `sm`, `spinner`/`block` → `md`, `card` → `lg` |
| `title`, `description` | `string` — ignored by `spinner` (title becomes the a11y label) | — |
| `className` | `string` | — |

```tsx
if (isLoading) return <Loading type="block" tone="discord" title="Loading servers" />;
```
Tables keep their own skeleton rows (`Table isLoading`); use `Loading` for everything else instead of a "Loading…" string.

---

## Guards and providers — `common/`, `providers/`

| Component | Props | Behaviour |
|---|---|---|
| `AuthGuard` | `guestOnly?`, `redirectTo?` | Renders nothing while auth is `init`; redirects guests to `/auth` (or signed-in users to `/dashboard` with `guestOnly`) |
| `PermissionGuard` | `requiredPermissions: Permission[]`, `redirectTo?` (default `/dashboard`) | Renders children only if `useHasPermission` passes (any of the permissions, `ADMIN` always) |
| `StoreProvider` | — | Creates the Redux store and registers it for the Axios interceptor (`setGlobalStore`) |
| `AuthProvider` | — | Dispatches `initAuth()` once |

---

## Auth visuals — `auth/`

| Component | Purpose |
|---|---|
| `AuthWrapper` | Auth page grid. Compound: `AuthWrapper.Content` (form panel, optional `footer`), `AuthWrapper.DiscordHeadline` |
| `AuthVisual` | Animated "twitch.tv → Xelar → discord" card (hidden under 768px). Also used in the welcome hero |
| `AuthBgEffects` | Fixed aura + grid background. Also used on the welcome page |
| `DiscordSignInButton` | Client. `DiscordButton` that starts Discord sign-in through `useStartOAuthMutation` (OAuth `state`); optional `label`. Use it for every Discord sign-in entry point |

---

## Creating a new shared component

Add it to `ui/` only if it is domain-agnostic and likely to be reused; otherwise keep it inside the feature folder. Follow the anatomy in [CONVENTIONS.md](./CONVENTIONS.md#component-anatomy), take colours/radii/fonts from tokens, and add a section to this document.
