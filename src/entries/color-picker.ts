// `ColorInput` is deliberately NOT re-exported here — it is its own component folder, its own spec
// and its own subpath (`jenosize-ui/color-input`), the same way `DateInput` sits beside the
// `date-picker` family rather than inside it. A subpath that exported a component from another
// folder is exactly the drift the split removed.
export * from "../components/color-picker/ColorPicker";
export * from "../components/color-picker/ColorSwatchPicker";
export * from "../components/color-picker/ColorPalettePicker";
export * from "../components/color-picker/ColorSlider";
export * from "../components/color-picker/GradientPicker";
// A swatch may be a `var()` reference; the pick reports which one through `onValueChange`'s second
// argument, while the value itself stays canonical hex. Use `token()` (`jenosize-ui/helper`) to spell a
// house colour — a hand-written `var(--color-…)` fails silently, which is why that helper exists.
export type { ColorPickMeta, ColorSwatch, GradientSwatch } from "../components/color-picker/swatches";
// The maths, exported beside the components: `toCss`/`parseCss` are the boundary a caller crosses to
// hold the value as a string, and `parseColor`/`formatColor` are what a form does with one.
export {
  COLOR_FORMATS,
  convertKind,
  formatColor,
  parseColor,
  parseCss,
  reverseStops,
  sampleStops,
  sortStops,
  toCss,
  toHex,
  type ColorFormat,
  type ColorKind,
  type ColorPickerValue,
  type GradientStop,
  type GradientType,
} from "../lib/color-value";
export type { ColorPickerLabels } from "../components/color-picker/labels";
