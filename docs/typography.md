# jenosize-ui — Typography Tokens

> The type system for `jenosize-ui`. These tokens are **part 2 of `theme.css`** (exported as
> `jenosize-ui/theme.css`) — concatenated after the color/radius/shadow block in
> [`theme.md`](./theme.md).

Opinionated and tight: **one sans, one mono, three weights, a 12-step size scale**, and a small set
of **named text styles**. Tracking is applied only from 36px up — §1 is generated from `theme.css`,
so it cannot drift from what ships.

---

<!-- BEGIN GENERATED: pnpm tokens -->

<!-- GENERATED from src/styles/theme.css by `pnpm tokens`. Do not hand-edit — `pnpm tokens:check`
     fails on drift. Prose sections below the marker are hand-written. -->

## 1. The size ladder

12 steps. Names are Untitled UI v8's; the `display-*` half is a RENAME of what this
library already shipped, not a re-scale. Sizes are literal `rem` — deliberately not the
reference's `calc(var(--spacing) * n)`, which would make the whole type scale parasitic on a
SPACING token a consumer is documented to change.

| step               | size              | line-height       | ratio  | letter-spacing |
| ------------------ | ----------------- | ----------------- | ------ | -------------- |
| `text-2xs`         | `0.625rem` (10px) | `0.875rem` (14px) | 1.4    | `0em`          |
| `text-xs`          | `0.75rem` (12px)  | `1.125rem` (18px) | 1.5    | `0em`          |
| `text-sm`          | `0.875rem` (14px) | `1.25rem` (20px)  | 1.4286 | `0em`          |
| `text-md`          | `1rem` (16px)     | `1.5rem` (24px)   | 1.5    | `0em`          |
| `text-lg`          | `1.125rem` (18px) | `1.75rem` (28px)  | 1.5556 | `0em`          |
| `text-xl`          | `1.25rem` (20px)  | `1.875rem` (30px) | 1.5    | `0em`          |
| `text-display-xs`  | `1.5rem` (24px)   | `2rem` (32px)     | 1.3333 | `0em`          |
| `text-display-sm`  | `1.875rem` (30px) | `2.375rem` (38px) | 1.2667 | `0em`          |
| `text-display-md`  | `2.25rem` (36px)  | `2.75rem` (44px)  | 1.2222 | `-0.02em`      |
| `text-display-lg`  | `3rem` (48px)     | `3.75rem` (60px)  | 1.25   | `-0.02em`      |
| `text-display-xl`  | `3.75rem` (60px)  | `4.5rem` (72px)   | 1.2    | `-0.02em`      |
| `text-display-2xl` | `4.5rem` (72px)   | `5.625rem` (90px) | 1.25   | `-0.02em`      |

Tracking starts at 36px (`display-md`), matching the reference: `display-xs` and `display-sm` are
bare there too. Every tracked step is exactly `-0.02em` — written in `em`, not the reference's px,
because the two are identical at the token's own size but only `em` re-derives correctly if the
element is re-sized by a sibling utility.

> **`text-base` and `text-2xl` … `text-9xl` are BANNED in `src/**` and `playground/**`.** They are
> Tailwind's steps, not ours — still live because this file declares no `--text-*: initial` reset,
> which is deliberate (an `initial` here would delete them from a CONSUMER's app). A call site that
> uses one silently gets Tailwind's ratio leading and no tracking. `pnpm typography:check` derives
> the ban list by subtracting our ladder from Tailwind's, so it cannot go stale.

## 2. Families and weights

| token         | value                                                                                                                                                            |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--font-sans` | `"Inter", "Inter Variable", "Noto Sans Thai", system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif, "Apple Color Emoji", "Segoe UI Emoji"` |
| `--font-mono` | `"JetBrains Mono", ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace`                                                       |

`--font-sans` is what puts Inter on `<html>`: Tailwind's preflight sets
`font-family: --theme(--default-font-family)` and `--default-font-family` resolves through it. That
is why the reference's `--font-body` / `--font-display` split is NOT adopted — renaming the token
would break the chain silently, and upstream the split is vestigial anyway (`font-body` is used
once, on a `<kbd>`, and `font-display` never).

**No `--font-weight-*` tokens are declared.** The four we used to declare were byte-identical to
Tailwind's, so all four were dead no-ops. The policy stands: **three weights** — 400 body, 500 for
a label or emphasised row, 600 for a title or control label. 700 is reserved for rare display
emphasis and currently has no caller in `src/`.

<!-- END GENERATED -->

## 3. Weight scale

Three weights, and **no `--font-weight-*` tokens** — Tailwind already declares these exact values, so
declaring them again was four dead no-ops. The policy is the real artifact:

| Weight | Tailwind util   | Use                                                     |
| ------ | --------------- | ------------------------------------------------------- |
| 400    | `font-normal`   | Body, captions, helper text                             |
| 500    | `font-medium`   | Labels, buttons, table headers, nav — 55 sites in `src` |
| 600    | `font-semibold` | Titles, control labels, emphasis — 28 sites             |
| 700    | `font-bold`     | Reserved for rare display emphasis. **No caller today** |

100/200/300/800/900 are deliberately unused, but they are **not** reset: `--font-weight-*: initial`
would delete `font-light` / `font-black` from a consumer's own app, since this file ships as their
token layer.

The 500/600 split is the whole hierarchy, which is why the base rule in `src/styles/styles.css`
matters — its `-webkit-font-smoothing: antialiased` pair makes 500-weight Inter read lighter on
macOS, and without it the two weights compress toward each other.

---

## 4. Named text styles

Compose each style from the tokens above. Colour comes from a semantic role (default
`text-primary`; muted variants use `text-tertiary`).

| Style          | Size step         | Weight         | Default colour  | Typical use                         |
| -------------- | ----------------- | -------------- | --------------- | ----------------------------------- |
| **Display**    | `text-display-sm` | semibold (600) | `text-primary`  | Page hero / marketing headline      |
| **H1**         | `text-display-xs` | semibold (600) | `text-primary`  | Page title                          |
| **H2**         | `text-xl`         | semibold (600) | `text-primary`  | Section title                       |
| **H3**         | `text-lg`         | semibold (600) | `text-primary`  | Subsection / card title             |
| **H4**         | `text-md`         | semibold (600) | `text-primary`  | Dense heading / list group          |
| **Body**       | `text-md`         | normal (400)   | `text-primary`  | Default paragraph copy              |
| **Body Small** | `text-sm`         | normal (400)   | `text-tertiary` | Secondary copy, helper text         |
| **Label**      | `text-sm`         | medium (500)   | `text-primary`  | Form labels, buttons, table headers |
| **Caption**    | `text-xs`         | normal (400)   | `text-tertiary` | Timestamps, meta, footnotes         |
| **Count**      | `text-2xs`        | semibold (600) | inherited       | A count numeral in a chip or dot    |

**Tracking is no longer part of a named style.** These used to carry `-0.018em` on H1 and `-0.01em`
on H2/H3 — invented values with no measurement behind them, and the only ones in the ladder that
were not a round `-0.01`/`-0.02`. Tracking now belongs to the SIZE STEP and starts at 36px, so a
style inherits whatever its step declares and nobody has to remember a number.

### Utility recipes (copy-paste)

```html
<!-- Display -->
<h1 class="text-display-sm font-semibold text-primary">…</h1>
<!-- H1 -->
<h1 class="text-display-xs font-semibold text-primary">…</h1>
<!-- H2 -->
<h2 class="text-xl font-semibold text-primary">…</h2>
<!-- H3 -->
<h3 class="text-lg font-semibold text-primary">…</h3>
<!-- H4 -->
<h4 class="text-md font-semibold text-primary">…</h4>
<!-- Body -->
<p class="text-md text-primary">…</p>
<!-- Body Sm -->
<p class="text-sm text-tertiary">…</p>
<!-- Label -->
<span class="text-sm font-medium text-primary">…</span>
<!-- Caption -->
<span class="text-xs text-tertiary">…</span>
```

No `font-sans` in any of these: Tailwind's preflight already puts `--font-sans` on `<html>`, so the
class is redundant on both documented install paths. The library dropped all 49 of its own for the
same reason.

---

## 5. Rationale (short)

- **Inter + one mono.** Inter matches the clean, neutral Untitled-UI feel and is metrics-friendly with
  `system-ui` as fallback. A single mono is for code/numeric tabular contexts only.
- **Tracking baked into the scale.** Larger sizes tighten automatically; nobody has to remember
  `tracking-tight`. Body and small sizes stay at `0` for legibility.
- **Four weights, no more.** Medium for interactive/labels, semibold for headings — a deliberate, tight
  hierarchy that reads as "product UI", not editorial.
- **`text-md` is body.** 16px/24px is the canonical reading size; the scale steps from there.
