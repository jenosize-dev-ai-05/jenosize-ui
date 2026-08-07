# Indicator

> The small status/marker family in one primitive — content (a status dot, an icon, or a numeric count) × shape (round or scalloped) × color. A verified seal is just a scalloped, info-colored icon. Composes into any corner or trailing slot; `Avatar` uses it under the hood.

- **Status:** ready
- **Primitive:** none (a styled `<span>` — no headless behavior needed).
- **Import:** `import { Indicator } from "jenosize-ui"`
- **Peer deps:** none

## Anatomy

`Indicator` renders **one marker** from three orthogonal knobs, not four hard-wired modes:

- **content** — `count` (a numeric micro-badge; one digit is a circle, more grow into a pill, `max` → `"N+"`) · `icon` (a glyph, contrast-tinted on the color fill and size-normalized) · none (a plain status **dot**). Precedence `count > icon > dot`.
- **shape** — `round` (default) or `scalloped` (Untitled UI's seal outline, applied as a CSS mask over the same fill).
- **color** — the fill color, applied to **every** content/shape combination.

So a **verified seal** is not a mode — it is `shape="scalloped" color="info" icon={<Check />}`; a **company badge** is `color="brand" icon={<Building2 />}`. Dot-only extras: `raised` (skeuomorphic presence gloss) and `pulse` (a live "active now" ring). `bordered` adds a page-bg contrast cutout ring.

It renders the **marker only** — a host positions + sizes it via the layout-only `className`. `Avatar` delegates its `status` / `verified` / `badge` / `count` props to `Indicator`, so the corner markers on avatars and standalone markers (a tab's trailing dot, a bell's unread count) share one implementation, one token set, and one size scale.

## Usage

```tsx
import { Indicator } from "jenosize-ui";
import { Check, Building2 } from "lucide-react";

// status dot (decorative), and one that names itself for AT
<Indicator color="success" />
<Indicator color="success" label="Online" />

// live "active now" dot
<Indicator color="success" pulse />

// verified seal = scalloped shape + info color + a check glyph
<Indicator shape="scalloped" color="info" icon={<Check />} label="Verified" />

// company badge = brand fill + a glyph (Indicator supplies the fill + normalizes size)
<Indicator color="brand" icon={<Building2 />} />

// notification count — grows into a pill, clamps with `max`
<Indicator count={3} />
<Indicator count={128} max={99} />   // → "99+"

// in a tab's trailing slot
<Tabs items={[{ value: "inbox", label: "Inbox", trailing: <Indicator color="brand" /> }]} />

// the contrast ring lets it read on a busy surface (a photo)
<Indicator color="success" raised bordered />
```

## Props

| Prop        | Type                                                                  | Default     | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| ----------- | --------------------------------------------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `count`     | `number`                                                              | —           | Numeric micro-badge; single digit is a circle, more grow into a pill. Wins over `icon`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `max`       | `number`                                                              | —           | Cap for `count` — renders `${max}+` beyond it (e.g. `max={9}` → `"9+"`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `icon`      | `ReactNode`                                                           | —           | A glyph on the color fill (contrast-tinted, size-normalized). No `count`/`icon` → a dot.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `shape`     | `"round" \| "scalloped"`                                              | `"round"`   | Edge shape. `scalloped` is Untitled UI's seal outline (the "verified" look).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `color`     | `"neutral" \| "brand" \| "success" \| "warning" \| "error" \| "info"` | per content | Marker fill — applies to dot, count, AND icon. Defaults: dot→neutral, count→error, icon→brand.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `size`      | `"sm" \| "md" \| "lg"`                                                | `"md"`      | Marker scale. A host may override the exact box via `className`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `raised`    | `boolean`                                                             | `false`     | Skeuomorphic gloss + reflection on a `dot` (Untitled UI presence treatment).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `pulse`     | `boolean`                                                             | `false`     | A pulsing "live / active now" ring behind a `dot`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `bordered`  | `boolean`                                                             | `false`     | Contrast cutout ring, so the marker reads on a busy surface (a photo). Skipped when scalloped.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `seamless`  | `boolean`                                                             | `false`     | **Take the fill _and the size_ from the HOST** instead of `color` — for a dot inside another control's `leading`/`trailing` slot (a `<Badge>`'s status dot). The fill becomes the inherited text color at **full strength** (`bg-current`, not the chip recipe's 10% wash — a dot carries no text, so nothing has to stay legible on it) and the box is a flat **6px at every `size`**, because the badge dot this replaces was a constant 5.5px at every badge size. `color` is ignored. **Dot content only** — a `count` or `icon` prints white on the fill and an inherited host color carries no contrast promise, so `seamless` is ignored on both. See [seamless policy](../seamless-policy.md). |
| `label`     | `string`                                                              | —           | Accessible name (a visually-hidden sibling). Omit → the marker is decorative.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `className` | `string`                                                              | —           | Layout/spacing only (corner position + exact box size when hosted), merged via `cn()`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |

## Variants

- **content** (precedence `count > icon > dot`) — the three content kinds above. Exactly one renders.
- **`shape`** — `round` (default) | `scalloped` (the seal outline, a CSS mask over the fill). Dots are always round.
- **`color`** — `neutral` (idle/offline) · `brand` · `success` (online, the `--color-fg-success-secondary` step) · `warning` · `error` (the default for `count`) · `info` (the "verified blue", `--color-utility-blue-500`). Maps to solid semantic fills and applies to every content kind.
- **`size`** — `sm` | **`md`** | `lg`. Scales the marker box + the count text. A host (Avatar) overrides the exact box via `className` for its finer per-avatar size ramp.

## States

- **decorative (default):** the visual is `aria-hidden`; nothing is announced. Use for redundant markers (a status already conveyed by nearby text).
- **labeled:** `label` renders a visually-hidden sibling that carries the meaning (e.g. "Online", "Verified") while the visual stays decorative.
- **raised (dot):** three stacked white radial overlays + a top reflection ellipse — Untitled UI's presence-dot sheen. Pure white alphas, theme-agnostic.
- **pulse (dot):** an `animate-ping` ring in the color fill, slightly larger than the dot so it reads as a clear expanding halo — a live "active now" affordance.
- **bordered:** a `1.5px` cutout ring painted in the page background, so the marker stays legible on a busy surface (a photo, a colored tab). Invisible on a plain page by design; suppressed on scalloped markers (a mask does not clip the ring).
- **count overflow:** a single digit is a circle; two+ digits grow into a pill; `max` clamps to `"N+"`.

## Tokens used

- Fills: `--color-border-primary` (neutral), `--color-bg-brand-solid` (brand), `--color-fg-success-secondary` (success), `--color-bg-warning-solid` (warning), `--color-bg-error-solid` (error / count), `--color-utility-blue-500` (info / verified)
- Icon + count text: `--color-fg-white`
- Ring: `--color-bg-primary` (the `bordered` contrast cutout)
- Radii: `rounded-full`

## Accessibility

- The marker visual is always `aria-hidden`; when it carries meaning, pass `label` and `Indicator` renders a visually-hidden sibling with that text (so screen readers announce "Online", not a bare dot). Avatar's `verified` names itself "Verified".
- Selection/state is never color-only for the labeled cases — the `label` is the source of truth for AT.
- `count` is decorative by default (a raw number is rarely a useful announcement) — pass `label` (e.g. `label="3 unread"`) when it must be read.

## Fixed by design (what we deliberately do NOT expose)

- **No wrapper/host** — `Indicator` renders the marker only; positioning it over another element (a corner slot) is the host's job (Avatar has its own slot; a tab uses its `trailing` slot). There is no MUI-style `<Badge>` overlay wrapper.
- Three content kinds only — `dot` / `icon` / `count`; two shapes — `round` / `scalloped`. No custom shapes beyond these.
- `color` is a fixed 6-value enum — no arbitrary colors.
- `raised` / `pulse` apply to the `dot` only.
- `count` is a `number`; use `max` for overflow. No arbitrary string content (use `icon` for a glyph, `Badge` for a labeled chip).
- `className` is layout/spacing only — it cannot restyle the marker's fill, ring, or shape.
- **Not seamless** (see `docs/seamless-policy.md`) — a decorative, `aria-hidden`, non-interactive marker has no box to strip and never sits flush inside an `<Input>` add-on slot, so it fails the seamless decision rule. No `seamless` prop.

## Do / Don't

- ✅ Use a bare dot for presence/status, `count` for unread badges, a scalloped info icon for verification, a colored `icon` for a small brand/company mark.
- ✅ Pass `label` whenever the marker conveys meaning not already in nearby text.
- ✅ Use `bordered` when the marker sits on a photo or colored surface; skip it on a plain background.
- ✅ Reach for `Badge` (the chip) instead when you need a **labeled** pill; `Indicator` is for bare markers.
- ❌ Don't hardcode a dot as `<span className="size-2 rounded-full bg-...">` — use `Indicator` so the token + size + a11y are consistent.
- ❌ Don't put multi-word text in `count` — that's a `Badge`.
- ❌ Don't use `className` to recolor or reshape the marker.
