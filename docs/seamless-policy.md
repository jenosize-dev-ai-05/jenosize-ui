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

> A component gets a boolean **`seamless`** prop **iff BOTH hold**: it is (1) **realistically placed
> inside another control's slot** (an `<Input>` add-on, a tab's `trailing`, a tag's `trailing`), and
> (2) **standing alone there would clash** — some styling of its own competes with the host's. If
> either fails, it does **not** get `seamless`.

**`seamless` does not mean one fixed recipe.** It means _"adapt to the host instead of standing
alone"_, and **what** a control gives up is that control's own business:

| Component                          | What its `seamless` drops                                                                                                                                                      |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Button / Select / NativeSelect** | its **box** — radius, shadow, ring/border, bg + the offset focus outline; fills the host height (`self-stretch`)                                                               |
| **Badge**                          | its **color** (`color`/`variant` ignored; fill + hairline derive from the inherited text color) ＋ its **vertical box** (no `py-*`; floors to a square at the host's line box) |

A tag chip stays a chip and a tab chip stays a chip — they keep a box of their own (they are small by
nature and that box IS the chip); what clashes is the **color** and the **height**, so those are what they
inherit, plus a step tighter side padding on the squarish shape. Do not read the Button recipe as the
definition of the word.

This is a **required consideration when authoring any component** — the answer (yes → step below; no →
one line of _why_ in the spec's "Fixed by design") is part of the Definition of Done, so the convention
never silently skips a control that needed it. Most components answer **no**, and that is correct.

**Seamless-capable today** — **`Button`, `Select`, `NativeSelect`** (box-strip) ＋ **`Badge`** and **`Indicator`** (color-inherit)
(the `SEAMLESS_CAPABLE` allowlist in `scripts/check-seamless.mjs`; each must declare `seamless?:`, enforced by
`pnpm seamless:check`).

**Not seamless — and the reason it fails a criterion** (record the matching reason if asked):

| Component kind               | Example                              | Fails criterion                                                                                                                                                                                                                                                                                                                                                                                                |
| ---------------------------- | ------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Display-only / decorative    | Tag, Avatar                          | **(2)** — nothing of theirs clashes with a host: an avatar carries no color or box the host would want to override. (**Badge and Indicator are the exceptions** — both are display-only, but each has a `color` that DOES clash inside a host slot: a chip's fill inside a tab/tag, and a dot's fill inside a `<Badge>` whose own `color` already says the tone. Both are seamless-capable via color-inherit.) |
| Inline-in-padding control    | search-clear ✕, password-reveal eye  | **(2)** — nothing of its own clashes: it is authored boxless for that spot and lives _inside_ the field padding with no divider/bleed (a `trailing` node, not a bordered add-on segment). See [Not seamless](#not-seamless).                                                                                                                                                                                   |
| Field host (it IS the field) | Input, Textarea, DateInput, Combobox | **(1)** — it is the shell others embed into, not a control embedded in one. Combobox is **deferred** for the rare nested case; its internal trigger/clear are already boxless.                                                                                                                                                                                                                                 |

The takeaway for a new component: ask _"is it ever placed in another control's slot, and would anything of
its own fight the host there?"_ If nothing fights, the honest answer is **no** — do not add `seamless`, and
note the one-line reason.

## What `seamless` means

`seamless` means **"take this from the host, not from me"** — the control drops whatever styling of its
own would fight the slot it sits in, and keeps everything else (every interaction affordance: hover,
active, disabled, the value/label; and, for a chip, its horizontal geometry). It is a **boolean**, not a `variant`
value: what it drops is orthogonal to color/variant unions (a seamless Copy button is still
`secondary`; Select / NativeSelect have no variant union to extend at all).

**"Orthogonal" is a claim the recipe has to earn.** Dropping the box is a `cn()` conflict —
`bg-transparent` beats `bg-brand-solid`, `rounded-none` beats `rounded-lg` — and a variant's
FOREGROUND conflicts with none of it. `Button`'s `primary` therefore kept `text-fg-white`
after the fill it depends on was gone: a near-white label on the field's white background, and on
the DEFAULT variant, so `<Button seamless>` written with no `variant` at all was the broken
spelling. Its `before:` gloss and its `data-[loading]:bg-*` fill survived the same way — a
different modifier is not a conflict.

So the box-strip recipe also neutralises what the box's REMOVAL invalidates
(`before:hidden`, `data-[loading]:bg-transparent`), and a variant whose foreground only reads on
its own fill is listed in **`SEAMLESS_FILL_COUPLED_FG`**, which swaps it for
`SEAMLESS_INHERIT_FG` — the host's colour, by inheritance, the same mechanism `<Badge seamless>`
uses. A set, not a `variant === "primary"` test: "my text is on my fill" is a property of the
variant, and the next solid one must be added there rather than discovered by screenshotting an
invisible button.

Two mechanisms exist today, one per kind of clash — **both recipes live in the same module**
(`src/lib/seamless.tsx`), so the whole affordance is readable in one file and a component can't
quietly fork a third variant (`pnpm seamless:check` requires every capable component to import
from there):

- **color-inherit** (`Badge`, `Indicator`) — the host tints its slot and owns the line, the chip/dot inherits both.
  A **chip** takes the color as a translucent wash (`bg-current/10` + a `/20` hairline) because it carries text that
  must stay legible on it; a **dot** takes it at full strength (`bg-current`, no ring) because it carries nothing.
  That is why `SEAMLESS_COLOR` and `SEAMLESS_DOT` are two recipes rather than one reused string. Needs
  **nothing** from the host but a text color and a line box. See [Mechanism A](#mechanism-a--color-inherit-no-context-at-all).
- **box-strip** (`Button`, `Select`, `NativeSelect`) — the control drops radius/shadow/ring/bg + the
  offset focus outline and fills the host height; the host owns the divider + bleed and passes
  `{ side, size }` by context. See [Mechanism B](#mechanism-b--host-owned-chrome--child-box-strip-srclibseamlesstsx).

## Mechanism A — color-inherit (no context at all)

A `seamless` **`Badge`** stops emitting a color pair of its own — and stops emitting a vertical box:

```
// src/lib/seamless.tsx — Mechanism A, next to the box-strip recipe
export const SEAMLESS_COLOR = "bg-current/10 text-inherit ring-1 ring-inset ring-current/20";
export const SEAMLESS_CHIP: Record<SeamlessSize, string> = {
  sm: "min-h-4.5 min-w-4.5", // 18px — the text-xs line box
  md: "min-h-5 min-w-5",     // 20px — the text-sm line box
  lg: "min-h-5 min-w-5",     // 20px — text-sm too; only the horizontal pad steps at lg
};
export const SEAMLESS_CHIP_PX: Record<SeamlessSize, string> = {
  sm: "px-1", md: "px-1.25", lg: "px-1.5",   // UUI's tag-count span — `shape="badge"` only
};
export const SEAMLESS_CHIP_NUM = "tabular-nums";
```

For the color, that is the whole mechanism. The host already tints its slot — a tab strip carries
`text-tertiary` → `data-[active]:text-brand-secondary` (`underline`) / `data-[active]:text-primary` (`pill`), a tag
pill tints its content — so the chip tracks the host's **variant AND state** by plain CSS inheritance,
with **no provider, no context, and no per-host recipe**. This mirrors `NativeSelect seamless`'s
`text-inherit` ("the tone lives in ONE place — the host"). `color`/`variant` are ignored and log a dev
warning. Pass `shape`/`size` at the call site (`<Badge seamless shape="pill" size="sm">8</Badge>` is the
tab chip, `<Badge seamless size="sm">` the tag count chip).

**The chip sits in the host's LINE, so the height is the host's to give.** `seamless` therefore emits
**no `py-*`** and floors to a square at its own line box instead (`SEAMLESS_CHIP`), with `tabular-nums` so
a count that ticks over doesn't resize the box. The **corner is not** one of the things it takes from the
host: a seamless chip renders its `shape`'s own radius (`rounded-md` / `rounded-lg` at `lg` /
`rounded-full` on `pill`), exactly like a standalone badge — see the note below.
This is not a nicety — a chip that pads itself vertically becomes **taller than the line it sits in**, at
which point the CHIP, not the label, sets the host's height:

| host                      | plain | with a `py-*` chip |
| ------------------------- | ----- | ------------------ |
| `<Tag size="md">`         | 24px  | 26px               |
| `<Tag size="sm">`         | 24px  | 28px               |
| SidebarNavigation nav row | 36px  | 40px               |
| Breadcrumb crumb          | 20px  | 22px               |

Every one of those shipped for a while, because a chip in isolation looks fine — the defect only appears
next to a sibling that has no count. The floor is also a deliberate deviation: UUI floors nothing, so a
lone digit there is narrower than it is tall.

**The corner belongs to `shape`, not to `seamless`.** The chip used to override its radius to UUI's
tighter `rounded-[3px]` (from their `tags.tsx`) whenever `shape="badge"`. That made the SAME `shape` render
two different corners depending on where the badge sat, which is the drift a closed `shape` union exists to
prevent — and it was invisible at the call site, since nothing in `<Badge seamless>` says "3px". `seamless`
now takes only the color and the vertical box; `shape` (like `size`) stays the caller's, and both render
identically standalone or in a host slot. If a host ever genuinely needs a tighter corner, that is a new
`shape` member, not a hidden branch.

**Horizontal padding is a step tighter — and keyed on `shape`, because UUI ships TWO count elements.**
A **tag's** count is a bespoke span (`base/tags/tags.tsx`: `px-1` · `px-1.25` · `px-1.5`, no `py`), while a
**tab's** is a real `<Badge size="sm" type="pill-color">` at `px-2`. We clone both with one `seamless`
Badge by splitting on `shape`: `badge` takes `SEAMLESS_CHIP_PX`, `pill` keeps `GEO_BASE` (whose row already
matches UUI's badge exactly). Only the slot-less base row moves — a chip carrying a dot/icon keeps the
roomier slot geometry, and UUI's count span never has one. This is also what makes the floor bite: at the
standalone padding a single digit already measured 19.8 wide against an 18px line box, so `min-w` never
engaged; at UUI's values a one-digit count is a **true square** (18×18 at `sm`, 20×20 at `md`).

> **Why this is allowed where the 3px radius was not.** `shape` and `size` are closed unions that _name_
> what they set — a hidden radius made one `shape` value render two different corners, and the call site
> said nothing about it. Padding is not named by any prop; it is derived from `size` × `shape` × slots ×
> `seamless`, and `seamless` is itself a prop the caller set to say "this one is in a host". A derived
> value may depend on it; a named one may not. If that ever stops feeling true, the fix is the same as
> for the radius — promote it to a union member, not a deeper branch.

**Color-inherit still carries no horizontal SCALE.** CSS inheritance cannot hand over a padding/text step,
so a `seamless` chip does **not** track its host's `size` — the caller steps it (a `lg` Tag wants
`size="md"`; tab chips stay `sm` at every tab size, matching UUI). This is the one thing Mechanism B does
better: an `<Input>` add-on passes `{ side, size }` by context, so `InputAddon` / `Button seamless` /
`NativeSelect seamless` DO track the field size (`effSize = slot?.size ?? size`). If a chip ever needs that,
it has to move to a context too — that is a deliberate trade, not an oversight. (The **vertical** axis needs
no context precisely because a line box is inherited for free.)

## Mechanism B — host-owned chrome + child box-strip (`src/lib/seamless.tsx`)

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

`src/lib/seamless.tsx` is the single source of truth for **both** mechanisms — `SEAMLESS_COLOR`
(Mechanism A) and `addonSlotClasses` / `SEAMLESS_CONTROL` / `SEAMLESS_BOX` / `seamlessDivider` /
`seamlessBleed` (Mechanism B); it lives in `src/lib/` (not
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

1. Confirm it passes **both** [decision-rule](#the-decision-rule--every-new-component-must-answer-seamless-or-not)
   criteria (realistically placed inside another control's slot · something of its own would clash there). If
   not, STOP — no prop; note the one-line _why_ in the spec's "Fixed by design".
2. Add a boolean `seamless?: boolean` prop (never `borderless`/`bare`/`flush`/`unstyled`/`naked`).
3. Name the clash, then take that mechanism's recipe from `src/lib/seamless.tsx` — never inline one
   (the gate requires the import):
   - **color clash** → compose **`SEAMLESS_COLOR`** instead of your color map; ignore `color`/`variant`
     (dev-warn) and keep your own geometry.
   - **box clash** → read `useSeamlessSlot()`; compose **`SEAMLESS_CONTROL`** in-slot / `SEAMLESS_BOX`
     standalone; resolve `effSize = slot?.size ?? size` for your size map; use the structural focus rule
     above. Do **not** draw the divider/bleed yourself (the host span owns them). Bypass any field chrome
     (`FieldFrame`).
4. Add its dir/file to `SEAMLESS_CAPABLE` in `scripts/check-seamless.mjs`.
5. Document the prop in its `docs/components/<name>.md` table and regenerate `api-snapshot.md`.
