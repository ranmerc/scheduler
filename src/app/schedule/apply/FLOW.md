# Apply-template (template calendar) flow

Route: **`/schedule/apply`**. Design approved in Doop (canvas `x2o1BTsrTj`,
page `Template Calendar`): drafts `Apply — Month`, `Day sheet empty/applied`,
`Template picker`, `Repeat none/weekly/monthly`, `Remove series confirm`.

One page, internal steps (`step` state in `apply-calendar.tsx`):
`"month" | "picker" | "repeat"` plus a day bottom-sheet overlay and a
remove-series confirm `Modal`. Persistence is the local Turso-sync DB
(`schedule_series`, part of the initial v1 schema). Applying and removing
are always **series-wise**: there are no per-occurrence exceptions.
Recurrence expansion is pure (`src/db/recurrence.ts`); nothing stores
expanded occurrences.

## Screens

### Month (step `month`)

- Header: `Schedule` title only (no top back arrow — system rule: back lives
  in the bottom bar).
- Month nav via `ScheduleHeader` (Previous/Control/Next); grid is Mantine
  `MonthView` (not hand-rolled).
- Past days (< today): dimmed (`opacity .45`, `pointer-events: none`,
  `disabled`) — ended days are inert, matching the reference "Ended" state.
  Days outside the visible month are dimmed too (`opacity .7`).
- The six-week grid is sized to the leftover viewport height (cell height
  derived from `viewportHeight`), so the month fills the screen above the
  bottom bar instead of leaving dead space.
- Today: subtle filled cell. Applied days: tinted cell + template-name label
  (latest `start_date` series wins). Labels are MonthView events: one timed
  slot per applied day (`12:00–12:01`) rendered through `renderEvent`, which
  must spread the `props` MonthView passes (absolute position/width/row) —
  full-day ranges are treated as all-day bars and break the grid.
- Selected day: red outline. Tapping a day (today or later) opens the sheet.
- Bottom bar: back arrow only (→ home). No other action chrome.

### Day sheet

Bottom sheet over dimmed month (scrim tap closes).

- Empty: `<Weekday, Mon D, YYYY>` + **No schedule** + `Apply template` row →
  picker.
- Applied: `<Weekday, Mon D, YYYY>` + `<Template> · <repeat summary>` +
  rows **Edit template** (→ `/schedule/templates/edit?id=…`),
  **Change template** (→ picker, replaces the occurring series),
  **Remove series** (danger, red → confirm).

### Remove confirm

Canonical Discard-warning modal (Doop `dn2ZLzLvKq` / `#xhznzq`): `#111`
card, 16px radius, warning triangle + red 18px title `Remove series?`,
message `This removes the template from every day in the series.`,
right-aligned `Cancel` / `Remove` (accent fill). Confirm deletes the
`schedule_series` row — every occurrence, including the tapped day,
disappears. A `Do not repeat` series therefore clears just that day.

### Template picker (step `picker`)

- `TemplateCard` rows (name + `N blocks · X filled`), whole card is the
  continue affordance (no duplicate bottom arrow, Doop comment `wbhGcPIi`).
- Tap → repeat step.
- No templates: `Create a new template to apply.` + white **Create Template**
  button in the bottom bar (right) → `/schedule/templates/new`
  (Doop comments `XLG1WZ9c`, `ZDD-CK17`).

### Repeat (step `repeat`)

Fields (system select chrome via `SelectField`):

- `Template` (picked card, read-only display).
- `Repeat`: `Do not repeat` / `Daily` / `Weekly` / `Monthly` / `Yearly`.
- Frequency ≠ none: `Every [1|2|3|4] <days|weeks|months|years>`.
- Weekly: `Days` pills `M T W T F S S` (Monday-first, single letters, round),
  selected = white fill; defaults to the tapped day's weekday.
- Monthly/yearly: `When` = ordinal-weekday of the tapped day
  (`1st/2nd/3rd/4th/Last <Weekday>`, stored as `monthMode: "weekday"` +
  `monthWeekday: "ordinal:weekday"`).
- `Limit`: select whose value carries the choice — `No limit`,
  `Ends after N times` (+ centered times input), `Until <date>`.
- Bottom bar: back arrow + `Apply` button (white square, `Applying…` while
  saving). Validation (Zod `seriesRuleSchema`): weekly needs ≥1 weekday;
  count/until mutually exclusive; until ≥ start.

Save writes one `schedule_series` row (`createSeries`). Change-template
first deletes the occurring series row, then inserts the new one — the
replacement is scoped to start at the tapped date, so earlier occurrences
of the old series stop only from that date onward (they were deleted with
the row; see Open questions).

## State

| State              | Owner           | Notes                                                  |
| ------------------ | --------------- | ------------------------------------------------------ |
| `viewY/viewM`      | `ApplyCalendar` | Visible month                                          |
| `selectedDate`     | `ApplyCalendar` | Sheet target (`YYYY-MM-DD`)                            |
| `step`             | `ApplyCalendar` | `month`/`picker`/`repeat`                              |
| `sheetMode`        | `ApplyCalendar` | `view` vs `change` (replace occurring series)          |
| `pickedTemplateId` | `ApplyCalendar` | Picker selection                                       |
| `repeat*`/`limit*` | `ApplyCalendar` | Repeat + limit field state                             |
| series             | DB              | `useSeries` (React Query); `effectiveForDate` resolves |

## Transitions

| From            | Action          | To                     | Status |
| --------------- | --------------- | ---------------------- | ------ |
| month           | Tap day ≥ today | sheet                  | Wired  |
| month           | Tap past day    | — (inert)              | Wired  |
| sheet (empty)   | Apply template  | picker                 | Wired  |
| sheet (applied) | Edit template   | template edit          | Wired  |
| sheet (applied) | Change template | picker                 | Wired  |
| sheet (applied) | Remove series   | confirm modal          | Wired  |
| confirm         | Remove          | month (series deleted) | Wired  |
| picker          | Tap card        | repeat                 | Wired  |
| repeat          | Apply           | month (series written) | Wired  |
| repeat/picker   | Back            | previous step          | Wired  |
| month           | Back            | home                   | Wired  |

## Effective-day resolution

`effectiveForDate(date, series)`: among series occurring on `date`
(recurrence + COUNT/UNTIL limits), latest
`start_date` wins; ties by `created_at`, then `id`. Home page renders that
template's blocks for the viewed date.

## Open questions

1. Change-template deletes the whole occurring series and inserts the new
   one from the tapped date (earlier occurrences vanish too) — consistent
   with series-wise removal; split-series semantics deferred.
2. `Until` date input is display-only (text) — needs a date field.
3. Past-day tint: applied past occurrences render untinted (days are dim);
   intentional — history is inert.
