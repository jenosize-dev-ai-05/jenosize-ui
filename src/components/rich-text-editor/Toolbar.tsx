/**
 * The toolbar — Base UI's `Toolbar` primitive wearing our visuals.
 *
 * AGENTS §1's golden rule, applied to the one part of this component Tiptap does NOT own: `role="toolbar"`,
 * roving arrow-key focus, `focusableWhenDisabled` and the disabled-item semantics all come from
 * `@base-ui/react/toolbar`. Tiptap owns the editing surface; the chrome around it is ours on Base UI,
 * exactly like every other control in the library.
 *
 * **Not exported publicly, and not a compound part.** `RichTextEditor` is Tier A · data-first,
 * flat-only (`compound:check` fails a `TIER_A` name shipping any PascalCase component property), so
 * this is internal — the same posture `field/shell.tsx` and `avatar/shared.ts` hold.
 *
 * Two rules every control here obeys, no exceptions:
 *
 * 1. **`onMouseDown` is prevented** (`preventFocusSteal` from `range.ts`). Pressing a button otherwise
 *    blurs the editor, the contenteditable collapses its selection, and the command runs against
 *    nothing. This is the single most common way a hand-rolled editor toolbar is broken.
 * 2. **Active state arrives as a SNAPSHOT, never as the editor.** The subtree is fed a plain object of
 *    booleans from `useEditorState` and is `React.memo`'d on it. Passing the `editor` down instead
 *    would re-render the whole strip on every keystroke, because the editor's identity is stable while
 *    its content is not — which is why `shouldRerenderOnTransaction` is the wrong mechanism
 *    (deprecated at 3.30.0 by its own TSDoc) and a selector subscription is the right one.
 */
import { Toolbar as BaseToolbar } from "@base-ui/react/toolbar";
import * as React from "react";

import { cn } from "../../lib/cn";
import { devWarn } from "../../lib/dev-warn";
import { ruleEdge } from "../../lib/rule";
import { CONTROL_ICON } from "../field/control-size";
import { Select } from "../select/Select";
import { Separator } from "../separator/Separator";
import { Tooltip } from "../tooltip/Tooltip";

import { preventFocusSteal } from "./range";
import { TableMenu } from "./TableMenu";
import {
  BLOCK_TYPES,
  BLOCK_TYPE_ORDER,
  CODE_LANGUAGES,
  CODE_LANGUAGE_ORDER,
  isPopoverTool,
  isPressable,
  isSelectTool,
  isViewTool,
  readCodeLanguage,
  TOOL_REGISTRY,
  type PopoverSurface,
  type PopoverTool,
  type RichTextViewState,
  type SelectTool,
  type ViewTool,
  type RichTextBlockType,
  type RichTextCodeLanguage,
  type RichTextTool,
} from "./tools";

import type { Editor } from "./engine";
import type { RICH_TEXT_EDITOR_LABELS } from "./labels";
import type { LabelReader } from "../../lib/labels";
import type { ControlSize } from "../field/control-size";

type Labels = LabelReader<typeof RICH_TEXT_EDITOR_LABELS>;

/* The `SelectTool` / `PopoverTool` unions and their guards used to live here. They moved to `tools.ts`
 * in phase 4, unchanged: they are facts ABOUT the table, and the slash menu became a second reader of
 * "does this tool open a surface rather than run a command". */

/* ------------------------------------------------------------------ the snapshot */

/**
 * What the toolbar actually needs to know, and nothing more.
 *
 * One flat record of primitives, so `useEditorState`'s `equalityFn` can compare it shallowly and skip
 * the re-render on the vast majority of transactions — typing inside a bold run changes the document
 * on every keystroke and changes this object on none of them.
 */
export interface ToolbarSnapshot {
  active: Readonly<Record<string, boolean>>;
  disabled: Readonly<Record<string, boolean>>;
  blockType: RichTextBlockType;
  /** The `<Select>`'s value while the caret is in a code block. Meaningless elsewhere — the control is
   *  disabled there — but read unconditionally, because a field that only exists sometimes would make
   *  {@link snapshotsEqual} asymmetric, which is the exact shape of the bug that froze the strip. */
  codeLanguage: RichTextCodeLanguage;
}

/**
 * The all-off snapshot, used before the editor exists.
 *
 * `immediatelyRender: false` means `useEditor` returns `null` on the first render, so there is a beat
 * with no instance to read state from. The first draft gated the whole toolbar on `snapshot !== null`
 * and the toolbar therefore never rendered at all in tests — and would have popped in a frame late in
 * the browser. Rendering the strip immediately in its resting state is both more robust and better:
 * the chrome does not reflow once the document arrives.
 */
export const EMPTY_SNAPSHOT: ToolbarSnapshot = { active: {}, disabled: {}, blockType: "paragraph", codeLanguage: "plain" };

/** Build the snapshot for exactly the tools on screen. Keyed by the tool ids in use rather than the
 *  whole registry, so a `basic` toolbar does not pay for `full`'s predicates on every transaction. */
export function readSnapshot(editor: Editor, tools: readonly RichTextTool[]): ToolbarSnapshot {
  const active: Record<string, boolean> = {};
  const disabled: Record<string, boolean> = {};
  for (const id of tools) {
    const spec = TOOL_REGISTRY[id];
    active[id] = spec.isActive(editor);
    disabled[id] = spec.isDisabled?.(editor) ?? false;
  }
  let blockType: RichTextBlockType = "paragraph";
  for (const key of BLOCK_TYPE_ORDER) {
    if (BLOCK_TYPES[key].isActive(editor)) {
      blockType = key;
      break;
    }
  }
  return { active, disabled, blockType, codeLanguage: readCodeLanguage(editor) };
}

/**
 * Shallow, over the two records plus the block member. A deep compare would cost more than the render
 * it saves; a reference compare would never hit, because `readSnapshot` returns a new object every
 * transaction by construction.
 *
 * **The key-count check is load-bearing, and its absence was a real freeze.** The first version
 * iterated `Object.entries(a.*)` only, which makes the comparison ASYMMETRIC: {@link EMPTY_SNAPSHOT}
 * has no keys at all, so it compared EQUAL to every real snapshot whose `blockType` also happened to
 * be `paragraph` — and an `equalityFn` that says "equal" is an update SUPPRESSED. A document opening
 * on a paragraph therefore pinned the whole strip in its resting state until the caret first entered a
 * heading: `undo`/`redo`/`indent` never greyed, `bold` never lit. It looked like the tools did
 * nothing, and `indent` — which is unavailable outside a list, so its command genuinely no-ops — was
 * where it read as broken. Comparing lengths first is what makes "one side has no keys" a difference
 * rather than a vacuous truth.
 */
export function snapshotsEqual(a: ToolbarSnapshot | null, b: ToolbarSnapshot | null): boolean {
  // `null` is the selector's honest answer while there is no editor to read — not an empty snapshot,
  // which is a claim that every tool is available. Two of them are the same nothing; one is a change.
  if (a === null || b === null) return a === b;
  if (a.blockType !== b.blockType) return false;
  if (a.codeLanguage !== b.codeLanguage) return false;
  return flagsEqual(a.active, b.active) && flagsEqual(a.disabled, b.disabled);
}

type Flags = Readonly<Record<string, boolean>>;

function flagsEqual(a: Flags, b: Flags): boolean {
  const keys = Object.keys(a);
  if (keys.length !== Object.keys(b).length) return false;
  for (const key of keys) if (a[key] !== b[key]) return false;
  return true;
}

/* ------------------------------------------------------------------ visuals */

/** The strip's bottom seam — the line that separates the toolbar band from the document below it. It is
 *  a CHROME band edge, so it draws from the rule vocabulary via `ruleEdge` (a transparent `border-b`
 *  the layout is measured against, plus an `::after` carrying the paint) and never a hand-spelled
 *  `border-b border-secondary`. Fixed at `line`: the seam is structural, not a caller's choice, and the
 *  shell's `overflow-hidden` already clips it flush to the ring on both sides. */
const STRIP_SEAM = ruleEdge("line", "bottom");

/** The strip. `bg-secondary` would fight `bg-ghost-hover` (the translucent hover role every button here
 *  uses), so the band stays on the shell's own `bg-primary` and the seam alone does the separating. */
const STRIP: Record<ControlSize, string> = {
  sm: "gap-0.5 px-2 py-1.5",
  md: "gap-0.5 px-2.5 py-2",
  lg: "gap-1 px-3 py-2",
};

/**
 * Where this strip is rendered — **a named union, not a `bubble?: boolean`**, because the two answers
 * are places rather than an on/off (AGENTS §4), and a third one (a floating table strip, say) would
 * otherwise arrive as a second boolean that can contradict the first.
 *
 * What the member owns, in this one table:
 *
 * - **`band`** — the strip inside the editor's own box. It carries the seam that separates it from the
 *   document, and it WRAPS: a `full` toolbar in a narrow column has to go to a second row rather than
 *   push the shell wide.
 * - **`bubble`** — the same strip inside a floating surface over the selection. No seam (the popover's
 *   own edge is already the boundary — a seam there would draw a line across a 32px-tall card), no
 *   wrap (the surface is `w-max`, so wrapping is not a thing that can happen), and no padding of its
 *   own: the popover supplies it, so the two cannot double up.
 */
export type ToolbarSurface = "band" | "bubble";

const SURFACE: Record<ToolbarSurface, string> = {
  band: cn("flex-wrap", STRIP_SEAM),
  bubble: "flex-nowrap",
};

/** Gap only — the gutter is the popover's `className="p-1"`, and the size ladder still applies because
 *  the BUTTONS keep their own size ladder inside it. Exported for `LinkToolbar`, which is a floating
 *  strip that is not a `ToolbarView`: one spelling, so the three floating strips cannot space
 *  differently. */
export const BUBBLE_GAP: Record<ControlSize, string> = { sm: "gap-0.5", md: "gap-0.5", lg: "gap-1" };

const SURFACE_SIZE: Record<ToolbarSurface, Record<ControlSize, string>> = {
  band: STRIP,
  bubble: BUBBLE_GAP,
};

/**
 * A toolbar button.
 *
 * Its own resting state is transparent — a strip of 13 outlined buttons reads as a wall — and the ON
 * state is the brand wash rather than a fill, so an active mark is legible without the button looking
 * pressed-and-stuck. `bg-ghost-hover` is the deliberately TRANSLUCENT hover role, which is what lets
 * one hover wash sit correctly on the toolbar band, on a card, and in both themes.
 *
 * **The unavailable state keys on `data-disabled`, NOT the `disabled:` variant.** Base UI's toolbar
 * button is `focusableWhenDisabled` by default — a disabled item stays in the roving tab order, so a
 * keyboard user discovers that it exists rather than watching it vanish — which means it emits
 * `aria-disabled` + `data-disabled` and NEVER the native `disabled` attribute. A `disabled:` variant
 * therefore matches nothing at all: it compiles, it ships, and it is silently dead. That is exactly
 * what shipped here, and it is why `indent` "did not work" — outside a list it was correctly
 * unavailable, and still painted, hovered and tooltipped like a live button, so the only signal left
 * was that clicking it did nothing. Same idiom as `Tabs.tsx`'s `data-[disabled]:` pair.
 *
 * The hover classes are REPEATED under `data-[disabled]:` rather than the base pair being removed: the
 * attribute selector is what outranks the plain `hover:` rule, and order inside this string cannot.
 *
 * **The fade is `opacity-50`, not `text-fg-disabled`** — that role and `fg-quaternary` are the SAME
 * value in both themes (`neutral-400` / `neutral-600`, `theme.css`), so recolouring an already
 * quaternary glyph to it changes nothing on screen. `opacity-50` beside `cursor-not-allowed` is the
 * shipped idiom for exactly this state (`Tabs.tsx`, `Pagination.tsx`).
 *
 * **Exported for `LinkToolbar`**, whose three controls are not `RichTextTool`s (nothing puts *Open
 * link* on a band toolbar) but must be the same button all the same. A second recipe over there is
 * how a floating strip comes to hover differently from the one beside it — the drift `ToolbarSurface`
 * exists to prevent for the two strips that DO render `ToolbarView`.
 */
/* `focus-visible:outline-solid` is load-bearing, not decoration. Tailwind v4 paints an outline WIDTH
 * through `--tw-outline-style`, and `outline-none` (needed so the button rests with no ring) sets that
 * variable to `none` for the whole element. The focus-visible utilities then applied their width and
 * offset onto a style of `none`: measured on the Bold button while `:focus-visible` matched —
 * `outline-style: none`, `outline-width: 2px`, `--tw-outline-style: none` — so every toolbar button,
 * band and bubble alike, had NO visible focus ring. Invisible to the pixel gate (baselines are shot at
 * rest) and to axe (an unpainted outline is still a focusable button). Naming the style under the same
 * variant restores it, and wins by tailwind-merge rather than by cascade order. */
export const BUTTON =
  "inline-flex shrink-0 items-center justify-center rounded-md text-fg-quaternary transition-colors outline-none select-none hover:bg-ghost-hover hover:text-fg-quaternary_hover focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-focus-ring data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50 data-[disabled]:hover:bg-transparent data-[disabled]:hover:text-fg-quaternary";

/** The pressed face. Exported for `HrToolbar`, whose texture buttons are a radio group and whose
 *  weight button is a toggle — one spelling, so a strip's "on" cannot drift from the band's. */
export const BUTTON_ON = "bg-brand-primary text-fg-brand-secondary hover:bg-brand-primary hover:text-fg-brand-secondary_hover";

export const BUTTON_SIZE: Record<ControlSize, string> = {
  sm: "size-7",
  md: "size-8",
  lg: "size-9",
};

/* ------------------------------------------------------------------ one control */

/**
 * A toolbar button, and — for the one tool that needs it — **something a popup can be rendered
 * THROUGH.**
 *
 * The rest props are what make that possible, and they are not decoration: Base UI's `render` hands a
 * trigger's props (`aria-haspopup`, `aria-expanded`, `aria-controls`, `id`, `ref`, its own handlers) to
 * whatever element it is given, and a component that does not forward them absorbs the lot silently.
 * Measured: with `<TableMenu trigger={<ToolButton …/>}>` and no forwarding, the button rendered with no
 * `aria-haspopup` at all and clicking it did nothing — the menu was mounted and could never be opened.
 * They are spread LAST so the caller's handlers win outright rather than being deleted by ours (AGENTS
 * §4 · post-spread), and Base UI's own `mergeProps` chains the event handlers rather than replacing
 * them, so `preventFocusSteal` still runs alongside the trigger's `mousedown`.
 */
interface ToolButtonProps extends Omit<React.ComponentPropsWithRef<"button">, "id" | "disabled" | "className" | "children"> {
  id: RichTextTool;
  size: ControlSize;
  labels: Labels;
  active: boolean;
  disabled: boolean;
  /**
   * Runs the tool, and hands over **the button that was pressed** — which is what a `popover` tool's
   * surface anchors to.
   *
   * **Optional, because one button is not a runner:** the Table button, while the caret is inside a
   * table, is the TRIGGER of the two-level op menu (`TableMenu`), so the click belongs to Base UI's
   * menu and a handler of ours would fight it.
   *
   * It arrives as the click's `currentTarget` rather than through a pre-bound ref, and that changed in
   * phase 4 for a concrete reason: a bubble toolbar renders the SAME strip a second time, so one ref
   * per popover tool would have had two elements racing to claim it and the surface would have opened
   * under whichever mounted last. An element passed at press time cannot be ambiguous.
   */
  onRun?: (id: RichTextTool, element: HTMLElement) => void;
}

/**
 * The button's FACE — the element itself, with no tooltip around it.
 *
 * It is split out because **a Base UI popup trigger has to be handed the ELEMENT, and a `<Tooltip>`
 * wrapped INSIDE our own component swallows what the popup needs.** Measured, with
 * `<TableMenu trigger={<ToolButton …/>}>`: the popup opened and was even `aria-labelledby` the button
 * (that only needs the id, which travels as a plain prop) — but the trigger stayed
 * `aria-expanded="false"`, i.e. Base UI never got the trigger ELEMENT, so the menu registered no
 * floating node id and its first submenu read as a SIBLING and closed the whole menu (`TableMenu`'s
 * header has the full trace). The documented composition is the other order —
 * `trigger={<Tooltip …><button/></Tooltip>}`, tooltip OUTSIDE, which `<Tooltip>` supports by
 * forwarding every prop it does not name — and that is what {@link TableMenuTrigger} builds.
 *
 * `aria-pressed` is set only for tools that HAVE an on state. An action (undo, clear formatting)
 * announcing `aria-pressed="false"` would claim to be a toggle that is currently off, which is a lie
 * about its role — so those get no `aria-pressed` at all rather than a `false`.
 */
function ToolButtonFace({ id, size, labels, active, disabled, onRun, onClick, onMouseDown, ...rest }: ToolButtonProps) {
  const spec = TOOL_REGISTRY[id];
  // The ON glyph where the member declares one — the two states are different ACTIONS there, not one
  // state (see `ToolSpec.iconActive`). `??` and not `||`: a member either declares it or does not.
  const Icon = (active ? spec.iconActive : undefined) ?? spec.icon;
  if (!Icon) return null;

  const name = labels[spec.label];
  // Straight off the registry's `kind`. An earlier version kept a hand-written `ACTION_ONLY` set here
  // whose comment claimed it was "derived from the registry" — it was not, it was a second list that
  // could drift from the table it described. `action` being a real member of `ToolKind` is what makes
  // this one lookup instead (AGENTS §4: the member owns every behaviour derived from it, in ONE table).
  const isToggle = isPressable(id);

  return (
    <BaseToolbar.Button
      // The glyph is the component's OWN fixed mark, not a caller slot, so it keeps `aria-hidden`
      // and the button carries the name (AGENTS §4 slots).
      aria-label={name}
      aria-pressed={isToggle ? active : undefined}
      disabled={disabled}
      className={cn(BUTTON, BUTTON_SIZE[size], CONTROL_ICON[size], active && BUTTON_ON)}
      /* **Both handlers run, and they are chained by hand rather than by spread order** — because
         either order of a bare spread silently deletes one of them, and each deletion is a shipped bug
         we watched: `{...rest}` AFTER our own `onClick` replaced it, so Bold stopped bolding; before
         it, the popup's own handler went instead, so the menu stopped opening. `preventFocusSteal` is
         chained the same way, and it must stay FIRST so the caret survives the press whatever the
         wrapper does next. */
      onClick={(event) => {
        onRun?.(id, event.currentTarget);
        onClick?.(event);
      }}
      onMouseDown={(event) => {
        preventFocusSteal.onMouseDown(event);
        onMouseDown?.(event);
      }}
      {...rest}
    >
      <Icon aria-hidden />
    </BaseToolbar.Button>
  );
}

/** The tooltip a tool wears — its name, plus its shortcut for the platform when it has one. ONE
 *  spelling, because the face is now wrapped in two places. */
function toolTooltip(id: RichTextTool, labels: Labels): string {
  const spec = TOOL_REGISTRY[id];
  const name = labels[spec.label];
  return spec.shortcut ? labels.shortcut({ name, keys: formatShortcut(spec.shortcut, isApplePlatform()) }) : name;
}

/** A tool button, tooltip and all — every tool but one. */
function ToolButton(props: ToolButtonProps) {
  return (
    <Tooltip content={toolTooltip(props.id, props.labels)}>
      <ToolButtonFace {...props} />
    </Tooltip>
  );
}

/**
 * The **Table** button while the caret is inside a table: the trigger of the two-level op menu.
 *
 * The tooltip is on the OUTSIDE here, and that is the load-bearing difference from {@link ToolButton} —
 * see {@link ToolButtonFace}. `onRun` is deliberately absent: the click belongs to Base UI's menu, and
 * a handler of ours would fight it.
 */
function TableMenuTrigger({
  editor,
  size,
  labels,
  disabled,
  onOpenCellColor,
}: {
  editor: Editor;
  size: ControlSize;
  labels: Labels;
  disabled: boolean;
  onOpenCellColor: (() => void) | undefined;
}) {
  return (
    <TableMenu
      editor={editor}
      labels={labels}
      size={size}
      onOpenCellColor={onOpenCellColor}
      trigger={
        <Tooltip content={toolTooltip("table", labels)}>
          <ToolButtonFace id="table" size={size} labels={labels} active disabled={disabled} />
        </Tooltip>
      }
    />
  );
}

/**
 * Render `Mod+Shift+S` for the current platform.
 *
 * `Mod` is Tiptap's own platform-neutral token and the registry stores it that way on purpose — a
 * hard-coded `⌘` is wrong on Windows and a hard-coded `Ctrl` wrong on macOS. The platform is read at
 * render rather than at module scope, so SSR does not bake one answer into the markup.
 *
 * Built by mapping the parts rather than chaining `String#replace` with computed values: a non-literal
 * replacement silently treats `$&`/`$1` in the replacement as capture-group syntax, which is the
 * `unicorn/no-unsafe-string-replacement` rule's whole point. Mapping a split list cannot have that
 * class of bug at all.
 */
const APPLE_KEYS: Record<string, string> = { Mod: "⌘", Shift: "⇧", Alt: "⌥", Ctrl: "⌃" };
const OTHER_KEYS: Record<string, string> = { Mod: "Ctrl" };

export function formatShortcut(shortcut: string, isApple: boolean): string {
  const table = isApple ? APPLE_KEYS : OTHER_KEYS;
  const parts = shortcut.split("+").map((part) => table[part] ?? part);
  // macOS writes modifiers unseparated (⌘⇧S); everywhere else keeps the plus signs (Ctrl+Shift+S).
  return parts.join(isApple ? "" : "+");
}

/** Whether to use the Apple glyphs. `navigator.platform` is deprecated but still the only reliable
 *  signal on Safari; `userAgent` is the fallback. Guarded for SSR. */
function isApplePlatform(): boolean {
  if (typeof navigator === "undefined") return false;
  return /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
}

/* ------------------------------------------------------------------ the strip */

export interface RichTextToolbarViewProps {
  editor: Editor;
  /** Already resolved from the `toolbar` prop — inner arrays are visual groups. */
  groups: readonly (readonly RichTextTool[])[];
  size: ControlSize;
  labels: Labels;
  snapshot: ToolbarSnapshot;
  disabled: boolean;
  /** Where this strip is rendered — see {@link ToolbarSurface}. @default "band" */
  surface?: ToolbarSurface;
  /** The strip's accessible name. A bubble strip is a SECOND `role="toolbar"` on the same page, so it
   *  must not answer to the band's name — two toolbars called "Text formatting" is a list a screen
   *  reader user cannot navigate. */
  ariaLabel: string;
  /** Opens a tool's popover, against the button that was pressed. The host owns every surface, because
   *  it owns both the open state and the saved range — this strip is memoised on a snapshot and knows
   *  about neither. */
  onOpenPopover: (id: PopoverTool, anchor: HTMLElement) => void;
  /**
   * Opens a surface at the CARET rather than at a button — today only the table menu's *Cell fill*
   * row needs it.
   *
   * A second opener rather than a widened first, because the two differ in what they hang from and
   * both answers are right where they are used: a tool button is a stable element the popup can point
   * at, while a menu ROW is unmounted by its own press (`closeOnClick`), and a popup anchored to a
   * detached element lands at the viewport origin — measured once already for this component's
   * bubble strip. Optional, so a strip rendered without it simply offers no fill row.
   */
  onOpenSurface?: (id: PopoverSurface) => void;
  /**
   * The chrome state the view tools show — `fullscreen` today. **Not part of {@link ToolbarSnapshot}**,
   * because a snapshot is what `readSnapshot` derives from the EDITOR, and the size of the box is not a
   * fact about the document.
   *
   * Optional, with {@link RichTextToolbarViewProps.onToggleView}, because the strips whose contents are
   * FIXED cannot contain a view tool at all — the image strip's groups are a module constant. Where the
   * pair is absent a view tool is **dropped rather than rendered dead**, which is the same call
   * `ToolButtonFace` makes for a glyph-less tool and `slash.ts` makes for a menu row: a button that
   * looks alive and does nothing is the one outcome this component refuses everywhere.
   */
  view?: RichTextViewState;
  /** Toggle a view tool. The host owns the state for the same reason it owns the popovers. */
  onToggleView?: (id: ViewTool) => void;
}

function ToolbarViewImpl(props: RichTextToolbarViewProps) {
  const { editor, groups, size, labels, snapshot, disabled, surface = "band", ariaLabel, view, onOpenPopover, onOpenSurface, onToggleView } = props;

  const run = React.useCallback(
    (id: RichTextTool, element: HTMLElement) => {
      if (isPopoverTool(id)) {
        onOpenPopover(id, element);
        return;
      }
      if (isViewTool(id)) {
        onToggleView?.(id);
        return;
      }
      TOOL_REGISTRY[id].run(editor);
    },
    [editor, onOpenPopover, onToggleView]
  );

  const setBlock = React.useCallback(
    (next: RichTextBlockType) => {
      BLOCK_TYPES[next].apply(editor);
    },
    [editor]
  );

  const setLanguage = React.useCallback(
    (next: RichTextCodeLanguage) => {
      // `updateAttributes` rather than `setCodeBlock`: the caret is already inside the block, and
      // re-setting the node type would collapse the selection to its start on every pick.
      editor.chain().focus().updateAttributes("codeBlock", { language: CODE_LANGUAGES[next].attr }).run();
    },
    [editor]
  );

  const blockOptions = React.useMemo(() => BLOCK_TYPE_ORDER.map((key) => ({ value: key, label: labels[BLOCK_TYPES[key].label] })), [labels]);

  const languageOptions = React.useMemo(
    () => CODE_LANGUAGE_ORDER.map((key) => ({ value: key, label: CODE_LANGUAGES[key].name ?? labels.codeLanguagePlain })),
    [labels]
  );

  return (
    <BaseToolbar.Root aria-label={ariaLabel} disabled={disabled} className={cn("flex items-center", SURFACE[surface], SURFACE_SIZE[surface][size])}>
      {groups.map((group, index) => (
        // The group's identity is its membership — a stable, meaningful key without an index, except
        // that two presets could in principle declare the same group twice, so the index disambiguates.
        <React.Fragment key={`${group.join(",")}-${index}`}>
          {index > 0 ? (
            // The rule vocabulary, not a hand-spelled `w-px bg-border-secondary` (AGENTS §4 / rule:check).
            <Separator orientation="vertical" length="full" className="mx-1 self-stretch" />
          ) : null}
          <BaseToolbar.Group className="flex items-center gap-0.5">
            {/* A view tool with no handler behind it is dropped here rather than rendered inert —
                see the `view` prop. Nothing is dropped in practice: the only strips without the pair
                are the ones whose groups are fixed constants. */}
            {group
              .filter((id) => onToggleView !== undefined || !isViewTool(id))
              .map((id) =>
                isSelectTool(id) ? (
                  id === "blockType" ? (
                    <ToolSelect
                      key={id}
                      id={id}
                      size={size}
                      name={labels.blockType}
                      value={snapshot.blockType}
                      options={blockOptions}
                      onChange={setBlock}
                      disabled={disabled}
                      width="w-36"
                    />
                  ) : (
                    <ToolSelect
                      key={id}
                      id={id}
                      size={size}
                      name={labels.codeLanguage}
                      value={snapshot.codeLanguage}
                      options={languageOptions}
                      onChange={setLanguage}
                      // The one Select whose availability is a question — greyed outside a code block.
                      disabled={disabled || (snapshot.disabled[id] ?? false)}
                      width="w-32"
                    />
                  )
                ) : id === "table" && (snapshot.active[id] ?? false) ? (
                  /* The ONE tool whose button changes what it IS with the caret. Inside a table it opens
                   the two-level op menu, as that menu's own TRIGGER rather than by handing an anchor to
                   the host: a Base UI menu that is positioned by `anchor` registers no floating node id,
                   so its first submenu reads as a SIBLING and closes the whole menu (measured —
                   `TableMenu`'s header). Outside a table it is an ordinary popover tool and the insert
                   grid is anchored to the button as before. */
                  <TableMenuTrigger
                    key={id}
                    editor={editor}
                    size={size}
                    labels={labels}
                    disabled={disabled || (snapshot.disabled[id] ?? false)}
                    onOpenCellColor={onOpenSurface ? () => onOpenSurface("cellColor") : undefined}
                  />
                ) : (
                  <ToolButton
                    key={id}
                    id={id}
                    size={size}
                    labels={labels}
                    // A view tool's on state is the host's, keyed by the tool itself — the snapshot
                    // answers `false` for it, because the editor cannot know how big its own box is.
                    active={isViewTool(id) ? (view?.[id] ?? false) : (snapshot.active[id] ?? false)}
                    disabled={disabled || (snapshot.disabled[id] ?? false)}
                    onRun={run}
                  />
                )
              )}
          </BaseToolbar.Group>
        </React.Fragment>
      ))}
    </BaseToolbar.Root>
  );
}

/** Memoised on the snapshot — see the file header. Without this the whole strip re-renders on every
 *  keystroke, which is the cost `useEditorState` exists to avoid. */
export const ToolbarView = React.memo(ToolbarViewImpl);

/* ------------------------------------------------------------------ the select tools */

interface ToolSelectProps<T extends string> {
  id: SelectTool;
  size: ControlSize;
  /** The control's accessible name. A string rather than a label KEY, because the two select tools
   *  name themselves from different places — one from the label table, one from `CODE_LANGUAGES`. */
  name: string;
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (next: T) => void;
  disabled: boolean;
  /** A fixed width per tool, so the strip does not reflow as the value changes under the caret. Layout
   *  only, which is the one thing `className` is for. */
  width: string;
}

/**
 * One question with one answer, so ONE control (AGENTS §4) — never four heading buttons that can each
 * be pressed and only one of which can win.
 *
 * Generic over its member type rather than duplicated per tool: `blockType` and `codeLanguage` differ
 * only in their option list and their command, and a second copy of this would be a second place the
 * seamless/focus/width decisions could drift.
 *
 * `seamless` is the boxless affordance: inside a toolbar band the Select's own ring/shadow/fill would
 * be a second box fighting the strip, so it takes the host's instead (`docs/seamless-policy.md`).
 * `fullWidth={false}` because this is the toolbar case that prop exists for — several controls inline
 * in one row.
 */
function ToolSelect<T extends string>({ id, size, name, value, options, onChange, disabled, width }: ToolSelectProps<T>) {
  return (
    <Select<T>
      key={id}
      aria-label={name}
      options={options}
      value={value}
      // Select's contract is `(value: T | null, event) => void` — it can clear. Neither of these
      // questions has a "none" answer (text is always SOME block; a code block always has some
      // language, `plain` included), so a null is dropped rather than mapped to a default, which
      // would silently turn a stray clear into a real edit of the document.
      onValueChange={(next) => {
        if (next !== null) onChange(next);
      }}
      disabled={disabled}
      size={size === "lg" ? "md" : "sm"}
      seamless
      fullWidth={false}
      className={width}
      {...preventFocusSteal}
    />
  );
}

/** Reported once, from the host, when a listed tool's extension is missing — a silently inert button
 *  is the one outcome worse than an error (AGENTS §4 / `dev-warn`). */
export function warnMissingExtensions(tools: readonly RichTextTool[], present: ReadonlySet<string>): void {
  for (const id of tools) {
    const missing = TOOL_REGISTRY[id].requires.filter((key) => !present.has(key));
    if (missing.length > 0) {
      devWarn(
        `<RichTextEditor toolbar> lists "${id}", but its extension${missing.length > 1 ? "s" : ""} ${missing.map((m) => `"${m}"`).join(", ")} ${missing.length > 1 ? "are" : "is"} not enabled — the button would do nothing. Remove the tool or enable the extension.`
      );
    }
  }
}
