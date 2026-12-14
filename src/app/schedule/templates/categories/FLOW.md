# Categories flow

Routes under **`/schedule/templates/categories`** (Doop page `oXNIFNB1d0`,
frames `x-WgCoeQ4c` listing, `WhK_wgGg-0` create, `ccfwrPN-k0` edit).
All screens share the pinned visual-viewport shell (`ScreenShell`:
black, header top, bottom bar bottom, middle scrolls).

Persistence is the local Turso-sync DB (`src/db/`): categories are rows
in the `categories` table, read via React Query (`useCategories`) and
written via mutations immediately on save. The DB starts **empty** —
no seeding.

## Screens

### Listing (`/schedule/templates/categories`)

- Top bar (`TemplatesTopBar` title `Categories`): white square `+` → `/new`.
- Bottom bar (`ListingBottomBar`): back arrow left → home `/`
  (or back to the block editor when `?returnTo=block` with a stashed
  draft exists).
- Rows (`CategoryCard`, a real `<button>`): 20px swatch (category hex) +
  name (16px semibold white) + chevron right. Tap →
  `/edit?id=<slug>` (plus `&returnTo=block` on the detour path).
- Empty DB → “No categories yet. Tap + to create one.”

### Create / Edit (`/new`, `/edit?id=…`)

- Header: `New category` (create) / category name (edit).
- Body: Name (`NameField`, placeholder `e.g. Sleep`), Color preset grid
  (`ColorSwatchGrid`, 5×2 from `PRESET_COLORS`; selected = white outline +
  tick), Custom (`CustomColorPicker`: Mantine `ColorPicker` saturation +
  hue sliders, hex row with chip + `#RRGGBB` input + eyedropper when the
  browser supports `EyeDropper`).
- Create defaults: empty name, indigo preset (`#1B2864`) selected.
  Typing/picking a custom hex clears preset selection; picking a preset
  sets the hex and syncs the picker. Partial hex text stays local until
  valid; valid hex normalizes to uppercase.
- Form: react-hook-form + Zod (`categorySchema`: name 1–60 trimmed,
  hex `#RRGGBB`). Save (white ✓, disabled until valid) writes the DB row
  (`createCategory` / `updateCategory`, then query invalidation) and
  exits; back discards. **Dirty back** (create or edit) opens the
  discard warning (“This category hasn’t been saved yet…”); clean back
  exits straight away. On the `?returnTo=block` detour path, save/back
  exit via `router.back()` so the block editor (and its draft) is
  restored; otherwise they push the listing.
- Edit uses `?id=` (not `[id]`) because the app builds with
  `output: "export"` and categories live in the local database. Unknown id
  shows `Category not found.` with the shared `NotFoundScreen` chrome
  (header + bottom back bar) so it is not a dead end.

## State

| State        | Owner                  | Notes                                                                           |
| ------------ | ---------------------- | ------------------------------------------------------------------------------- |
| `categories` | DB (`categories` rows) | Via `useCategories` (React Query); create/edit mutate via `src/db/mutations.ts` |

## Transitions

| From    | Action     | To                          | Status            |
| ------- | ---------- | --------------------------- | ----------------- |
| listing | `+`        | create                      | Wired             |
| listing | Tap row    | edit                        | Wired             |
| create  | Save (✓)   | listing (or back on detour) | Wired (Zod-gated) |
| create  | Back (`←`) | listing / warning if dirty  | Wired             |
| edit    | Save (✓)   | listing (or back on detour) | Wired (Zod-gated) |
| edit    | Back (`←`) | listing / warning if dirty  | Wired             |

## Open questions

1. Delete category action (no affordance in design)?
2. Duplicate name handling on create/rename (slug suffix prevents id
   collisions; names may repeat)?
