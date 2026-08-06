# Icons

> ~1,900 icons across six families, each on its own subpath. Import one, ship one.

- **Status:** ready
- **Primitive:** none — an icon is a pure function returning an `<svg>`.
- **Import:** `import { SearchLgIcon } from "jenosizeui/icons"`
- **Peer deps:** `@untitledui/icons` (core) and `@untitledui/file-icons` (file) — **optional**, needed
  only if you import those two subpaths. The other four families ship their geometry with the library.

Full rationale — the two tiers, the naming scheme, and the licence constraint that shapes both — is
in **[`docs/icon-policy.md`](../icon-policy.md)**. This page is the API.

## The six families

| Subpath                        | Count | Source                         | Vendored?     |
| ------------------------------ | ----- | ------------------------------ | ------------- |
| `jenosizeui/icons`             | 1,179 | `@untitledui/icons`            | no, re-export |
| `jenosizeui/icons/payment`     | 56    | `.refs/untitledui-react` (MIT) | yes           |
| `jenosizeui/icons/app`         | 22    | `.refs/untitledui-react` (MIT) | yes           |
| `jenosizeui/icons/integration` | 16    | `.refs/untitledui-react` (MIT) | yes           |
| `jenosizeui/icons/flag`        | 542   | `flag-icons` (MIT)             | yes           |
| `jenosizeui/icons/file`        | 52    | `@untitledui/file-icons`       | no, re-export |

## Usage

```tsx
import { SearchLgIcon } from "jenosizeui/icons";
import { PaymentVisaIcon } from "jenosizeui/icons/payment";
import { FileTypeIcon } from "jenosizeui/icons/file";

// Colour comes from the parent — an icon inherits `currentColor`.
<SearchLgIcon className="size-5 text-fg-muted" />;

// A non-square trademark sizes on ONE axis, so it keeps its aspect.
<PaymentVisaIcon className="h-6" />;

// The file family is one component with a closed `type` union.
<FileTypeIcon type="pdf" className="size-10" />;
```

## Naming

```tsx
import { SearchLgIcon, Home01Icon } from "jenosizeui/icons"; // core — unprefixed
import { PaymentVisaIcon } from "jenosizeui/icons/payment";
import { AppFigmaIcon } from "jenosizeui/icons/app";
import { IntegrationFigmaIcon } from "jenosizeui/icons/integration";
import { FlagThRectIcon, FlagThSquareIcon } from "jenosizeui/icons/flag";
import { FileTypeIcon } from "jenosizeui/icons/file";
```

- **`-Icon` suffix, always** — a bare noun would collide with a component (`Input` vs `InputIcon`).
- **The family is a name prefix**, and it is load-bearing: Untitled UI ships `Figma` and `GitHub` in
  _both_ its social and integration sets. `core` is the unprefixed default.
- **The source is the subpath, never the name.** A second source later becomes
  `jenosizeui/icons/lucide`; nothing gets renamed.

Enforced by `pnpm icons:check`.

## Props

| Prop          | Type                | Default   | Notes                                                                                      |
| ------------- | ------------------- | --------- | ------------------------------------------------------------------------------------------ |
| `className`   | `string`            | —         | Sizing + colour. Layout only, never restyles internals.                                    |
| `strokeWidth` | `number`            | `2`       | Core family only — a glyph with a baked-in stroke ignores it, so it is not declared there. |
| `tone`        | `"color" \| "mono"` | `"color"` | Brand families (`payment`/`app`/`integration`) — only the marks upstream draws twice.      |

Icons inherit `currentColor`, so colour comes from the parent's `text-*`:

```tsx
<SearchLgIcon className="size-5 text-fg-muted" />
<SearchLgIcon className="size-4" strokeWidth={1.5} />
```

There is deliberately **no `size` number and no `color` string**, though Untitled UI's own icons take
both: a bare `number` for a vocabulary we own and an arbitrary colour prop are what AGENTS §4/§7
forbid. `className` already says it.

### Non-square marks size on ONE axis

A payment mark is 34×24 and a rect flag is 4:3, so `className="size-8"` would square — and distort —
the trademark. Give the height and let the width follow:

```tsx
<PaymentVisaIcon className="h-6" />
<FlagThRectIcon className="h-5 rounded-xs" />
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

## The internal house set

`src/components/icons/house.tsx` is a **separate, internal** set — the fixed glyphs the library's own
chrome draws (`<Select>`'s chevron, `<Button loading>`'s spinner, the toast type marks). It has zero
dependencies on purpose: if the chrome drew from `jenosizeui/icons`, a consumer who installed only
`jenosizeui` would get a chevron-less Select, because the upstream package is an _optional_ peer.

The two tiers overlap — both ship a `ChevronDownIcon`, with slightly different geometry. That is
documented and accepted, not a bug.
