/**
 * The colour surface — **two swatch groups first, and `<ColorPicker>` behind a `+`** — shared by
 * `textColor`, `highlight` and the rule's colour.
 *
 * One component for all three because they differ in exactly three things: what they write (a mark
 * or a node attribute), which role paints the chip, and what the chips announce. Everything
 * structural — the two roving listboxes, the "none" reset, the staged custom pane, the
 * close-and-refocus — is identical, and a second copy of it is the drift `TABLE_OPS` and
 * `TOOL_REGISTRY` both exist to prevent.
 *
 * ── Two PANES, not two stacked surfaces ───────────────────────────────────────────────────────────
 *
 * | Pane | Shows | Gesture | Commit |
 * | --- | --- | --- | --- |
 * | `grid` | **Palette** (the `colors` names ＋ the reset) and **Custom** (everything else) | one press | **instant**, and closes |
 * | `picker` | the full `<ColorPicker>` | drag / type / sample | **Apply** — which also SAVES the colour as a Custom chip |
 *
 * That split is the whole design. A palette pick is ONE decision, so it commits and gets out of the
 * way — the surface would otherwise sit over the text whose colour just changed. A custom pick is a
 * gesture with hundreds of intermediate states: committing each one would put a transaction (and an
 * undo entry) on the document per drag frame, and `editor.chain().focus()` inside that loop would rip
 * focus off the slider the user is still holding. So the picker stages a draft and Apply is the
 * commit — the same `commit="confirm"` shape `<ColorInput>` already ships, minus the prop, because
 * here it is not a choice: a toolbar has nowhere to put the trade-off.
 *
 * **The picker is a second PANE of this popover, never a nested popover.** Three defects in this
 * component's own history say why: a surface with neither trigger nor anchor paints at `opacity: 0`,
 * a popover anchored to a button whose strip closes first lands at the viewport origin, and a
 * floating strip that gates on editor focus unmounts the moment its own control takes focus. A
 * second pane has no anchor, no second dismiss layer and no focus hand-off.
 *
 * **Cancel goes BACK to the grid** — nothing was committed and that is where the user came from.
 * **Esc and an outside press close the whole surface** and discard, unchanged; the draft is re-seeded
 * from the caret on every open, so there is no abandoned state to return to.
 *
 * ── Where the Custom group comes from ─────────────────────────────────────────────────────────────
 *
 * Three sources merged by `customProseColors` — colours saved this session, the caller's
 * `savedColors`, and the colours **already in the document** (`documentProseColors`, read on open).
 * A user who pasted a document with brand colours in it can therefore re-apply one without mixing it
 * again, and a colour they just mixed is the first chip in the row.
 *
 * ── What is borrowed, and what is not ─────────────────────────────────────────────────────────────
 *
 * Every chip is `SwatchChip` from `color-picker/shared.tsx`. Each of the five decisions inside it was
 * found the hard way — `outline-solid` (a v4 width utility paints nothing without a style, so every
 * selected ring in the library drew NOTHING), `block` on the inner span (an inline box ignores
 * width/height, so the fill collapsed to 0×0), the `--swatch-color` custom property, the checkerboard
 * under a translucent fill, and one tab stop instead of N. This file used to re-type all of it.
 *
 * Internal — `RichTextEditor` is Tier A and ships no public parts.
 */
import * as React from "react";

import { cn } from "../../lib/cn";
import { parseCss, sampleStops, sortStops, toCss, type ColorKind, type ColorPickerValue } from "../../lib/color-value";
import { useLabels } from "../../lib/labels";
import { ruleEdge } from "../../lib/rule";
import { token } from "../../lib/token";
import { Button } from "../button/Button";
import { ColorPicker } from "../color-picker/ColorPicker";
import { COLOR_PICKER_LABELS } from "../color-picker/labels";
import { SwatchChip, swatchPaint, useRovingIndex } from "../color-picker/shared";
import { resolveCssColor } from "../color-picker/swatches";
import { ChevronLeftIcon, PlusIcon } from "../icons/core";
import { Popover } from "../popover/Popover";

import {
  activeProseColor,
  applyProseColor,
  customProseColors,
  documentProseColors,
  HIGHLIGHT_MARK,
  proseColorText,
  proseColorValue,
  proseMarkValue,
  proseName,
  sameProseColor,
  type ProseColorSource,
  type ProseColorValue,
  type ResolvedProseColor,
} from "./color";
import { useEditorState } from "./engine";
import { applyHrLayout, HR_NODE, selectedHr } from "./hr";
import { applyCellFill, CELL_NODES, readTableStyle } from "./table-style";

import type { Editor } from "./engine";
import type { RICH_TEXT_EDITOR_LABELS } from "./labels";
import type { LabelReader } from "../../lib/labels";
import type { PopoverAnchor } from "../popover/Popover";

type Labels = LabelReader<typeof RICH_TEXT_EDITOR_LABELS>;

/**
 * Nine, so the eight shipped colours **and** the reset are ONE row rather than a 3×3 block with the
 * reset wedged into it — the palette is the thing this surface exists to show, and a row reads as a
 * palette where a square reads as a keypad.
 *
 * It fits: nine 20px chips with 8px gaps is 244px, inside `md`'s 320px cap less the 16px gutters. A
 * caller's `colors` can be any length, so the last row may still be short; that is a ragged EDGE,
 * not an unknown width, and ↑/↓ stay predictable because `useRovingIndex` clamps.
 */
const COLUMNS = 9;

/** Both group headings, and the picker pane's. */
const GROUP_HEADING = "text-sm font-semibold text-secondary";

/**
 * The "no colour" chip's face — a slash across an empty swatch, which is the mark every drawing tool
 * uses for "none".
 *
 * A `linear-gradient` rather than a glyph because `icons:check` fails an inline `<svg>` in `src/` and
 * this is component GEOMETRY, not an icon; and a gradient rather than a `<BanIcon>` because the chip
 * is a 20px circle and a stroked glyph inside one reads as a smudge. The three-stop form pins the
 * bar to 1px on either side of the diagonal instead of letting the browser antialias a hairline into
 * grey.
 */
const NONE_PAINT = `linear-gradient(to top right, transparent calc(50% - 1px), ${token("border-strong")} calc(50% - 1px), ${token("border-strong")} calc(50% + 1px), transparent calc(50% + 1px))`;

/** Where a custom pick starts when the caret carries no colour at all. Black, because it is the one
 *  answer that is never a surprise — and the palette above is what a user reaches for otherwise. */
const FALLBACK: ColorPickerValue = { kind: "solid", color: "#000000" };

/**
 * **What this surface colours** — a named union, not a bare `mark: string`.
 *
 * The third consumer is what forced it: a divider's colour is a node ATTRIBUTE, so "which mark"
 * cannot describe it, and a sentinel mark name would be a string that means "not a mark" (AGENTS §4
 * — a closed set is a union, and the member owns every behaviour derived from it). All three answers
 * still share one storage spelling, because every one of them is a {@link ProseColorValue} written
 * through `color.ts`.
 *
 * `hr` deliberately paints no gradient — the caller passes `modes` without one, and the Custom group
 * filters gradient chips out on the same fact — because a gradient paints through `background-image`,
 * which on a rule is where the texture lives (`hr.ts`).
 */
export type ColorTarget =
  /** A text mark — `TEXT_COLOR_MARK` or `HIGHLIGHT_MARK`. */
  | { readonly kind: "mark"; readonly mark: string }
  /** The selected horizontal rule's `color` attribute. */
  | { readonly kind: "hr" }
  /**
   * Every table cell in the current selection, through their `background` attribute.
   *
   * The fourth target and the second NODE one, and it is what turned `{ kind: "node"; node: string }`
   * in `color.ts` into a list plus an attribute name: a fill lives on `tableCell` AND `tableHeader`,
   * and it is stored under `background` rather than `color`, which on a cell would mean its text.
   *
   * It carries no position of its own — unlike `hr`, which names one selected node — because
   * `setCellAttribute` writes the whole `CellSelection`. That is the capability, not an accident:
   * drag across a row, press a chip, and the row is filled in one gesture.
   */
  | { readonly kind: "cell" };

export interface ColorPopoverProps {
  editor: Editor;
  labels: Labels;
  /** What this surface writes. See {@link ColorTarget}. */
  target: ColorTarget;
  /** The resolved palette (see `resolveProseColors`). Shared by both grids: a site that adds a brand
   *  colour means it for text and for highlighting alike, and two props would be two lists to keep in
   *  step for a distinction nobody asked for. */
  colors: readonly ResolvedProseColor[];
  /** Which custom modes the picker offers. `[]` renders no `+` and no picker — the names-only
   *  surface. It still gates the picker's PRESENCE on every target, so `customColors={[]}` turns
   *  custom colour off for the divider too. */
  modes: readonly ColorKind[];
  /** The caller's own Custom chips — additive to what this editor saved and to what the document
   *  carries, never the whole group. */
  savedColors: readonly ProseColorValue[];
  /** What this editor has saved through the picker, newest first. Session-only; the owner is
   *  `RichTextEditor`, so all three surfaces share one list. */
  sessionColors: readonly ProseColorValue[];
  /** Apply, in the picker pane: save the colour before it is committed. */
  onSaveColor: (value: ProseColorValue) => void;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The toolbar button that was pressed. See `LinkPopover.anchor` — a surface with neither trigger
   *  nor anchor paints at `opacity: 0`. */
  anchor: PopoverAnchor | undefined;
}

/** The Cancel/Apply row. Copy comes from the picker's own namespace, because those two words belong
 *  to the panel above them rather than to the editor — the same read `<ColorInput>` makes. */
function ApplyRow({ onCancel, onApply }: { onCancel: () => void; onApply: () => void }) {
  const t = useLabels("colorPicker", COLOR_PICKER_LABELS, undefined);
  return (
    // The footer node owns its own gutter, on the same 16px as the panel's rows — `padding="none"`
    // hands ALL spacing to the caller, and that is what gives the seam above it no overhang.
    <div className="flex w-full items-center justify-end gap-3 px-4 py-3">
      <Button type="button" variant="secondary" color="neutral" size="sm" onClick={onCancel}>
        {t.cancel}
      </Button>
      <Button type="button" size="sm" onClick={onApply}>
        {t.apply}
      </Button>
    </div>
  );
}

export function ColorPopover({
  editor,
  labels,
  target,
  colors,
  modes,
  savedColors,
  sessionColors,
  onSaveColor,
  open,
  onOpenChange,
  anchor,
}: ColorPopoverProps) {
  const t = useLabels("colorPicker", COLOR_PICKER_LABELS, undefined);
  const isHighlight = target.kind === "mark" && target.mark === HIGHLIGHT_MARK;
  const isCell = target.kind === "cell";
  /**
   * Whether this surface paints from the WASH half of the palette (`--color-prose-*-mark`) rather
   * than the text half.
   *
   * A highlight and a cell fill both sit BEHIND body text, so both read the roles already tuned to
   * keep `text-primary` legible on them in either theme; a text colour and a rule are ink and read
   * the saturated half. Derived once here rather than asked twice, because the chip's paint and the
   * picker's seed have to agree — a chip showing the wash while the picker opened on the ink is the
   * surface lying about what pressing it does.
   */
  const wash = isHighlight || isCell;
  const title = isHighlight ? labels.highlight : target.kind === "hr" ? labels.hrColor : isCell ? labels.tableCellFill : labels.textColor;
  /** Whether a custom colour can be AUTHORED here — the caller's decision, on every target. */
  const canCustom = modes.length > 0;
  /** Whether a gradient can be PAINTED here — the target's own nature, and a different question:
   *  a stored gradient still deserves a chip on a mark whose picker the caller turned off. */
  const gradients = target.kind !== "hr";

  const [pane, setPane] = React.useState<"grid" | "picker">("grid");
  const picking = pane === "picker" && canCustom;

  /**
   * What the caret carries, or `null`.
   *
   * Through `useEditorState` for the same reason `TablePopover` reads its op flags that way: the
   * surface must re-render when a transaction changes the answer (choose a colour and the tick moves)
   * without re-rendering on every keystroke. The selector returns an OBJECT now, so `Object.is` is no
   * longer the right comparison — `sameProseColor` is, and it is the same function the chips use.
   */
  const active = useEditorState({
    editor,
    // The three targets read from different places — a mark from the caret's stored marks, a rule
    // from the selected node's attributes, a cell from the one the caret is in — but all of them
    // answer with the same union, which is what lets ONE subscription and one set of chips serve
    // every colour tool in this editor.
    selector: ({ editor: instance }) => {
      if (!instance) return null;
      if (target.kind === "mark") return activeProseColor(instance, target.mark);
      if (target.kind === "cell") return readTableStyle(instance)?.fill ?? null;
      return selectedHr(instance)?.color ?? null;
    },
    equalityFn: sameProseColor,
  });

  /* ------------------------------------------------------------------------------ the Custom group */

  // Snapshotted on OPEN rather than derived per render: the walk is O(nodes), and the answer only has
  // to be true for the surface about to be shown.
  const [content, setContent] = React.useState<readonly ProseColorValue[]>([]);

  const custom = React.useMemo(
    () => customProseColors({ session: sessionColors, saved: savedColors, content, palette: colors, gradients }),
    [sessionColors, savedColors, content, colors, gradients]
  );

  // One tab stop per group; the reset chip is INSIDE the palette listbox rather than beside it, so
  // arrowing through the palette reaches "none" like any other answer. The Custom row WRAPS, so its
  // row width depends on the rendered width — `null` there, which is what makes it decline ↑/↓ rather
  // than move focus somewhere the user cannot predict.
  /** The reset chip is one of them, and the row is as wide as it needs to be — never nine tracks
   *  holding two empty ones, which is what made a six-colour palette render a nine-colour popover. */
  const paletteCount = colors.length + 1;
  const paletteColumns = Math.min(paletteCount, COLUMNS);
  const palette = useRovingIndex(paletteCount, paletteColumns);
  const saved = useRovingIndex(custom.length, null);

  // See `TablePopover.refocus` — set only by an action that finishes the interaction, so Esc and an
  // outside press leave focus where the user put it.
  const refocus = React.useRef(false);

  React.useEffect(() => {
    if (open || !refocus.current) return;
    refocus.current = false;
    if (!editor.isDestroyed) editor.commands.focus();
  }, [open, editor]);

  const choose = React.useCallback(
    (value: ProseColorValue | null) => {
      refocus.current = true;
      if (target.kind === "mark") applyProseColor(editor, target.mark, value);
      else if (target.kind === "cell") applyCellFill(editor, value);
      else applyHrLayout(editor, { color: value });
      // Closed on every press, including "none" — see the header table.
      onOpenChange(false);
    },
    [editor, target, onOpenChange]
  );

  /* ------------------------------------------------------------------------ the staged custom half */

  const [draft, setDraft] = React.useState<ColorPickerValue>(FALLBACK);

  /**
   * Seed the draft from the caret, and read the document's colours, on every OPEN.
   *
   * A NAME has to be resolved to a value before the picker can show it, and the probe deliberately
   * runs against `editor.view.dom` rather than against the popover: that element is inside
   * `jz-prose`, so `var(--color-prose-blue)` resolves there to the exact colour the document is
   * painting — including the dark-mode stop, which is the answer a user looking at the screen
   * expects. The popover is portalled and would resolve the same property against a different
   * cascade only by luck.
   */
  React.useEffect(() => {
    if (!open) return;
    setPane("grid");
    setDraft(seed(active, wash, editor));
    setContent(documentProseColors(editor, scanSource(target)));
    // `active` is intentionally NOT a dependency: re-seeding while the panel is open would fight the
    // drag the user is in the middle of. The caret's colour at OPEN time is the whole input.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const applyDraft = () => {
    // `toCss` is the serializer the value round-trips through — `parseCss` reads it back on the next
    // open — so the stored string and the picker's own notion of the value cannot drift.
    const value: ProseColorValue = draft.kind === "solid" ? { kind: "solid", color: draft.color } : { kind: "gradient", gradient: toCss(draft) };
    // Saved BEFORE it is committed, and only from this pane: a colour reached by pressing a chip is
    // already in the list, and Apply is the only gesture that authors a new one.
    onSaveColor(value);
    choose(value);
  };

  const paint = wash ? proseMarkValue : proseColorValue;
  const swatchLabel = isCell ? labels.cellSwatch : isHighlight ? labels.markSwatch : labels.colorSwatch;

  return (
    <Popover
      open={open}
      onOpenChange={onOpenChange}
      anchor={anchor}
      // `aria-label` rather than `title`: `padding="none"` hands ALL spacing to the caller, header
      // included, so a rendered title would sit hard against the edge. The heading below is ours and
      // is padded with the row it belongs to.
      aria-label={title}
      side="bottom"
      align="start"
      // `panel`, for the reason `<ColorInput>` documented: the `sm`/`md`/`lg` ladder is tuned for a
      // listbox, and the 24rem height cap would make the BODY scroll — which under a live drag moves
      // the track's rect MID-GESTURE, so the thumb jumps. The grid pane is a listbox and takes `md`,
      // which is the narrowest step a nine-chip row fits in.
      size={picking ? "panel" : "md"}
      // **`none` on BOTH panes, and the gutter is ours.** The popup's own padding sits OUTSIDE its
      // scroll viewport, so a chip in the first column starts exactly at the scroller's content edge
      // — and `SWATCH_SELECTED` draws at `outline-offset-2` with a 2px stroke, i.e. 4px further out,
      // where `overflow: scroll` clips it. The selected ring on the reset chip (the default state, so
      // the one every reader sees first) came off flat on its left side. Padding the CONTENT instead
      // puts those 4px inside the scrollable box. A negative margin would not do it: content before
      // a scroller's origin is unreachable, not merely offset.
      padding="none"
      dividers={picking ? "line" : "none"}
      footer={picking ? () => <ApplyRow onCancel={() => setPane("grid")} onApply={applyDraft} /> : undefined}
    >
      {picking ? (
        <>
          <div className={cn("flex items-center gap-2 px-4 pt-4 pb-3", ruleEdge("line", "bottom"))}>
            <Button type="button" variant="tertiary" color="neutral" size="sm" leading={<ChevronLeftIcon />} onClick={() => setPane("grid")}>
              {labels.colorBack}
            </Button>
            <p className={GROUP_HEADING}>{labels.colorCustom}</p>
          </div>
          {/* No `swatches` / `gradientSwatches`: the Custom group one pane back IS that list, and a
              second grid of the same colours under the same panel is what this redesign removed. */}
          <ColorPicker value={draft} onValueChange={setDraft} modes={modes} />
        </>
      ) : (
        <div className="flex flex-col gap-4 p-4">
          <div className="flex flex-col gap-2">
            <p className={GROUP_HEADING}>{labels.colorPalette}</p>
            <div
              role="listbox"
              aria-label={labels.colorPalette}
              className="grid w-max gap-2"
              // The track count is COMPUTED, so it cannot be a class: Tailwind v4 finds candidates by
              // scanning source text, and `grid-cols-${n}` is invisible to it. `style` is the
              // documented escape hatch for exactly this (AGENTS §4 · Typing), and nothing else here
              // is written that way.
              style={{ gridTemplateColumns: `repeat(${paletteColumns}, max-content)` }}
            >
              <SwatchChip
                shape="color"
                size="md"
                paint={NONE_PAINT}
                outline={token("border-strong")}
                label={labels.colorNone}
                title={labels.colorNone}
                selected={active === null}
                onSelect={() => choose(null)}
                itemProps={palette.itemProps(0)}
              />
              {colors.map((color, index) => (
                <SwatchChip
                  key={color.name}
                  shape="color"
                  size="md"
                  // The chip and the document read the SAME role, which is what makes a site's
                  // recolour follow here with no second prop to keep in step.
                  paint={paint(color.name)}
                  outline={paint(color.name)}
                  // The chip is a coloured square with no text, so this IS its whole accessible name —
                  // and it names the COLOUR, not the token: `ctx.color` carries the already-display
                  // label (`docs/i18n-policy.md` — a ctx never carries a token or a domain object).
                  label={swatchLabel({ color: color.label })}
                  title={color.label}
                  selected={sameProseColor(active, proseName(color.name))}
                  onSelect={() => choose(proseName(color.name))}
                  itemProps={palette.itemProps(index + 1)}
                />
              ))}
            </div>
          </div>

          {canCustom || custom.length > 0 ? (
            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-3">
                <p className={cn(GROUP_HEADING, "flex-1")}>{labels.colorCustom}</p>
                {canCustom ? (
                  <Button
                    type="button"
                    variant="link"
                    color="neutral"
                    size="sm"
                    leading={<PlusIcon />}
                    // "Add" is the row's word; on its own it is not a name a screen-reader user can
                    // act on when the same panel offers eight colours as well.
                    aria-label={labels.colorAddCustom}
                    onClick={() => setPane("picker")}
                  >
                    {t.add}
                  </Button>
                ) : null}
              </div>
              {custom.length === 0 ? null : (
                <div role="listbox" aria-label={labels.colorCustom} className="flex flex-wrap gap-2">
                  {custom.map((value, index) => (
                    <SwatchChip
                      key={`${value.kind}-${proseColorText(value)}`}
                      // A colour is a DOT and a ramp is a BAR — a circle crops the two ends a
                      // gradient exists to show.
                      shape={value.kind === "gradient" ? "ramp" : "color"}
                      size="md"
                      paint={chipPaint(value, paint)}
                      outline={chipOutline(value, paint)}
                      label={swatchLabel({ color: proseColorText(value) })}
                      // No `title`: a hover tip reading `#7f56d9` over a chip of that colour says
                      // nothing a sighted user cannot already see.
                      title={undefined}
                      selected={sameProseColor(active, value)}
                      onSelect={() => choose(value)}
                      itemProps={saved.itemProps(index)}
                    />
                  ))}
                </div>
              )}
            </div>
          ) : null}
        </div>
      )}
    </Popover>
  );
}

/** A Custom chip's fill. A literal goes over the checkerboard so a translucent colour reads as one;
 *  a NAME paints from its role, exactly as the palette chips do. */
function chipPaint(value: ProseColorValue, paint: (name: string) => string): string {
  if (value.kind === "name") return paint(value.name);
  return swatchPaint(value.kind === "solid" ? value.color : value.gradient);
}

/** The colour the SELECTED outline draws in — one colour, even for a ramp, which takes its midpoint
 *  because that is the colour the bar reads as. An unparseable gradient falls back to the neutral
 *  edge rather than to `currentcolor`, which on this panel is body text. */
function chipOutline(value: ProseColorValue, paint: (name: string) => string): string {
  if (value.kind === "name") return paint(value.name);
  if (value.kind === "solid") return value.color;
  const parsed = parseCss(value.gradient);
  return parsed !== null && parsed.kind === "gradient" ? sampleStops(sortStops(parsed.stops), 0.5) : token("border-strong");
}

/** The caret's colour, as something the picker can edit. Total — every state has a starting value.
 *  `wash` rather than `isHighlight`: what decides which role a NAME resolves to is whether the
 *  surface paints behind text, and a cell fill does. */
function seed(active: ProseColorValue | null, wash: boolean, editor: Editor): ColorPickerValue {
  if (active === null) return FALLBACK;
  if (active.kind === "solid") return parseCss(active.color) ?? FALLBACK;
  if (active.kind === "gradient") return parseCss(active.gradient) ?? FALLBACK;
  const host = editor.view.dom as HTMLElement;
  const resolved = resolveCssColor(host, (wash ? proseMarkValue : proseColorValue)(active.name));
  return resolved === null ? FALLBACK : { kind: "solid", color: resolved };
}

/** Where the Custom group's "already in the document" third comes from, per target. A table beside
 *  the union rather than a ternary at the call site: the node targets differ in BOTH halves (which
 *  node types, which attribute) and a reader should see the pair together. */
function scanSource(target: ColorTarget): ProseColorSource {
  if (target.kind === "mark") return { kind: "mark", mark: target.mark };
  if (target.kind === "cell") return { kind: "node", nodes: CELL_NODES, attribute: "background" };
  return { kind: "node", nodes: [HR_NODE], attribute: "color" };
}
