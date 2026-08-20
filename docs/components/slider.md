# Slider

> A value on a track — a numeric scale with optional ticks and an editable readout, an UNEVEN numeric scale whose bands are equal on the track, or an ordinal one whose stops are a closed set.

- **Status:** ready
- **Primitive:** Base UI `Slider.Root` / `Control` / `Track` / `Indicator` / `Thumb` — gives the drag + keyboard model, `input[type=range]` form participation per thumb, range collision handling, SSR thumb positioning, and `SliderRootState extends FieldRootState` (so it is Field-aware natively); every class is ours.
- **Import:** `import { Slider } from "jenosize-ui"`
- **Peer deps:** `@base-ui/react`

## Anatomy

The consumer renders one `<Slider>`. The Base UI parts are internal and NOT re-exported (Tier-A, flat-only — `docs/api-policy.md`).

```
Slider                              FieldFrame — label (+ required *, tooltip) / hint / error
 └─ Slider.Root       (Base UI)     the value owner; role="group" only when it is a range
     ├─ Slider.Control (Base UI)    the 24px HIT BAND — pressing anywhere in it moves the nearest thumb
     │   ├─ Slider.Track  (Base UI) the rail
     │   │   └─ Slider.Indicator    the fill (one code path for single-thumb and range)
     │   ├─ Slider.Thumb  (Base UI) one per value; wraps a visually-hidden input[type=range]
     │   └─ <span>/<button>         the readout — a SIBLING of the thumb, never a child (see States)
     └─ <div>                       the mark band: numeric `marks`, the `anchors`, or the `stops`.
                                    One SLOT per position; `band` decides its occupants (label / tick / both)
```

## Usage

```tsx
import { Slider } from "jenosize-ui";
import { useState } from "react";

// A numeric scale, uncontrolled.
<Slider label="Opacity" defaultValue={60} valuePosition="top-floating" />;

// Controlled. `onValueChange` emits the shape it was given — a number here.
function Volume() {
  const [value, setValue] = useState(30);
  return <Slider label="Volume" value={value} onValueChange={setValue} valuePosition="bottom" />;
}

// A range: an array value renders one thumb per member, and the callback emits an array.
// `marks="ends"` prints the bounds through the same `format` function the readout uses.
<Slider
  label="Budget"
  min={0}
  max={10000}
  step={100}
  defaultValue={[1500, 6000]}
  format={(v) => new Intl.NumberFormat(undefined, { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(v)}
  valuePosition="top-floating"
  editable
  marks="ends"
/>;

// Ticks: a labelled pair at the ends and a bare notch in the middle.
<Slider label="Intensity" marks={[{ value: 0, label: "Off" }, { value: 50 }, { value: 100, label: "Max" }]} />;

// ANCHORED mode. An UNEVEN scale: six boundaries draw five bands of 20% each, so 0…150 and
// 300…400 occupy the same width while holding 150 and 100 values. The grid stays uniform in the
// caller's units; only the mapping to pixels is piecewise. A band's own step rides the anchor that
// OPENS it, and one as wide as its band leaves only the two boundaries — a cap, with no invented number.
<Slider
  label="Seats"
  step={1}
  anchors={[
    { value: 10, label: "10 Users" },
    { value: 150, label: "150 Users" },
    { value: 300, label: "300 Users" },
    { value: 400, label: "400 Users" },
    { value: 500, label: "500 Users", step: 500 },
    { value: 1000, label: "500+" },
  ]}
  defaultValue={186}
  valuePosition="top-floating"
/>;

// ORDINAL mode. The track becomes an index slider and the emitted value is the stop's own —
// which is how the last stop can be unbounded (`500+`), something a numeric `max` cannot say.
<Slider
  label="Team size"
  stops={[
    { value: 150, label: "150 Users" },
    { value: 300, label: "300 Users" },
    { value: 400, label: "400 Users" },
    { value: 500, label: "500 Users" },
    { value: "unlimited", label: "500+" },
  ]}
  defaultValue={300}
  valuePosition="top-floating"
/>;

// Vertical. Height comes from `className`; `fullWidth={false}` stops the column filling a flex row.
<Slider aria-label="Gain" orientation="vertical" defaultValue={40} className="h-64" fullWidth={false} />;

// Commit once on release rather than on every drag frame.
<Slider label="Quality" defaultValue={70} onValueCommitted={(value, { reason }) => save(value, reason)} />;
```

## Which mode

Three, and the type is a union with `never` on every dead prop, so no call can express two of them.

| The stops are…                                                   | Mode     | The channel | The value emitted                           |
| ---------------------------------------------------------------- | -------- | ----------- | ------------------------------------------- |
| evenly spaced numbers                                            | numeric  | `min`/`max` | any number on `step`                        |
| numbers at UNEVEN intervals you want EVENLY spaced on the track  | anchored | `anchors`   | any number on the grid of the band it is in |
| a closed set — possibly with an unbounded member (`"unlimited"`) | ordinal  | `stops`     | one member of that set                      |

The dividing line between the last two is the **value contract**, not the geometry. An anchored scale
emits arbitrary numbers and every anchor must BE a number, so it can never express `"unlimited"`; an
ordinal one emits a member of a closed union, checks `value` against the list, and can refuse a stop
with `disabled`. Anchored mode CAN reproduce ordinal's look — give every band a step as wide as
itself and the thumb rests only on the boundaries — but not its typing.

## Props

### `<Slider>` — shared (`SliderBaseProps`)

| Prop                    | Type                                   | Default        | Description                                                                                                                             |
| ----------------------- | -------------------------------------- | -------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `size`                  | `"sm" \| "md" \| "lg"`                 | `"md"`         | Rail thickness + thumb diameter. See Variants.                                                                                          |
| `orientation`           | `"horizontal" \| "vertical"`           | `"horizontal"` | Which way the track runs. A vertical slider takes its height from `className`.                                                          |
| `valuePosition`         | `"none" \| "bottom" \| "top-floating"` | `"none"`       | Where the value reads. `none` is a real member — a slider whose value is already stated beside it must not repeat it.                   |
| `band`                  | `"labels" \| "ticks" \| "both"`        | `"labels"`     | What the band under the track shows at each position. `both` draws a tick AND its label; `ticks` suppresses the labels. See _The band_. |
| `labels`                | `SliderLabels`                         | `undefined`    | Override this component's own copy (`minimum` / `maximum` / `editValue`). Merges under `<JenosizeUIProvider labels>`.                   |
| `name`                  | `string`                               | `undefined`    | Field name submitted with a form.                                                                                                       |
| `form`                  | `string`                               | `undefined`    | `id` of a `<form>` elsewhere in the document, for a slider rendered outside it.                                                         |
| `aria-label`            | `string`                               | `undefined`    | Accessible name for a slider with no visible `label`. Applied to the thumb (single-thumb only — see Accessibility).                     |
| `aria-labelledby`       | `string`                               | `undefined`    | Accessible name by reference.                                                                                                           |
| `label`                 | `ReactNode`                            | `undefined`    | Visible field label above the track.                                                                                                    |
| `tooltip`               | `string`                               | `undefined`    | Help-circle tooltip after the label (its title line).                                                                                   |
| `tooltipDescription`    | `string`                               | `undefined`    | Secondary line under `tooltip`.                                                                                                         |
| `hint`                  | `ReactNode`                            | `undefined`    | Helper text under the control; hidden while an error shows.                                                                             |
| `required`              | `boolean`                              | `false`        | Appends a `*` after the label.                                                                                                          |
| `hideRequiredIndicator` | `boolean`                              | `false`        | Keeps `required` semantics without the visible `*`.                                                                                     |
| `invalid`               | `boolean`                              | `false`        | Error styling + `aria-invalid`. A non-empty `error` implies it.                                                                         |
| `error`                 | `string`                               | `undefined`    | Error message under the control. Non-empty ⇒ `invalid`, and the `hint` hides.                                                           |
| `disabled`              | `boolean`                              | `false`        | Dims the control and blocks every interaction.                                                                                          |
| `fullWidth`             | `boolean`                              | `true`         | Whether the field column takes `w-full`. To BOUND a slider put a width in `className` (`w-64`), never a flat `min-w-*`.                 |
| `className`             | `string`                               | `undefined`    | **Layout/spacing only** (width, height, margin, grid placement), merged via `cn()`; never restyles internals.                           |

### `<Slider>` — numeric mode (`SliderNumericMode`, both `anchors` and `stops` absent)

| Prop                    | Type                                                                         | Default     | Description                                                                                                          |
| ----------------------- | ---------------------------------------------------------------------------- | ----------- | -------------------------------------------------------------------------------------------------------------------- |
| `value`                 | `number \| readonly number[]`                                                | `undefined` | Controlled value. An array renders one thumb per member.                                                             |
| `defaultValue`          | `number \| readonly number[]`                                                | `min`       | Uncontrolled initial value. An array renders a range.                                                                |
| `onValueChange`         | `(value: number \| readonly number[], details: SliderChangeDetails) => void` | `undefined` | Fires on every move. Emits the shape it was given.                                                                   |
| `onValueCommitted`      | `(value: number \| readonly number[], details: SliderCommitDetails) => void` | `undefined` | Fires ONCE when a move is released — not per drag frame.                                                             |
| `min`                   | `number`                                                                     | `0`         | Low end of the scale.                                                                                                |
| `max`                   | `number`                                                                     | `100`       | High end. `max <= min` dev-warns (the scale has no percentage).                                                      |
| `step`                  | `number`                                                                     | `1`         | Snap granularity, measured from `min`. Non-positive dev-warns; so does a grid finer than the track can address.      |
| `largeStep`             | `number`                                                                     | `10`        | Distance moved by PageUp/PageDown and Shift+Arrow.                                                                   |
| `minStepsBetweenValues` | `number`                                                                     | `0`         | How many steps a range's thumbs must keep between them.                                                              |
| `format`                | `(value: number) => string`                                                  | `undefined` | Value → readout text. Also feeds the `marks="ends"` labels and `aria-valuetext`. See States.                         |
| `marks`                 | `readonly SliderMark[] \| "ends"`                                            | `undefined` | Ticks under the track. `"ends"` expands to the `min`/`max` pair.                                                     |
| `editable`              | `boolean`                                                                    | `false`     | Makes the floating bubble a real input. Needs `valuePosition="top-floating"`, else it dev-warns and stays read-only. |

### `<Slider>` — anchored mode (`SliderAnchorsMode`, `anchors` present)

| Prop               | Type                                                                         | Default      | Description                                                                                                                                          |
| ------------------ | ---------------------------------------------------------------------------- | ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `anchors`          | `readonly [SliderAnchor, SliderAnchor, ...SliderAnchor[]]`                   | —            | The boundaries, ascending. At least two — one point is not a scale, and the TYPE says so. Required, and what puts the component in this mode.        |
| `value`            | `number \| readonly number[]`                                                | `undefined`  | Controlled value, in the caller's own units. An array renders a range.                                                                               |
| `defaultValue`     | `number \| readonly number[]`                                                | first anchor | Uncontrolled initial value.                                                                                                                          |
| `onValueChange`    | `(value: number \| readonly number[], details: SliderChangeDetails) => void` | `undefined`  | Fires on every move, with the value snapped onto its band's grid.                                                                                    |
| `onValueCommitted` | `(value: number \| readonly number[], details: SliderCommitDetails) => void` | `undefined`  | Fires once on release — and once per keypress, because this mode drives its own keyboard.                                                            |
| `step`             | `number`                                                                     | `1`          | The grid inside any band that declares none of its own. Non-positive dev-warns; so does a BAND whose grid its own share of the track cannot address. |
| `largeStep`        | `number`                                                                     | `10`         | PageUp/PageDown and Shift+Arrow, in the caller's units — never less than one step of the band being moved through.                                   |
| `format`           | `(value: number) => string`                                                  | `undefined`  | Value → readout text. Same prop, same contract, as the numeric branch.                                                                               |
| `editable`         | `boolean`                                                                    | `false`      | Makes the floating bubble a real input. A typed value snaps to the grid of the band it lands in.                                                     |

`min` / `max` / `marks` / `minStepsBetweenValues` are typed `never` here. The first three because the
list already answers them — the first anchor IS the minimum, the last IS the maximum, and the anchors
ARE the band under the track — which is why this mode adds exactly ONE prop to the numeric surface
rather than four. The fourth for a different reason, in _Fixed by design_.

**Equal bands over unequal ranges is what no `step` can express, so this mode owns its keyboard.** One
step of the caller's grid is a different distance in every band, so a single Base UI `step` would move
a fraction of a step in a wide band and several in a narrow one. All eight keys Base UI claims are
intercepted on the thumb (`preventDefault` is the whole mechanism — its own handler bails on
`defaultPrevented`, and ours is merged first), which brings two obligations with them: the
`stopPropagation` that stops an enclosing Composite stealing the arrows, and the COMMIT, since Base UI
commits a keypress itself and a preempted handler never does. **A boundary is always reachable** — a
move that would leave a band lands exactly ON its boundary first, so a `largeStep` of 10 departing 499
stops at 500 rather than skipping it.

### `SliderAnchor`

| Prop    | Type        | Default          | Description                                                                                                                                                                                              |
| ------- | ----------- | ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `value` | `number`    | —                | Where the boundary sits, in the caller's units. A non-ascending or duplicate entry is reported and DROPPED (never sorted — a zero-width band has no position to give).                                   |
| `label` | `ReactNode` | `undefined`      | Text under the boundary. Omit for a bare notch, exactly as `SliderMark` behaves — or `band="ticks"` for the whole band.                                                                                  |
| `step`  | `number`    | top-level `step` | The grid from THIS anchor to the next — "from here, step by X". A step at least as wide as its band leaves only the two boundaries. On the LAST anchor it is reported and ignored: no band starts there. |

### `<Slider>` — ordinal mode (`SliderStopsMode`, `stops` present)

| Prop               | Type                                                               | Default     | Description                                                                    |
| ------------------ | ------------------------------------------------------------------ | ----------- | ------------------------------------------------------------------------------ |
| `stops`            | `readonly SliderStop<T>[]`                                         | —           | The stops, in order. Required, and it is what puts the component in this mode. |
| `value`            | `T \| readonly T[]`                                                | `undefined` | Controlled value, **checked against `stops`**.                                 |
| `defaultValue`     | `T \| readonly T[]`                                                | first stop  | Uncontrolled initial value, checked the same way.                              |
| `onValueChange`    | `(value: T \| readonly T[], details: SliderChangeDetails) => void` | `undefined` | Fires with the stop's own `value`, never the index.                            |
| `onValueCommitted` | `(value: T \| readonly T[], details: SliderCommitDetails) => void` | `undefined` | Fires once on release.                                                         |

`anchors` / `min` / `max` / `step` / `largeStep` / `minStepsBetweenValues` / `format` / `marks` / `editable` are typed `never` here: the stop list IS the scale, so a type that could express them would be advertising props nothing reads.

**`format` and a stop's `label` never meet, and there is no precedence rule to learn.** A stop's `label` IS its readout text — it feeds the band, the bubble and `aria-valuetext` — and `format` does not exist on this branch, so passing one is a compile error rather than a prop that quietly loses. Nor could `format` DERIVE the labels: a stop's value may be a `string` (`"unlimited"`), and no `(value: number) => string` can return `"500+"`. That is the same fact that makes this mode worth having, and it is why `label` is required per stop rather than computed. Shown side by side on the playground page under _format vs a stop's label — they never meet_.

### `SliderMark`

| Prop    | Type        | Default     | Description                                                                        |
| ------- | ----------- | ----------- | ---------------------------------------------------------------------------------- |
| `value` | `number`    | —           | Where it sits, in `min`…`max` units. Outside that range: dev-warns, skipped.       |
| `label` | `ReactNode` | `undefined` | Text under the tick. Omit for a bare notch — or `band="ticks"` for the whole band. |

### `SliderStop<T extends SliderStopValue>`

| Prop       | Type      | Default | Description                                                                        |
| ---------- | --------- | ------- | ---------------------------------------------------------------------------------- |
| `value`    | `T`       | —       | The value emitted when this stop is selected. A stop may be a `string` (`"500+"`). |
| `label`    | `string`  | —       | The stop's text, in the band and the readout.                                      |
| `disabled` | `boolean` | `false` | Unreachable + dimmed. Enforced by correcting a move onto it (see States).          |

### `SliderChangeDetails` / `SliderCommitDetails`

| Prop               | Type                 | Description                                                                      |
| ------------------ | -------------------- | -------------------------------------------------------------------------------- |
| `reason`           | `SliderChangeReason` | `"input-change" \| "track-press" \| "drag" \| "keyboard" \| "none"`.             |
| `activeThumbIndex` | `number`             | Which thumb moved. **Change only** — a commit is a release and reports no index. |

### The band

The row under the track. Its **positions** come from whichever channel this mode has — the `stops`,
the `anchors`, or numeric `marks` — and **`band` says what each position shows**.

| `band`                 | A position WITH a label | A position with NO label |
| ---------------------- | ----------------------- | ------------------------ |
| **`labels`** (default) | its label               | a bare notch             |
| `ticks`                | a notch                 | a notch                  |
| `both`                 | a notch AND its label   | a notch                  |

- **`ticks` is the only bare ruler ordinal mode can draw.** A `SliderStop`'s `label` is required, so
  unlike a `SliderMark` or a `SliderAnchor` it cannot omit its way to a notch. The text is dropped
  from the BAND only — the readout and `aria-valuetext` still say it.
- **An END notch at `both` centres on its own label, not on 0 % / 100 %.** The first and last label
  keep the flush alignment that stops the band overflowing the track, and the notch follows the
  label. Every interior notch is on its true percentage. This is also the mechanism: at `both` the
  notch is a CHILD of its label span rather than a percent-positioned sibling, so `left-1/2` resolves
  against the label's box — which is the only way to centre on text whose width is unknown until
  layout, with no measurement and no `useLayoutEffect`.
- **`both` reserves ~10px more height** (the label pads for the notch above it), so the band grows
  from `h-5` to `h-7.5`. The other two modes hold a constant height whether or not their positions
  carry text, so toggling `marks` on a live control never jumps the form row.
- **`band` cannot create a band.** Numeric mode without `marks` has no positions, so anything but
  `labels` dev-warns and draws nothing.

**The notch mirrors the bar.** It is `bg-quaternary` — the rail's own role — 2px on its thin axis,
8px long, square-ended, pulled back so it sits ~4px under the rail at `md`. That is a deliberate
change from the `fg-quaternary` 2px rounded notch that shipped first, on three counts:

- **Colour.** A notch is the scale the bar is drawn on, marked; a darker role read as a second mark
  standing beside the thing it belongs to. Measured against the page, `bg-quaternary` is **1.26** in
  light and **1.91** in dark, where `border-secondary` — the hairline edge this library draws
  everywhere — is 1.26 and 1.31. So a notch at the bar's role is no fainter than every other edge we
  ship, and in dark it is stronger. (`fg-quaternary` was 2.58 / 2.53: heavier, not a contrast floor.
  No WCAG minimum applies — the band is `aria-hidden` and every mark's text is already in the thumb's
  `aria-valuetext`, so the notch is decoration over information announced elsewhere.)
- **Weight.** 2px, which is what shipped first and what it came back to after being tried at 1px: at
  the bar's own role a hairline reads as an artefact of the rail rather than as a mark on it.
- **Square, not `rounded-full`** — a preference at 2px, and the doc says so rather than keeping an
  expired reason. It was forced at 1px, where a full radius clamps to 0.5px and both caps become
  subpixel arcs the compositor washes out (an 8px notch reading as 6px with soft tips). At 2px the
  radius would clamp to a legible 1px, so nothing forces it; square stays because a ruler mark reads
  as a mark.
- **Pulled toward the bar.** The band begins where the 24px hit band ends, and the rail is 4/6/8px
  centred in it, so the band's top edge is already 8–10px clear of the paint the notch marks. Anchored
  there it read as a detached second row. The pull is 5px, and the 2px of daylight between notch and
  label is preserved, so the whole stack tightens rather than the two spreading apart. The overshoot
  paints in the control's empty lower dead zone, and the band is `pointer-events-none` so it cannot
  take a press meant for the track.

## Variants

Two axes: **size** and **orientation**. There is no colour axis — the fill is `bg-brand-solid`, full stop.

| `size`             | Rail          | Thumb             | Hit band |
| ------------------ | ------------- | ----------------- | -------- |
| `sm`               | 4px (`h-1`)   | 12px (`size-3`)   | 24px     |
| **`md`** (default) | 6px (`h-1.5`) | 18px (`size-4.5`) | 24px     |
| `lg`               | 8px (`h-2`)   | 24px (`size-6`)   | 24px     |

- The ratio is a constant **3:1** at every step — the one proportion lifted verbatim from Untitled UI, whose single size is our `lg`.
- **The hit band stays 24px at every size**, and that is load-bearing: `Slider.Control` is the press target, so shrinking the band with the thumb would have made `sm` a 12px target, under the WCAG 2.5.8 24×24 minimum.
- The thumb ring is `ring-2 ring-inset` at all three sizes — one table, not three.
- `orientation="vertical"` mirrors the whole table (band `w-6`, rail `w-1`/`w-1.5`/`w-2`, thumb unchanged) and puts the mark band to the right of the track.

## States

- **rest:** rail `--color-bg-quaternary`; fill `--color-bg-brand-solid`; thumb `--color-slider-handle-bg` with a 2px inset `--color-slider-handle-border` ring and `--shadow-md`. Those two handle tokens INVERT across the themes — a white disc in a brand hairline in light, a brand disc in a page-coloured hairline in dark.
- **hover:** cursor `grab` over the thumb. No colour change (the reference has none, and a track has no resting hover affordance to strengthen).
- **active / dragging** (`data-dragging`): cursor `grabbing`.
- **focus-visible:** a 2px `--color-focus-ring` outline at `outline-offset-2` around the thumb. It hangs off `has-[:focus-visible]` rather than `data-focused`, because the focusable element is the visually-hidden `input[type=range]` inside the thumb — and `data-focused` also fires on a pointer press, i.e. a ring after every drag.
- **disabled** (`data-disabled`): the whole band goes `opacity-50 cursor-not-allowed`. That is `Switch`'s recipe — the other track-shaped control here — rather than a fourth disabled treatment (AGENTS §8).
- **invalid / error:** the frame's, not the track's. A non-empty `error` renders under the control and hides the `hint`. **Validity is externally driven**: a slider cannot produce an out-of-range value on its own, so nothing here sets it.
- **a disabled ordinal stop:** the thumb never rests on it, and the stop's label dims to `--color-text-quaternary`. Base UI cannot skip a stop, so a move that lands there is corrected in `onValueChange` — and the correction reads the change's `reason`, because a keypress and a pointer are not the same request. An **arrow key** carries nothing but a direction, so it steps OVER, to the nearest enabled stop that way. A **pointer** (`drag` / `track-press`) NAMES the position, so there is nothing to skip: the value HOLDS until the pointer reaches an enabled stop, and a press directly on a refused stop does nothing at all.
- **why the pointer holds instead of stepping over.** It shipped stepping over on both, reading its direction from the value it departed from — and under a drag that value is one this correction itself just wrote, which closes a feedback loop. Three stops with the middle refused, cursor dwelling on it: the correction sent the thumb forward, the next `pointermove` reported the same raw index, now the departure value was on the far side so the direction read backwards and it went back — **one flip per pointermove**, i.e. visible flashing. Base UI's own equality bail cannot stop it, because it compares the raw index it computed against the corrected value it was handed and those two never agree while the pointer sits there. Remembering the drag's direction in a ref would also work and was not taken: the hold is a pure function of pointer position, so the loop is not merely broken but unexpressible. The companion half is in `apply()` — a correction that lands back on the current value emits NOTHING, since a new array is never `===` the old one and `setUncontrolled` therefore cannot bail on its own.
- **what is shown is what is announced.** The readout, the `marks="ends"` labels and each thumb's `aria-valuetext` all come from one derived function, so a `format` that changes the display necessarily changes the announcement. On a **range** this replaces Base UI's default `aria-valuetext`, which appended a hard-coded English `" start range"` / `" end range"`; that designation rides the thumbs' translatable `labels.minimum` / `labels.maximum` instead.
- **the readout follows the thumb, and its width is FLOORED.** An auto-width readout that grows `9%` → `100%` mid-drag shifts under the pointer (`ColorSlider` documents that exact defect in its own reference). Numeric mode formats `min` and `max` and floors to the longer string in `ch`, which is exact under `tabular-nums`; ordinal mode measures the closed set of labels through `src/lib/intrinsic-width.tsx`, because a character count is not a width for proportional prose.
- **`editable` bubble:** click or focus turns it into an `<input inputMode="decimal">` seeded with the RAW number. **Enter or blur commits**, clamped to `[min, max]`, snapped to `step`, and on a range additionally bounded by its neighbour and `minStepsBetweenValues`. **Escape reverts.** Its `pointerdown` stops propagating, so typing never starts a drag.
- **Known limitation, v1:** on a range, two floating bubbles OVERLAP when the thumbs converge — they do not merge into a single `20 – 25` chip. Set `minStepsBetweenValues` to keep them apart. Merging is a real feature with its own geometry, not a detail to sneak in.

## Tokens used

- `--color-bg-quaternary` — the rail, **and the notch that marks its scale**. One role, because a notch IS the bar, marked — see _The band_.
- `--color-bg-brand-solid` — the fill
- `--color-slider-handle-bg` — thumb disc (component token; `bg-primary` in light, `brand-500` in dark)
- `--color-slider-handle-border` — thumb inset ring (component token; `bg-brand-solid` in light, `bg-primary` in dark)
- `--color-focus-ring` — the thumb's focus-visible outline
- `--shadow-md` — thumb elevation
- `--color-bg-primary_alt` · `--color-border-secondary_alt` · `--shadow-lg` — the floating bubble (the shared overlay recipe, same as `Progress`'s)
- `--color-text-tertiary` — bubble text, and a mark label
- `--color-text-quaternary` — a `disabled` stop's label
- `--color-text-primary` — the `valuePosition="bottom"` readout
- `--color-text-secondary` · `--color-text-error-primary` — the frame's label and error (via `FieldFrame`)
- `rounded-full` — rail, fill and thumb

## Accessibility

**From the primitive (Base UI Slider):**

- Each thumb is a real `input[type=range]` with `aria-valuenow` / `aria-valuemin` / `aria-valuemax` and `aria-orientation`, so it participates in native forms via `name` / `form`.
- Keyboard: `ArrowLeft`/`ArrowRight` (and Up/Down) move by `step`; `Shift+Arrow` and `PageUp`/`PageDown` move by `largeStep`; `Home`/`End` jump to `min`/`max`.
- Range collision handling (`push`), pointer capture, and SSR thumb positioning.
- `aria-valuetext` on a range already reads "1,500 start range" / "6,000 end range".
- `data-dragging` / `data-orientation` / `data-disabled` / `data-valid` / `data-invalid` on every part.

**What we add:**

- The visible focus outline (the primitive ships unstyled).
- A **range's** two thumbs get translatable names from `labels` — `minimum` / `maximum` — because Base UI's own "start range" wording is hard-coded English. Naming the thumbs takes the field label off them, so the field label moves to the group: `Slider.Root` becomes `role="group"` with `aria-labelledby` pointing at it. A **single** thumb needs neither — Base UI links it to `Field.Label` automatically, and `aria-label` passes straight through.
- An **ordinal** thumb announces its STOP, not its index (`getAriaValueText`) — the index is an implementation detail of the track.
- The mark band is `aria-hidden`: every mark's text is already in the thumb's `aria-valuetext`, and announcing the whole scale on every move would bury the value.
- **In the two mapped modes the thumb's `aria-valuenow` is the TRACK's number, not the caller's** — an option index in ordinal mode, a fractional band position in anchored mode — because Base UI writes it onto the hidden `input[type=range]` from its own value and re-routes only `aria-label`/`aria-labelledby`/`aria-describedby`/`aria-valuetext` from caller props. `getAriaValueText` is the sanctioned channel and carries the truth through the same `readoutOf` the visible readout uses, and ARIA specifies that a present `aria-valuetext` is announced INSTEAD of `aria-valuenow`. Worth knowing before reading the DOM in a test: assert on `aria-valuetext`.
- The `editable` input is a SECOND focusable control inside the slider, so it carries its own `aria-label` (`labels.editValue`) and never doubles as the slider's name.
- `warnNeedsName` fires in dev when there is no `label`, `aria-label` or `aria-labelledby`.
- `warnStepFinerThanTrack` fires in dev when the step grid is more than ten steps per pixel of rendered travel (`max={1_000_000} step={1}` is ~2,200). Nothing breaks — Base UI still snaps, arrows still move by one, a typed readout still commits an exact number — but the pointer can address at most one grid value in ten, so the readout prints numbers a drag cannot reproduce. Measured off the control element (`width`, or `height` when vertical) because the same scale is fine on a wide track and absurd in a toolbar cell; report-only, since coarsening the grid would change every value emitted. The measured form of the Do/Don't below.

## Fixed by design (what we deliberately do NOT expose)

- **No exported parts.** Tier-A flat-only: `Slider.Root`/`Control`/`Track`/`Indicator`/`Thumb`/`Value` stay internal, and there is no `children`. Gated by `pnpm compound:check`.
- **The three modes are a UNION, not a bag of props.** With `stops` set, `anchors`/`min`/`max`/`step`/`largeStep`/`minStepsBetweenValues`/`format`/`marks`/`editable` are typed `never`; with `anchors` set, `stops`/`min`/`max`/`marks`/`minStepsBetweenValues` are — a type that can express a dead prop is the wrong type (AGENTS §11).
- **The ordinal channel is `stops`, not `options`** — the one place this library departs from AGENTS §11's "every value-selection list is `options`", and it is named there as an exception alongside DropdownMenu's and Tabs' `items`. The reason is local: this component now carries a SECOND list-shaped prop, and a generic name beside a specific one (`anchors`) tells a reader nothing about which is the closed set.
- **No `minStepsBetweenValues` in anchored mode.** Base UI enforces it as `step * minStepsBetweenValues` in the INTERNAL band units that mode runs on, so one declared gap would be a different value gap in every band — a guarantee that means something else depending on where the thumbs are. Enforcing it in the caller's units is a real feature and is not this one; the type refuses it rather than accepting a prop that would quietly lie.
- **No left-end prop, and no `marks`, in anchored mode.** The first anchor is the minimum and carries a `label` like any other, so there is nothing a `minLabel` would add; and the anchors ARE the band, so a second channel into the same slots has nothing to say.
- **ONE formatting prop, and it is a function.** `format` shipped briefly as an `Intl.NumberFormatOptions` bag beside a `formatValue` function, with the function winning — i.e. two props answering one question with a documented priority chain, which AGENTS §4 says to collapse. The chain also hid a real defect: the bag was forwarded to Base UI (which derives `aria-valuetext` from it) and the function was not, so the _more_ expressive prop silently desynced the visible readout from the announcement (measured: `aria-valuetext: null` against a visible `7 seats`). One prop feeding one readout function — now also `getAriaValueText`, unconditionally — is what makes them unable to drift. **The accepted cost:** an `Intl` bag is locale-aware declaratively and a hand-written function is not, so a currency scale writes the `Intl.NumberFormat` call itself. Only overriding callers pay it — the default readout is still locale-grouped.
- **One label band, so one prop feeds it.** There is no `endLabels`: `marks="ends"` is a member of the `marks` vocabulary, and in ordinal mode the band IS the stops, in anchored mode the anchors. `band` is not a second channel into it — it says what the ONE band shows, never where its positions are, which is why it warns rather than invents a scale when numeric mode has no `marks`.
- **`band` is a union, not two booleans.** `showTicks` + `showLabels` can express the contradiction of neither, so the component would ship a dev-warn to police a state the type invented (AGENTS §4). As members, "notches only" gets the name `ticks` and the default is a real member.
- **No `thumbAlignment` / `thumbCollisionBehavior` passthrough.** Alignment stays Base UI's `"center"` (which the readout's `-translate-x-1/2` positioning assumes) and collision stays `"push"`. Both are one-line additions later; adding them now is surface with no story behind it.
- **No colour or arbitrary style prop, no polymorphic `as`/`render`.** The fill is `bg-brand-solid`.
- **No per-mark styling.** A mark carries a value and a label; the paint is the component's. `band` is the one axis over it, and it is the BAND's, not the mark's — the notches are a scale, and a scale whose marks disagree about their own drawing is not one.
  _(This REPLACES "no tick on a labelled mark — a mark's band slot has one occupant". The slot still has one OCCUPANT PER `band` mode; what changed is that `both` makes the occupant a tick-and-label pair rather than a choice between them. Ordinal mode is why: a `SliderStop`'s `label` is required, so before `band` a stop could never draw a notch at all — the ruler under a pricing ladder was unreachable.)_
- **No merged range bubble** in v1 (see States).
- **Seamless: no.** A slider is a full-width field row with its own label, hint and 24px hit band — it has no box to strip and nothing about it fits inside an `<Input>` add-on slot. See `docs/seamless-policy.md`.
- **`className` is layout-only** — width, height, margin, placement. It cannot restyle the rail, fill, thumb or bubble.

## Do / Don't

- ✅ Use `onValueCommitted` for anything expensive — it fires once on release, while `onValueChange` fires per drag frame.
- ✅ Reach for `stops` when the answer is one of a closed set, especially when a stop is unbounded (`500+`). That is the case a numeric `max` cannot express.
- ✅ Reach for `anchors` when the answer is a real number but the interesting values are unevenly spaced — a tier filter, a price band, a duration that is fine up to an hour and coarse after it. The bands come out equal on the track, and a wide tail gets its own `step` instead of a thousand unreachable ones.
- ❌ Don't reach for `anchors` to reproduce `stops`. It can (give every band a step as wide as itself) and it should not: the emitted value goes back to being an open number, `value` stops being checked against the list, and a stop can no longer be `disabled`.
- ✅ Pair `editable` with `valuePosition="top-floating"` on a wide scale, where typing `2500` beats dragging for it.
- ✅ Bound a slider with a width in `className` (`w-64`, `max-w-56`).
- ❌ Don't give the column a flat `min-w-*` — a flex item's `min-width: auto` already floors it at min-content, and an explicit `min-width` REPLACES that floor.
- ❌ Don't use a slider where the exact value matters and the range is wide — that is `NumberInput`. A slider is for approximation, or for a small closed set.
- ❌ Don't set `marks` and `valuePosition="bottom"` expecting two separate rows to be tight; the band drops below the readout, which is intentional but costs vertical space.
- ✅ Reach for `band="both"` where the labels ARE the scale and a reader has to map one to a position — a pricing ladder, a tier filter. It costs ~10px of height: the label reserves the notch above it.
- ❌ Don't expect an END notch at `band="both"` to sit at the exact 0 % / 100 %. The first and last label stay flush so the band never overflows the track, and the notch centres on ITS OWN LABEL — every interior one is on its true percentage.
- ❌ Don't reach for the Base UI parts — they are intentionally not exported.
