/**
 * **The strip over a selected divider** — the fourth floating surface, and the one that closes the
 * set.
 *
 * **Why it exists.** A picture gets its grips and its strip the moment it is selected
 * (`ImageToolbar`); a link gets one when the caret lands in it (`LinkToolbar`); a table got one on the
 * same grounds (`TableToolbar`). A horizontal rule had none. It could be inserted from the band, from
 * `/divider` and by typing `---`, and after that the ONLY thing that ever happened to a selected one
 * was `prose.ts` recolouring it — `BubbleToolbar` bails on a `NodeSelection`, so no surface could
 * reach it. It was the last object in this editor with state worth setting and nowhere to set it.
 *
 * Four things it takes from its three siblings verbatim, each with its measurement recorded there:
 *
 * 1. **Its contents are fixed and it is not gated on `bubbleToolbar`.** They are the axes that apply
 *    to a rule, which is not a preference a caller expresses — see `ImageToolbar`.
 * 2. **`dismissible={false}` plus a capture-phase Escape.** The selection lands on `mousedown`, so
 *    the strip is already open when the matching `mouseup` arrives and Base UI reads that as an
 *    outside press: clicking a divider would open and close it in one gesture.
 * 3. **The anchor is the NODE's box** (`createNodeAnchor`), re-measured rather than captured —
 *    committing an attribute REPLACES the element, and a detached rect is all zeros.
 * 4. **It hangs BELOW its subject**, like the table strip and for the same collision reason: the
 *    bubble strip floats above a text selection, and the paragraph above a rule is ordinary text.
 *
 * **What is its own: the texture and weight buttons wear the REAL paint, not a glyph.** Lucide ships
 * no dashed-rule or dotted-rule mark, and the two nearest candidates (`Minus`, `Ellipsis`) would be a
 * guess the user has to decode. `src/lib/rule.ts` can simply draw the thing being chosen, at the
 * geometry that texture actually requires — so the button face IS the outcome, in one line of shared
 * code, and a fourth house texture would appear here without a new icon. That is component GEOMETRY
 * rather than an icon, so it is not a `<Slot>` and not an `icons:check` concern.
 *
 * Internal — `RichTextEditor` is Tier A and ships no public parts.
 */
import { Toolbar as BaseToolbar } from "@base-ui/react/toolbar";
import * as React from "react";

import { cn } from "../../lib/cn";
import { ruleBox, rulePaint, RULE_TEXTURES, type RuleTexture } from "../../lib/rule";
import { CONTROL_ICON } from "../field/control-size";
import { PaletteIcon } from "../icons/core";
import { Popover } from "../popover/Popover";
import { Separator } from "../separator/Separator";
import { Tooltip } from "../tooltip/Tooltip";

import { createNodeAnchor } from "./anchors";
import { useEditorFocus } from "./BubbleToolbar";
import { useEditorState } from "./engine";
import { applyHrLayout, HR_TEXTURE_LABELS, selectedHr } from "./hr";
import { preventFocusSteal } from "./range";
import { BUBBLE_GAP, BUTTON, BUTTON_ON, BUTTON_SIZE } from "./Toolbar";

import type { Editor } from "./engine";
import type { RICH_TEXT_EDITOR_LABELS } from "./labels";
import type { PopoverSurface } from "./tools";
import type { LabelReader } from "../../lib/labels";
import type { ControlSize } from "../field/control-size";

type Labels = LabelReader<typeof RICH_TEXT_EDITOR_LABELS>;

/** Five controls — narrower than the table's eleven, so this strip does not wrap. */
const STRIP = "flex items-center";

/** How wide a texture preview reads. Wide enough that `dashed`'s 6px tile repeats three times and
 *  `dot`'s 5px one four — a single tile would make the three faces indistinguishable, which is the
 *  whole failure a glyph would have had. */
const PREVIEW = "w-4";

/** The pressed preview's ink. A texture button's face is painted by `--rule`, not by `currentColor`,
 *  so `BUTTON_ON`'s `text-fg-brand-secondary` cannot reach it — without this, pressing a texture
 *  changed the button's wash and left the rule inside it the same grey, which is the weakest half of
 *  the signal doing all the work. Overriding the tone rather than switching to `currentColor` keeps
 *  the border role out of the `text-*` family (AGENTS §7), which is the same call `src/lib/rule.ts`
 *  makes for its pseudo-elements. */
const PREVIEW_ON = "[--rule:var(--color-fg-brand-secondary)]";

/** The face of a texture/weight button: the house paint at the geometry that texture requires.
 *  `ruleBox` is what supplies a dot its spare pixel (2px of ink in a 3px box) — at an exact fit the
 *  browser's device-pixel snapping shaves an edge off it below DPR 2, which `src/lib/rule.ts`
 *  measured. `aria-hidden` because it is the component's own fixed mark and the button carries the
 *  name (AGENTS §4 · Slots). */
function RulePreview({ texture, thick, on }: { texture: RuleTexture; thick?: boolean; on: boolean }) {
  const weight = thick ? "thick" : "hairline";
  // `rulePaint` FIRST, so tailwind-merge resolves the two `--rule` arbitrary properties in favour of
  // the override rather than the tone the paint always emits.
  return <span aria-hidden className={cn(PREVIEW, ruleBox(texture, "y", weight), rulePaint({ texture, weight }), on && PREVIEW_ON)} />;
}

export interface HrToolbarProps {
  editor: Editor;
  size: ControlSize;
  labels: Labels;
  /** Opens the shared colour surface. Routed through the host rather than mounted here, for the
   *  reason `ImageToolbar` opens the image popover the same way: one surface can be open at a time,
   *  and a popover nested inside this popover would be a second dismissable layer over the first. */
  onOpenPopover: (id: PopoverSurface) => void;
}

export function HrToolbar({ editor, size, labels, onOpenPopover }: HrToolbarProps) {
  /**
   * The rule's POSITION and its two layout axes, in ONE subscription.
   *
   * An object rather than a bare nullable, for the reason `TableToolbar` records: `useEditorState`
   * answers `null` until its store has seen a TRANSACTION, not merely until the editor exists, so a
   * bare `number | null` has two meanings that need opposite handling.
   */
  const reading = useEditorState({
    editor,
    selector: ({ editor: instance }) => {
      const hr = instance ? selectedHr(instance) : undefined;
      return hr ? { pos: hr.pos, texture: hr.texture, thick: hr.weight === "thick" } : null;
    },
    equalityFn: (a, b) => (a === null || b === null ? a === b : a.pos === b.pos && a.texture === b.texture && a.thick === b.thick),
  });
  const fallback = selectedHr(editor);
  const pos = reading ? reading.pos : (fallback?.pos ?? null);
  const texture = reading ? reading.texture : (fallback?.texture ?? "line");
  const thick = reading ? reading.thick : fallback?.weight === "thick";

  // ProseMirror keeps its selection through a blur, so "a rule is selected" is not "the user is
  // working in here" — `ImageToolbar`'s reasoning verbatim.
  const focused = useEditorFocus(editor);

  /** `posRef` rather than `pos` in the closure so the anchor OBJECT stays stable: Base UI memoises
   *  its positioning effect on that identity, and a new one per render restarts it every keystroke. */
  const posRef = React.useRef<number | null>(pos);
  posRef.current = pos;
  const anchor = React.useMemo(() => createNodeAnchor(editor, () => posRef.current), [editor]);

  /** Escape. Reset by the RULE changing — which includes deselecting one entirely — so a dismissed
   *  strip comes back when the rule is selected again rather than staying hidden for the session. */
  const [dismissed, setDismissed] = React.useState(false);
  React.useEffect(() => {
    setDismissed(false);
  }, [pos]);

  // Escape is handled here because `dismissible={false}` below vetoes the primitive's own — see the
  // file header, and `ImageToolbar` for the measurement.
  React.useEffect(() => {
    if (editor.isDestroyed) return;
    const dom = editor.view.dom;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setDismissed(true);
    };
    dom.addEventListener("keydown", onKeyDown, { capture: true });
    return () => dom.removeEventListener("keydown", onKeyDown, { capture: true });
  }, [editor]);

  return (
    <Popover
      open={pos !== null && focused && !dismissed}
      onOpenChange={(next) => {
        if (!next) setDismissed(true);
      }}
      dismissible={false}
      anchor={anchor}
      // Taking focus would collapse the NodeSelection every op here acts on.
      autoFocus={false}
      // Below, and never above — see the file header on why that is a collision rule.
      side="bottom"
      align="start"
      size="panel"
      // See `BubbleToolbar` — the strip brings its own gaps, so the panel hands the spacing over.
      padding="none"
      className="p-1"
      aria-label={labels.hrToolbar}
    >
      <BaseToolbar.Root aria-label={labels.hrToolbar} className={cn(STRIP, BUBBLE_GAP[size])}>
        {RULE_TEXTURES.map((member) => {
          const name = labels[HR_TEXTURE_LABELS[member]];
          return (
            <Tooltip key={member} content={name}>
              <BaseToolbar.Button
                aria-label={name}
                aria-pressed={texture === member}
                className={cn(BUTTON, BUTTON_SIZE[size], texture === member && BUTTON_ON)}
                // Pressing the ACTIVE texture is a no-op rather than a toggle back to `line`: `line`
                // has its own button, so a toggle would give one state two ways to be reached and the
                // set would stop reading as a radio group.
                onClick={() => applyHrLayout(editor, { texture: member })}
                {...preventFocusSteal}
              >
                <RulePreview texture={member} on={texture === member} />
              </BaseToolbar.Button>
            </Tooltip>
          );
        })}

        {/* The rule vocabulary, not a hand-spelled `w-px bg-border-secondary` (AGENTS §4 /
            `rule:check`) — and the same spelling every other strip uses between its groups. */}
        <Separator orientation="vertical" length="full" className="mx-1 self-stretch" />

        <Tooltip content={labels.hrThick}>
          <BaseToolbar.Button
            aria-label={labels.hrThick}
            aria-pressed={thick}
            className={cn(BUTTON, BUTTON_SIZE[size], thick && BUTTON_ON)}
            // A real toggle, unlike the texture buttons above: the axis has two steps and the resting
            // one needs no button of its own to return to.
            onClick={() => applyHrLayout(editor, { weight: thick ? "hairline" : "thick" })}
            {...preventFocusSteal}
          >
            {/* The CURRENT texture at the thick step, so the face says what pressing it produces. */}
            <RulePreview texture={texture} thick on={thick} />
          </BaseToolbar.Button>
        </Tooltip>

        <Separator orientation="vertical" length="full" className="mx-1 self-stretch" />

        <Tooltip content={labels.hrColor}>
          <BaseToolbar.Button
            aria-label={labels.hrColor}
            className={cn(BUTTON, BUTTON_SIZE[size], CONTROL_ICON[size])}
            onClick={() => onOpenPopover("hrColor")}
            {...preventFocusSteal}
          >
            {/* `Palette` and not `Baseline`: the band's text-colour tool wears the A-with-a-bar
                because it colours TYPE. This colours a rule, and the surface it opens can emit a
                value as well as a name. */}
            <PaletteIcon aria-hidden />
          </BaseToolbar.Button>
        </Tooltip>
      </BaseToolbar.Root>
    </Popover>
  );
}
