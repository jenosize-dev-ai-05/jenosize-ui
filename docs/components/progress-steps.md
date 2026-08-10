# ProgressSteps

> Guides a user through an ordered, gated sequence of steps and shows how far along they are.

- **Status:** stable
- **Primitive:** **none** — a hand-rolled `<ol>`. Base UI ships no ordered-gated-sequence primitive,
  and `tabs` is the wrong ARIA contract (see § Accessibility).
- **Import:** `import { ProgressSteps, StepPanel, useSteps } from "jenosize-ui"`
- **Peer deps:** none extra

## Anatomy

Three exports, because the engine is the state owner and the two views are siblings:

```
useSteps({ items })        the engine — current · completed · errors · validation
 ├─ <ProgressSteps steps>  the RAIL  — <ol> → <li> → <span>  (read-only)
 └─ <StepPanel steps>      the BODY  — one role="region" per step
```

`<StepPanel>` is a **top-level export**, never `ProgressSteps.Panel`. `role="tablist"`/`tabpanel` are
welded by ARIA — one component must own both `aria-controls` and `aria-labelledby`, and focus moves
from the strip _into_ the panel. A stepper is an `<ol>` with `aria-current="step"` plus an ordinary
region, so there is no weld forcing them together. The rail works perfectly well on its own.

## Usage

```tsx
import { Button, ProgressSteps, StepPanel, useSteps, type StepItem } from "jenosize-ui";

const STEPS = [
  { value: "cart", label: "Cart", description: "2 items", content: <Basket /> },
  { value: "address", label: "Address", description: "Where to ship", content: <AddressForm /> },
  {
    value: "payment",
    label: "Payment",
    description: "Card or transfer",
    content: <PaymentForm />,
    // Return the MESSAGE, or null when it passes — the same contract a Field's `error` has.
    validate: async () => ((await chargeIsValid()) ? null : "Card was declined"),
  },
] as const satisfies readonly StepItem[];

function Checkout() {
  const steps = useSteps({ items: STEPS });

  return (
    <>
      <ProgressSteps steps={steps} />
      <StepPanel steps={steps} />

      <div className="flex justify-between">
        <Button variant="secondary" onClick={() => steps.back()} disabled={steps.isFirst}>
          Back
        </Button>
        <Button onClick={() => void steps.next()} loading={steps.validating}>
          {steps.isLast ? "Place order" : "Continue"}
        </Button>
      </div>
    </>
  );
}
```

**One state owner.** `<ProgressSteps>` and `<StepPanel>` take the hook instance and **nothing else**
about the data — no `items` and no `value` of their own. A second channel means props
that are silently dead and duplicates that can disagree (`docs/api-policy.md` § one state owner,
enforced by `pnpm state:check`).

## Props

`ProgressSteps` — the rail.

| Prop          | Type                                                 | Default        | Description                                                                                                                                                                                                                                                                                                                                                   |
| ------------- | ---------------------------------------------------- | -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `steps`       | `UseStepsResult<V>`                                  | —              | **Required.** The `useSteps()` instance. The only data channel.                                                                                                                                                                                                                                                                                               |
| `marker`      | `"dot" \| "number" \| "icon" \| "featured" \| "bar"` | `"number"`     | What sits in each marker. `icon`/`featured` render `StepItem.icon` and fall back to the step NUMBER when absent. A **complete** step always shows a check instead. **`bar` draws no marker at all** — a 4px rule across the top of the cell (down its left, vertically) with the label beneath it, left-aligned; being its own track, it ignores `connector`. |
| `labels`      | `boolean`                                            | `true`         | Show each step's label and description. `false` is the compact rail — markers only, hugging and centred. The text leaves the LAYOUT, never the accessible name.                                                                                                                                                                                               |
| `connector`   | `"line" \| "dot" \| "dashed" \| "none"`              | `"line"`       | How the run between two steps is drawn — the library-wide texture vocabulary ([rule-policy](../rule-policy.md)), plus the named off state.                                                                                                                                                                                                                    |
| `orientation` | `"horizontal" \| "vertical"`                         | `"horizontal"` | Row or column. Lands as `data-orientation` on the `<ol>`.                                                                                                                                                                                                                                                                                                     |
| `size`        | `"sm" \| "md" \| "lg"`                               | `"md"`         | Marker, glyph, text and gap scale. `md` is the measured reference size.                                                                                                                                                                                                                                                                                       |
| `aria-label`  | `string`                                             | `"Progress"`   | Accessible name for the list.                                                                                                                                                                                                                                                                                                                                 |
| `className`   | `string`                                             | —              | Layout/spacing only, merged via `cn()`. The ONE class hook — there is no `markerClassName`/`labelClassName`/`connectorClassName`.                                                                                                                                                                                                                             |

`StepPanel` — the body.

| Prop        | Type                              | Default     | Description                                                             |
| ----------- | --------------------------------- | ----------- | ----------------------------------------------------------------------- |
| `steps`     | `UseStepsResult<V>`               | —           | **Required.** The same instance the rail reads.                         |
| `mount`     | `"visited" \| "all" \| "current"` | `"visited"` | When a step's panel exists in the DOM — see the table under § Variants. |
| `className` | `string`                          | —           | Layout/spacing only, merged via `cn()`.                                 |

`StepItem` — one step.

| Prop          | Type                                              | Default | Description                                                                                                                                                                 |
| ------------- | ------------------------------------------------- | ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `value`       | `V extends string`                                | —       | **Required.** Stable identity; everything is keyed by it, and it is what makes the generic bite.                                                                            |
| `label`       | `string`                                          | —       | **Required.** The visible name. Free text.                                                                                                                                  |
| `description` | `string`                                          | —       | The muted second line. Dialog's word for a paragraph under a title.                                                                                                         |
| `icon`        | `React.ReactNode`                                 | —       | The glyph under `marker="icon"`/`"featured"`. **Not a slot** — a single-icon control's `icon` is exempt from the `leading`/`trailing` rule (the `ButtonUtility` precedent). |
| `disabled`    | `boolean`                                         | `false` | Inert: never a valid `goTo` target, and `next()`/`back()` skip over it. Fades its glyph and label.                                                                          |
| `status`      | `"error" \| "skipped"`                            | —       | Overrides the derived status. Only for what POSITION cannot know — a step the server rejected, or one the flow legitimately jumped. Sticky; only you can clear it.          |
| `validate`    | `() => string \| null \| Promise<string \| null>` | —       | Gates LEAVING this step. Return the message, or `null` when it passes. Never called on entry or on render.                                                                  |
| `content`     | `React.ReactNode \| (() => React.ReactNode)`      | —       | The panel body. A function is evaluated **lazily**, once on first mount, and cached for that panel's lifetime.                                                              |
| `className`   | `string`                                          | —       | Layout/spacing for this step's `<li>` only.                                                                                                                                 |

`UseStepsOptions` — the engine's input.

| Prop                | Type                                               | Default                 | Description                                                              |
| ------------------- | -------------------------------------------------- | ----------------------- | ------------------------------------------------------------------------ |
| `items`             | `readonly StepItem<V>[]`                           | —                       | **Required.** The steps, in order. The ONE data channel.                 |
| `value`             | `NoInfer<V>`                                       | —                       | Controlled current step, checked against `items`.                        |
| `defaultValue`      | `NoInfer<V>`                                       | first non-disabled item | Uncontrolled seed, read once.                                            |
| `onValueChange`     | `(value: V) => void`                               | —                       | Fires when the current step changes.                                     |
| `completed`         | `ReadonlySet<NoInfer<V>> \| readonly NoInfer<V>[]` | —                       | Controlled completed set. A `Set` or an array — both accepted.           |
| `defaultCompleted`  | `readonly NoInfer<V>[]`                            | `[]`                    | Uncontrolled seed — how a half-finished wizard is RESTORED from storage. |
| `onCompletedChange` | `(completed: ReadonlySet<V>) => void`              | —                       | Fires with the whole new set — how one is PERSISTED.                     |

`UseStepsResult` — the engine's output.

| Prop           | Type                             | Default | Description                                                                                                     |
| -------------- | -------------------------------- | ------- | --------------------------------------------------------------------------------------------------------------- |
| `items`        | `readonly StepItem<V>[]`         | —       | Echoed back, so the views never need a second data channel.                                                     |
| `id`           | `string`                         | —       | The id prefix both views derive element ids from. Lives here because the instance is the only thing they share. |
| `current`      | `V`                              | —       | The current step's value.                                                                                       |
| `currentIndex` | `number`                         | —       | Its position in `items`. `-1` only for an empty `items`.                                                        |
| `currentItem`  | `StepItem<V> \| undefined`       | —       | The current item. `undefined` only for an empty `items`.                                                        |
| `completed`    | `ReadonlySet<V>`                 | —       | Steps whose work is done. A FACT, not a position — going Back does not shrink it.                               |
| `errors`       | `ReadonlyMap<V, string>`         | —       | Live `validate` failures, value → message. Distinct from a sticky `status: "error"`.                            |
| `isFirst`      | `boolean`                        | —       | No enabled step BEFORE `current` — `back()` would do nothing.                                                   |
| `isLast`       | `boolean`                        | —       | No enabled step AFTER `current` — `next()` cannot advance. Label your button from this.                         |
| `validating`   | `boolean`                        | —       | True while a `validate()` is in flight. Drives `<Button loading>`.                                              |
| `visited`      | `ReadonlySet<V>`                 | —       | Every panel value mounted at least once. Owned here so `mount="visited"` is a pure read.                        |
| `statusOf`     | `(value: V) => StepStatus`       | —       | THE status table (see § States).                                                                                |
| `next`         | `() => Promise<boolean>`         | —       | Validates the current step, then advances. Resolves `false` if blocked or already last.                         |
| `back`         | `() => void`                     | —       | Never validates. No-op at the first step.                                                                       |
| `goTo`         | `(value: V) => Promise<boolean>` | —       | Jump to any step. FORWARD validates everything it passes; backward never does. See § Variants.                  |
| `reset`        | `() => void`                     | —       | Back to the initial step; empties `completed` and `errors`. **Keeps `visited`.**                                |

## Variants

Four unions and one boolean, zero boolean pairs. The reference's named variants are a
**cross-product**, not one row each — `marker × labels × connector × orientation` reaches every one
of them, and the combinations it cannot express are the ones that were never legal.

- **`marker`** — **`number`** · `dot` · `icon` · `featured` · `bar`. `featured` is the bigger
  rounded-square box (40px at `md` against the round marker's 24px) and it wears the house **button**
  box, with each status mapped onto the Button variant that status corresponds to:

  | status       | Button variant        | box                                                                           |
  | ------------ | --------------------- | ----------------------------------------------------------------------------- |
  | `incomplete` | `secondary` / neutral | `BOXED_BOX` ＋ `BOX_RING.neutral` — white, skeuomorphic, neutral rim          |
  | `current`    | `primary` / brand     | `SOLID.brand` ＋ `SOLID_BOX` ＋ `SOLID_GLOSS` ＋ the composed halo            |
  | `complete`   | `primary` / brand     | the same, without the halo                                                    |
  | `error`      | `primary` / error     | `SOLID.error` ＋ the same box                                                 |
  | `skipped`    | —                     | boxed but with **no shadow**: an inert step must not read as a control at all |

  Every layer comes from `src/lib/color.ts` — the same tables `Button` composes, extracted there
  precisely because a second consumer arrived. The **glyph tint is not per-shape**: it stays
  `MARKER_STATUS`'s, so there is one glyph table for every marker.

  _It used to own a second STATE grammar_ — one fixed white surface with the RING carrying status and no
  halo — and the failure was observable, not a matter of taste: **`complete` rendered identically to
  `incomplete`** apart from a glyph tint, so a finished step read as unfinished, and **`current` got a
  1px rim** where every other marker gets a 4px halo. It also owned a _copy_ of Button's secondary
  string, which is what let it drift there in the first place. Reading Button's own tables is what makes
  the button shape and the shared status vocabulary compatible; they were never actually in tension.

  **The halo arrives COMPOSED into one `box-shadow` value here** (`FEATURED_HALO`), and it has to be:
  `src/lib/cn.ts` registers `skeuomorphic` in the box-shadow merge group, so two `shadow-*` classes can
  never both survive `cn()`, and `--shadow-skeuomorphic` is an `@theme` shadow that Tailwind v4 inlines
  into the utility rather than publishing as a custom property — measured,
  `shadow-[var(--shadow-skeuomorphic),…]` composes to `none`. So the three skeuomorphic layers are
  spelled literally alongside the two halo layers, and `src/lib/color.test.ts` pins them against
  `theme.css` so the duplication cannot drift. It must also be a **complete literal**: built as an
  interpolated template it compiled to no CSS at all — the class name in the DOM, one layer painted,
  and nothing failing.

  **`bar` is the odd member and owns its whole layout:** no
  marker at all, a 4px square-ended rule across the top of the cell (down its left, vertically), the
  label beneath it and LEFT-aligned, cells separated by a real 16px gap because the bars themselves
  tile the rail — and `connector` ignored, there being nothing between two adjacent bars to draw.
  Tokens: `bg-brand-solid` once the step is current or complete, `bg-quaternary` for the track ahead.

- **`labels`** — **`true`** · `false`. `false` is the compact rail: the text column leaves the
  layout, the cells stop claiming equal columns and hug their markers, and the run centres itself.
  The connector follows it — horizontally it stops being an offset from a column's midpoint (a
  hugging cell has none to offer) and becomes a fixed 80px in-flow segment; a vertical line, which
  was never measured from the cell's width, does not move. **The text leaves the LAYOUT, never the
  accessible name** — a screen reader still hears "<label>, step N of M", which is the whole reason a
  marker-only rail is readable at all. If the count should be VISIBLE, write it at the call site:
  `useSteps()` returns `currentIndex` and `items`.

**There is no `align` prop.** Where the label sits is derived — centred under the marker when
horizontal, beside it when vertical, left under the rule when `marker="bar"` — because the one thing
an `align` union added was a horizontal layout with the label beside the marker, which no reference
ships and which left no band at marker height for the connector to cross, so the line ran straight
through its own label and read as a strikethrough.

- **`connector`** — **`line`** · `dot` · `dashed` · `none`, the [library-wide texture
  vocabulary](../rule-policy.md) that `<Separator>` and a panel's `dividers` also take. The connector
  is the one host where all three read at full strength: it is a **2px bar, not a hairline**, so a
  true 3-on/3-off dash and a full-height 2px dot both render crisply. The texture changes the ink,
  never the colour — the connector's colour follows the step it leads **away from**
  (`--color-fg-brand-secondary` once that step is complete, `--color-border-secondary` otherwise),
  published as `--rule`. That is a **status, not a `RuleTone`**: a tone is structural, and a table of
  two neutral weights is the wrong place for a brand colour. Its geometry is **centre-to-centre with
  NO end gap**, in both orientations: the marker is opaque in every status and the step body sits at
  `z-1` over the line's `z-0`, so both ends — and the current step's halo, an OUTER shadow painting
  in the body's stacking level — cover it. (It shipped with a symmetric 4px gap plus a second table
  to clear that halo; what the gap bought was two ragged joints per current step.) The texture is read off the
  axis the rule **separates** (`y` horizontal, `x` vertical), which is what makes a vertical dotted
  connector dot _down_ its length rather than across its own 2px width.
- **`orientation`** — **`horizontal`** · `vertical`. Switched by a data attribute on the root, never
  by JS branching.
- **`size`** — `sm` · **`md`** · `lg`. `md` is the reference's only size, measured; the other two are
  derived from it.
  There is no `navigation` union, because **the rail is read-only** — no step is clickable, focusable
  or a tab stop, and the cursor moves only from code. That leaves ONE table, on the three movers:

| Move            | Validates?                                                                | Resolves `false` when                                            |
| --------------- | ------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| `back()`        | never — it is the escape hatch from a slow validate                       | (returns `void`; no-op at the first step)                        |
| `next()`        | `current`, before it advances                                             | that validate failed, or there is no enabled step after          |
| `goTo(later)`   | **every step it passes**, stopping at the first failure and landing there | a validate failed, the target is `disabled`, or one is in flight |
| `goTo(earlier)` | never                                                                     | the target is `disabled`, or a validate is in flight             |

A forward `goTo` is therefore safe to expose as the only way to skip ahead: "finished 1-2-3, went
back to 1, now jump to 3" re-validates 1 and 2 on the way, and a jump into work that was never done
puts the user on the step that needs them rather than on the one they asked for.

- **`mount`** (on `StepPanel`) — **`visited`** · `all` · `current`:

  |           | leaving a step                                                                                                             | a never-visited step                                                                              |
  | --------- | -------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
  | `visited` | stays in the DOM, hidden — an uncontrolled `<input defaultValue>` still holds what was typed, so Back restores it for free | not in the DOM                                                                                    |
  | `all`     | stays                                                                                                                      | mounted upfront (deep link, print, a form that must register every field before its first submit) |
  | `current` | **unmounted and destroyed** — state must live in your form or store, or it is gone                                         | not in the DOM                                                                                    |

## States

**Status resolves in ONE table**, highest precedence first — and rung 3 outranking rung 4 is the
subtle one: the current step may ALSO be complete (you finished it, then came Back), and `complete`
is the honest answer because it is a fact about the work while `current` is a fact about the cursor.
The rail therefore asks the two questions separately and draws both.

1. a live `validate` failure → **`error`**
2. `item.status` override → **`error`** | **`skipped`**
3. `completed.has(value)` → **`complete`**
4. `value === current` → **`current`**
5. otherwise → **`incomplete`**

| State        | Visual                                                                                                                                                             | Tokens                                                                                                                                 |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------- |
| `incomplete` | white marker, 1.5px hairline, muted inner dot/number                                                                                                               | `bg-primary` · `ring-primary` · `text-fg-quaternary`                                                                                   |
| `current`    | brand-filled marker + a two-ring halo (a surface-coloured gap ring, then brand); under `marker="featured"` the box does not change and the glyph goes dark instead | `bg-brand-solid` · a two-layer outer `shadow` from `--color-bg-primary` ＋ `--color-fg-brand-secondary` · label `text-brand-secondary` |
| `complete`   | brand-filled marker + a white check                                                                                                                                | `bg-brand-solid` · `text-fg-white`                                                                                                     |
| `error`      | error-filled marker + a white ✕, error label                                                                                                                       | `bg-error-solid` · `text-error-primary`                                                                                                |
| `skipped`    | muted marker + a dash, quaternary label                                                                                                                            | `bg-secondary` · `text-fg-disabled` · `text-quaternary`                                                                                |
| disabled     | the glyph and label fade; the marker's ring does **not**                                                                                                           | `opacity-50` on the glyph/text only                                                                                                    |

There is no hover or focus row: **no step is interactive**, so a step draws no wash, no cursor and
no outline. A disabled step gets no `cursor-not-allowed` either — that would imply the others could
be clicked.

A disabled step fades its glyph and label but never the marker box, because a child's `opacity`
eats an inset outline and would erase the hairline the box draws.

## Tokens used

- Surfaces: `--color-bg-primary`, `--color-bg-secondary`, `--color-bg-brand-solid`,
  `--color-bg-error-solid`
- Foreground (non-text): `--color-fg-white`, `--color-fg-quaternary`, `--color-fg-disabled`,
  `--color-fg-brand-secondary`, `--color-fg-error-secondary`
- Type: `--color-text-secondary`, `--color-text-tertiary`, `--color-text-quaternary`,
  `--color-text-brand-secondary`, `--color-text-brand-tertiary`, `--color-text-error-primary`
- Borders / rings: `--color-border-primary` (the strong edge, on the marker hairline),
  `--color-border-secondary` (the incomplete connector), `--color-border-brand`,
  `--color-border-error_subtle`

The inner dot and the marker glyph are **non-text foreground** (`fg-*`), while the label and
description are **type** (`text-*`). The two families carry the same value at the same rank in light
and diverge in dark, so a mis-filed one is invisible in the light baseline.

## Accessibility

A stepper is **an ordered, read-only list of section states** — not a tablist, not a navigation
landmark, and not a set of controls:

| Considered                        | Rejected because                                                                                                                                                                    |
| --------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `role="tablist"`/`tab`/`tabpanel` | tabs are peers in any order and every tab is always activatable. Steps are ordered and gated, and `aria-selected` cannot say "complete".                                            |
| `<nav>` landmark                  | `Breadcrumb` is the library's first `<nav>`, and a step indicator describes progress, not hierarchy. A second `<nav>` on a checkout page dilutes the landmark.                      |
| `role="progressbar"`              | one value on a continuum; it cannot name five discrete states. That is `Progress`.                                                                                                  |
| clickable steps                   | a rail that navigates has to answer "which ones, and does a jump validate?" in the type. The cursor moves from code instead, so the question never arises and the rail stays inert. |

**Structure.** `<ol>` → `<li>` → a plain `<span>` with **no role**, for every step regardless of
status. There is no `<button>`, no `<a>`, no `tabindex` and no `aria-disabled` anywhere in the rail:
each of those promises an interaction this component does not offer, and a disabled control in
particular is announced as broken rather than as pending.

**Each step announces** its label, then a visually-hidden `step N of M`, then its status word, then
the error message when one exists — e.g. _"Company details, step 2 of 3, current step"_. The name is
spelled as visually-hidden text rather than `aria-label`, which is prohibited on `role=generic` — the
trap `Breadcrumb`'s current crumb hit. The description follows it as ordinary content.

- `aria-current="step"` on the current step and nothing else — including when that step is also
  complete.
- The marker glyph, the inner dot and the connector are `aria-hidden`; they are the component's own
  decoration, and the status is already in the name.
- **One** `role="status" aria-live="polite"` region per rail carries the current step's validation
  error. One region, not one per step — N regions means N announcements when the set changes.
- **Keyboard:** the rail takes **zero tab stops** and binds no keys. `Tab` moves straight past it to
  whatever Back / Continue buttons the page provides, which are the real controls.
- `<StepPanel>` renders `role="region"` named from the rail's label element, and uses the HTML
  `hidden` attribute so an inactive panel leaves both the a11y tree and the tab order.

**Not verified:** no screen reader was available in this environment. The surface a reader consumes
was verified (roles, `aria-current`, composed names, the live region), but a
VoiceOver walkthrough is still owed.

## Fixed by design (what we deliberately do NOT expose)

- **Seamless: no** — a step rail has no box of its own to strip and is never placed inside another
  control's slot.
- **No `canGoNext`/`canAdvance` on the result.** No boolean may be misread as "validation would
  pass", which is only knowable asynchronously. Drive your Continue button's `disabled` from your own
  form state and its `loading` from `steps.validating`.
- **No built-in `jenosize-ui/form` integration.** One `validate` predicate covers every validation
  library, and a built-in would put a `form` edge in the dependency graph and inherit RHF's version.
- **No automatic overflow scroll or collapse.** Horizontal steps shrink — labels truncate and
  descriptions hide below `md` — but the rail never scrolls. A stepper you must scroll hides how far
  you have left to go, which is the component's entire job. A responsive wizard renders two rails
  behind `md:hidden` / `hidden md:flex`; it is changing its whole layout at that breakpoint anyway.
- **No panel transition animation.** A cross-fade needs two panels visible at once, which breaks the
  "one current region" story for a screen reader.
- **No `role="tablist"`.** We do not claim a role we do not implement.
- **No clickable steps, and so no `navigation` mode.** A rail that navigates owes an answer, in the
  type, to "which steps may a click target, and does a jump validate?" — the `"linear" | "free" |
"none"` union this component used to carry. Moving the cursor from code instead
  (`next` / `back` / `goTo`) deletes the question rather than answering it, and takes the rail's tab
  stops, hover wash and focus outline with it. Nothing else in the engine changed: `goTo` is still
  the gated jump, it is just called by the app rather than by a step.
- **No compound parts.** `ProgressSteps` is Tier A, flat-only — there is no `ProgressSteps.Step`, and
  `StepPanel` is a sibling export rather than a property.
- **No `as` prop.** Polymorphism is Base UI `useRender` + `mergeProps`, and this component needs none.
- **`status` cannot be set to `complete`/`current`/`incomplete`.** Position derives those three;
  letting a caller write them would invent a second owner for the one thing `useSteps` exists to hold.
- **`next()` at the last step does nothing** and resolves `false` — it does not validate and does not
  mark the final step complete. Finishing is your `onSubmit`, not a navigation move.

## Do / Don't

- ✅ Keep `mount="visited"` (the default) so Back restores what the user typed.
- ✅ Drive Continue's `disabled` from your own form state and its `loading` from `steps.validating`.
- ✅ Declare `items` `as const satisfies readonly StepItem[]` — that is what narrows `V`, so
  `defaultValue="typo"` becomes a compile error instead of a rail with nothing current.
- ✅ Persist `completed` via `onCompletedChange` and restore it with `defaultCompleted` to resume a
  half-finished wizard.
- ❌ Don't use `<Breadcrumb>` as a step indicator — it describes hierarchy, not progress.
- ❌ Don't reach for `<Tabs>` for a gated flow — tabs are peers in any order.
- ❌ Don't derive "completed" from the current index. Going back does not un-complete work, which is
  exactly why `completed` is a real `Set`.
- ❌ Don't reach for an `align` prop — there is none. Where the label sits is DERIVED: centred under
  the marker when horizontal, beside it when vertical, and left under the rule when `marker="bar"`.
