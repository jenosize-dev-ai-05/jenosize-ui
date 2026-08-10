# Skeleton

> The loading placeholder. The library owns the rhythm (pulse, corner, fill, staggered widths); the caller owns the box.

- **Status:** stable
- **Primitive:** **none** — a pure styled `<div>`. There is no behaviour, no focus, and no accessible
  content to delegate, so a headless primitive would add a dependency and nothing else.
- **Import:** `import { Skeleton, SkeletonText } from "jenosize-ui"`
- **Peer deps:** none

## Anatomy

Two components, deliberately separate rather than one with a `lines` knob — a `shape="circle"`
paragraph is a contradiction the type would have invented (AGENTS §4, _mutually exclusive ⇒ one
union_).

```
<Skeleton>          one placeholder box  — the caller sizes it
<SkeletonText>      a stack of <Skeleton> lines at the house staggered widths
```

## Usage

```tsx
<div aria-busy="true" className="flex items-center gap-3">
  <Skeleton shape="circle" className="size-10" />
  <div className="flex flex-col gap-2">
    <Skeleton className="h-4 w-40" />
    <Skeleton className="h-3 w-24" />
  </div>
</div>;

// A run of prose — the widths are the library's, not a prop.
<SkeletonText lines={4} />;
```

## Props

### `<Skeleton>`

| Prop        | Type                | Default | Description                                                                                                                                                                                                                  |
| ----------- | ------------------- | ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `shape`     | `"bar" \| "circle"` | `"bar"` | Corner treatment — `bar` for text and boxes, `circle` for an avatar or a dot.                                                                                                                                                |
| `className` | `string`            | —       | **The box.** Sizing/spacing, merged via `cn()`. A skeleton has no intrinsic size; with no height class it collapses to nothing. A radius here wins over `shape` (tailwind-merge), which is how a host passes its own corner. |

### `<SkeletonText>`

| Prop        | Type                   | Default | Description                                                                                                                              |
| ----------- | ---------------------- | ------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `lines`     | `number`               | `3`     | How many lines to draw. Open `number` by necessity — a non-positive value warns in dev (`warnPositiveInt`) and clamps to an empty stack. |
| `size`      | `"sm" \| "md" \| "lg"` | `"md"`  | Line height, matching the text it stands in for: `h-3` / `h-4` / `h-5`.                                                                  |
| `className` | `string`               | —       | Layout/spacing only (the stack's own width bound), merged via `cn()`.                                                                    |

## Variants

- **`shape`** — `bar` (**default**, `rounded-lg`) · `circle` (`rounded-full`). Two members because a
  placeholder is either standing in for a line of text/a box, or for something round. Everything else
  is the box, and the box is `className`.
- **`size`** (`SkeletonText` only) — `sm` (`h-3`) · **`md`** (`h-4`) · `lg` (`h-5`). The usual house
  ladder; the default is `md` like every other component (AGENTS §4).

## States

A skeleton has exactly one state — pulsing — and one modifier:

| State                    | Visual                                                                                                                                                                 |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| default                  | `bg-tertiary` fill, `animate-pulse`.                                                                                                                                   |
| `prefers-reduced-motion` | `motion-reduce:animate-none` — the animation stops, the bar **stays**. It is still carrying "content is coming", so hiding it would remove meaning rather than motion. |

No hover / focus / disabled / invalid: it is not interactive and never receives focus.

## Tokens used

- `--color-bg-tertiary` (the fill — via the short `bg-tertiary` spelling)
- Radius comes from Tailwind's own `rounded-lg` / `rounded-full`, not a component token.

## Accessibility

- **Every bar is `aria-hidden`.** A skeleton carries no accessible content, and announcing a dozen
  empty boxes is worse than announcing nothing.
- **The REGION owes `aria-busy`.** That is what tells assistive tech "loading" — once, in the right
  place. Every built-in loading state in the library does this (`Table`'s `<tbody>`,
  `AvatarGroup`'s reveal `<ul>`, `AvatarLabelGroup`'s root), and an app composing its own must too.
  This is the one rule a caller can get wrong, so it is repeated in both TSDoc blocks.
- **The pulse yields to `prefers-reduced-motion`** (WCAG 2.2.2) — an indefinite animation is exactly
  the case that criterion is about.

## Fixed by design (what we deliberately do NOT expose)

- **No `widths` prop on `SkeletonText`.** The staggered set (`src/lib/skeleton.ts`) is the house
  rhythm — a knob nobody tunes, and the whole point is that every text skeleton matches.
- **No `speed` / `duration` / `animation` prop.** One pulse timing library-wide is what makes a
  skeleton read as "loading" rather than as broken content.
- **No colour prop.** `bg-tertiary`, always. A tinted skeleton reads as content.
- **No page-shaped presets** (`DashboardSkeleton`, `DetailPageSkeleton`, `StatCardsSkeleton`). Those
  are the APP's to compose: the library cannot know a page's blocks, and a preset that guessed would
  be the "generic grey box" a skeleton exists to avoid. The library ships the block, not the building.
- **No `loading` prop that swaps children.** `{loading ? <Skeleton/> : <Thing/>}` at the call site is
  the same thing with one fewer concept. The exception is a component that **already knows its own
  shape** because it derives it from data it owns — see below.
- **Not seamless:** a placeholder is display-only, has no box of its own to strip (its box IS the
  caller's `className`), and never sits inside an `<Input>` add-on slot.

## Who gets a built-in `loading` instead

A component earns a built-in loading state **only when it already knows the shape of what is
loading**, because that shape derives from data the component owns. All of these render this same
`<Skeleton>`:

| Component            | Knows its shape from         |
| -------------------- | ---------------------------- |
| `Table`              | `columns` (+ `loadingRows`)  |
| `Tree`               | node depth + indent          |
| `SidebarNavigation`  | its nav rows                 |
| `AvatarGroup`        | `size` + `shape`             |
| `AvatarLabelGroup`   | `size` + `shape` + two lines |
| `AvatarProfilePhoto` | `size` + `shape`             |

`Card` deliberately does **not**: its body is `children`, an opaque node, so a `<Card loading>` could
only draw generic bars. Compose the skeleton as the card's children instead.

## Do / Don't

- ✅ Put `aria-busy="true"` on the region that is loading.
- ✅ Give every `<Skeleton>` a height class — it has no intrinsic size.
- ✅ Match the placeholder's box to the real content's, so nothing jumps when data lands.
- ❌ Don't put `aria-hidden` or `aria-busy` on the bar yourself — it already has the first and must not have the second.
- ❌ Don't hand-roll `animate-pulse bg-tertiary rounded-lg`; that is the drift this component exists to end.
- ❌ Don't tint it, slow it down, or build a page preset into the library.
