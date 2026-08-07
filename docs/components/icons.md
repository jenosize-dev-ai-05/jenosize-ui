# Icons

> ~2,600 icons across five families, each on its own subpath. Import one, ship one.

- **Status:** ready
- **Primitive:** none — an icon is a pure function returning an `<svg>`.
- **Import:** `import { SearchIcon } from "jenosize-ui/icons"`
- **Peer deps:** none. `lucide-react` (ISC) is a plain `dependency` and arrives with the library; the
  other four families ship their geometry inside it.

Full rationale — the naming scheme, the licence constraint that shapes it, and why there is no
longer a second internal tier — is in **[`docs/icon-policy.md`](../icon-policy.md)**. This page is the
API.

## The five families

| Subpath                         | Count | Source                         | Vendored?     |
| ------------------------------- | ----- | ------------------------------ | ------------- |
| `jenosize-ui/icons`             | 2,007 | `lucide-react` (ISC)           | no, re-export |
| `jenosize-ui/icons/payment`     | 56    | `.refs/untitledui-react` (MIT) | yes           |
| `jenosize-ui/icons/app`         | 22    | `.refs/untitledui-react` (MIT) | yes           |
| `jenosize-ui/icons/integration` | 16    | `.refs/untitledui-react` (MIT) | yes           |
| `jenosize-ui/icons/flag`        | 542   | `flag-icons` (MIT)             | yes           |

## Usage

```tsx
import { SearchIcon } from "jenosize-ui/icons";
import { PaymentVisaIcon } from "jenosize-ui/icons/payment";

// Colour comes from the parent — an icon inherits `currentColor`.
<SearchIcon className="size-5 text-tertiary" />;

// A non-square trademark sizes on ONE axis, so it keeps its aspect.
<PaymentVisaIcon className="h-6" />;
```

## Naming

```tsx
import { SearchIcon, HomeIcon } from "jenosize-ui/icons"; // core — unprefixed
import { PaymentVisaIcon } from "jenosize-ui/icons/payment";
import { AppFigmaIcon } from "jenosize-ui/icons/app";
import { IntegrationFigmaIcon } from "jenosize-ui/icons/integration";
import { FlagThRectIcon, FlagThSquareIcon } from "jenosize-ui/icons/flag";
```

- **`-Icon` suffix, always** — a bare noun would collide with a component (`Input` vs `InputIcon`).
- **The family is a name prefix**, and it is load-bearing: upstream ships `Figma` and `GitHub` in
  _both_ its social and integration sets. `core` is the unprefixed default.
- **The source is the subpath, never the name.** Core names are Lucide's own, so `lucide.dev` doubles
  as the search index. A second source later becomes `jenosize-ui/icons/<source>`; nothing gets renamed.

Enforced by `pnpm icons:check`.

## Props

| Prop          | Type                | Default   | Notes                                                                                      |
| ------------- | ------------------- | --------- | ------------------------------------------------------------------------------------------ |
| `className`   | `string`            | —         | Sizing + colour. Layout only, never restyles internals.                                    |
| `strokeWidth` | `number`            | `2`       | Core family only — a glyph with a baked-in stroke ignores it, so it is not declared there. |
| `tone`        | `"color" \| "mono"` | `"color"` | Brand families (`payment`/`app`/`integration`) — only the marks upstream draws twice.      |

Icons inherit `currentColor`, so colour comes from the parent's `text-*`:

```tsx
<SearchIcon className="size-5 text-tertiary" />
<SearchIcon className="size-4" strokeWidth={1.5} />
```

There is deliberately **no `size` number and no `color` string**, though Untitled UI's own icons take
both: a bare `number` for a vocabulary we own and an arbitrary colour prop are what AGENTS §4/§7
forbid. `className` already says it.

### Non-square marks size on ONE axis

A payment mark is 34×24 and a rect flag is 4:3, so `className="size-8"` would square — and distort —
the trademark. Give the height and let the width follow:

```tsx
<PaymentVisaIcon className="h-6" />
<FlagThRectIcon className="h-5 rounded-sm" />
```

### `FileTypeIcon` is one component, not 52 exports

Its `type` is a **closed** union re-declared from upstream's open `string`, so a typo is a compile
error rather than a blank box. Fifty small marks do not justify fifty modules, and the upstream
component holds them all internally anyway — per-icon exports would buy no tree-shaking.

```tsx
<FileTypeIcon type="pdf" className="size-10" />
<FileTypeIcon type="xlsx" tone="mono" className="size-8" />
```

`FILE_ICON_TYPES` is the canonical order, for iterating in a demo or a doc.

## Tree-shaking

Importing one icon ships one icon. Measured on real bundles by `pnpm treeshake:check`:

|      | one    | all      | ratio      |
| ---- | ------ | -------- | ---------- |
| core | 0.4 KB | 742 KB   | **0.05 %** |
| flag | 0.4 KB | 3,924 KB | **0.01 %** |

That claim is the whole reason the core family can be one module with 1,179 imports, so it is gated
rather than assumed.

## Server components

The icon subpaths carry **no `"use client"`**, unlike every other entry. An icon is a pure function
returning an `<svg>`, and marking it would drag any RSC page rendering one chevron into the client
graph. Enforced by `pnpm boundary:check`.

## There is no internal set

The library's own chrome — `<Select>`'s chevron, `<Button loading>`'s spinner, the toast type marks —
imports from `../icons/core`, the same catalogue an app imports. There is no second module and no
second drawing of any glyph.

That was not always true. `src/components/icons/house.tsx` held 43 exports: 35 aliases that renamed a
catalogue glyph (`AlertTriangleIcon` for Lucide's `TriangleAlert`) and 8 hand-drawn ones. It existed
because the old icon package was an _optional peer_, so chrome that drew from it would have shipped a
chevron-less Select to anyone who installed only `jenosize-ui`. `lucide-react` is a plain dependency,
which removed the reason; the file is deleted and the aliases resolved to Lucide's own names.

Three of the 8 substitutions changed behaviour and were accepted as such:

| Was                                                                | Now                                     | What changed                                                                                                       |
| ------------------------------------------------------------------ | --------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `DotIcon` (constant 8×8, 5px filled disc)                          | `CircleIcon` ＋ `size-1.5 fill-current` | ~5.5px disc. Not core's `DotIcon` — Lucide's `Dot` is r=1 on a 24 grid, so a badge-sized box renders it sub-pixel. |
| `SpinnerIcon` (20-grid, arc spinning on a static opacity-30 track) | `LoaderCircleIcon` ＋ `animate-spin`    | no dimmed track; the whole glyph spins.                                                                            |
| `SpinnerRingIcon` (24-grid ring, same two-layer design)            | `LoaderCircleIcon` ＋ `animate-spin`    | same.                                                                                                              |

The other five (`CheckSmIcon`, `CheckBoldIcon` → `CheckIcon`; `DashSmIcon` → `MinusIcon`; `XSmIcon` →
`XIcon`; `AlertCircleSmIcon` → `CircleAlertIcon`) traded their tighter 14/20-grid cuts for the
24-grid catalogue drawing — a look change only, captured in the visual baselines.
