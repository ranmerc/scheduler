# Categories flow

Routes under **`/schedule/templates/categories`** (Doop page `oXNIFNB1d0`,
frames `x-WgCoeQ4c` listing, `WhK_wgGg-0` create, `ccfwrPN-k0` edit).
All screens share the pinned visual-viewport shell (`CategoriesShell`:
black, header top, bottom bar bottom, middle scrolls).

## Screens

### Listing (`/schedule/templates/categories`)

- Top bar (`TemplatesTopBar` title `Categories`): white square `+` → `/new`.
- Bottom bar (`ListingBottomBar`): back arrow left → home `/`.
- Rows (`CategoryCard`): 20px swatch (category hex) + name (16px semibold
  white) + chevron right. Tap → `/edit?id=<slug>`.
- Seeded from `BLOCK_CATEGORIES` (Sleep … Read) with `EVENT_COLORS` hexes.

### Create / Edit (`/new`, `/edit?id=…`)

- Header: `New category` (create) / category name (edit).
- Body: Name (`NameField`, placeholder `e.g. Sleep`), Color preset grid
  (`ColorSwatchGrid`, 5×2 from `EVENT_COLORS`; selected = white outline +
  tick), Custom (`CustomColorPicker`: Mantine `ColorPicker` saturation +
  hue sliders, hex row with chip + `#RRGGBB` input + eyedropper when the
  browser supports `EyeDropper`).
- Create defaults: empty name, indigo preset (`#1B2864`) selected.
  Typing/picking a custom hex clears preset selection; picking a preset
  sets the hex and syncs the picker. Partial hex text stays local until
  valid; valid hex normalizes to uppercase.
- Form: react-hook-form + Zod (`categorySchema`: name 1–60 trimmed,
  hex `#RRGGBB`). Save (white ✓, disabled until valid) writes the
  in-memory store and returns to listing; back discards to listing.
- Edit uses `?id=` (not `[id]`) because the app builds with
  `output: "export"` and categories live in a client store. Unknown id
  shows `Category not found.`

## State

| State        | Owner              | Notes                                                                                     |
| ------------ | ------------------ | ----------------------------------------------------------------------------------------- |
| `categories` | `categories-store` | Module store seeded from `BLOCK_CATEGORIES`; create/edit mutate here (no persistence yet) |

## Transitions

| From    | Action     | To      | Status            |
| ------- | ---------- | ------- | ----------------- |
| listing | `+`        | create  | Wired             |
| listing | Tap row    | edit    | Wired             |
| create  | Save (✓)   | listing | Wired (Zod-gated) |
| create  | Back (`←`) | listing | Wired (discard)   |
| edit    | Save (✓)   | listing | Wired (Zod-gated) |
| edit    | Back (`←`) | listing | Wired (discard)   |

## Open questions

1. Persistence + wiring categories into block creation (`CategorySelect` still uses hardcoded `EVENT_COLORS` enum)?
2. Delete category action (no affordance in design)?
3. Duplicate name handling on create/rename?
