# Seamless affordance — policy

> AGENTS.md §4 carries a one-line summary of this file; if the two ever disagree, **this file wins**
> (fix the summary). Enforced by `pnpm seamless:check`.

## Why this exists

An embeddable control sometimes has to sit **flush inside a host container** — most often an `<Input>`
"input group" (a Copy icon-button, a protocol/currency picker fused to the field). The wrong way is to
hand-roll a className pile that strips the control's box (`rounded-none border-0 shadow-none ring-0
outline-none …`). That approach is fragile and renders broken: Tailwind v4's `outline-none` is a
_transparent 2px_ outline (not "none"), a state ring (`focus:ring-2`) can't be cancelled by a resting
`ring-0`, and the divider + bleed must be re-derived by hand for every side and size. The `seamless`
prop replaces all of that with one boolean.

## The decision rule — EVERY new component must answer "seamless or not?"

> A component gets a boolean **`seamless`** prop **iff ALL THREE hold**: it is (1) **interactive**,
> (2) has its **own box** (radius + ring/border + shadow + bg) that would otherwise clash when nested,
> and (3) is **realistically embedded flush inside an `<Input>` add-on slot** (a Copy button, a
> protocol/currency picker). If any one fails, it does **not** get `seamless`.

This is a **required consideration when authoring any component** — the answer (yes → step below; no →
one line of _why_ in the spec's "Fixed by design") is part of the Definition of Done, so the convention
never silently skips a control that needed it. Most components answer **no**, and that is correct.

**Seamless-capable today** — **`Button`, `Select`, `NativeSelect`** (the `SEAMLESS_CAPABLE` allowlist in
`scripts/check-seamless.mjs`; each must declare `seamless?:`, enforced by `pnpm seamless:check`).

**Not seamless — and the reason it fails a criterion** (record the matching reason if asked):

| Component kind               | Example                                                                             | Fails criterion                                                                                                                                                                |
| ---------------------------- | ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Display-only / decorative    | **Indicator** (a small `rounded-full` `aria-hidden` status dot), Badge, Tag, Avatar | **(1) + (2)** — not interactive, and there is no box to strip (a dot has no ring/border/shadow to drop; making it "boxless" is meaningless / would shrink it).                 |
| Inline-in-padding control    | search-clear ✕, password-reveal eye                                                 | **(3)** — it lives _inside_ the field padding with **no divider and no bleed**; it is a `trailing` node, not a bordered add-on segment. See [Not seamless](#not-seamless).     |
| Field host (it IS the field) | Input, Textarea, DateInput, Combobox                                                | **(3)** — it is the shell others embed into, not a control embedded in one. Combobox is **deferred** for the rare nested case; its internal trigger/clear are already boxless. |

The takeaway for a new component (e.g. the Indicator): if it is small, borderless, or non-interactive,
the honest answer is **no** — do not add `seamless`, and note the one-line reason. Only a bordered,
full-height, interactive control that fuses to an input edge earns it.

## What `seamless` means

`seamless` drops the control's **own box** — radius, shadow, ring/border, background — and the **offset
focus outline**, and fills the host's height (`self-stretch`). It keeps every interaction affordance
(hover, active, disabled, the value/label). It is a **boolean**, not a `variant` value: the box-strip is
orthogonal to a Button's colour `variant` (a seamless Copy button is still `secondary`), and Select /
NativeSelect have no variant union to extend.

## The mechanism — host-owned chrome + child box-strip (`src/lib/seamless.tsx`)

The input-group chrome (the **divider**, the **size-matched bleed**, the **muted affix tone**) is
**owned by the host, not the control**. `<Input>` wraps each add-on in a **static host `<span>`**:

```
// addonSlotClasses(side, size) → divider + bleed + fg-muted tone, all size-aware
<span className={addonSlotClasses(side, size)}>
  <SeamlessProvider value={{ side, size }}>{addon}</SeamlessProvider>
</span>
```

**Why the host owns the divider (not the control):** an interactive add-on child is
`position: relative` (Button's overlay anchor, NativeSelect's chevron), and a positioned child paints
its own border **on top of** the field's inset focus outline — the "line over border" bug. A **static**
host `<span>` is capped by that outline, so drawing the divider there keeps it from crossing the ring.

A `seamless` control therefore does very little — it calls `useSeamlessSlot()` and:

- **In a slot** (context present): applies **`SEAMLESS_CONTROL`** = `self-stretch` (fill the host
  height) + `SEAMLESS_BOX` (box-strip: `rounded-none shadow-none ring-0 bg-transparent`) +
  `hover:bg-transparent` (drop the hover FILL — a filled hover clipped to the field's rounded corner
  reads as a detached box; hover via icon color only, like the password reveal). Focus → `outline-hidden`
  (defer to the host's one `focus-within` outline). It resolves `effSize = slot?.size ?? size` so its own
  size map tracks the field (see [Size](#size--the-add-on-tracks-the-field-not-its-own-size-prop)). It draws
  **no divider and no bleed** — those are the host span's job.
- **Standalone** (no context): `SEAMLESS_BOX` box-strip only, plus a visible **inset** focus ring
  (`focus-visible:-outline-offset-2`) so it is never focus-invisible.

`src/lib/seamless.tsx` is the single source of truth for the recipe (`addonSlotClasses`,
`SEAMLESS_CONTROL`, `SEAMLESS_BOX`, `seamlessDivider`, `seamlessBleed`); it lives in `src/lib/` (not
`src/components/`) so foundation components import it with **zero graph edges** (like `cn`). `InputAddon`
(static text/unit segments) is a plain child of the same host span, so `<InputAddon>USD</InputAddon>`
inherits the divider + bleed + tone with no `side`/`size` prop.

## Focus (structural, not an override)

Seamless mode **never emits the outset outline** (`focus-visible:outline-offset-2`). This is the
structural fix for the lingering-outline bug — you cannot reliably cancel a focus/state ring with a
resting override, so it is simply not composed in the first place. In-slot → host owns the ring;
standalone → inset ring.

## Field chrome

For field-wrapped controls (`Select`, `NativeSelect`) `seamless` **bypasses `FieldFrame`** so the bare
control is the direct flex child of the Input wrapper — there is no `label` / `hint` / `error` in
seamless mode (an add-on picker has no field chrome of its own; a dev warning fires if `label` is set).
Name it with `aria-label`. `Button` is already a leaf, so it needs no bypass.

## Size — the add-on tracks the FIELD, not its own `size` prop

When you change `<Input size>` the add-on must follow it exactly, or the segment reads as a
mismatched paste-in. So an in-slot `seamless` control **adopts the host's size from context** and
ignores its own `size` prop:

- **Host-owned, automatic for any add-on** (static `InputAddon` or `seamless` control): the
  **height** (child `self-stretch` fills the field's `h-9`/`h-10`/`h-11`), the **divider**
  (`items-stretch`, full field height), the **size-matched bleed** (`-m*-3` at sm/md, `-m*-3.5` at
  lg — so the corner stays flush), and the **muted tone + font-size** (the wrapper sets
  `CONTROL_TEXT[size]`; children inherit via `text-inherit`).
- **Control-intrinsic size** (`NativeSelect` padding/chevron, `Button` width/text/padding): the
  control resolves `effSize = slot?.size ?? size` and keys its own size map off `effSize`. So
  `<NativeSelect seamless>` → `NATIVE_SIZE[effSize]` and `<Button seamless>` → `ICON_ONLY_SIZE[effSize]`
  track the field: sm→`w-9`, md→`w-10`, lg→`w-11`. **No `size` prop on the add-on** — the emitted
  code carries none, and it still matches the preview 1:1.

The one thing that does NOT scale is a bare icon glyph: our icons are a fixed `size-5` (20px) from
sm→xl by design (matching Untitled UI's non-scaling system icons), so only the padding/box around it
grows. That is intentional, not a gap.

## Not seamless

An **inline** icon button that lives _inside_ the field padding (a search-clear ✕, the password reveal
eye) is deliberately **not** seamless: it has no divider and no bleed, it just sits in the trailing gap.
Seamless is only for bordered, full-height **segments** flush to the edge.

## When adding a new seamless-capable component

1. Confirm it passes all three [decision-rule](#the-decision-rule--every-new-component-must-answer-seamless-or-not)
   criteria (interactive · has its own box · embeds flush in an Input add-on). If not, STOP — no prop; note the
   one-line _why_ in the spec's "Fixed by design".
2. Add a boolean `seamless?: boolean` prop (never `borderless`/`bare`/`flush`/`unstyled`/`naked`).
3. Read `useSeamlessSlot()`; compose **`SEAMLESS_CONTROL`** in-slot / `SEAMLESS_BOX` standalone; resolve
   `effSize = slot?.size ?? size` for your size map; use the structural focus rule above. Do **not** draw the
   divider/bleed yourself (the host span owns them). Bypass any field chrome (`FieldFrame`).
4. Add its dir/file to `SEAMLESS_CAPABLE` in `scripts/check-seamless.mjs`.
5. Document the prop in its `docs/components/<name>.md` table and regenerate `api-snapshot.md`.
