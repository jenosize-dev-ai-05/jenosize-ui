# jenosizeui — design-system specs

`jenosizeui` is a **personal, me-only React component library**. It is **original code** with its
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

It is **distributed via git dependency** (gitlab / github / local / `git+ssh` / `git+file`),
pinned by tag — **never published to the npm registry**. See [`./install.md`](./install.md).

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

| Component         | Primitive                                  | Notes                                                                                                 |
| ----------------- | ------------------------------------------ | ----------------------------------------------------------------------------------------------------- |
| **button**        | Base UI `useRender` over native `<button>` | Polymorphic render via `useRender`; styling + variants are ours.                                      |
| **input**         | native `<input>` + Base UI `Field`         | `Field` wires label / description / error association.                                                |
| **textarea**      | native `<textarea>` + Base UI `Field`      | Same `Field` wiring as input; auto-/fixed-size styling ours.                                          |
| **select**        | Base UI `Select`                           | Listbox behavior, keyboard nav, positioning from the primitive.                                       |
| **combobox**      | Base UI `Combobox` (Autocomplete)          | Type-ahead filtering, listbox a11y, positioning from the primitive; the "searchable select".          |
| **checkbox**      | Base UI `Checkbox`                         | Indeterminate + checked states handled by primitive.                                                  |
| **radio**         | Base UI `RadioGroup`                       | Roving focus and group semantics from the primitive.                                                  |
| **switch**        | Base UI `Switch`                           | Toggle semantics + thumb state from the primitive.                                                    |
| **badge**         | **none** — pure styled `<span>`            | No behavior; purely presentational.                                                                   |
| **avatar**        | Base UI `Avatar`                           | Image load + fallback handling from the primitive.                                                    |
| **tooltip**       | Base UI `Tooltip` (+ `Provider`)           | Hover/focus delay, positioning, a11y from the primitive.                                              |
| **dialog**        | Base UI `Dialog`                           | Focus trap, scroll lock, backdrop from the primitive.                                                 |
| **popover**       | Base UI `Popover`                          | Collision-aware anchored positioning, focus return, non-modal dismissal from the primitive.           |
| **dropdown-menu** | Base UI `Menu`                             | Menu roles, keyboard nav, positioning from the primitive.                                             |
| **breadcrumb**    | **none** for the trail (`<nav><ol>`)       | Plain landmark semantics; crumbs are polymorphic via `useRender`, the `…` menu reuses `DropdownMenu`. |
| **tabs**          | Base UI `Tabs`                             | Tab roles, roving focus, panel association from the primitive.                                        |
| **toast**         | Base UI `Toast` (`Provider` + `Viewport`)  | **Sonner** as a pragmatic alternative.                                                                |
| **calendar**      | **none** — own-built on `date-fns`         | No Base UI date primitive exists, and no scheduler is headless (all ship CSS to override).            |

---

## Component index

`combobox` is the **searchable** component — the "searchable select" that `select` delegates
filtering to.

- [button](./components/button.md)
- [input](./components/input.md)
- [number-input](./components/number-input.md)
- [textarea](./components/textarea.md)
- [date-input](./components/date-input.md)
- [file-trigger](./components/file-trigger.md)
- [payment-input](./components/payment-input.md)
- [tag-input](./components/tag-input.md)
- [select](./components/select.md)
- [combobox](./components/combobox.md)
- [checkbox](./components/checkbox.md)
- [radio](./components/radio.md)
- [switch](./components/switch.md)
- [badge](./components/badge.md)
- [tag](./components/tag.md)
- [avatar](./components/avatar.md)
- [indicator](./components/indicator.md)
- [tooltip](./components/tooltip.md)
- [breadcrumb](./components/breadcrumb.md)
- [dialog](./components/dialog.md)
- [popover](./components/popover.md)
- [calendar](./components/calendar.md)
- [dropdown-menu](./components/dropdown-menu.md)
- [tabs](./components/tabs.md)
- [toast](./components/toast.md)

---

## Foundation

- **[`./theme.md`](./theme.md)** — full `@theme` token reference (colors, radii, shadows,
  dark-mode strategy).
- **[`./typography.md`](./typography.md)** — font families, weights, type scale, named text
  styles.
- **[`./install.md`](./install.md)** — consuming `jenosizeui` as a git dependency + Tailwind
  v4 setup.
- **[`./GLOSSARY.md`](./GLOSSARY.md)** — the house vocabulary (slot, variant, tone, seamless,
  data-first, …) every spec and prop name is written in.
- **[`./api-policy.md`](./api-policy.md)** — the list-API policy (data-first, flat-only) and the
  tier classification; source of truth for AGENTS §11.
- **[`./seamless-policy.md`](./seamless-policy.md)** — the `seamless` boolean: which controls
  can drop their box to sit flush inside an `<Input>` add-on slot, and how.
- **[`./type-safety-policy.md`](./type-safety-policy.md)** — a prop must not be looser than the
  thing it describes: closed set → named union, defined-by-`options` → threaded generic,
  genuinely open → an allowlisted reason plus a dev-mode tripwire. Source of truth for AGENTS §4
  `Typing`.
- **[`./form-api-v2.md`](./form-api-v2.md)** — the `jenosizeui/form` v2 API:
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
