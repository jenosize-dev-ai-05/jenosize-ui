# ColorPicker

> Six flat siblings over one hand-written maths module: the panel, the field control, the gradient body, two grid bodies and a standalone track.

- **Status:** ready
- **Primitive:** none — Base UI ships no colour primitive at all, so the pointer and keyboard behaviour is ours. `Popover` (Base UI) places `ColorInput`'s panel; `Field` carries its validity; `Tabs` draws the mode strip.
- **Import:** `import { ColorPicker, ColorInput, GradientPicker, ColorSwatchPicker, ColorPalettePicker, ColorSlider } from "jenosize-ui"`
- **Peer deps:** none extra. No `colord`, no `culori` — the maths is `src/lib/color-value.ts`, ~250 lines of pure functions, and the exact rounding IS the feature.

> **The reference was VISUAL-ONLY.** Untitled UI's colour and gradient pickers are **PRO** — paywalled
> code, nothing in `.refs/`. Per AGENTS §8 their demo page was read as a **look** reference, measured by
> walking the rendered DOM; no class string was copied as code, and every measured value was
> re-expressed against our tokens. Three deviations are deliberate and are called out below: the
> readout's contrast, the panel's gutter, and the strip's rule.

## Anatomy

None of the six exports any part — they are flat, and this is what they _emit_.

```
<ColorPicker>                    ← draws NO surface; a Popover or Card gives it a box
 ├─ mode strip          px-4 pt-4 pb-3 + a bottom rule    ← only when modes.length > 1
 └─ body                p-4, gap-3
     ├─ area            role="group" › role="slider" thumb   ← saturation × brightness
     ├─ row             eyedropper button · hue track · alpha track
     ├─ value row       format select · [swatch + value] [opacity %]
     └─ saved           "Saved" + Add · role="listbox" of chips

<ColorInput>
 └─ FieldFrame › FieldShell › <button>  ← swatch + value; the panel lives in a <Popover>
                            › <input type="hidden">  ← the form value, as CSS

<GradientPicker>      ← what the Gradient tab renders, and a component on its own
 ├─ direction area     role="group" › gradient paint · dashed SVG guide · 2 endpoint handles
 ├─ type row           type select · Reverse
 ├─ stop rail          role="group" › one thumb per stop
 └─ stop rows          offset % · [swatch + value] [opacity %] · remove

<ColorSwatchPicker>   preview (h-32, hex overlaid) · chip grid · value row
<ColorPalettePicker>  tessellated grid · Opacity track · value row · saved
<ColorSlider>         swatch · track · readout          ← channel="hue" | "alpha"
```

**Every row owns its own padding, so every row is full-bleed.** That is what lets the mode strip's
rule run edge to edge, and it is why the host must contribute no gutter of its own — see
[Placing the panel](#placing-the-panel).

## Usage

```tsx
import { ColorInput } from "jenosize-ui";

// The common case: a field, a swatch-and-value trigger, the panel behind it.
<ColorInput label="Brand color" value={value} onValueChange={setValue} />;
```

```tsx
// Staged behind Cancel/Apply. Esc and an outside press are Cancel too.
<ColorInput label="Brand color" value={value} onValueChange={setValue} commit="confirm" />
```

```tsx
// The panel alone, in a card. `padding="none"` hands the gutter to the panel.
<Card padding="none" className="w-80">
  <ColorPicker value={value} onValueChange={setValue} swatches={saved} onAddSwatch={save} />
</Card>
```

```tsx
// A custom trigger — there is no `trigger` prop on the picker, by design. Compose one.
<Popover trigger={<ButtonUtility icon={PaletteIcon} />} padding="none" size="panel">
  <ColorPicker value={value} onValueChange={setValue} />
</Popover>
```

```tsx
// The gradient body alone — the same value shape the union's `gradient` member holds.
<GradientPicker
  value={{
    kind: "gradient",
    type: "linear",
    angle: 90,
    stops: [
      { color: "#7f56d9", offset: 0 },
      { color: "#f04438", offset: 1 },
    ],
  }}
  onValueChange={setValue}
/>
```

```tsx
// A picker that must only ever emit a solid says so — one tab is not a choice, so no strip renders.
<ColorPicker value={value} onValueChange={setValue} modes={["solid"]} />
```

```tsx
// One track, standalone.
<ColorSlider channel="hue" value={hue} onValueChange={setHue} />
<ColorSlider channel="alpha" baseColor="#7f56d9" value={alpha} onValueChange={setAlpha} />
```

```tsx
// The string boundary, for callers who want CSS rather than the union.
import { toCss, parseCss } from "jenosize-ui";

await save({ accent: toCss(value) }); // "#7f56d9"
const restored = parseCss(row.accent) ?? { kind: "solid", color: "#000000" };
```

### The value is a union, not a string

```ts
type ColorPickerValue = { kind: "solid"; color: string } | { kind: "gradient"; type: GradientType; angle: number; stops: readonly GradientStop[] };
```

A bare CSS string needs the same parser either way, and it loses the half that matters: stop offsets,
the angle and the type cannot survive a round trip through one. A string value would also silently
rewrite the caller's own source on every reopen — `linear-gradient(to bottom right, red, blue)` comes
back `linear-gradient(135deg, #ff0000 0%, #0000ff 100%)`, same pixels, different file. `toCss` /
`parseCss` are the opt-in boundary for anyone who does want the string, and they keep the lossy half
at the edge rather than in the value.

### `value.color` is ALWAYS canonical hex — `format` is display only

`format` changes what the value row **shows and accepts**. It never reaches the value, which stays
`#rrggbb` (or `#rrggbbaa` when alpha < 1).

This is forced, not stylistic: **`hsb()` is not valid CSS.** If the dropdown wrote its own notation
into the value, picking HSB would put `hsb(259 60% 85%)` where a caller's `style={{ background:
value.color }}` expects a colour, and nothing would render. `hsl()` _is_ valid CSS — which is worse,
because then two of the five formats break and three do not, and which one an app hits depends on
which format it happens to choose.

**Alpha is quantised to 1%.** Hex carries 8 bits, `rgba()` carries a decimal and the UI carries an
integer percent; only the coarsest of the three survives every hop, so all five notations round-trip
alpha exactly. At 8-bit alpha instead, `rgba(…, 0.5)` would come back `0.502`.

### What `parseColor` / `parseCss` accept

`#rgb` · `#rgba` · `#rrggbb` · `#rrggbbaa` · `rgb()`/`rgba()` · `hsl()`/`hsla()` · `hsb()`/`hsv()` ·
`transparent`, each in both the comma and the space syntax.

- **Named colours are NOT supported.** `parseColor("red")` returns `null` and dev-warns. 148 keywords
  is a table shipped to every consumer of a picker that never emits one, and resolving them properly
  needs the DOM — which would cost the module its SSR-safety. It is the one limit a caller doing
  `parseCss(row.brand_color)` can hit.
- **`parseCss` parses gradients only in the narrow form `toCss` emits** — `<n>deg` or `from <n>deg`
  followed by colour-and-percentage stops. Four shapes are refused **by name** rather than mis-parsed,
  each with a warning saying which one it was: a keyword direction (`to bottom right`), an
  interpolation hint (`in oklab`), a radial shape or position (`circle at 30% 40%`), and a
  bare-percentage colour hint between two stops. A stop written in any notation `parseColor` reads is
  accepted, commas inside it included.
- **A round trip through `radial` or `diamond` normalises the angle to 0**, because neither carries one
  in CSS. The value can hold an angle those types do not render; the string cannot.

### Placing the panel

`ColorPicker` draws no surface and takes no `padding` of its own — a second owner of a gutter the host
already owns. Give it a box with **`padding="none"`**:

```tsx
<Card padding="none" className="w-80"><ColorPicker … /></Card>
<Popover padding="none" size="panel"><ColorPicker … /></Popover>
```

Inside a Popover that is **required rather than tidy**: the body is a real scroll container, so a
`-mx-4` row grows `scrollWidth` and loses its left half past the scroll origin, and an outsetting
`after:-inset-x-4` is clipped by the same box. Both bleed hacks are mechanically impossible, so the
gutter has to not exist. A padded host is reported by a dev-mode warning — the mistake lives entirely
in the caller's JSX, so nothing about it is visible in the panel's own markup.

### Saving a swatch — the list is yours, always

`swatches` is **controlled and the panel holds no draft**: it never inserts, never dedupes and never
remembers a press. `onAddSwatch(color)` reports the click with the colour in force, and that is the
whole contract — so a colour is on screen if and only if it is in the array you passed.

That makes "don't show it until the server has it" the caller's default, not a feature to ask for.
The recommended shape re-reads rather than patches, so the grid cannot hold a colour the server does
not — a rejected save leaves it byte-identical, with nothing to roll back:

```tsx
async function addSwatch(color: string) {
  if (swatches.includes(color) || flight) return;
  setFlight(color);

  const res = await fetch("/api/palette", { method: "POST", body: JSON.stringify({ color }) });
  if (!res.ok) {
    setFlight(null);
    setError("Could not save that colour."); // nothing was rendered, so there is nothing to undo
    return;
  }

  setSwatches(await fetch("/api/palette").then((r) => r.json())); // REPLACE, never patch
  setFlight(null);
}

<ColorPicker value={value} onValueChange={setValue} swatches={swatches} onAddSwatch={addSwatch} addingSwatch={flight !== null} />;
```

`addingSwatch` is the one part of this the caller cannot express from outside. Withholding
`onAddSwatch` while a request is out **removes the button** rather than disabling it — a control that
vanishes under the cursor — so the flag spins Add and refuses the second press for the whole flight,
the refetch included. An optimistic insert is still perfectly legal (put the insert before the
`await` and filter it back out on failure); it is just the order that has a flicker to undo.

### Saved gradients

A gradient tab has its own saved row, on its own prop — `gradientSwatches` on `<ColorPicker>`,
`swatches` on `<GradientPicker>` — and the same controlled contract as the colour one: the panel
inserts nothing, dedupes nothing and remembers no press.

**A second list rather than a wider `swatches`, because the two are different things.**
`ColorSwatch.color` is one colour; a saved gradient is a whole VALUE — type, angle and every stop —
and those four fields together are what a person recognises as "the sunset one". Flattening a ramp to
a colour would name the swatch after a stop it does not look like. The chip has a different **shape**
for the same reason: a colour is a dot, a gradient is a bar. Nothing about a colour is directional,
while a ramp has a direction and two ENDS — and a circle crops both.

```tsx
const SUNSET = {
  kind: "gradient",
  type: "linear",
  angle: 90,
  stops: [
    { color: "#f79009", offset: 0 },
    { color: "#f04438", offset: 1 },
  ],
} satisfies GradientValue;

<ColorPicker
  value={value}
  onValueChange={setValue}
  swatches={colors} // the colour list, on the Solid tab
  gradientSwatches={[{ gradient: SUNSET, label: "Sunset" }]} // the ramp list, on the Gradient tab
  onAddGradientSwatch={(gradient) => save(gradient)}
/>;
```

Three things worth knowing before you store them:

- **Matching is on the canonical CSS** (`toCss` after sorting the stops), not on object identity. A
  swatch declared end-first still lights up for the gradient it produced, and a stop at 33.3% matches
  one at 33.4% — below what the chip can draw. Two `radial`s differing only in angle also match,
  because CSS gives a radial no angle and they paint identically.
- **A `var()` inside a stop works, but only as far as a colour can go.** It paints natively and
  resolves through the same probe a colour swatch uses; it simply lands in the value as hex, because
  `GradientStop.color` promises hex and every stop row below it reads that. If ONE stop resolves to
  nothing real, the whole swatch is refused rather than half-emitted.
- **There is no `token` in the pick `meta` here** — only the `label`. A ramp has many colours and no
  single reference to echo, so the theme axis a stored solid token buys you (`--color-utility-blue-700`
  repainting in dark) has no gradient analogue. Store the ramp, or store your own name for it.

## Props

### `ColorPicker`

| Prop                   | Type                                                      | Default        | Notes                                                                                                                                                                                                                                                                                             |
| ---------------------- | --------------------------------------------------------- | -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `value`                | `ColorPickerValue`                                        | — _(required)_ | The staged value. The active tab is `value.kind`.                                                                                                                                                                                                                                                 |
| `onValueChange`        | `(value: ColorPickerValue, meta?: ColorPickMeta) => void` | — _(required)_ | Fires on every drag frame. There is no `onValueCommit` — see [Fixed by design](#fixed-by-design-what-we-deliberately-do-not-expose). `meta` is present **only** on a swatch pick — see [Token swatches](#token-swatches).                                                                         |
| `formats`              | `readonly ColorFormat[]`                                  | all five       | Which notations the value row offers, in order. **One entry renders a static label, not a dropdown** — one option is not a choice — and pins the row's shape.                                                                                                                                     |
| `alpha`                | `boolean`                                                 | `true`         | The alpha track **and** the opacity segment, together. `false` pins `a = 1`, so the picker can never emit a translucent value even from a typed one.                                                                                                                                              |
| `modes`                | `readonly ColorKind[]`                                    | `["solid"]`    | Which tabs EXIST — a **capability** list, never a selection. Fewer than two renders no strip at all.                                                                                                                                                                                              |
| `eyedropper`           | `boolean`                                                 | `true`         | Render the screen-sampling button **where the browser supports it**. Chromium-only today; absent elsewhere, never disabled.                                                                                                                                                                       |
| `swatches`             | `readonly (string \| ColorSwatch)[]`                      | —              | Saved-colour shortcuts. `undefined` drops the whole section; `[]` renders its empty message. Persistence is the caller's — a preference the server must render is a cookie. A `{ color, label }` may name a **`var()`** — a theme token or the app's own; see [Token swatches](#token-swatches).  |
| `onAddSwatch`          | `(color: string) => void`                                 | —              | Adds the "Add" affordance. Without it the grid stays selectable, it just cannot grow.                                                                                                                                                                                                             |
| `addingSwatch`         | `boolean`                                                 | `false`        | A save is in flight: Add spins and stops taking presses. `swatches` is controlled and `onAddSwatch` only reports the press, so the ORDER (optimistic or after the round trip) is yours — this is only the affordance, which the caller cannot express by withholding a handler that would vanish. |
| `gradientSwatches`     | `readonly (GradientValue \| GradientSwatch)[]`            | —              | Saved GRADIENTS, on the Gradient tab. A **second list**, not a wider `swatches` — see [Saved gradients](#saved-gradients).                                                                                                                                                                        |
| `onAddGradientSwatch`  | `(gradient: GradientValue) => void`                       | —              | Adds "Add" to that section, reporting the gradient in force.                                                                                                                                                                                                                                      |
| `addingGradientSwatch` | `boolean`                                                 | `false`        | That save is in flight. Same contract as `addingSwatch`.                                                                                                                                                                                                                                          |
| `labels`               | `ColorPickerLabels`                                       | —              | Per-instance copy override; wins over `<JenosizeUIProvider labels>`.                                                                                                                                                                                                                              |
| `className`            | `string`                                                  | —              | Layout and spacing only, merged via `cn()`.                                                                                                                                                                                                                                                       |

### `ColorInput`

**Moved — see [`color-input.md`](./color-input.md).** It is a Field control first: it renders
`FieldFrame` + `FieldShell` and owes the whole shared frame contract that `pnpm field:check` gates,
which is a different contract from this panel's. So it lives in `src/components/color-input/` with
its own spec and its own subpath (`jenosize-ui/color-input`), the way `DateInput` sits beside the
`date-picker` family rather than inside it. Every panel prop below is passed straight through to it.

### `GradientPicker`

| Prop            | Type                                                   | Default        | Notes                                                                                                                                         |
| --------------- | ------------------------------------------------------ | -------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `value`         | `GradientValue`                                        | — _(required)_ | The gradient half of the union — `{ kind, type, angle, stops }`. This component never edits a solid.                                          |
| `onValueChange` | `(value: GradientValue, meta?: ColorPickMeta) => void` | — _(required)_ | Fires on every drag frame, exactly as the solid body does. `meta` is present **only** on a saved-gradient pick, and carries only its `label`. |
| `alpha`         | `boolean`                                              | `true`         | Each stop's opacity segment.                                                                                                                  |
| `swatches`      | `readonly (GradientValue \| GradientSwatch)[]`         | —              | Saved-gradient shortcuts. `undefined` drops the section; `[]` renders its empty message. See [Saved gradients](#saved-gradients).             |
| `onAddSwatch`   | `(gradient: GradientValue) => void`                    | —              | Adds the "Add" affordance, reporting the gradient in force.                                                                                   |
| `addingSwatch`  | `boolean`                                              | `false`        | A save is in flight: Add spins and stops taking presses. As `ColorPicker`.                                                                    |
| `labels`        | `ColorPickerLabels`                                    | —              | Per-instance copy override — the same scope the whole family reads.                                                                           |
| `className`     | `string`                                               | —              | Layout and spacing only, merged via `cn()`.                                                                                                   |

**There is no `formats` here, deliberately.** A stop row shows ONE colour and accepts any notation the
parser reads; the format dropdown is a property of the whole picker, chosen once beside the solid body,
and repeating it per stop would be five copies of one decision with nowhere to put the control.

### `ColorSwatchPicker`

| Prop            | Type                                            | Default        | Notes                                                                                                                                                                 |
| --------------- | ----------------------------------------------- | -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `swatches`      | `readonly (string \| ColorSwatch)[]`            | — _(required)_ | The colours on offer. The grid IS the component. A `{ color, label }` may name a **`var()`** — a theme token or the app's own; see [Token swatches](#token-swatches). |
| `value`         | `string`                                        | —              | Any CSS colour, not only one of `swatches`. A `var()` is accepted here too and is displayed **resolved**.                                                             |
| `defaultValue`  | `string`                                        | `swatches[0]`  | Read once. A var-backed first swatch works: the value is resolved on the way IN, never rewritten after mount.                                                         |
| `onValueChange` | `(color: string, meta?: ColorPickMeta) => void` | —              | Fires in both controlled and uncontrolled modes. `meta` only on a swatch pick.                                                                                        |
| `preview`       | `boolean`                                       | `true`         | The 128px colour preview with the hex overlaid.                                                                                                                       |
| `swatchSize`    | `"sm" \| "md"`                                  | `"md"`         | Chip diameter — 16px / 20px.                                                                                                                                          |
| `formats`       | `readonly ColorFormat[]`                        | all five       | As `ColorPicker`.                                                                                                                                                     |
| `alpha`         | `boolean`                                       | `true`         | The opacity segment in the value row.                                                                                                                                 |
| `labels`        | `ColorPickerLabels`                             | —              | Per-instance copy override.                                                                                                                                           |
| `className`     | `string`                                        | —              | Layout and spacing only, merged via `cn()`.                                                                                                                           |

### `ColorPalettePicker`

| Prop            | Type                                            | Default   | Notes                                                                                                                                                        |
| --------------- | ----------------------------------------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `palette`       | `readonly (readonly string[])[]`                | `[]`      | Rows of colours as one clipped block. **The library ships the renderer, never the colour data.** Plain strings only — see [Token swatches](#token-swatches). |
| `value`         | `string`                                        | —         | Any CSS colour, not only a cell.                                                                                                                             |
| `defaultValue`  | `string`                                        | `#000000` | Read once.                                                                                                                                                   |
| `onValueChange` | `(color: string, meta?: ColorPickMeta) => void` | —         | Fires in both controlled and uncontrolled modes. `meta` only on a swatch pick.                                                                               |
| `formats`       | `readonly ColorFormat[]`                        | all five  | As `ColorPicker`.                                                                                                                                            |
| `alpha`         | `boolean`                                       | `true`    | The labelled **Opacity** track and the value row's segment, together.                                                                                        |
| `swatches`      | `readonly (string \| ColorSwatch)[]`            | —         | The saved section under the grid. A `{ color, label }` may name a **`var()`** — a theme token or the app's own; see [Token swatches](#token-swatches).       |
| `onAddSwatch`   | `(color: string) => void`                       | —         | Adds the "Add" affordance to that section.                                                                                                                   |
| `addingSwatch`  | `boolean`                                       | `false`   | As `ColorPicker`: Add spins and stops taking presses while the caller's save is out.                                                                         |
| `labels`        | `ColorPickerLabels`                             | —         | Per-instance copy override.                                                                                                                                  |
| `className`     | `string`                                        | —         | Layout and spacing only, merged via `cn()`.                                                                                                                  |

### `ColorSlider`

| Prop                     | Type                      | Default        | Notes                                                                                                         |
| ------------------------ | ------------------------- | -------------- | ------------------------------------------------------------------------------------------------------------- |
| `channel`                | `"hue" \| "alpha"`        | — _(required)_ | `hue` runs 0–360 degrees; `alpha` runs 0–1.                                                                   |
| `value` / `defaultValue` | `number`                  | `0` / `1`      | Hue rests at red, alpha rests opaque.                                                                         |
| `onValueChange`          | `(value: number) => void` | —              |                                                                                                               |
| `baseColor`              | `string`                  | —              | The colour the alpha ramp fades. **Required for `channel="alpha"`** (dev-warns without it).                   |
| `swatch`                 | `boolean`                 | `true`         | The leading colour chip.                                                                                      |
| `readout`                | `boolean`                 | `true`         | The trailing `259°` / `100%` value. Independent of `swatch` — both on is meaningful, so they are not a union. |
| `disabled`               | `boolean`                 | `false`        | Refuses pointer and key input, and drops to 50%.                                                              |
| `labels`                 | `ColorPickerLabels`       | —              | Per-instance copy override.                                                                                   |
| `className`              | `string`                  | —              | Layout and spacing only, merged via `cn()`.                                                                   |

## Token swatches

**A swatch may be a `var()` — a house token or the app's own — and both are the SAME mechanism.** The
library ships the grid and never the colour data, so "our tokens" is not a case the component knows
about; it is a custom property the caller happened to name.

**Spell a house colour with [`token()`](./chart.md#the-palette), never by hand.** `token("brand-600")`
returns `"var(--color-brand-600)"` from a **generated closed union** emitted from `theme.css` and gated
by `pnpm tokens:check`, so a name that does not exist is a **type error**. Hand-written it is not:
`var(--color-brnad-600)` is valid CSS that throws nothing, warns nothing and fails no gate — the
declaration is simply invalid at computed-value time and the element keeps its inherited colour. That is
the whole reason `token()` exists, and a swatch is exactly the "a colour as a VALUE rather than a class"
case it was written for.

```tsx
<ColorPicker
  value={value}
  onValueChange={(next, meta) => {
    setValue(next);
    // `meta` is present ONLY on a swatch pick. Store `meta.token` and the colour follows the theme;
    // store `next` and you have a hex, which is correct today and wrong in dark forever.
    if (meta?.token !== undefined) rememberToken(meta.token);
  }}
  swatches={[
    { color: token("brand-600"), label: "Brand" },
    { color: token("utility-blue-700"), label: "Info" },
    { color: "var(--brand-hero)", label: "Hero" }, // the app's own, declared anywhere above the picker
    "#f04438", // a literal is still just a string
  ]}
/>
```

**`ColorSwatch.color` is typed `string`, and that is not a lapse from the closed-set rule.** A house
colour has a checked spelling (`token()`), but the app's OWN properties — `var(--brand-hero)` — are in
the app's namespace and no union of ours could enumerate them, so the _type_ has to stay open while the
_idiom_ is `token()`. This is the same split the chart family already ships: `palette` is
`readonly string[]` and every call site and doc spells a house colour with `token()`. `AGENTS §4`'s
escape hatch is taken accordingly — `color` is in `OPEN_BY_DESIGN` with that reason, and the dev-mode
warning the policy asks for is the resolver's ("could not be resolved to a color"), which fires on
exactly the silent-failure case a hand-written `var()` produces.

**The value stays canonical hex.** A `var()` in `value.color` would reopen every invariant in
`src/lib/color-value.ts` — the 8-bit echo guard, the 1% alpha quantisation, the five display notations,
`toCss`/`parseCss` — and the hex/rgb/hsl/hsb dropdown means nothing for a reference. So the REFERENCE
travels on its own channel (`onValueChange`'s second argument) and the colour travels as it always did.
A caller who ignores the second argument sees no change at all.

**Why the channel is worth having:** `--color-utility-blue-700` already resolves to `blue-700` in light
and `blue-300` in dark, with no `.dark` rule of the caller's. A stored NAME repaints for dark; a stored
hex is the one thing a stylesheet can never repaint. That is the same reasoning
`docs/components/rich-text-editor.md` records for its colour marks.

| Job                               | Who does it                               | Needs JavaScript?                                          |
| --------------------------------- | ----------------------------------------- | ---------------------------------------------------------- |
| **Painting** the chip             | CSS, from the caller's own string         | **No** — `background: var(--brand-hero)` resolves natively |
| **Matching** it against the value | `src/components/color-picker/swatches.ts` | Yes — a probe, once per colour                             |
| **Announcing** it                 | the swatch's own `label`                  | No                                                         |

That split is why an unresolved chip still **looks** right: resolution only ever buys the selected
outline and the announced hex. The probe is a plain `useEffect`, so at worst one paint goes by with a
token chip un-outlined; the CLICK path never waits for it (it probes on a cache miss), so a pick is
never dropped for being early.

**Resolution is three tiers, cheapest first.** A literal is parsed by the pure module and touches no
DOM at all — a picker not using this feature behaves exactly as it did. A `var()` goes to a
zero-sized probe appended inside the picker (**inside**, because a custom property can be declared on
any ancestor and a var scoped to the panel's own wrapper only resolves where the swatch lives). If the
computed value is a notation the pure parser refuses — which includes eight of our OWN roles, since
`bg-ghost-hover` · `bg-selected` · `bg-selected-hover` · `bg-overlay` · `bg-overlay-soft` are
`color-mix(in oklab, …)` and `fg-on-color` · `border-on-color` are `oklch()` — it goes to a 1×1
canvas readback. That is deliberately **not** more colour maths: an oklab→sRGB conversion with gamut
mapping would be a second opinion about a colour the browser has already decided.

Measured in Chromium rather than assumed: `oklch(0.5 0.2 30)` computes to **itself** and
`color-mix(in oklab, #000 4%, transparent)` computes to `oklab(0 0 0 / 0.04)`, so the canvas tier is
load-bearing. The canvas composites the colour over **black and over white and solves** rather than
reading it once with its own alpha — a canvas stores 8-bit _premultiplied_ pixels, so the one-pass form
returns `rgb(253, 255, 255)` for half-opaque white, and two units on one channel is invisible in the
chip and fatal to the match (`sameColor` compares bytes, so the chip would silently never light up).

**A bare CSS colour name resolves here even though `parseColor` refuses one.** `red` →
`rgb(255, 0, 0)`, `rebeccapurple` → `rgb(102, 51, 153)`: the browser does the reading, not us, so a
swatch may be a keyword even though a _typed_ value may not. Only a string the CSSOM rejects outright
(`not-a-color`) and an undefined custom property actually fail.

**A resolution that fails is reported, never guessed.** An undefined custom property (`var(--typo)`) and
a string the CSSOM refuses outright (`not-a-color`) both produce a dev warning and a chip that stays in
the grid, paints whatever CSS makes of it, and cannot be picked — writing the raw string into the value
would poison it, since `parseColor` refuses a `var()` and the panel would jump to black. Both probes are
run against two different sentinels and compared, because both fail SILENTLY otherwise: an invalid
`style.color` assignment is ignored by the CSSOM (so the probe would inherit the surrounding text's
colour) and an unsupported canvas `fillStyle` keeps the previous one.

**A named CSS colour is the one asymmetry, and it is deliberate.** `parseColor` refuses `red` by design
(148 keywords is a table this library will not ship to a consumer of a picker that never emits one), so
it is not a legal `value.color` — but the BROWSER resolves it, so the probe reads it back as
`rgb(255, 0, 0)` and a `red` SWATCH is pickable, emitting the hex it resolved to. That is the correct
end state either way: a swatch is an offer the browser paints, and the value stays canonical hex.

**The cache is cleared on a theme flip**, watched as a `class` / `data-theme` change on `<html>`. A var
the app changes for another reason — a live brand switcher writing `documentElement.style` — is not
observed: there is no event for "a custom property changed", and polling the cascade would be worse
than the staleness.

**Three deliberate limits.**

- **`ColorPalettePicker.palette` stays plain strings.** A tessellated ramp is bulk colour data laid out
  by row length; named objects there would be a second spelling of the same thing in the one place
  where the compact form is the readable one. Its `swatches` (the saved row) takes the full shape.
- **`ColorInput` accepts token swatches but reports no `meta`.** Under `commit="confirm"` the emission
  belongs to Apply rather than to the pick, so a "which swatch" report would arrive attached to a
  different gesture; under `"instant"` it would arrive once per drag frame. Use `<ColorPicker>` directly
  where the emission IS the pick.
- **An unlabelled literal is announced in the caller's OWN spelling** (`#7F56D9`, not the canonical
  `#7f56d9`), exactly as before. Only a var-backed chip falls through to its resolved hex.

## Variants

There is no `variant` and no `size` on the panel — it is a panel, not a bar control, and `className`
bounds it. The axes that do vary:

| Axis         | Members                       | Where                                   |
| ------------ | ----------------------------- | --------------------------------------- |
| `format`     | hex · rgb · css · hsl · hsb   | the value row, display only             |
| `commit`     | instant · confirm             | `ColorInput`                            |
| `size`       | sm · md · lg                  | `ColorInput`'s bar                      |
| `swatchSize` | sm (16px) · md (20px)         | `ColorSwatchPicker`, and the saved grid |
| `channel`    | hue · alpha                   | `ColorSlider`                           |
| `modes`      | solid _(· gradient, phase 2)_ | the strip                               |

## States

| State           | Treatment                                                                                                           |
| --------------- | ------------------------------------------------------------------------------------------------------------------- |
| rest            | 20px thumb, 3px white border, `shadow-md`; the plane and both tracks carry a 0.5px `border-on-color` inset ring.    |
| hover           | `cursor-grab` on a thumb, `cursor-pointer` on a track.                                                              |
| dragging        | `cursor-grabbing` via `data-dragging`. **Escape cancels the drag without closing an enclosing Popover.**            |
| focus-visible   | a 2px offset `focus-ring` **outline** on the thumb, so it sits outside the circle rather than eating the well.      |
| selected swatch | `outline-2 outline-offset-2` in **the swatch's own colour** — which is why the colour travels as a custom property. |
| invalid value   | the value segment's edge goes `error_subtle` and the input reports `aria-invalid`; the thumbs do not move.          |
| disabled        | `ColorInput`'s trigger cannot open; `ColorSlider` drops to 50% and refuses pointer and key input.                   |
| empty           | `palette={[]}` and `swatches={[]}` both render "No colors to choose from" rather than an empty box.                 |

### Three defects designed out, not patched

1. **The black corner keeps the hue.** `rgb→hsv` is undefined at `s = 0` and at `v = 0` — which is why
   a naive picker snaps to red in the black corner and cannot get back. HSVA is the master while the
   panel is mounted, so dragging `v → 0` changes `v` and nothing else; the sticky lives inside `hsva`
   itself rather than in a second ref that could disagree with the rendered rail.
2. **Typing does not move the thumbs.** The re-derive is gated on 8-bit-RGBA **inequality**, so a value
   the panel just emitted coming back around is a numeric no-op — and the value row keeps a local text
   buffer, so `#f0` stays `#f0` instead of being rewritten mid-word.
3. **No rounding drift.** `hsva` holds floats and is never reconstructed from its own 8-bit projection,
   so `hsv → rgb → hsv` is never evaluated per render. A free consequence: a slow controlled parent
   cannot make a thumb stutter — the echo guard is also the performance story.

### The gradient body

- **The angle has ONE owner: `value.angle`.** The two endpoint handles are a VIEW of it — their
  positions are derived — and a way to set it: a drag reports a point, which becomes an angle. Storing
  the points as well would let the two disagree about a gradient that is 45° in one of them.
- **Switching Solid → Gradient seeds TWO opaque colours** — the solid the user had, plus the same
  colour one **60° hue turn** round at the same saturation, value and **alpha** (`convertKind`,
  `src/lib/color-value.ts`). A colour with no hue to turn — a grey, or a near-black where a turned hue
  cannot be seen for want of light — steps **value** away from whichever end it sits at instead
  (`#808080 → #151515`, `#000000 → #6b6b6b`). The far stop used to be that same colour at alpha `00`,
  which meant the first gradient anyone ever saw read as one colour dissolving rather than as a ramp;
  fading out is now something a caller asks for by writing an 8-digit hex stop. 60° is deliberate:
  it is analogous, so the second colour still visibly comes from the first, where the complement
  (180°) reads as a colour the user never chose. The conversion is one-way — the picker STASHES the
  tab it leaves, so coming back never re-seeds.
- **The stop list is kept SORTED in state**, because a stop's offset is its identity on the rail. A
  thumb dragged past its neighbour has genuinely become the later stop; any other model carries a
  second ordering the rail then contradicts.
- **A press on empty rail adds a stop in the colour the ramp ALREADY shows there** (`sampleStops`
  interpolates between the neighbours). Taking the nearest stop's colour instead adds a red stop in the
  middle of a red→blue ramp, where the eye is looking at purple — so the click visibly changes the
  gradient it was supposed to leave alone.
- **The rail paints at `90deg` regardless of the real angle.** It shows the ramp, not the direction;
  the area above it is what the direction is for, and turning the rail with the gradient would run a
  180° gradient's stops right-to-left against their own offsets.
- **Reverse flips the ramp and leaves the angle alone** — rotating 180° instead is a different edit,
  and the direction area already offers it.
- **Two stops is the minimum, and the remove control is ABSENT there rather than disabled.** The type
  cannot express "≥ 2 after a removal", so `AtLeastOne` has nothing to enforce; Delete/Backspace on a
  focused stop is a no-op at the minimum, and a caller who passes fewer than two gets a dev warning.
- **The angle guide is an SVG stroke, not a rule.** `docs/rule-policy.md` is explicit that a
  `background-image` gradient cannot follow an arbitrary angle, so a dashed guide at 37° is one of the
  permanently-out cases rather than an oversight.
- **`diamond` has no CSS primitive.** `toCss` emits a `radial-gradient` with a `closest-side` shape —
  the standard approximation, and the shape a design tool exports it as. `parseCss` reads that
  `closest-side` back as `diamond`, which is the only reason the two are distinguishable on the way in.

## Tokens used

| Token                                                                      | Where                                                                                    |
| -------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| **`--color-fg-on-color`** _(new)_                                          | the gradient picker's dashed angle guide — constant white at 50%, on the user's gradient |
| **`--color-border-on-color`** _(new)_                                      | the 0.5px/1px hairline on the plane, both tracks, every swatch and the preview           |
| `bg-primary` · `text-primary` / `-secondary` / `-tertiary` / `-quaternary` | the panel's rows, headings, hints and the placeholder                                    |
| `border-fg-white` · `shadow-md`                                            | the thumb                                                                                |
| `outline-focus-ring` · `outline-error_subtle`                              | focus and the invalid value segment                                                      |
| `text-fg-white` / `text-primary`                                           | the swatch preview readout, **picked by luminance**                                      |
| `ring-1 ring-primary ring-inset` (via `controlBoxClasses`)                 | the joined value + opacity segments                                                      |
| `shadow-xs`                                                                | the value row's wrapper — the shadow is on the WRAPPER, not each segment                 |

**Both `on-color` roles are CONSTANT, with no `.dark` pairing** — `--color-border-on-color` is
`oklch(0 0 0 / 0.10)` and `--color-fg-on-color` is `oklch(1 0 0 / 0.5)`**, the same
posture `bg-overlay`holds for the modal scrim.`border-secondary_alt`is that exact value in light and
then goes **opaque`neutral-800`** in dark — it would ring a bright yellow swatch in grey. An edge on
an arbitrary colour must read against the swatch, not the page.

Two literals are annotated `raw-ramp-ok` and are correct: the **hue wheel** (`#f00 … #f00`) and the
**transparency checkerboard** (`#ccc`/`#fff` at 8px). Both are conventions rather than colour roles — a
checkerboard that inverted in dark would stop reading as "transparent", which is the one thing it is
there to say.

## Accessibility

- The plane and both tracks are `role="group"` wrapping a `role="slider"` thumb with
  `aria-valuemin` / `-max` / `-now` / `-valuetext` and an `aria-label` from the label layer. The plane
  announces **both axes** (`"Saturation 60%, brightness 85%"`), because one number cannot say where a
  2-D thumb is.
- **Keyboard:** ←/→ (and ↑/↓ on a 1-D track) step by 1; Page Up/Down by 10; Home/End jump to the ends.
  Hue **clamps rather than wraps**, so `aria-valuenow` stays monotonic. The handler calls
  `preventDefault()` — without it an arrow would scroll the Popover body out from under the thumb.
- **A grid is ONE tab stop.** Both swatch grids are `role="listbox"` with `role="option"` cells and
  roving focus; the palette's is 2-D, so ↑/↓ move a whole row.
- **Escape while dragging cancels the drag only.** The guard listens on the document in the **capture**
  phase and stops propagation, because Base UI's dismiss listens in the bubble phase — without it, Esc
  mid-drag would cancel the drag _and_ close the picker. Only while a gesture is live.
- `ColorInput`'s trigger announces the label **and** the current colour; `required` travels in the
  accessible **name**, because `aria-required` is illegal on `role="button"`. The hidden input carries
  the real `required` for form validity.
- **The preview readout picks its tone from the swatch's WCAG luminance**, at the crossover of the two
  contrast ratios. The reference hard-codes white there, which fails on anything pale — and because the
  background is runtime data rather than a token pair, `pnpm contrast` cannot catch it. A deliberate
  departure, not a fidelity slip.
- **The eyedropper is omitted where unsupported, never disabled.** A disabled control with no
  explanation is worse than no control. Cancelling a sample rejects, and that rejection is swallowed —
  an unhandled rejection in a picker is a console error the consumer cannot fix.

## Fixed by design (what we deliberately do NOT expose)

- **No `trigger` prop on the picker.** A custom trigger is the caller composing `<Popover trigger>` +
  the panel. Staging is a picker concern; the trigger is yours. (`DatePicker` / `DateCalendar` set the
  precedent.)
- **No `tab` / `mode` / `defaultTab` / `onTabChange`.** The active tab is `value.kind`. A `mode` prop
  beside `value` is two channels answering one question, and they can contradict — `mode="solid"` with
  a gradient value has no right resolution. What the picker takes is `modes`, a **capability** list.
- **No `onValueCommit`.** It would be dead under `commit="confirm"`, where Apply _is_ the commit.
  `commit` already answers "when does a change reach me". Throttling a live drag is the app's.
- **`value` is NOT generic over `swatches` / `palette`.** The value row can type any CSS colour, so
  those arrays are shortcuts rather than the value's domain — threading `NoInfer<S[number]>` would make
  the component's own documented behaviour a type error. Nothing selected is a normal state.
- **No built-in palette.** `palette` defaults to `[]`. Shipping 187 literal hexes inside
  `src/components/**` is an opinion this library does not hold.
- **No `size` on the panel.** It is a panel, not a bar control; `className` bounds it.
- **No Image tab, no colour-blindness simulation, no `oklch`/`lab` formats.** Out of scope.
- **A gradient value with `modes={["solid"]}`** dev-warns, renders `stops[0]` as a solid, and **emits
  nothing** until the user edits. It cannot silently edit the first stop (that rewrites the caller's
  value shape on the first change) and it cannot render a tab that does not exist.

## Deviations from the reference, on the record

| Theirs                                               | Ours                                                 | Why                                                                                                                                    |
| ---------------------------------------------------- | ---------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `rounded-2xl` + `shadow-xl` panel of its own         | `<Popover>`'s `POPUP_SURFACE`                        | AGENTS §8 — consistency inside the library outranks resemblance, and a second floating-surface recipe is what `surface.ts` prevents.   |
| body gutter `p-5`                                    | `p-4`                                                | `SURFACE_PADDING` is the house scale, and the strip must line up with the Cancel/Apply footer beneath it.                              |
| `text-white` readout on the swatch preview           | luminance-picked                                     | white on a pale user colour fails contrast (see Accessibility).                                                                        |
| strip baseline is a `::before`, flush                | `ruleEdge("line", "bottom")`, an `::after` 1px below | the rule vocabulary is one paint for every seam; with `variant="pill"` (which has no baseline of its own) the difference is invisible. |
| readout is `shrink-0` and nothing more               | width-floored (`w-9` / `w-10`) + `tabular-nums`      | an auto-width readout widens `9°` → `359°`, shrinks the `flex-1` track, and slides the thumb out from under the pointer mid-drag.      |
| hidden `<input type="range">` per thumb (React Aria) | `role="slider"` on the thumb                         | inside `ColorInput` that would put three or four extra form controls inside one `Field.Root`.                                          |

## Do / Don't

- **Do** place the panel with `padding="none"`. **Don't** pad the host and expect the rows to line up.
- **Do** hold the value as the union and cross to a string with `toCss` at your storage boundary.
  **Don't** store the display notation — `format` is display only.
- **Do** pass `swatches` from your own persistence (a cookie, a row in a table). **Don't** expect the
  component to remember them; `localStorage` is invisible to `renderToString`.
- **Do** use `commit="confirm"` where a change is expensive to undo. **Don't** add your own Apply
  button around `commit="instant"` — that is two owners of one decision.
- **Do** name the alpha base `baseColor`. **Don't** reach for `<ColorSlider channel="alpha">` without
  it: an alpha ramp with no colour to fade is a checkerboard under black, which reads as a bug.
