/* Every paint recipe the colour family shares, in ONE table.
 *
 * The posture `src/lib/rule.ts`, `src/lib/seamless.tsx` and `src/lib/overflow.ts` all hold: four
 * surfaces draw the same thumb and three the same track, so a second inlined copy is exactly the
 * defect those files exist to prevent. Internal — `src/components/avatar/shared.ts` is the
 * precedent; nothing here is exported from the package.
 */
import * as React from "react";

import { cn } from "../../lib/cn";
import { hueColor, sameColor, sampleStops, toCss, toHex, type Rgba } from "../../lib/color-value";

import { resolveGradientSwatch, sameGradient } from "./swatches";

import type { GradientValue } from "./GradientPicker";
import type { NormalizedGradientSwatch, NormalizedSwatch } from "./swatches";

/**
 * ONE thumb, four surfaces: the saturation area, the hue track, the alpha track and (phase 2) a
 * gradient stop.
 *
 * The 3px white edge is a real `border`, so the 20px box carries a 14px colour well — and the thumb
 * therefore OVERHANGS the 12px track by 4px top and bottom. That is intentional; it is what makes a
 * thumb on a hairline-thin rail look grabbable. Focus is an `outline`, so it sits outside the circle
 * rather than eating into the well the way an inset ring would.
 */
export const THUMB = cn(
  "absolute size-5 rounded-full border-[3px] border-fg-white shadow-md",
  "-translate-x-1/2 -translate-y-1/2 cursor-grab outline-none data-dragging:cursor-grabbing",
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
);

/** ONE track: hue, alpha, and (phase 2) the gradient stop rail. 12px tall, fully round. */
export const TRACK = "relative h-3 w-full cursor-pointer rounded-full ring-[0.5px] ring-inset ring-on-color";

/** The saturation / brightness plane. Square by construction — both axes are a channel. */
export const AREA = "relative aspect-square w-full shrink-0 rounded-lg ring-[0.5px] ring-inset ring-on-color";

/* The hue circle and the transparency checkerboard are CONVENTIONS, not colour roles. A semantic
 * token would invert them in dark — and a checkerboard that inverts stops reading as "transparent",
 * which is the one thing it is there to say. Same argument as QrCode's true black on true white. */

/* raw-ramp-ok: the sRGB hue circle is a colour wheel, not a palette */
export const HUE_PAINT = "linear-gradient(to right,#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00)";
/* raw-ramp-ok: a transparency checkerboard is a convention and must not invert in dark */
export const CHECKERBOARD = "repeating-conic-gradient(#ccc 0%,#ccc 25%,#fff 0%,#fff 50%) 50% center / 8px 8px";

/**
 * The saturation area's three layers, in `background` shorthand order — so the list reads
 * top-to-bottom: black rising from the floor, white sweeping in from the left, the pure hue beneath.
 */
export function areaPaint(h: number): string {
  return `linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, transparent), ${hueColor(h)}`;
}

/** The alpha ramp: the colour from fully transparent to fully opaque, over the checkerboard. */
export function alphaPaint(rgba: Rgba): string {
  const opaque = toHex({ ...rgba, a: 1 });
  return `linear-gradient(to right, ${toHex({ ...rgba, a: 0 })}, ${opaque}), ${CHECKERBOARD}`;
}

/** A flat colour over the checkerboard, so a translucent swatch reads as translucent. */
export function swatchPaint(color: string): string {
  // A GRADIENT is already a layer and goes over the checkerboard as-is. Wrapping it the way a flat
  // colour is wrapped would nest it — `linear-gradient(linear-gradient(…), …)` is not a colour, so
  // the whole declaration is dropped and the chip renders as bare checkerboard. That is exactly what
  // `ColorInput`'s trigger showed for a gradient value: not an error anywhere, just a swatch that
  // silently stopped painting the thing it names.
  if (color.includes("gradient(")) return `${color}, ${CHECKERBOARD}`;
  return `linear-gradient(${color}, ${color}), ${CHECKERBOARD}`;
}

/**
 * A swatch is TWO elements on purpose.
 *
 * The outer carries `--swatch-color` so the SELECTED outline can be the swatch's own colour; the
 * inner carries the fill and the hairline. One element cannot do both, because the outline has to
 * sit outside the hairline — which is also why the colour travels as a custom property rather than
 * only as a `background`.
 */
export const SWATCH_OUTER = "shrink-0 cursor-pointer rounded-full outline-none disabled:cursor-not-allowed";
// `block` is load-bearing, not tidiness: a `<span>` is inline, and width/height do not apply to an
// inline box — so inside the swatch button (a block, not a flex row) the fill collapsed to 0×0 and
// every saved swatch rendered as nothing. The other users of this constant happen to sit in flex
// rows, which blockifies them and hid the defect.
export const SWATCH_INNER = "block size-full rounded-full ring-1 ring-inset ring-on-color";
/**
 * **`outline-solid` is load-bearing, not decoration.** In Tailwind v4 a width utility paints through
 * `--tw-outline-style`, and `SWATCH_OUTER` sets that to `none` — so `outline-2 outline-offset-2
 * outline-(--swatch-color)` computed to `2px NONE <colour>` and the selected ring drew NOTHING, on
 * every colour swatch in the library, since the day it shipped. Silent by construction: the width and
 * the colour are both correct in devtools, and only the style says otherwise. Naming the style also
 * fixes it by tailwind-merge rather than by cascade order — the two utilities are one group, so
 * `outline-none` is dropped from a selected chip instead of racing it.
 */
export const SWATCH_SELECTED = "outline-solid outline-2 outline-offset-2 outline-(--swatch-color)";
export const SWATCH_SIZE = { sm: "size-4", md: "size-5" } as const;

export type SwatchSize = keyof typeof SWATCH_SIZE;

/** What a chip is standing for: one colour, or a whole gradient. */
export type SwatchShape = "color" | "ramp";

/**
 * A chip's box, per shape.
 *
 * **A colour is a DOT and a gradient is a BAR**, and that is a fact about the content rather than a
 * style choice: nothing about a colour is directional, while a ramp has a direction and two ENDS — a
 * circle crops both and squeezes the ends into the corners it clips, so the one thing the chip exists
 * to show is the first thing it loses. The bar is 2:1, wide enough to read a three-stop ramp at 20px
 * tall.
 */
const CHIP_BOX: Record<SwatchShape, Record<SwatchSize, string>> = {
  color: SWATCH_SIZE,
  ramp: { sm: "h-4 w-8", md: "h-5 w-10" },
};

/* The radius has to reach BOTH halves of the swatch (see SWATCH_OUTER / SWATCH_INNER), and it is
 * applied over `rounded-full` rather than by editing those constants: `SWATCH_INNER` is also the
 * `ColorInput` trigger's dot and `SwatchDot`, and neither of those is ever a bar. */
const CHIP_RADIUS: Record<SwatchShape, string> = { color: "rounded-full", ramp: "rounded-md" };

/** What {@link useRovingIndex} hands a chip. Spelled once so both rows can pass it through. */
export type RovingItemProps = ReturnType<ReturnType<typeof useRovingIndex>["itemProps"]>;

/**
 * ONE selectable chip, two shapes.
 *
 * Both rows below — and `RichTextEditor`'s `ColorPopover`, which is the third consumer and the reason
 * this is exported rather than file-private — render this rather than their own `<button>`: the
 * element carries five separate
 * decisions — the `role="option"` semantics, the two-element structure the selected outline needs, the
 * `--swatch-color` custom property, the checkerboard under a translucent fill, and the roving tab stop
 * — and a second copy of that is exactly the drift this file exists to prevent. What genuinely differs
 * between a colour and a ramp is the paint, the name and the equality test, and those stay in the rows.
 */
export function SwatchChip({
  shape,
  size,
  paint,
  outline,
  label,
  title,
  selected,
  onSelect,
  itemProps,
}: {
  shape: SwatchShape;
  size: SwatchSize;
  /** The full `background` shorthand — see {@link swatchPaint}. */
  paint: string;
  /** The colour the SELECTED outline draws in. One colour, even for a ramp. */
  outline: string;
  label: string;
  title: string | undefined;
  selected: boolean;
  onSelect: () => void;
  itemProps: RovingItemProps;
}) {
  return (
    <button
      type="button"
      role="option"
      aria-selected={selected}
      aria-label={label}
      // A hover name for a sighted user, who otherwise has only the chip itself. Only when the caller
      // named it — a `title` of `#7f56d9` over a chip of that colour says nothing.
      title={title}
      className={cn(SWATCH_OUTER, CHIP_BOX[shape][size], CHIP_RADIUS[shape], selected && SWATCH_SELECTED)}
      style={{ "--swatch-color": outline } as React.CSSProperties}
      onClick={onSelect}
      {...itemProps}
    >
      <span className={cn(SWATCH_INNER, CHIP_RADIUS[shape])} style={{ background: paint }} />
    </button>
  );
}

/**
 * Roving focus across a colour grid — ONE tab stop, arrows to move.
 *
 * A `listbox` owes this; a grid of 187 tab stops is not navigable by keyboard in any real sense. It
 * is written here rather than borrowed because the library's only other roving strip is Base UI's
 * inside `Tabs`, which is 1-D, bound to a tablist's semantics, and not reachable from outside it.
 *
 * `columns` is what makes ↑/↓ mean anything: a tessellated palette knows its row width, and a
 * wrapping row of saved swatches genuinely does not (it depends on the rendered width), so it passes
 * `null` and simply does not own the vertical arrows. Claiming them there would move focus somewhere
 * the user cannot predict from what they see.
 */
export function useRovingIndex(count: number, columns: number | null) {
  const [active, setActive] = React.useState(0);
  const items = React.useRef<(HTMLElement | null)[]>([]);
  // Clamped on READ rather than reset in an effect: a palette that shrinks under a focused cell
  // would otherwise paint one frame with a tabIndex nobody owns.
  const current = Math.min(active, Math.max(0, count - 1));

  const move = (to: number) => {
    const next = Math.min(Math.max(to, 0), count - 1);
    setActive(next);
    items.current[next]?.focus();
  };

  const itemProps = (index: number) => ({
    tabIndex: index === current ? 0 : -1,
    ref: (el: HTMLElement | null) => {
      items.current[index] = el;
    },
    onFocus: () => setActive(index),
    onKeyDown: (e: React.KeyboardEvent) => {
      const step =
        e.key === "ArrowRight"
          ? 1
          : e.key === "ArrowLeft"
            ? -1
            : columns !== null && e.key === "ArrowDown"
              ? columns
              : columns !== null && e.key === "ArrowUp"
                ? -columns
                : null;
      if (step !== null) {
        e.preventDefault();
        move(index + step);
        return;
      }
      if (e.key === "Home" || e.key === "End") {
        e.preventDefault();
        move(e.key === "Home" ? 0 : count - 1);
      }
    },
  });

  return { itemProps };
}

/**
 * A colour chip that is NOT a control — the slider's leading dot, the value row's inline preview.
 *
 * `aria-hidden`, because it says nothing the readout beside it does not already say. The selectable
 * grid swatch is a different element (a real `<button role="option">`) and composes the three
 * constants above directly; only the decorative case is worth a component.
 */
export function SwatchDot({ color, size = "sm", className }: { color: string; size?: SwatchSize; className?: string }) {
  return <span aria-hidden className={cn(SWATCH_INNER, "shrink-0", SWATCH_SIZE[size], className)} style={{ background: swatchPaint(color) }} />;
}

/**
 * A wrapping row of selectable colour chips — the panel's saved swatches, and the whole body of
 * `<ColorSwatchPicker>`.
 *
 * Selection is `sameColor`, i.e. 8-bit equality after parse, so `#f00` matches `rgb(255, 0, 0)` and
 * the caller's own spelling of a colour is never a reason for a chip to look unselected. **Nothing
 * selected is a normal state, not an error** — the value row can type any colour, so these chips are
 * shortcuts rather than the value's domain.
 *
 * **A chip PAINTS from the caller's own string and MATCHES on a resolved one.** Those are two
 * different jobs and only one of them needs JavaScript: `var(--color-brand-600)` in a `background` is
 * resolved by CSS with nothing from us, which is why an unresolved chip still looks right and merely
 * goes unmatched. `resolve` is the CACHE-ONLY lookup from `swatches.ts` — safe to call here, in
 * render, because it touches no DOM; the click path uses `resolveNow` instead.
 *
 * `optionLabel` is the FALLBACK name, built from the hex. A swatch that brought its own `label` uses it
 * verbatim: a label is caller CONTENT, so it wins over the label table rather than being formatted by
 * it, and "Brand" is the whole reason to offer a token where "Color #7f56d9" is not.
 */
export function SwatchRow({
  swatches,
  resolve,
  value,
  size = "md",
  listLabel,
  optionLabel,
  onSelect,
  className,
}: {
  swatches: readonly NormalizedSwatch[];
  resolve: (color: string) => string | null;
  value: string;
  size?: SwatchSize;
  listLabel: string;
  optionLabel: (color: string) => string;
  onSelect: (swatch: NormalizedSwatch) => void;
  className?: string;
}) {
  const { itemProps } = useRovingIndex(swatches.length, null);
  return (
    <div role="listbox" aria-label={listLabel} className={cn("flex flex-wrap gap-2", className)}>
      {swatches.map((swatch, index) => {
        const hex = swatch.literal ?? resolve(swatch.color);
        const selected = hex !== null && sameColor(hex, value);
        return (
          <SwatchChip
            key={`${swatch.color}-${index}`}
            shape="color"
            size={size}
            paint={swatchPaint(swatch.color)}
            outline={swatch.color}
            // Three tiers, and the middle one is the reason this is not just `optionLabel(hex)`: a
            // LITERAL is announced in the caller's own spelling (`#7F56D9`, not the canonical
            // `#7f56d9`), which is what every existing swatch already said. Only a var-backed chip
            // falls through to the resolved hex — and to its own raw string if even that failed,
            // because `var(--brand-hero)` is a worse name than nothing but a better one than "".
            label={swatch.label ?? optionLabel(swatch.literal === null ? (hex ?? swatch.color) : swatch.color)}
            title={swatch.label}
            selected={selected}
            onSelect={() => onSelect(swatch)}
            itemProps={itemProps(index)}
          />
        );
      })}
    </div>
  );
}

/**
 * A wrapping row of selectable GRADIENT chips — the gradient body's saved ramps.
 *
 * A sibling of {@link SwatchRow} rather than a mode of it, because all three things it does with a
 * swatch are different: it paints a whole `linear-gradient(…)` instead of a colour, it matches with
 * {@link sameGradient} (canonical CSS) instead of `sameColor` (8-bit channels), and its pick has to be
 * RESOLVED all-or-nothing before it can be emitted. Everything the two genuinely share — the chip, the
 * listbox, the roving index, the checkerboard — is shared.
 *
 * `value` is `null` when the picker is not on a gradient at all, which is a normal state and simply
 * leaves every chip unselected.
 */
export function GradientSwatchRow({
  swatches,
  resolve,
  value,
  size = "md",
  listLabel,
  optionLabel,
  onSelect,
  className,
}: {
  swatches: readonly NormalizedGradientSwatch[];
  resolve: (color: string) => string | null;
  value: GradientValue | null;
  size?: SwatchSize;
  listLabel: string;
  optionLabel: (css: string) => string;
  onSelect: (swatch: NormalizedGradientSwatch) => void;
  className?: string;
}) {
  const { itemProps } = useRovingIndex(swatches.length, null);
  return (
    <div role="listbox" aria-label={listLabel} className={cn("flex flex-wrap gap-2", className)}>
      {swatches.map((swatch, index) => {
        const resolved = resolveGradientSwatch(swatch, resolve);
        const selected = resolved !== null && value !== null && sameGradient(resolved, value);
        // PAINTED from the caller's own stops, so a `var()` still renders whether or not it resolved;
        // NAMED and matched from the resolved ramp, because those need real colours.
        const paint = toCss(swatch.gradient);
        return (
          <SwatchChip
            key={`${paint}-${index}`}
            shape="ramp"
            size={size}
            paint={swatchPaint(paint)}
            // The outline is ONE colour and a ramp is many, so it takes the colour the chip reads as —
            // its midpoint. Unresolved, the first stop's own string is the best available.
            outline={resolved === null ? (swatch.gradient.stops[0]?.color ?? "currentcolor") : sampleStops(resolved.stops, 0.5)}
            label={swatch.label ?? optionLabel(toCss(resolved ?? swatch.gradient))}
            title={swatch.label}
            selected={selected}
            onSelect={() => onSelect(swatch)}
            itemProps={itemProps(index)}
          />
        );
      })}
    </div>
  );
}
