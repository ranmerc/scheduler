# Motion & feedback

How motion is wired, what is automatic, and what a new flow must opt into.

## Route transitions (automatic)

Route-level view transitions are centralized:

- `src/components/providers.tsx` wraps the app tree in `RouteTransition`.
- `src/components/ui/route-transition.tsx` renders a React `<ViewTransition>` keyed on `usePathname()`. Every route change — including routes added later — therefore gets a directional fade/slide with no page-level wrapper.
- CSS lives in `src/app/globals.css` (`::view-transition-old/new(.nav-forward|.nav-back)`).

Direction:

- **Forward is the default.** A plain `router.push(href)` animates forward; new flows need no extra code.
- **Back navigations** pass `transitionTypes: ["nav-back"]`:
  `router.push("/schedule/templates", { transitionTypes: ["nav-back"] })`.
- **Redirects/guards** that should not animate pass `transitionTypes: ["nav-instant"]`
  (used by the first-visit `/database` gate).
- Browser/`router.back()` history navigation does not trigger React view transitions
  (Next/React skip popstate to preserve restoration); this is expected.
- Query-string-only changes do not change the pathname and therefore do not trigger a
  route transition. Use an in-page step transition instead.

The whole page is the view-transition participant, so route animations block pointer
hit-testing for their duration. Keep them short (~200ms); the timings are in `globals.css`.

## In-page motion patterns

Use these shared CSS classes/components instead of ad-hoc animations:

| Pattern                                                                      | Where                                | How                                                                                                                                                                                                                 |
| ---------------------------------------------------------------------------- | ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Multi-step screen swap (template steps, apply picker/repeat, database views) | `globals.css` `.step-enter`          | Key the content wrapper on the step (`<Box key={step} className="step-enter">`), wrapper must be a flex column with `flex: 1; min-height: 0`. See `template-editor.tsx`, `apply-calendar.tsx`, `database/page.tsx`. |
| Month/date content swap                                                      | `.month-enter`, `.fade-in`           | Key the changing container or label.                                                                                                                                                                                |
| Loaded data / empty state reveal                                             | `.screen-reveal`                     | Put on the content that replaces a loader/empty state.                                                                                                                                                              |
| Lists                                                                        | `.stagger-list` (+ `.screen-reveal`) | Put on the list `Stack`; children stagger 25ms each (first 6).                                                                                                                                                      |
| Bottom sheets                                                                | Mantine `Transition`                 | Scrim `fade` + sheet `slide-up`; retain the last selected item so content stays visible while sliding out (`apply-calendar.tsx`).                                                                                   |
| Dialogs                                                                      | Mantine `Modal`                      | `transitionProps={{ transition: "pop", duration: 180, timingFunction: "ease-out" }}`.                                                                                                                               |
| Buttons/cards/rows                                                           | `.pressable` + global rules          | Native buttons, Mantine `UnstyledButton`, `ActionIcon`, `Button` get active scale/opacity globally. Add `className="pressable"` to custom `Box component="button"` cards.                                           |
| Async actions                                                                | Mantine `Loader`                     | Disable the button, set `aria-busy`, swap its icon for a spinner. Inline errors use `.message-enter`.                                                                                                               |

No toast/notification layer: the resulting content change is the confirmation.

## Reduced motion

`globals.css` disables view-transition animations and collapses other animation/transition
durations under `prefers-reduced-motion: reduce`. Do not add keyframes or transitions that
bypass this rule (keep durations in CSS so it can override them).

## Checklist for a new flow

1. New route: nothing to do for forward transitions; add `transitionTypes: ["nav-back"]` to back `router.push` calls. Use `["nav-instant"]` only for guard redirects.
2. Loading/suspense fallback: use `LoadingScreen` / `LoadingContent` from `src/components/ui/loading.tsx` so there is no blank/white frame.
3. Multi-step state inside one route: key the step container and apply `.step-enter`.
4. Async action: disable + spinner in the button; show errors inline with `.message-enter`.
5. Lists/data: `stagger-list` / `screen-reveal`.
6. Sheets/modals: Mantine `Transition` / `Modal` patterns above.
7. Run the app and check the transition in a browser; `npm run test:e2e` covers the flows and layout overflow.
