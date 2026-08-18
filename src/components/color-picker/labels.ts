import type { LabelOverrides, LabelTable } from "../../lib/labels";

/**
 * Every string the colour family authors on the caller's behalf.
 *
 * Almost all of it is an accessible name or a live value readout — the half of a picker a sighted
 * user never sees and a screen-reader user has nothing BUT. The value texts are `Label<Ctx>`
 * functions rather than a `{token}` grammar, and their ctx carries already-FORMATTED display strings
 * (`"62%"`, `"259"`), never numbers: rounding and percent notation are the component's decision, and
 * the label only reorders words.
 */
export const COLOR_PICKER_LABELS = {
  /** The saturation plane, and the two tracks. */
  area: "Saturation and brightness",
  hue: "Hue",
  alpha: "Alpha",
  /** A track that edits opacity as its OWN subject rather than as a colour's channel. */
  opacity: "Opacity",

  /** The Solid / Gradient strip. A single mode renders no strip, so these appear together. */
  mode: "Color type",
  solid: "Solid",
  gradient: "Gradient",

  /** The value row. */
  format: "Color format",
  value: "Color value",
  alphaPercent: "Opacity percentage",
  eyedropper: "Pick a color from the screen",

  /** `<ColorInput>` — the bar, and the staged footer under `commit="confirm"`. */
  placeholder: "Select color",
  openPicker: "Select color",
  required: "required",
  cancel: "Cancel",
  apply: "Apply",

  /** The gradient body: the direction area, the type row, and the stop list. */
  direction: "Gradient direction and stops",
  gradientType: "Gradient type",
  typeLinear: "Linear",
  typeRadial: "Radial",
  typeAngular: "Angular",
  typeDiamond: "Diamond",
  reverse: "Reverse gradient",
  stops: "Stops",
  stopRail: "Gradient stops",
  addStop: "Add",
  stopOffset: "Stop position",
  /** Each endpoint handle and each rail thumb names the stop it moves. */
  stopAt: (c: { percent: string }) => `Gradient stop at ${c.percent}`,
  removeStop: (c: { percent: string }) => `Remove the stop at ${c.percent}`,

  /** The swatch grid and its header. */
  saved: "Saved",
  add: "Add",
  swatches: "Color swatches",
  emptyPalette: "No colors to choose from",

  /* The saved-GRADIENT grid, on the gradient tab. It reuses `saved` and `add` — the two sections are
   * one idea in two places and never appear together — but the listbox, the empty line and the two
   * names below are its own: "No colors to choose from" is false in front of a row of ramps, and a
   * ctx called `color` carrying `linear-gradient(…)` would be a lie the translator has to work around. */
  gradientSwatches: "Gradient swatches",
  emptyGradients: "No gradients to choose from",

  /* Holes ⇒ a `Label<Ctx>` function, never a `{token}` grammar: a grammar cannot express a plural,
   * and `Intl` belongs to the app. */
  areaValue: (c: { saturation: string; brightness: string }) => `Saturation ${c.saturation}, brightness ${c.brightness}`,
  hueValue: (c: { degrees: string }) => `${c.degrees} degrees`,
  alphaValue: (c: { percent: string }) => `${c.percent} opacity`,
  swatch: (c: { color: string }) => `Color ${c.color}`,
  addSwatch: (c: { color: string }) => `Save ${c.color}`,
  gradientSwatch: (c: { gradient: string }) => `Gradient ${c.gradient}`,
  addGradientSwatch: (c: { gradient: string }) => `Save ${c.gradient}`,
} satisfies LabelTable;

export type ColorPickerLabels = LabelOverrides<typeof COLOR_PICKER_LABELS>;
