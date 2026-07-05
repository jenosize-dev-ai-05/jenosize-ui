import * as React from "react";

import { useScrollFade } from "../../lib/scroll-fade";
import { CONTROL_RADIUS, CONTROL_TEXT } from "../field/control-size";

export type TagInputSize = "sm" | "md" | "lg";

/** Props shared by `TagInput` (pills inside the field) and `TagInputOuter` (pills below). */
export interface TagInputBaseProps {
  /** Control height/padding/text size. @default "md" */
  size?: TagInputSize;
  /** Controlled tags. */
  value?: string[];
  /** Uncontrolled initial tags. */
  defaultValue?: string[];
  /** Fires with the full tag list whenever it changes. */
  onValueChange?: (tags: string[]) => void;
  /** Fires with the single tag just committed (typed, separator, or paste-split). */
  onTagAdded?: (tag: string) => void;
  /** Fires with the single tag just removed (pill ✕, or Delete/Backspace on a focused pill). */
  onTagRemoved?: (tag: string) => void;
  /** Keys that commit the draft into a tag. @default ["Enter", ","] */
  separators?: string[];
  /** Maximum number of tags. */
  max?: number;
  /** Allow the same tag more than once. @default false */
  allowDuplicates?: boolean;
  /** Reject a candidate tag when this returns false. */
  validate?: (tag: string) => boolean;
  /** Placeholder shown when empty. @default "Add tag…" */
  placeholder?: string;
  /** Visible label (`Field.Label`), auto-associated with the draft input. */
  label?: string;
  /** Help-circle tooltip after the label (title line). @see tooltipDescription */
  tooltip?: string;
  /** Optional secondary line under {@link tooltip} in the tooltip surface. */
  tooltipDescription?: string;
  /** Helper text under the field (`Field.Description`). Hidden while an `error` shows. */
  hint?: React.ReactNode;
  /** Error state: red border + error ring and `aria-invalid`. @default false */
  invalid?: boolean;
  /** Optional error message (`Field.Error`). A truthy `error` also implies `invalid`. */
  error?: string;
  /** Marks the field required; shows a `*` (brand → red when invalid). @default false */
  required?: boolean;
  /** Disables the field and removal. @default false */
  disabled?: boolean;
  /** Stretch to `w-full` of the container. @default false */
  fullWidth?: boolean;
  /** Cap the visible height to N rows of tags; taller content scrolls (overflow-y-auto).
   *  Inner: scrolls the field shell. Outer: scrolls the pill block below. */
  maxRows?: number;
  /** Form name — one hidden `<input>` per tag is emitted under it. */
  name?: string;
  /** Id of the draft input. */
  id?: string;
  /** Layout/spacing only (margin, width, flex/grid placement), merged via `cn()`. */
  className?: string;
}

// Box geometry (ring/height/h-padding/radius) — NO gap and NO v-padding: those live on the
// flex-wrap content element (TAG_GAP_CLASS / tagShellPy), which is a separate inner layer when
// maxRows nests it inside the chrome. Built from CONTROL_TEXT/CONTROL_RADIUS so text/radius can
// never drift from the field family again; px = UUI input-tags sizes (sm/md px-3, lg px-3.5 = BAR_PX).
export const TAG_SHELL_SIZE: Record<TagInputSize, string> = {
  sm: `min-h-9 px-3 ${CONTROL_TEXT.sm} ${CONTROL_RADIUS}`,
  md: `min-h-10 px-3 ${CONTROL_TEXT.md} ${CONTROL_RADIUS}`,
  lg: `min-h-11 px-3.5 ${CONTROL_TEXT.lg} ${CONTROL_RADIUS}`,
};

// UUI left-tightens the shell once pills are present (`!isEmpty && "pl-2"` / lg `"pl-2.5"`) so the
// first pill sits 8/8/10px from the edge. Compose AFTER TAG_SHELL_SIZE via cn() so pl wins the px.
export const TAG_SHELL_PL_WITH_TAGS: Record<TagInputSize, string> = { sm: "pl-2", md: "pl-2", lg: "pl-2.5" };

/** Vertical rhythm of the content row — UUI: sm `py-2` (dropping to `py-1.5` once pills wrap in),
 *  md `py-2`, lg `py-2.5`. Lives on the content row (the scroll region when maxRows nests). */
export function tagShellPy(size: TagInputSize, hasTags: boolean): string {
  if (size === "sm") return hasTags ? "py-1.5" : "py-2";
  return size === "lg" ? "py-2.5" : "py-2";
}

/** Total vertical padding px of the with-pills content row (for the `useTagRowCap` math):
 *  sm py-1.5 ×2 = 12 · md py-2 ×2 = 16 · lg py-2.5 ×2 = 20. */
export const TAG_ROW_PAD_Y: Record<TagInputSize, number> = { sm: 12, md: 16, lg: 20 };

// Gap between pills (both axes) — as a class (for the flex container) and px (for row measurement).
// Keep the two in sync. UUI's TagList is `gap-1.5` (6px) at EVERY size, inner and outer.
export const TAG_GAP_CLASS: Record<TagInputSize, string> = { sm: "gap-1.5", md: "gap-1.5", lg: "gap-1.5" };
export const TAG_ROW_GAP: Record<TagInputSize, number> = { sm: 6, md: 6, lg: 6 };

/** Focused-pill ring (UUI passes the same recipe into Tag from input-tags): merged with the pill's
 *  base `ring-1 ring-inset ring-border-strong`, focus-visible turns it into a 2px inset brand ring —
 *  the same look as UUI's `ring-2 ring-focus-ring ring-offset-[-2px]`. */
export const TAG_PILL_FOCUS_RING = "outline-none focus-visible:ring-2 focus-visible:ring-ring";

const useIsomorphicLayoutEffect = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect;

export interface TagRowCap {
  ref: React.RefObject<HTMLDivElement | null>;
  style: React.CSSProperties | undefined;
  /** True once content overflows the `maxRows` cap (drives inner top-packing). */
  scrollable: boolean;
}

/** Caps a scrollable tag region to exactly `maxRows` rows by MEASURING the rendered row height
 *  (robust to size/font — incl. taller Thai line boxes — instead of hardcoded px), and delegates
 *  the scroll affordance to {@link useScrollFade} (a subtle top/bottom fade). `rowGap`/`padY` are
 *  the region's static layout px (not font-dependent). Returns a ref for the scroll container, the
 *  inline style to apply, and whether it currently overflows. No-op when `maxRows` is null. */
export function useTagRowCap(maxRows: number | undefined, tagsLen: number, rowGap: number, padY: number): TagRowCap {
  const ref = React.useRef<HTMLDivElement | null>(null);
  const [maxHeight, setMaxHeight] = React.useState<number | undefined>(undefined);

  useIsomorphicLayoutEffect(() => {
    const el = ref.current;
    if (el == null || maxRows == null) {
      setMaxHeight(undefined);
      return;
    }
    const measure = () => {
      const row = el.firstElementChild as HTMLElement | null; // a pill (uniform height); the caret is shorter
      const rowH = row ? row.getBoundingClientRect().height : 0;
      if (rowH === 0) return; // not laid out yet (e.g. jsdom) — leave untouched
      const next = Math.round(padY + maxRows * rowH + Math.max(0, maxRows - 1) * rowGap);
      setMaxHeight((p) => (p === next ? p : next));
    };
    measure();
    const ro = new ResizeObserver(measure); // width rewrap + reflow
    ro.observe(el);
    void document.fonts?.ready.then(measure); // row height shifts once Inter/Noto Sans Thai load
    return () => ro.disconnect();
  }, [maxRows, tagsLen, rowGap, padY]);

  const { maskImage, scrollable } = useScrollFade(ref, { axis: "vertical", enabled: maxRows != null });

  const style: React.CSSProperties | undefined =
    maxRows == null ? undefined : { maxHeight, ...(maskImage && { maskImage, WebkitMaskImage: maskImage }) };

  return { ref, style, scrollable };
}

function escapeRegExp(s: string): string {
  return s.replaceAll(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`);
}

export interface TagPillProps {
  /** Focusable only programmatically (roving focus from the draft input, UUI model). */
  tabIndex: -1;
  /** Marks the element for the pill-focus query (scoped to `pillGroupRef`). */
  "data-tag-pill": "";
  onKeyDown: (e: React.KeyboardEvent<HTMLElement>) => void;
}

export interface UseTagInputResult {
  tags: string[];
  draft: string;
  setDraft: (v: string) => void;
  addTag: (raw: string) => void;
  removeTag: (index: number) => void;
  handleKeyDown: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  handlePaste: (e: React.ClipboardEvent<HTMLInputElement>) => void;
  /** Attach to the draft `Field.Control` — Backspace/ArrowLeft focus-return target. */
  inputRef: React.RefObject<HTMLInputElement | null>;
  /** Attach to an ancestor of the pills — scopes the `[data-tag-pill]` roving-focus query. */
  pillGroupRef: React.RefObject<HTMLDivElement | null>;
  /** Spread onto pill `i`: UUI roving keyboard — Delete/Backspace removes the focused pill,
   *  ←/→ move between pills, → past the last pill returns to the input. */
  getPillProps: (index: number) => TagPillProps;
}

export function useTagInput(opts: TagInputBaseProps): UseTagInputResult {
  const { value, defaultValue, onValueChange, onTagAdded, onTagRemoved, max, disabled, validate } = opts;
  const separators = React.useMemo(() => opts.separators ?? ["Enter", ","], [opts.separators]);
  const allowDuplicates = opts.allowDuplicates ?? false;

  const isControlled = value !== undefined;
  const [internal, setInternal] = React.useState<string[]>(defaultValue ?? []);
  const tags = isControlled ? value : internal;
  const [draft, setDraft] = React.useState("");

  const commit = React.useCallback(
    (next: string[]) => {
      if (!isControlled) setInternal(next);
      onValueChange?.(next);
    },
    [isControlled, onValueChange]
  );

  const accepts = React.useCallback(
    (list: string[], tag: string) => {
      if (!tag) return false;
      if (max != null && list.length >= max) return false;
      if (!allowDuplicates && list.includes(tag)) return false;
      return !(validate && !validate(tag));
    },
    [max, allowDuplicates, validate]
  );

  const addTag = React.useCallback(
    (raw: string) => {
      const t = raw.trim();
      if (!accepts(tags, t)) return;
      commit([...tags, t]);
      onTagAdded?.(t);
      setDraft("");
    },
    [tags, accepts, commit, onTagAdded]
  );

  const removeTag = React.useCallback(
    (index: number) => {
      const removed = tags[index];
      if (removed === undefined) return;
      commit(tags.filter((_, i) => i !== index));
      onTagRemoved?.(removed);
    },
    [tags, commit, onTagRemoved]
  );

  /* ── Roving pill focus (UUI model) ──
   * Backspace/ArrowLeft with the caret at the start of the draft FOCUS the last pill (they no
   * longer delete blind); Delete/Backspace on a focused pill removes it; ←/→ walk the pills and
   * → past the last pill returns to the input. Pills are found by `[data-tag-pill]` inside
   * `pillGroupRef` (UUI queries `[role="row"]` the same way) — no ref-forwarding needed on Tag. */
  const inputRef = React.useRef<HTMLInputElement | null>(null);
  const pillGroupRef = React.useRef<HTMLDivElement | null>(null);
  const pendingFocus = React.useRef<number | null>(null); // pill slot to refocus after a keyboard removal

  const pillEls = React.useCallback(() => [...(pillGroupRef.current?.querySelectorAll<HTMLElement>("[data-tag-pill]") ?? [])], []);

  useIsomorphicLayoutEffect(() => {
    if (pendingFocus.current == null) return;
    const slot = pendingFocus.current;
    pendingFocus.current = null;
    const els = pillEls();
    const target = els.length > 0 ? els[Math.min(slot, els.length - 1)] : undefined;
    (target ?? inputRef.current)?.focus();
  }, [tags, pillEls]);

  const focusLastPill = React.useCallback(() => {
    pillEls().at(-1)?.focus();
  }, [pillEls]);

  const handleKeyDown = React.useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (disabled) return;
      if (separators.includes(e.key)) {
        e.preventDefault();
        addTag(draft);
        return;
      }
      const el = e.currentTarget;
      const atStart = el.selectionStart === 0 && el.selectionEnd === 0;
      const rovesToPills = tags.length > 0 && atStart && (e.key === "ArrowLeft" || (e.key === "Backspace" && draft === ""));
      if (rovesToPills) {
        e.preventDefault();
        focusLastPill();
      }
    },
    [disabled, separators, draft, tags.length, addTag, focusLastPill]
  );

  const getPillProps = React.useCallback(
    (index: number): TagPillProps => ({
      tabIndex: -1,
      "data-tag-pill": "",
      onKeyDown: (e: React.KeyboardEvent<HTMLElement>) => {
        if (disabled || e.target !== e.currentTarget) return;
        switch (e.key) {
          case "Backspace":
          case "Delete": {
            e.preventDefault();
            pendingFocus.current = index; // the pill that slides into this slot (or the input when none is left)
            removeTag(index);
            break;
          }
          case "ArrowLeft": {
            e.preventDefault();
            pillEls()[Math.max(0, index - 1)]?.focus();
            break;
          }
          case "ArrowRight": {
            e.preventDefault();
            const els = pillEls();
            if (index < els.length - 1) els[index + 1]?.focus();
            else inputRef.current?.focus();
            break;
          }
        }
      },
    }),
    [disabled, removeTag, pillEls]
  );

  const handlePaste = React.useCallback(
    (e: React.ClipboardEvent<HTMLInputElement>) => {
      const charSeps = separators.filter((s) => s.length === 1);
      if (charSeps.length === 0) return;
      const re = new RegExp(String.raw`[${charSeps.map(escapeRegExp).join("")}\n]`);
      const text = e.clipboardData.getData("text");
      if (!re.test(text)) return;
      e.preventDefault();
      let next = tags;
      const added: string[] = [];
      for (const part of text.split(re)) {
        const t = part.trim();
        if (accepts(next, t)) {
          next = [...next, t];
          added.push(t);
        }
      }
      if (next !== tags) commit(next);
      for (const t of added) onTagAdded?.(t);
      setDraft("");
    },
    [separators, tags, accepts, commit, onTagAdded]
  );

  return { tags, draft, setDraft, addTag, removeTag, handleKeyDown, handlePaste, inputRef, pillGroupRef, getPillProps };
}
