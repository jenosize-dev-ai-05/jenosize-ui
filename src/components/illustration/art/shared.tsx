import * as React from "react";

/* Shared scaffolding for the four illustration drawings.
 *
 * The artwork is re-expressed from Untitled UI's MIT illustrations
 * (`components/shared-assets/illustrations/{box,cloud,credit-card,documents}.tsx`) — geometry 1:1,
 * paint re-tokenized. Every fill reads a CSS variable rather than a colour: `Illustration` sets
 * `--art-1`…`--art-4` on the wrapper from the tone table, so a drawing carries no tone knowledge
 * and a tone swap is one lookup instead of sixty-four edits. `--art-1` is the lit face, `--art-2`
 * the backdrop disc and confetti, `--art-3` the shaded face, `--art-4` the deepest detail.
 *
 * Hairlines are NOT toned: an edge is an edge. They take `border-alt` — the same translucent
 * elevated-surface hairline the source calls `border-secondary_alt`.
 */

/** Every drawing takes a render-unique id prefix so two of the same illustration on one page do
 *  not share a `<filter>`/`<linearGradient>`. Untitled UI hardcodes these ids globally, so their
 *  own reference grid collides; `Illustration` threads a `useId()` through instead. */
export interface ArtProps {
  uid: string;
}

/** One drawing at all three sizes. The sizes are separately drawn, not scaled — different
 *  viewBoxes, different confetti, different shadow radii — so each is its own component. */
export type ArtSet = Record<"sm" | "md" | "lg", (props: ArtProps) => React.JSX.Element>;

export const ART_SVG = "size-full";

/** One `feDropShadow`-equivalent layer: erode the alpha, push it down, blur it, tint it. */
interface ShadowLayer {
  /** `feMorphology` erode radius. */
  r: number;
  /** `feOffset` dy. */
  dy: number;
  /** `feGaussianBlur` stdDeviation. */
  sd: number;
  /** Alpha of the tint. */
  a: number;
}

/** The three-layer stack shared by cloud (all sizes), documents (all sizes), box `lg`, and
 *  credit-card `md`/`lg`. Box `sm`/`md` and credit-card `sm` scale or shorten it — see their files. */
export const SHADOW_3: readonly ShadowLayer[] = [
  { r: 1.5, dy: 3, sd: 1.5, a: 0.04 },
  { r: 4, dy: 8, sd: 4, a: 0.03 },
  { r: 4, dy: 20, sd: 12, a: 0.08 },
];

/** The source's shadow tint, near-black. It does NOT adapt to dark — a black shadow over a dark
 *  page is simply invisible, which is the same trade `bg-raised` documents. Left as-is: tinting it
 *  per theme would change the artwork, and the shape still reads from its own fills. */
const SHADOW_RGB = [0.0392157, 0.0496732, 0.0705882] as const;

export function Shadow({
  id,
  x,
  y,
  width,
  height,
  layers = SHADOW_3,
  rgb = SHADOW_RGB,
}: {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  layers?: readonly ShadowLayer[];
  rgb?: readonly [number, number, number] | typeof SHADOW_RGB;
}) {
  return (
    <filter id={id} x={x} y={y} width={width} height={height} filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
      <feFlood floodOpacity="0" result="bg" />
      {layers.map((layer, i) => (
        <React.Fragment key={i}>
          <feMorphology radius={layer.r} operator="erode" in="SourceAlpha" />
          <feOffset dy={layer.dy} />
          <feGaussianBlur stdDeviation={layer.sd} />
          <feColorMatrix type="matrix" values={`0 0 0 0 ${rgb[0]} 0 0 0 0 ${rgb[1]} 0 0 0 0 ${rgb[2]} 0 0 0 ${layer.a} 0`} />
          {/* Each layer composites onto the one below it; the first onto the transparent flood. */}
          <feBlend mode="normal" in2={i === 0 ? "bg" : `l${i - 1}`} result={`l${i}`} />
        </React.Fragment>
      ))}
      <feBlend mode="normal" in="SourceGraphic" in2={`l${layers.length - 1}`} result="shape" />
    </filter>
  );
}

/** A gradient stop. The source paints stops with `currentColor` plus a text colour class rather
 *  than a `stop-color` attribute, because a custom property in a presentation ATTRIBUTE is not
 *  reliably substituted — as a class it is a real CSS declaration and always is. Kept. */
export function ArtStop({ art, offset }: { art: 1 | 2 | 3 | 4; offset?: number }) {
  const cls = { 1: "text-[var(--art-1)]", 2: "text-[var(--art-2)]", 3: "text-[var(--art-3)]", 4: "text-[var(--art-4)]" }[art];
  return <stop stopColor="currentColor" className={cls} {...(offset === undefined ? null : { offset })} />;
}
