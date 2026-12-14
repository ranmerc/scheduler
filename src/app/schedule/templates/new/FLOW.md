# Schedule template creation flow

Route: **`/schedule/templates/new`** — one page, three steps (`step` state in
`template-editor.tsx`: `"name" | "creator" | "block"`). No navigation between
steps; all steps share the pinned visual-viewport shell (header pinned top,
bottom bar pinned bottom above the phone keyboard, only the middle scrolls).

## Steps

### Step 1 — Name (`TemplateLanding`)

Arrival screen for a new template.

- Header: `Scheduler` heading (no back, no menu).
- Body: `Name` label (52px gutter) + `NameField`
  (placeholder `Weekends`, 1px `#424242`, 12px radius, black, 16px).
  Form: react-hook-form + Zod (`scheduleTemplateSchema`: trimmed name,
  1–60 chars). Placeholder is never a value. Errors show under the field.
- Bottom bar (`LandingBottomBar`): forward-arrow button only, right,
  square white (44px, 10px radius), disabled until the form is valid.
  No back button on this step. Valid submit calls the empty
  `submitScheduleTemplate(values)` then advances.

### Step 2 — Creator (`TemplateEditor` blocks)

Shown after continuing from step 1.

- Header (`EditorHeader`): entered name as heading + edit pencil icon right.
  Edit returns to step 1 with the name preserved.
- Body: time gutter + block column. Gutter labels sit exactly on block-top
  lines. Filled blocks scale 20px/hour (min 52px) and are color-coded only
  via the `data.json` `color` enum; empty blocks are fixed ~52px regardless
  of duration. Blocks derive from `src/app/data.json` for the shell.
- Bottom bar (`EditorBottomBar`): back arrow left (opens discard warning →
  home `/`), square white `+` right (opens step 3 create). Tapping a filled
  block opens step 3 edit prefilled; tapping an empty block opens step 3
  create prefilled with that gap's start/end.

### Step 3 — Block create/edit (`BlockEditor`)

Entered from step 2 (`+` = create with `00:00–06:00` indigo defaults; empty
block tap = create prefilled with the gap's range; filled-block tap = edit
prefilled with title/start/end/category).

- Header: `New block` / `Edit block` heading.
- Body: Title (`NameField`, placeholder `e.g. Sleep`), Start/End
  (`TimeField` HH:MM side by side), Category (`CategorySelect`: swatch +
  label + chevron; dropdown lists all categories with tick on selected).
  Form: react-hook-form + Zod (`blockSchema`: title 1–60 trimmed,
  `HH:MM` 24h, end after start, category enum). Categories hardcoded
  (`BLOCK_CATEGORIES`: Sleep/indigo, Freshen/teal, Exercise/lime,
  Focus/violet, Office/blue, Bathe/cyan, Meet/orange, Break/gray,
  Wash/pink, Read/yellow) — data source later.
- Bottom bar: back arrow left (discard edits → step 2), white check right
  (save → step 2; disabled until valid). Save inserts (create) or replaces
  (edit) in `filledBlocks` state, re-sorted by start; empty gaps recompute.

## State

| State          | Owner            | Notes                                                   |
| -------------- | ---------------- | ------------------------------------------------------- |
| `step`         | `TemplateEditor` | `"name" \| "creator" \| "block"`, starts `"name"`       |
| `name`         | `TemplateEditor` | Confirmed on Continue; seeded back into step 1 on edit  |
| `filledBlocks` | `TemplateEditor` | Seeded from `data.json`; create/edit mutate here        |
| `blockTarget`  | `TemplateEditor` | `{ mode: "create" } \| { mode: "edit", id }` for step 3 |

## Transitions

| From   | Action           | To                            | Status            |
| ------ | ---------------- | ----------------------------- | ----------------- |
| step 1 | Continue (`→`)   | step 2                        | Wired (Zod-gated) |
| step 2 | Back (`←`)       | warn → `/`                    | Wired             |
| step 2 | Edit pencil      | step 1                        | Wired             |
| step 2 | Add (`+`)        | step 3 create                 | Wired             |
| step 2 | Tap filled block | step 3 edit                   | Wired             |
| step 2 | Tap empty block  | step 3 create (prefilled gap) | Wired             |
| step 3 | Save (✓)         | step 2                        | Wired (Zod-gated) |
| step 3 | Back (`←`)       | step 2                        | Wired (discard)   |

## Chrome rules (all steps)

- Black ground `#000000`, JetBrains Mono, `#424242` 1px borders, 12px block
  radius, 10px square-button radius.
- Header 56px pinned top; bottom bar 64px pinned bottom; shell `100dvh`,
  `overflow:hidden`; only the middle area scrolls.
- No overflow (`⋮`) menu, no notification bell, no category pill/label —
  color-coding only.

## Open questions

1. Block overlap handling on save (reject vs trim neighbours)?
2. Delete block action (edit step has none in design)?
3. Save/submit action and persistence (where do templates live)?
4. Deep-link/refresh — preserve name/blocks or reset to step 1?
