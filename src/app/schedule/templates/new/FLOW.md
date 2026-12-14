# Schedule template creation flow

Routes: **`/schedule/templates/new`** (create) and
**`/schedule/templates/edit?id=…`** (same editor, existing template).
Unknown edit ids render `Template not found.` with header + bottom back.
One page, three steps (`step` state in `template-editor.tsx`:
`"name" | "creator" | "block"`). All steps share the pinned
visual-viewport shell (header pinned top, bottom bar pinned bottom above
the phone keyboard, only the middle scrolls).

Persistence is the local Turso-sync DB (`src/db/`): templates/blocks are
rows written immediately per action; no final submit.

## Steps

### Step 1 — Name (`TemplateLanding`)

Arrival screen for a _new_ template (also used to rename from step 2).

- Header: `Scheduler` heading (no back, no menu).
- Body: `Name` label (52px gutter) + `NameField`
  (placeholder `Weekends`, 1px `#424242`, 12px radius, black, 16px).
  Form: react-hook-form + Zod (`scheduleTemplateSchema`: trimmed name,
  1–60 chars). Placeholder is never a value. Errors show under the field.
- Bottom bar (`LandingBottomBar`): forward-arrow button only, right,
  square white (44px, 10px radius), disabled until the form is valid.
  No back button on this step.
- **Create:** valid submit inserts a `templates` row
  (`createTemplate`) and **redirects** to
  `/schedule/templates/edit?id=<uuid>` (the creator screen is the edit
  page). **Rename:** updates the row (`renameTemplate`) and returns to
  the creator.

### Step 2 — Creator (`TemplateEditor` blocks)

Shown after continuing from step 1, and when opening an existing
template from the listing.

- Header (`EditorHeader`): template name as heading + edit pencil right.
  Edit returns to step 1 with the name preserved.
- Body: time gutter + block column. Gutter labels sit exactly on
  block-top lines. Filled blocks scale 20px/hour (min 52px) and are
  color-coded by their category's stored hex (foreground derived from
  luminance in `resolveBlockPalette`); empty blocks are fixed ~52px
  regardless of duration. Blocks come from the DB
  (`useTemplateBlocks`), sorted by start.
- Bottom bar (`EditorBottomBar`): back arrow left → templates listing
  (plain exit, no warning, nothing deleted), square white `+` right
  (opens step 3 create). Tapping a filled block opens step 3 edit
  prefilled; tapping an empty block opens step 3 create prefilled with
  that gap's start/end.

### Step 3 — Block create/edit (`BlockEditor`)

Entered from step 2 (`+` = create with `00:00–06:00` defaults and the
first category selected; empty-block tap = create prefilled with the
gap's range; filled-block tap = edit prefilled with
title/start/end/category).

- Header: `New block` / `Edit block` heading.
- Body: Title (`NameField`, placeholder `e.g. Sleep`), Start/End
  (`TimeField` HH:MM side by side, aria-labels `Start`/`End`), Category:
  - Categories exist → `CategorySelect` (swatch + label + chevron;
    dropdown lists DB categories, tick on selected) plus a
    **Manage categories** link (bottom-right) to the categories listing
    with `?returnTo=block`.
  - No categories → notice box (“No categories yet — create one first,
    then come back.”) with an underlined **Create a category** link to
    `/categories/new?returnTo=block`. Save is disabled until a category
    exists.
  - Detouring to categories stashes the form draft
    (`stashBlockDraft`, including the block id in edit mode). On return
    via history the block step reopens with the **same target**
    (create stays create, edit stays edit — `takeBlockDraft` is consumed
    once in `TemplateEditor` and cleared on save/back) and the draft
    values; an empty `categoryId` adopts the first category.
  - Form: react-hook-form + Zod (`blockSchema`: title 1–60 trimmed,
    `HH:MM` 24h, end after start, category required).
- Bottom bar: back arrow left (dirty → discard warning modal
  (“This block hasn’t been saved yet…”), Keep editing stays / Discard
  leaves unsaved; clean → straight back), white check right (save →
  step 2; disabled until valid and a category exists). Save writes the
  `blocks` row immediately (`createBlock` / `updateBlock`) and
  invalidates the template queries.

## State

| State           | Owner              | Notes                                                                                              |
| --------------- | ------------------ | -------------------------------------------------------------------------------------------------- |
| `step`          | `TemplateEditor`   | `"name" \| "creator" \| "block"`; edit route starts at creator (or block when a draft is restored) |
| `name`          | `TemplateEditor`   | Confirmed on Continue; seeded back into step 1 on edit                                             |
| `blocks`        | DB (`blocks` rows) | Via `useTemplateBlocks`; create/edit mutations write immediately                                   |
| `blockTarget`   | `TemplateEditor`   | `{ mode: "create", presetStart?, presetEnd? } \| { mode: "edit", id }` for step 3                  |
| `restoredDraft` | `TemplateEditor`   | `BlockDraftReturn` consumed once on mount; cleared on save/back                                    |

## Transitions

| From   | Action            | To                            | Status             |
| ------ | ----------------- | ----------------------------- | ------------------ |
| step 1 | Continue (`→`)    | step 2 (create → edit URL)    | Wired (Zod-gated)  |
| step 2 | Back (`←`)        | templates listing             | Wired (plain)      |
| step 2 | Edit pencil       | step 1                        | Wired              |
| step 2 | Add (`+`)         | step 3 create                 | Wired              |
| step 2 | Tap filled block  | step 3 edit                   | Wired              |
| step 2 | Tap empty block   | step 3 create (prefilled gap) | Wired              |
| step 3 | Save (✓)          | step 2                        | Wired (Zod-gated)  |
| step 3 | Back (`←`) dirty  | discard warning → step 2      | Wired              |
| step 3 | Back (`←`) clean  | step 2                        | Wired              |
| step 3 | Manage/Create cat | categories (?returnTo=block)  | Wired (draft kept) |

## Chrome rules (all steps)

- Black ground `#000000`, JetBrains Mono, `#424242` 1px borders, 12px
  block radius, 10px square-button radius.
- Header 56px pinned top; bottom bar 64px pinned bottom; shell
  `100dvh`, `overflow:hidden`; only the middle area scrolls.
- No overflow (`⋮`) menu, no notification bell, no category pill/label —
  color-coding only.

## Open questions

1. Block overlap handling on save (reject vs trim neighbours)?
2. Delete block action (edit step has none in design)?
3. Empty template left by closing the tab after step 1 — accepted.
