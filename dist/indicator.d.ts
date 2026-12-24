import * as React from 'react';
import { S as SemanticColor } from './color-CtSxc1Rh.js';

/** The marker fill tone — the library's shared 6-tone `color` axis. */
type IndicatorColor = SemanticColor;
/** @deprecated legacy alias of {@link IndicatorColor} — the prop is now `color`. */
type IndicatorTone = SemanticColor;
type IndicatorShape = "round" | "scalloped";
type IndicatorSize = "sm" | "md" | "lg";
interface IndicatorProps {
    /** Numeric micro-badge; single digit is a circle, more grow into a pill. Wins over `icon`. */
    count?: number;
    /** Cap for `count` — renders `${max}+` beyond it (e.g. `max={9}` → "9+"). */
    max?: number;
    /** A glyph rendered on the color fill (contrast-tinted, size-normalized). With no `count`/`icon` a plain dot renders. */
    icon?: React.ReactNode;
    /** Edge shape of the marker. `scalloped` is Untitled UI's seal outline (the "verified" look). @default "round" */
    shape?: IndicatorShape;
    /** Marker fill tone — applies to dot, count, AND icon/scalloped. @default per content (dot→neutral, count→error, icon→brand) */
    color?: SemanticColor;
    /** Marker scale. A host may override the exact box via `className`. @default "md" */
    size?: IndicatorSize;
    /** Skeuomorphic gloss + reflection on a `dot` (Untitled UI presence treatment). @default false */
    raised?: boolean;
    /** A pulsing "live / active now" ring behind a `dot`. @default false */
    pulse?: boolean;
    /** Contrast cutout ring, so the marker reads on a busy surface (a photo). @default false */
    bordered?: boolean;
    /**
     * Drop the dot's OWN color and size so it takes the HOST's instead — for a dot that sits inside
     * another control's `leading`/`trailing` slot (a `<Badge>`'s status dot, a row's presence dot). The
     * host already tints its slot per color/variant/state, so the dot follows by plain CSS inheritance:
     * `color` is ignored and the fill becomes the inherited text color at full strength.
     *
     * **Dot content only** — a `count` or an `icon` needs a fill it can print white on, which is
     * exactly what inheriting an arbitrary host color cannot promise, so `seamless` is ignored on both.
     * The size is a flat 6px at every `size` (see `SEAMLESS_DOT`): the badge dot this replaces was a
     * constant 5.5px at every badge size. @default false
     */
    seamless?: boolean;
    /** Accessible name. Omit → the marker is decorative (aria-hidden). */
    label?: string;
    /** Layout/spacing only (corner position + exact box size when hosted), merged via `cn()`. */
    className?: string;
}
declare function Indicator(props: IndicatorProps): React.JSX.Element;
declare namespace Indicator {
    var displayName: string;
}

export { Indicator, type IndicatorColor, type IndicatorProps, type IndicatorShape, type IndicatorSize, type IndicatorTone };
