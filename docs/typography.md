# jenosizeui — Typography Tokens

> The type system for `jenosizeui`. These tokens are **part 2 of `theme.css`** (exported as
> `jenosizeui/theme.css`) — concatenated after the color/radius/shadow block in
> [`theme.md`](./theme.md).

Opinionated and tight: **one sans, one mono, four weights, an 7-stop size scale**, and a small set of
**named text styles**. Headings and small UI text get negative tracking; body stays at 0 for
readability.

---

## 1. The `@theme` block (real values)

```css
/* theme.css — part 2 of 2 (typography) */
@theme {
  /* ─────────────────────────── Font families ─────────────────────────── */
  --font-sans: "Inter", "Inter Variable", system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif, "Apple Color Emoji", "Segoe UI Emoji";
  --font-mono: "JetBrains Mono", ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace;

  /* ─────────────────────────── Weight scale ──────────────────────────── */
  --font-weight-normal: 400; /* body, captions            */
  --font-weight-medium: 500; /* labels, buttons, table th */
  --font-weight-semibold: 600; /* headings, emphasis        */
  --font-weight-bold: 700; /* display, rare emphasis    */

  /* ─────────────────────────── Type scale ────────────────────────────── */
  /* size / line-height / letter-spacing */
  --text-xs: 0.75rem; /* 12px */
  --text-xs--line-height: 1.125rem; /* 18px */
  --text-xs--letter-spacing: 0em;

  --text-sm: 0.875rem; /* 14px */
  --text-sm--line-height: 1.25rem; /* 20px */
  --text-sm--letter-spacing: 0em;

  --text-md: 1rem; /* 16px */
  --text-md--line-height: 1.5rem; /* 24px */
  --text-md--letter-spacing: 0em;

  --text-lg: 1.125rem; /* 18px */
  --text-lg--line-height: 1.75rem; /* 28px */
  --text-lg--letter-spacing: -0.01em;

  --text-xl: 1.25rem; /* 20px */
  --text-xl--line-height: 1.875rem; /* 30px */
  --text-xl--letter-spacing: -0.01em;

  --text-2xl: 1.5rem; /* 24px */
  --text-2xl--line-height: 2rem; /* 32px */
  --text-2xl--letter-spacing: -0.018em;

  --text-3xl: 1.875rem; /* 30px */
  --text-3xl--line-height: 2.375rem; /* 38px */
  --text-3xl--letter-spacing: -0.02em;
}
```

> `--font-sans` is the default UI face; ship/`@font-face` **Inter** in the consuming app (or it falls
> back to `system-ui`). `--text-md` (16px) is intentionally added next to Tailwind's `text-base` and is
> the canonical body size.

---

## 2. Type scale reference

| Token        | Size | Line-height | Tracking   | Tailwind util |
| ------------ | ---- | ----------- | ---------- | ------------- |
| `--text-xs`  | 12px | 18px        | `0`        | `text-xs`     |
| `--text-sm`  | 14px | 20px        | `0`        | `text-sm`     |
| `--text-md`  | 16px | 24px        | `0`        | `text-md`     |
| `--text-lg`  | 18px | 28px        | `-0.01em`  | `text-lg`     |
| `--text-xl`  | 20px | 30px        | `-0.01em`  | `text-xl`     |
| `--text-2xl` | 24px | 32px        | `-0.018em` | `text-2xl`    |
| `--text-3xl` | 30px | 38px        | `-0.02em`  | `text-3xl`    |

Tracking is baked into each `--text-*--letter-spacing`, so applying `text-2xl` already yields the
correct tracking — no extra `tracking-*` utility needed.

---

## 3. Weight scale

| Token                    | Value | Tailwind util   | Use                                 |
| ------------------------ | ----- | --------------- | ----------------------------------- |
| `--font-weight-normal`   | 400   | `font-normal`   | Body, captions, helper text         |
| `--font-weight-medium`   | 500   | `font-medium`   | Labels, buttons, table headers, nav |
| `--font-weight-semibold` | 600   | `font-semibold` | All headings (Display, H1–H4)       |
| `--font-weight-bold`     | 700   | `font-bold`     | Reserved for rare display emphasis  |

We deliberately do **not** use 100/200/300/800/900.

---

## 4. Named text styles

Compose each style from the tokens above. Color comes from a semantic role
(default `--color-text-primary`; muted variants use `--color-text-tertiary`).

| Style          | Size token   | Weight         | Tracking   | Default color           | Typical use                         |
| -------------- | ------------ | -------------- | ---------- | ----------------------- | ----------------------------------- |
| **Display**    | `--text-3xl` | semibold (600) | `-0.02em`  | `--color-text-primary`  | Page hero / marketing headline      |
| **H1**         | `--text-2xl` | semibold (600) | `-0.018em` | `--color-text-primary`  | Page title                          |
| **H2**         | `--text-xl`  | semibold (600) | `-0.01em`  | `--color-text-primary`  | Section title                       |
| **H3**         | `--text-lg`  | semibold (600) | `-0.01em`  | `--color-text-primary`  | Subsection / card title             |
| **H4**         | `--text-md`  | semibold (600) | `0`        | `--color-text-primary`  | Dense heading / list group          |
| **Body**       | `--text-md`  | normal (400)   | `0`        | `--color-text-primary`  | Default paragraph copy              |
| **Body Small** | `--text-sm`  | normal (400)   | `0`        | `--color-text-tertiary` | Secondary copy, helper text         |
| **Label**      | `--text-sm`  | medium (500)   | `0`        | `--color-text-primary`  | Form labels, buttons, table headers |
| **Caption**    | `--text-xs`  | normal (400)   | `0`        | `--color-text-tertiary` | Timestamps, meta, footnotes         |

### Utility recipes (copy-paste)

```html
<!-- Display -->
<h1 class="font-sans text-3xl font-semibold text-primary">…</h1>
<!-- H1 -->
<h1 class="font-sans text-2xl font-semibold text-primary">…</h1>
<!-- H2 -->
<h2 class="font-sans text-xl font-semibold text-primary">…</h2>
<!-- H3 -->
<h3 class="font-sans text-lg font-semibold text-primary">…</h3>
<!-- H4 -->
<h4 class="font-sans text-md font-semibold text-primary">…</h4>
<!-- Body -->
<p class="font-sans text-md font-normal text-primary">…</p>
<!-- Body Sm -->
<p class="font-sans text-sm font-normal text-tertiary">…</p>
<!-- Label -->
<span class="font-sans text-sm font-medium text-primary">…</span>
<!-- Caption -->
<span class="font-sans text-xs font-normal text-tertiary">…</span>
```

---

## 5. Rationale (short)

- **Inter + one mono.** Inter matches the clean, neutral Untitled-UI feel and is metrics-friendly with
  `system-ui` as fallback. A single mono is for code/numeric tabular contexts only.
- **Tracking baked into the scale.** Larger sizes tighten automatically; nobody has to remember
  `tracking-tight`. Body and small sizes stay at `0` for legibility.
- **Four weights, no more.** Medium for interactive/labels, semibold for headings — a deliberate, tight
  hierarchy that reads as "product UI", not editorial.
- **`text-md` is body.** 16px/24px is the canonical reading size; the scale steps from there.
