"use client";

import * as React from "react";

import { cn } from "../../lib/cn";
import { type ColorFormat } from "../../lib/color-value";
import { controlBoxClasses } from "../field/shell";
import { NativeSelect } from "../select/NativeSelect";

import { SwatchDot } from "./shared";

import type { COLOR_PICKER_LABELS } from "./labels";
import type { LabelReader } from "../../lib/labels";

interface ValueRowProps {
  /** The canonical spelling of the current colour in `format`. */
  text: string;
  /** Returns `false` when the text does not parse — the row keeps the digits and paints invalid. */
  onCommit: (text: string) => boolean;
  format: ColorFormat;
  onFormatChange: (format: ColorFormat) => void;
  /** The dropdown's offer. One entry renders a static label, because one option is not a choice. */
  formats: readonly ColorFormat[];
  /** The swatch shown inside the value box — the colour as CSS, whatever notation the text is in. */
  color: string;
  /** 0–1. `null` hides the alpha segment entirely (a picker with no alpha channel). */
  alpha: number | null;
  onAlphaChange: (alpha: number) => void;
  t: LabelReader<typeof COLOR_PICKER_LABELS>;
}

const FORMAT_TEXT: Record<ColorFormat, string> = {
  hex: "Hex",
  rgb: "RGB",
  css: "CSS",
  hsl: "HSL",
  hsb: "HSB",
};

/**
 * The joined segment box.
 *
 * **Spell both radius sides.** `controlBoxClasses` already carries `CONTROL_RADIUS` (`rounded-lg`),
 * and `rounded-l-lg` sits in the SAME tailwind-merge group — so adding only the side you want lets
 * the full radius survive on the other three corners. Naming both is what actually splits the box.
 */
const segment = (side: "left" | "right") =>
  cn(
    controlBoxClasses({ size: "sm" }),
    "flex h-9 items-center gap-2 px-2.5 focus-within:z-10",
    side === "left" ? "min-w-0 flex-1 rounded-l-lg rounded-r-none" : "-ml-px w-14 shrink-0 rounded-l-none rounded-r-lg"
  );

const BARE_INPUT = "w-full min-w-0 bg-transparent text-sm text-primary outline-hidden placeholder:text-placeholder";

/**
 * The row under the tracks: a format dropdown, then the value and its opacity as one joined control.
 *
 * **The text buffer is the reason a typed hex does not fight the thumbs.** While the user is typing,
 * the input shows THEIR characters, not the canonical spelling of whatever last parsed — so `#f0`
 * stays `#f0` instead of being rewritten mid-word, and an unparseable prefix leaves both the thumbs
 * and the digits alone. On blur the buffer is dropped and the canonical spelling returns. This is
 * `DateInput`'s buffer verbatim, for the same reason: the value is canonical, the typing is not.
 */
export function ValueRow({ text, onCommit, format, onFormatChange, formats, color, alpha, onAlphaChange, t }: ValueRowProps) {
  const options = React.useMemo(() => formats.map((f) => ({ value: f, label: FORMAT_TEXT[f] })), [formats]);

  return (
    <div className="flex items-center gap-3">
      {formats.length > 1 ? (
        <NativeSelect
          size="sm"
          fullWidth={false}
          className="w-20 shrink-0"
          aria-label={t.format}
          options={options}
          value={format}
          onChange={(e) => onFormatChange(e.target.value as ColorFormat)}
        />
      ) : (
        // One option is not a choice — the same derived affordance the mode strip follows.
        <span className="w-20 shrink-0 truncate text-sm font-medium text-primary">{FORMAT_TEXT[format]}</span>
      )}
      <ValuePair t={t} text={text} onCommit={onCommit} color={color} alpha={alpha} onAlphaChange={onAlphaChange} className="flex-1" />
    </div>
  );
}

interface ValuePairProps {
  text: string;
  onCommit: (text: string) => boolean;
  color: string;
  alpha: number | null;
  onAlphaChange: (alpha: number) => void;
  t: LabelReader<typeof COLOR_PICKER_LABELS>;
  className?: string;
}

/**
 * The joined swatch + value + opacity control, on its own.
 *
 * Split out of {@link ValueRow} because the gradient picker's STOP ROWS need exactly this and not the
 * format dropdown — the format is a property of the whole picker, chosen once, and repeating it per
 * stop would be five copies of one decision. The shadow sits on the WRAPPER and the segments overlap
 * by `-ml-px`, which is what makes two boxes read as one control.
 */
export function ValuePair({ text, onCommit, color, alpha, onAlphaChange, t, className }: ValuePairProps) {
  const [buffer, setBuffer] = React.useState<string | null>(null);
  const [bad, setBad] = React.useState(false);
  const shown = buffer ?? text;

  const [alphaBuffer, setAlphaBuffer] = React.useState<string | null>(null);
  const alphaShown = alphaBuffer ?? (alpha === null ? "" : String(Math.round(alpha * 100)));

  return (
    <div className={cn("flex min-w-0 shadow-xs", className)}>
      <div className={cn(segment("left"), bad && "outline-error_subtle")}>
        <SwatchDot color={color} />
        <input
          aria-label={t.value}
          aria-invalid={bad || undefined}
          className={BARE_INPUT}
          value={shown}
          spellCheck={false}
          autoComplete="off"
          onChange={(e) => {
            setBuffer(e.target.value);
            setBad(!onCommit(e.target.value));
          }}
          onBlur={() => {
            setBuffer(null);
            setBad(false);
          }}
        />
      </div>
      {alpha === null ? null : (
        <div className={segment("right")}>
          <input
            aria-label={t.alphaPercent}
            inputMode="numeric"
            className={cn(BARE_INPUT, "tabular-nums")}
            value={alphaShown}
            spellCheck={false}
            autoComplete="off"
            onChange={(e) => {
              const raw = e.target.value.replaceAll("%", "").trim();
              setAlphaBuffer(raw);
              const n = Number(raw);
              // A half-typed number is not an error, it is an unfinished one — so an unparseable
              // buffer simply does not emit, and the thumb stays where the user left it.
              if (raw !== "" && Number.isFinite(n)) onAlphaChange(Math.min(100, Math.max(0, n)) / 100);
            }}
            onBlur={() => setAlphaBuffer(null)}
          />
        </div>
      )}
    </div>
  );
}

/** The five formats in canonical order — re-exported so the picker's default needs no second list. */

export { COLOR_FORMATS } from "../../lib/color-value";
