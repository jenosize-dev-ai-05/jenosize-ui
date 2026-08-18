# ColorInput

> The colour field: a Field-family bar whose trigger is a swatch and the value, with `ColorPicker`'s panel in a Popover behind it.

- **Status:** ready
- **Primitive:** Base UI `Field` (label / hint / error / validity) + our `Popover` for placement. The colour behaviour itself is `ColorPicker`'s — Base UI ships no colour primitive at all.
- **Import:** `import { ColorInput } from "jenosize-ui"` · subpath `jenosize-ui/color-input`
- **Peer deps:** none extra.

## Why this is its own component, not a `ColorPicker` sibling

It is a **Field control first and a colour thing second.** It renders `FieldFrame` + `FieldShell`, so
`pnpm field:check` holds it to the whole shared frame contract — the same eleven props `<Input>`,
`<Select>` and `<DateInput>` expose — and it is the only member of the colour family with a
`Form.ColorInput` binding. That is a different contract from the panel's, which has no label, no
validity and no size. So it lives in `src/components/color-input/`, exactly the way `DateInput` sits
beside the `date-picker` family rather than inside it.

The panel it stages is imported across the folder boundary, **one direction only**: `ColorInput` →
`ColorPicker`. `jenosize-ui/color-picker` does **not** re-export `ColorInput`.

## Anatomy

Flat — no exported parts.

```
<ColorInput>
 └─ FieldFrame          label (+ required *) · tooltip · hint · error
     └─ FieldShell      leading · leadingAddon · [trigger] · trailingAddon · trailing
         ├─ <button>    swatch + value  ← the trigger; opens the Popover
         └─ <input type="hidden">       ← the form value, as CSS

     <Popover>          padding="none"
      ├─ <ColorPicker>  the panel — see docs/components/color-picker.md
      └─ Cancel / Apply ← only under commit="confirm"
```

The swatch and the printed value are the component's **own chrome, not caller slots**: the swatch is
`aria-hidden` (the value beside it already says the colour) and neither goes through `<Slot>`.

## Usage

```tsx
import { ColorInput } from "jenosize-ui";

// The common case.
<ColorInput label="Brand color" value={value} onValueChange={setValue} />;
```

```tsx
// Staged behind Cancel/Apply. Esc and an outside press are Cancel too.
<ColorInput label="Brand color" value={value} onValueChange={setValue} commit="confirm" />
```

```tsx
// Bounded rather than filling its column — a width in `className`, never a flat `min-w-*`.
<ColorInput label="Brand color" className="w-56" value={value} onValueChange={setValue} />
```

```tsx
// Several inline in one row — the toolbar case, and the only place `fullWidth={false}` is for.
<div className="flex items-end gap-3">
  <ColorInput label="Fill" fullWidth={false} className="w-40" value={fill} onValueChange={setFill} />
  <ColorInput label="Stroke" fullWidth={false} className="w-40" value={stroke} onValueChange={setStroke} />
</div>
```

```tsx
// In a form — the FIELD holds a CSS string. See "Inside a form" below.
<Form.ColorInput name="accent" label="Accent color" validate={{ required: true }} />
```

```tsx
// A different trigger. There is no `trigger` prop, deliberately — compose one.
<Popover trigger={<ButtonUtility icon={<PaletteIcon />} aria-label="Pick a color" />} padding="none" size="panel">
  <ColorPicker value={value} onValueChange={setValue} />
</Popover>
```

### The value is the family's union

```ts
type ColorPickerValue = { kind: "solid"; color: string } | { kind: "gradient"; type: GradientType; angle: number; stops: readonly GradientStop[] };
```

Hold the union and cross to a string with `toCss` at your storage boundary — the full reasoning
(why not a bare string, why `value.color` is always canonical hex, what `parseColor` / `parseCss`
accept, why alpha is quantised to 1%) lives in
[`color-picker.md`](./color-picker.md#the-value-is-a-union-not-a-string) and is not repeated here.

A value carrying no colour (`{ kind: "solid", color: "" }`) renders the **placeholder** rather than a
swatch of black.

### `commit` — when a change reaches you

| Mode                    | Behaviour                                                                                                  |
| ----------------------- | ---------------------------------------------------------------------------------------------------------- |
| `"instant"` _(default)_ | `onValueChange` fires on every drag frame. No footer.                                                      |
| `"confirm"`             | A draft is staged; `onValueChange` fires only on **Apply**. Esc and an outside press behave as **Cancel**. |

The draft is re-seeded from `value` on **every open**, so discarding needs no callback and nothing is
silently committed on dismissal.

**There is no `onValueCommit`.** It would be dead under `"confirm"`, where Apply _is_ the commit —
`commit` already answers "when does a change reach me". Throttling a live drag is the app's, the same
answer the charts and `Table` give.

### Width is the column's, and it fills by default

`fullWidth` defaults to **`true`**, and it is only ever _observable_ where the parent would otherwise
let the column shrink-to-fit — a flex row, a grid cell. To **bound** the field, put a width in
`className` (`w-56`, `max-w-64`); `fullWidth={false}` is the opt-out for the toolbar case.

**Never give the column a flat `min-w-*`.** A flex item's `min-width: auto` already floors it at
min-content, and an explicit `min-width` REPLACES that floor — so a "floor" like `min-w-28` lets the
column shrink _below_ its own content.

### Inside a form, the field holds a CSS string

`Form.ColorInput` binds the field to a **`string`**, not the union: `toCss` / `parseCss` are the
boundary the entry already documents, so `kind: "string"` reuses `required` and every other string
rule unchanged, and the value serialises straight into a payload.

```tsx
const [form, Form] = useForm({ defaultValues: { accent: "" } });

<Form onSubmit={(values) => save(values)}>
  <Form.ColorInput name="accent" label="Accent color" validate={{ required: true }} />
  <Form.Submit>Save</Form.Submit>
</Form>;
```

An unparseable stored string falls back to an empty solid rather than throwing — the field shows its
placeholder, which is the honest rendering of "we could not read what was saved".

## Props

Every panel prop (`formats`, `alpha`, `modes`, `eyedropper`, `swatches`, `onAddSwatch`,
`gradientSwatches`, `onAddGradientSwatch`, `labels`) is passed straight through to `ColorPicker`; see [`color-picker.md`](./color-picker.md#props) for what
each one does.

**One thing does NOT pass through: a swatch pick's `meta`.** `swatches` takes the full
`{ color, label }` shape, so `var()`-backed token chips work here exactly as they do in the panel — but
`onValueChange` has no second argument. Under `commit="confirm"` the emission belongs to **Apply**, not
to the pick, so a "which swatch" report would arrive attached to a different gesture than the one that
produced it; under `"instant"` it would arrive once per drag frame. A caller who needs the token a
colour came from uses `<ColorPicker>` directly, where the emission IS the pick — see
[Token swatches](./color-picker.md#token-swatches).

**Neither `addingSwatch` nor `addingGradientSwatch` passes through either**, and that is the same
split: the in-flight affordance belongs to whoever owns the request, and under `commit="confirm"` this
bar's own Cancel/Apply footer is what a caller is watching. `<ColorPicker>` direct is where the
spinner lives.

| Prop                    | Type                                           | Default          | Notes                                                                                                                                       |
| ----------------------- | ---------------------------------------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `value`                 | `ColorPickerValue`                             | —                | The committed value. Controlled when set.                                                                                                   |
| `defaultValue`          | `ColorPickerValue`                             | `#000000` solid  | Uncontrolled initial value, read once.                                                                                                      |
| `onValueChange`         | `(value: ColorPickerValue) => void`            | —                | Fires when the value COMMITS — live under `"instant"`, on Apply under `"confirm"`.                                                          |
| `commit`                | `"instant" \| "confirm"`                       | `"instant"`      | `"confirm"` stages a draft and renders Cancel/Apply; Esc and outside-press then behave as Cancel.                                           |
| `placeholder`           | `string`                                       | `"Select color"` | Shown when the value carries no colour. CONTENT, not a label — a caller's own always wins.                                                  |
| `side`                  | `PopoverSide`                                  | `"bottom"`       | Side of the trigger the panel opens on.                                                                                                     |
| `align`                 | `PopoverAlign`                                 | `"start"`        | Alignment along that side.                                                                                                                  |
| `formats`               | `readonly ColorFormat[]`                       | all five         | As `ColorPicker`.                                                                                                                           |
| `alpha`                 | `boolean`                                      | `true`           | As `ColorPicker`.                                                                                                                           |
| `modes`                 | `readonly ColorKind[]`                         | `["solid"]`      | As `ColorPicker`.                                                                                                                           |
| `eyedropper`            | `boolean`                                      | `true`           | As `ColorPicker`.                                                                                                                           |
| `swatches`              | `readonly (string \| ColorSwatch)[]`           | —                | As `ColorPicker` — a `{ color, label }` may name a `var()` token. **No pick `meta` here**, see below.                                       |
| `onAddSwatch`           | `(color: string) => void`                      | —                | As `ColorPicker`.                                                                                                                           |
| `gradientSwatches`      | `readonly (GradientValue \| GradientSwatch)[]` | —                | Saved GRADIENTS, on the Gradient tab — a whole value, or a `{ gradient, label }`. See [Saved gradients](./color-picker.md#saved-gradients). |
| `onAddGradientSwatch`   | `(gradient: GradientValue) => void`            | —                | As `ColorPicker`.                                                                                                                           |
| `size`                  | `"sm" \| "md" \| "lg"`                         | `"md"`           | The bar ladder every Field control shares — h-9 / h-10 / h-11.                                                                              |
| `label`                 | `string`                                       | —                | Visible label; also half the trigger's accessible name.                                                                                     |
| `tooltip`               | `string`                                       | —                | Help-circle tooltip after the label.                                                                                                        |
| `tooltipDescription`    | `string`                                       | —                | Secondary line inside that tooltip.                                                                                                         |
| `hint`                  | `ReactNode`                                    | —                | Helper text under the field. Hidden while an `error` shows.                                                                                 |
| `required`              | `boolean`                                      | `false`          | The requirement travels in the accessible **name** — `aria-required` is illegal on a button role.                                           |
| `hideRequiredIndicator` | `boolean`                                      | `false`          | Drops the visible `*` while keeping the semantics.                                                                                          |
| `invalid`               | `boolean`                                      | `false`          | Error edge + `aria-invalid`.                                                                                                                |
| `error`                 | `string`                                       | —                | A non-empty message also implies `invalid`, and hides the hint.                                                                             |
| `disabled`              | `boolean`                                      | `false`          | The trigger cannot open.                                                                                                                    |
| `fullWidth`             | `boolean`                                      | `true`           | Bound the field with a width in `className`; this is not a hug switch.                                                                      |
| `leading`               | `ReactNode`                                    | —                | Start slot — a node renders as an icon, a string as a muted affix.                                                                          |
| `trailing`              | `ReactNode`                                    | —                | End slot.                                                                                                                                   |
| `leadingAddon`          | `ReactNode`                                    | —                | Bordered/interactive segment flush to the start edge.                                                                                       |
| `trailingAddon`         | `ReactNode`                                    | —                | Bordered/interactive segment flush to the end edge.                                                                                         |
| `name`                  | `string`                                       | —                | Submits the value **as CSS** through a hidden input.                                                                                        |
| `id`                    | `string`                                       | —                | Id of the field group.                                                                                                                      |
| `labels`                | `ColorPickerLabels`                            | —                | Per-instance copy override; wins over `<JenosizeUIProvider labels>`. Scope: `colorPicker`.                                                  |
| `className`             | `string`                                       | —                | Layout and spacing only, merged via `cn()`.                                                                                                 |

## Variants

There is no `variant` axis — it is a field, and the house has one field box.

| Axis     | Members                         | Default       |
| -------- | ------------------------------- | ------------- |
| `size`   | `sm` (h-9) · `md` · `lg` (h-11) | **`md`**      |
| `commit` | `instant` · `confirm`           | **`instant`** |

## States

| State         | Treatment                                                                                               |
| ------------- | ------------------------------------------------------------------------------------------------------- |
| rest          | The shared bar box — `ring-1 ring-primary ring-inset`, `shadow-xs`, `rounded-lg`; swatch at `size-4`.   |
| hover         | `cursor-pointer` on the trigger; the bar is unchanged (a field is not a button).                        |
| focus-visible | The frame's offset `focus-ring` outline on the shell, not on the inner button.                          |
| open          | The Popover is placed by `side` / `align`; the trigger keeps focus semantics.                           |
| invalid       | `ring-focus-ring-error` + `aria-invalid`, and the `error` message replaces the hint.                    |
| disabled      | `cursor-not-allowed`, the popover cannot open, and the hidden input goes disabled with it.              |
| empty         | `{ kind: "solid", color: "" }` renders the placeholder in `text-quaternary`, with a transparent swatch. |

## Tokens used

The bar chrome is `FieldFrame` / `FieldShell` / `control-size.ts` — this component adds no colour role
of its own. What it consumes directly:

| Token                                          | Where                                              |
| ---------------------------------------------- | -------------------------------------------------- |
| `--color-border-on-color`                      | the trigger swatch's hairline (via `SWATCH_INNER`) |
| `text-quaternary`                              | the placeholder                                    |
| `text-primary` + `font-medium`                 | the printed value                                  |
| `ring-primary` · `shadow-xs` · `rounded-lg`    | the shared bar box, from `FieldShell`              |
| `outline-focus-ring` · `ring-focus-ring-error` | focus and the invalid edge, from `FieldFrame`      |

## Accessibility

- The trigger's `aria-labelledby` points at **the label AND the current value**, in that order.
  Pointing it at the label alone would announce the field and never say which colour is selected —
  the one thing a user tabbing past a picker needs.
- **`required` travels in the accessible NAME**, because `aria-required` is illegal on
  `role="button"`. The hidden input still carries the real `required` for form validity.
- `aria-describedby` is wired **by hand to frame-minted ids**, because the control Base UI's `Field`
  registered is the HIDDEN input — its automatic `aria-describedby` lands there, which no screen
  reader ever visits.
- Everything inside the panel (the 2-D plane's two-axis announcement, roving focus in the swatch
  grids, Escape cancelling a drag without closing the popover) is `ColorPicker`'s — see its spec.

## Fixed by design (what we deliberately do NOT expose)

- **No `trigger` prop.** Staging is this component's concern; the trigger is yours. A custom trigger
  is `<Popover trigger>` + `<ColorPicker>`, which is what this component itself is.
  (`DatePicker` / `DateCalendar` set the precedent.)
- **No `onValueCommit`** — see `commit` above.
- **No `open` / `defaultOpen` / `onOpenChange`.** The popover's open state is `usePickerDraft`'s,
  because the draft's lifecycle IS the popover's; a second owner could open it without re-seeding.
- **No `format` prop.** The selected notation is display-only state inside the panel; exposing it
  would be a second channel for the output shape, which is always canonical hex.
- **No `variant`, no bespoke colours.** §4 — the bar box is the house's.
- **Seamless: no.** A colour field is not something you embed in another control's add-on slot; it
  has a label, a hint and an error of its own, and a `seamless` bar would drop the box that carries
  them. The seamless-capable set stays Button / Select / NativeSelect (box-strip) and Badge
  (colour-inherit).

## Do / Don't

- **Do** hold the value as the union and call `toCss` at the paint or storage boundary. **Don't**
  store `toCss(v)` and read it back through `{ kind: "solid", color }` — that narrows the union, so a
  gradient is committed into the solid member and the tab snaps back on reopen.
- **Do** bound the field with a width in `className`. **Don't** reach for `fullWidth={false}` as a
  hug switch, and never add a flat `min-w-*`.
- **Do** use `commit="confirm"` where a change is expensive to undo. **Don't** add your own Apply
  button around `commit="instant"` — that is two owners of one decision.
- **Do** pass `swatches` from your own persistence (a cookie, a row in a table). **Don't** expect the
  component to remember them; `localStorage` is invisible to `renderToString`.
- **Do** compose a `<Popover>` when the bar is the wrong shape. **Don't** ask for a `trigger` prop.
