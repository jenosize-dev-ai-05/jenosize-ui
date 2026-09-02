# jenosize-ui — design-system specs

`jenosize-ui` is a **personal, me-only React component library**. It is **original code** with its
own look — it is **not** a copy-paste registry, and it is **not** shadcn or Untitled UI used as a
base. (Much of the visual vocabulary was originally derived from Untitled UI, and the older specs
in `components/` still cite it as the source of a value — that is **provenance, not a contract**:
there is no standing 1:1 rule, see AGENTS §8.)

The whole library follows one shape: **styled-on-headless**. Every interactive component
ships **fixed styling that is ours**, built **on a best-in-slot headless primitive**
(almost always [Base UI](https://base-ui.com) — `@base-ui/react`). Behavior and
accessibility come from the primitive; the look comes from us.

It is **opinionated, not flexible**: few, fixed variants, strong defaults, no arbitrary
color/style props. `className` is allowed **only** for layout/spacing overrides (merged via
`cn()`), never to restyle internals.

It is **published to the public npm registry as `jenosize-ui`** (MIT), and also installable as a
**git dependency** pinned by tag (gitlab / github / local / `git+ssh` / `git+file`) — the form it
shipped in before the registry existed, kept working for anything already pinned. See
[`./install.md`](./install.md).

---

## How to read these specs

Each component lives in `./components/<name>.md` and follows the exact contract shape defined
in **[`./components/_TEMPLATE.md`](./components/_TEMPLATE.md)**. Read that template first — it
is the source of truth for section order and intent. Every spec has, in order:

1. **Title + one-line purpose**
2. **Status / Primitive / Import / Peer deps**
3. **Anatomy** — parts and how they compose
4. **Usage** — the fixed public API in TSX
5. **Props** — one table per part (`Prop | Type | Default | Description`); variant types are
   concrete unions, never `string`
6. **Variants** — the fixed axes, default in bold, and which tokens drive each
7. **States** — hover / focus-visible / active / disabled / loading / error / open / selected
8. **Tokens used** — exact `@theme` token names consumed
9. **Accessibility** — what the primitive gives for free vs. what we add
10. **Fixed by design** — the flexibility we deliberately drop
11. **Do / Don't**

**Rules for spec authors:** reference **only** the token names in the Foundation reference
(see [`./theme.md`](./theme.md)) — never hardcode hex/oklch. Prefer **semantic role** tokens
(`--color-bg-primary`, `--color-text-primary`, `--color-focus-ring`, …) over raw ramp stops. Implement variants with a
small variant-map / cva-like pattern over `@theme` tokens; styling is Tailwind CSS v4
(CSS-first, `@theme` tokens, **no** `tailwind.config.js`) plus the `cn()` helper
(`clsx` + `tailwind-merge`).

---

## Primitive matrix

Base UI (`@base-ui/react`) is the **primary** primitive. A few exceptions: `badge`
is a pure styled element (no primitive), and `toast` can use Base UI Toast or, pragmatically,
Sonner.

| Component         | Primitive                                  | Notes                                                                                                                                          |
| ----------------- | ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| **button**        | Base UI `useRender` over native `<button>` | Polymorphic render via `useRender`; styling + variants are ours.                                                                               |
| **input**         | native `<input>` + Base UI `Field`         | `Field` wires label / description / error association.                                                                                         |
| **textarea**      | native `<textarea>` + Base UI `Field`      | Same `Field` wiring as input; auto-/fixed-size styling ours.                                                                                   |
| **select**        | Base UI `Select`                           | Listbox behavior, keyboard nav, positioning from the primitive.                                                                                |
| **combobox**      | Base UI `Combobox` (Autocomplete)          | Type-ahead filtering, listbox a11y, positioning from the primitive; the "searchable select".                                                   |
| **checkbox**      | Base UI `Checkbox`                         | Indeterminate + checked states handled by primitive.                                                                                           |
| **radio**         | Base UI `RadioGroup`                       | Roving focus and group semantics from the primitive.                                                                                           |
| **switch**        | Base UI `Switch`                           | Toggle semantics + thumb state from the primitive.                                                                                             |
| **slider**        | Base UI `Slider`                           | Drag + keyboard model, per-thumb `input[type=range]`, range collision and SSR thumb positioning from the primitive.                            |
| **badge**         | **none** — pure styled `<span>`            | No behavior; purely presentational.                                                                                                            |
| **avatar**        | Base UI `Avatar`                           | Image load + fallback handling from the primitive.                                                                                             |
| **tooltip**       | Base UI `Tooltip` (+ `Provider`)           | Hover/focus delay, positioning, a11y from the primitive.                                                                                       |
| **dialog**        | Base UI `Dialog`                           | Focus trap, scroll lock, backdrop from the primitive.                                                                                          |
| **popover**       | Base UI `Popover`                          | Collision-aware anchored positioning, focus return, non-modal dismissal from the primitive.                                                    |
| **dropdown-menu** | Base UI `Menu`                             | Menu roles, keyboard nav, positioning from the primitive.                                                                                      |
| **breadcrumb**    | **none** for the trail (`<nav><ol>`)       | Plain landmark semantics; crumbs are polymorphic via `useRender`, the `…` menu reuses `DropdownMenu`.                                          |
| **tabs**          | Base UI `Tabs`                             | Tab roles, roving focus, panel association from the primitive.                                                                                 |
| **toast**         | Base UI `Toast` (`Provider` + `Viewport`)  | **Sonner** as a pragmatic alternative.                                                                                                         |
| **calendar**      | **none** — own-built on `date-fns`         | The **event** calendar (sidebar: _Event calendar_). No Base UI date primitive exists, and no scheduler is headless (all ship CSS to override). |

The rest of the library, same shape — behavior from a primitive or a hidden engine, visuals ours:

| Component                   | Primitive / engine                             | Notes                                                                                                                                                          |
| --------------------------- | ---------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **number-input**            | Base UI `NumberField`                          | Increment/decrement, scrub, clamping + locale parsing from the primitive.                                                                                      |
| **date-input**              | native `<input>` + Base UI `Field`             | Segment parsing/masking is ours; `Field` wires label / hint / error.                                                                                           |
| **payment-input**           | native `<input>` + Base UI `Field`             | Brand detection + Luhn are ours; `Field` wiring as input.                                                                                                      |
| **tag-input**               | Base UI `Field` + our `Tag` rows               | Multi-value entry; the pill row is `Tag`, not a bespoke chip.                                                                                                  |
| **verification-code-input** | Base UI `OTPField` + `Field`                   | N REAL inputs per slot; roving focus, paste-fills-all and one-time-code autofill are the primitive's.                                                          |
| **file-trigger**            | Base UI `useRender` over a hidden `<input>`    | Render-prop (`({ open }) => …`); no visual box of its own.                                                                                                     |
| **dropzone**                | Base UI `Field` + `useRender`                  | DnD is hand-rolled — nothing headless ships it. Drop surface ＋ `FileList` progress rows, one slug.                                                            |
| **tag**                     | Base UI `Toggle` / `ToggleGroup`               | Selectable ≠ removable — two independent axes.                                                                                                                 |
| **indicator**               | **none** — pure styled `<span>`                | Dot / ring / icon marker; hides itself from a11y.                                                                                                              |
| **card**                    | **none** — styled `<div>` (`src/lib/surface`)  | THE surface recipe: `ring-1 ring-inset`, never `border`.                                                                                                       |
| **callout**                 | **none** — styled `<div>` + `role="status"`    | The semantic-colour edge a `Card` deliberately isn't.                                                                                                          |
| **inline-banner**           | **none** — styled `<div>` + a live region      | The compact in-flow notice `Callout` deliberately isn't — beside content, not instead of it.                                                                   |
| **qr-code**                 | **none** — we draw the SVG (`uqr` matrix only) | `uqr` supplies a module matrix, not behaviour, so there is no headless base to go looking for; the paint, the quiet zone and the download are ours.            |
| **color-input**             | Base UI `Field` + our `Popover`                | The colour FIELD — the whole shared frame contract, staging `color-picker`'s panel behind a swatch trigger. Its own folder, entry and spec, like `date-input`. |
| **color-picker**            | **none** — Base UI ships no colour primitive   | Five flat siblings over one hand-written maths module; the pointer and keyboard model is ours either way, and `Popover`/`Tabs` place and switch it.            |
| **illustration**            | **none** — inline SVG                          | Empty-state art; no behavior.                                                                                                                                  |
| **progress**                | **none** — `role="progressbar"`                | Bar / ring, determinate + indeterminate.                                                                                                                       |
| **progress-steps**          | **none** — hand-rolled `<ol>`                  | The ordered, GATED sequence `progress` is not; `useSteps()` owns current / completed / validation.                                                             |
| **skeleton**                | **none** — pure styled `<div>`                 | The loading placeholder; library owns the rhythm, caller owns the box.                                                                                         |
| **scroll-area**             | Base UI `ScrollArea`                           | The overlay scrollbar recipe 9 components already use, made public for a consumer's own container.                                                             |
| **separator**               | Base UI `Separator`                            | The rule between two peer contents; public face of the `line`/`dot`/`dashed` paint in `src/lib/rule.ts`.                                                       |
| **pagination**              | **none** — `<nav>` + buttons                   | Flat, prop-driven; pairs with `useTable`'s `paginate`.                                                                                                         |
| **breadcrumb**              | see above                                      | —                                                                                                                                                              |
| **table**                   | **@tanstack/react-table**, fully hidden        | `columns` ＋ `rows` through `useTable()`; no TanStack type reaches our API.                                                                                    |
| **area-chart**              | **recharts**, fully hidden                     | Contained to `chart/primitives.ts`; no recharts type reaches our API. Shares one renderer with bar/line.                                                       |
| **bar-chart**               | **recharts**, fully hidden                     | Grouped · stacked · horizontal · banded (`xGroup`), on the shared cartesian renderer.                                                                          |
| **line-chart**              | **recharts**, fully hidden                     | A real `<Line>`, so it never carries the area's clip hack.                                                                                                     |
| **pie-chart**               | **recharts**, fully hidden                     | Flat `ChartDatum[]`; `size` sets the height because a donut's box is its diameter.                                                                             |
| **radar-chart**             | **recharts**, fully hidden                     | Wide rows over an `angle` column; the measured pill tick is guarded for jsdom.                                                                                 |
| **radial-chart**            | **recharts**, fully hidden                     | A progress ring or a concentric gauge; `data[0]` is the innermost ring.                                                                                        |
| **tree**                    | Base UI `useRender` + `role="tree(grid)"`      | Own keyboard model + `src/lib/drag.ts`; state via `useTree()`.                                                                                                 |
| **kanban-board**            | **none** — house-original on `src/lib/drag.ts` | Two drag axes ＋ a grab-mode keyboard model; state via `useKanban()`. The card body is the CALLER's node.                                                      |
| **date-calendar**           | **react-day-picker** v10, contained            | `DateCalendar` / `DateRangeCalendar` — the bare month grid `date-picker` composes. No field, no popover, no box of its own.                                    |
| **date-picker**             | **react-day-picker** v10, contained            | `DatePicker` / `DateRangePicker`; `Field` wiring, over the grid from `date-calendar`.                                                                          |
| **drawer**                  | Base UI `Drawer`                               | Edge-anchored dialog; composes with `SidebarNavigation`.                                                                                                       |
| **sidebar-navigation**      | **none** — `<nav>` + recursive `src/lib/nav`   | Longest-prefix active matching; provider-driven.                                                                                                               |
| **header-navigation**       | **none** — `<nav>`, tier derived               | Not a third Tabs variant; mobile is composed, not a mode.                                                                                                      |
| **icons**                   | **none** — generated inline SVG                | ONE catalogue, five families, used by apps and by the library's own chrome. See [`./icon-policy.md`](./icon-policy.md).                                        |

---

## Component index

One spec per component, grouped as the playground groups them. `combobox` is the **searchable**
component — the "searchable select" that `select` delegates filtering to.

`pnpm index:check` gates this list: a spec that is not linked here fails, so a new component cannot
be documented-but-unreachable.

**Actions**

- [button](./components/button.md)

**Forms**

- [input](./components/input.md)
- [number-input](./components/number-input.md)
- [textarea](./components/textarea.md)
- [rich-text-editor](./components/rich-text-editor.md)
- [date-input](./components/date-input.md)
- [date-calendar](./components/date-calendar.md)
- [color-input](./components/color-input.md)
- [file-trigger](./components/file-trigger.md)
- [dropzone](./components/dropzone.md)
- [payment-input](./components/payment-input.md)
- [tag-input](./components/tag-input.md)
- [verification-code-input](./components/verification-code-input.md)
- [select](./components/select.md)
- [combobox](./components/combobox.md)
- [checkbox](./components/checkbox.md)
- [radio](./components/radio.md)
- [switch](./components/switch.md)
- [slider](./components/slider.md)

**Navigation**

- [breadcrumb](./components/breadcrumb.md)
- [tabs](./components/tabs.md)
- [sidebar-navigation](./components/sidebar-navigation.md)
- [header-navigation](./components/header-navigation.md)
- [pagination](./components/pagination.md)

**Overlays**

- [dialog](./components/dialog.md)
- [popover](./components/popover.md)
- [drawer](./components/drawer.md)
- [dropdown-menu](./components/dropdown-menu.md)
- [tooltip](./components/tooltip.md)

**Data display**

- [table](./components/table.md)
- [tree](./components/tree.md)
- [kanban-board](./components/kanban-board.md)
- [calendar](./components/calendar.md)
- [date-picker](./components/date-picker.md)
- [chart](./components/chart.md) — the chart family overview (shared concepts for the six below)
- [area-chart](./components/area-chart.md)
- [bar-chart](./components/bar-chart.md)
- [line-chart](./components/line-chart.md)
- [pie-chart](./components/pie-chart.md)
- [radar-chart](./components/radar-chart.md)
- [radial-chart](./components/radial-chart.md)
- [avatar](./components/avatar.md)
- [badge](./components/badge.md)
- [tag](./components/tag.md)
- [indicator](./components/indicator.md)

**Feedback & surfaces**

- [toast](./components/toast.md)
- [progress](./components/progress.md)
- [progress-steps](./components/progress-steps.md)
- [callout](./components/callout.md)
- [inline-banner](./components/inline-banner.md)
- [qr-code](./components/qr-code.md)
- [carousel](./components/carousel.md)
- [data-map](./components/data-map.md)
- [color-picker](./components/color-picker.md)
- [card](./components/card.md)
- [skeleton](./components/skeleton.md)
- [scroll-area](./components/scroll-area.md)
- [separator](./components/separator.md)
- [illustration](./components/illustration.md)

**Families (not a single component)**

- [icons](./components/icons.md) — the Tier-2 catalogue on `jenosize-ui/icons*`
- [helper](./components/helper.md) — the non-component utilities on `jenosize-ui/helper` (today `token()`)
- [provider](./components/provider.md) — `JenosizeUIProvider` on `jenosize-ui/provider`: app-level `link` / `labels` / date defaults, three contexts and no DOM

---

## Foundation

- **[`./theme.md`](./theme.md)** — full `@theme` token reference (colors, radii, shadows,
  dark-mode strategy).
- **[`./typography.md`](./typography.md)** — font families, weights, type scale, named text
  styles.
- **[`./install.md`](./install.md)** — consuming `jenosize-ui` as a git dependency + Tailwind
  v4 setup.
- **[`./GLOSSARY.md`](./GLOSSARY.md)** — the house vocabulary (slot, variant, tone, seamless,
  data-first, …) every spec and prop name is written in.
- **[`./api-policy.md`](./api-policy.md)** — the list-API policy (data-first, flat-only) and the
  tier classification; source of truth for AGENTS §11.
- **[`./seamless-policy.md`](./seamless-policy.md)** — the `seamless` boolean: which controls
  can drop their box to sit flush inside an `<Input>` add-on slot, and how.
- **[`./rule-policy.md`](./rule-policy.md)** — every divider, separator and connector: one
  vocabulary (`line` · `dot` · `dashed`), one paint (`src/lib/rule.ts`), and the written register
  of which rules are deliberately NOT in the system and why (a gradient cannot follow a radius or
  turn a corner; a `box-shadow` has no image at all).
- **[`./link-policy.md`](./link-policy.md)** — the library never owns your router: the app-wide
  `<JenosizeUIProvider link>` and the per-item `render` escape hatch, the nine sites that render an
  `href`, and the invariants a swap must keep (`aria-current`, `target`/`rel`, both of Toast's
  link shapes).
- **[`./i18n-policy.md`](./i18n-policy.md)** — the library never owns the copy: the ~110 strings
  twenty-two components author themselves, reachable through `labels` in the same two layers that
  compose as `link` (app-wide `<JenosizeUIProvider labels>` ＋ a per-instance prop), why a key is a
  `Label<Ctx>` function rather than a `{token}` grammar, and what is NOT a label (`placeholder`,
  `emptyMessage`, `aria-label` stay per-instance content and still win). Carries the locale block
  (`locale` / `timeZone` / `era` / `weekStartsOn`) for the same reason.
- **[`./type-safety-policy.md`](./type-safety-policy.md)** — a prop must not be looser than the
  thing it describes: closed set → named union, defined-by-`options` → threaded generic,
  genuinely open → an allowlisted reason plus a dev-mode tripwire. Source of truth for AGENTS §4
  `Typing`.
- **[`./form-api-v2.md`](./form-api-v2.md)** — the `jenosize-ui/form` v2 API:
  `const [form, Form] = useForm<Values>()` — the hook owns the state, the `<Form>` it returns
  renders AND type-checks every `name` / option value / array key, and `validate={{…}}` replaces
  hand-written Zod schemas.

---

## Foundation tokens at a glance

The full names and values live in [`./theme.md`](./theme.md) and
[`./typography.md`](./typography.md). Component specs reference token **names** only and prefer
semantic roles. The groups:

- **Primitive color ramps** (`25`–`950` each, raw values — avoid using directly): `gray`
  (cool neutral, H≈264), `brand` (indigo-violet, H≈272), `success` (green), `warning`
  (amber), `error` (red).
- **Semantic roles** (~29 tokens, light → dark; **use these in components**):
  - _Surfaces:_ `--color-bg-primary`, `--color-bg-secondary`, `--color-bg-tertiary`, `--color-bg-quaternary`,
    `--color-bg-brand-solid`, `--color-bg-brand-solid_hover`, `--color-bg-brand-primary`.
  - _Foreground:_ `--color-text-primary`, `--color-text-tertiary`, `--color-text-quaternary`, `--color-fg-disabled`,
    `--color-text-brand-secondary`, `--color-fg-white`.
  - _Borders:_ `--color-border-secondary`, `--color-border-primary`, `--color-border-brand`,
    `--color-border-error_subtle`, `--color-border-success`, `--color-border-warning`.
  - _Focus ring:_ `--color-focus-ring`, `--color-focus-ring-error`.
  - _Feedback fg + soft surfaces:_ `--color-text-success-primary`, `--color-text-warning-primary`,
    `--color-text-error-primary`, `--color-bg-success-primary`, `--color-bg-warning-primary`,
    `--color-bg-error-primary`.
- **Radii:** **no `--radius-*` tokens.** The ladder is Tailwind's own (`sm` 4 · `md` 6 · `lg` 8 ·
  `xl` 12 · `2xl` 16), which is also Untitled UI's — so a corner ported from the reference lands on
  the value it names. `rounded-lg` (8px) is the control corner; 10px has no rung and is written
  `rounded-[10px]`, as the reference writes it too.
- **Shadows:** `--shadow-xs … --shadow-2xl` — **pure black** (`oklch(0 0 0 / α)`), low opacity, two
  or three layers, plus `--shadow-skeuomorphic` (the solid-button elevation: `xs` + two insets baked
  into one token, so a later `shadow-none` can cancel the whole thing).
- **Typography:** font families (`--font-sans`, `--font-mono`); three weights (400/500/600 —
  Tailwind's own tokens, we declare none); the type scale `--text-2xs … --text-display-2xl`, each
  with `--line-height` / `--letter-spacing`; and named text styles (Display, H1–H4, Body, Body
  Small, Label, Caption).
- **Sizing constants** (conventions, _not_ tokens — Tailwind's default spacing scale):
  control sizes `sm` (h-9), **`md` (h-10, default)**, `lg` (h-11).
- **Dark mode:** `.dark` class on `<html>` re-points only the ~29 semantic role tokens;
  primitive ramps never change. `theme.css` declares
  `@custom-variant dark (&:where(.dark, .dark *))` so raw `dark:` utilities follow the class.
