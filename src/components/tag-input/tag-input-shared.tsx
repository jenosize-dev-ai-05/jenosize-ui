import * as React from "react";

import { useIsomorphicLayoutEffect } from "../../lib/use-isomorphic-layout-effect";
import { CONTROL_RADIUS, CONTROL_TEXT } from "../field/control-size";

import type { TagInputLabels } from "./labels";

export type TagInputSize = "sm" | "md" | "lg";

/** Which keystroke commits the draft into a tag. A NAMED set, not raw `string[]`: the old shape
 *  mixed two vocabularies in one array (`"Enter"` is a `KeyboardEvent.key`, `","` is a literal
 *  character), so `"Comma"`/`"Spacebar"`/`"COMMA"` all type-checked and all silently did nothing —
 *  and whether a separator ALSO split a pasted list was derived from `s.length === 1`, i.e. from
 *  spelling rather than intent. Each name now owns exactly one key AND one paste character. */
export type TagInputSeparator = "enter" | "comma" | "semicolon" | "space" | "tab";

/** `key` = the `KeyboardEvent.key` that commits · `paste` = the character a pasted list splits on.
 *  `enter` owns `"\n"` — it IS the newline key, so `separators={["enter"]}` splits a pasted
 *  multi-line list (the old code bailed out of the paste path entirely in that case). */
const SEPARATOR: Record<TagInputSeparator, { key: string; paste: string }> = {
  enter: { key: "Enter", paste: "\n" },
  comma: { key: ",", paste: "," },
  semicolon: { key: ";", paste: ";" },
  space: { key: " ", paste: " " },
  tab: { key: "Tab", paste: "\t" },
};

const DEFAULT_SEPARATORS: TagInputSeparator[] = ["enter", "comma"];

/** Props shared by `TagInput` (pills inside the field) and `TagInputOuter` (pills below). */
export interface TagInputBaseProps {
  /** Control height/padding/text size. @default "md" */
  size?: TagInputSize;
  /** Override this component's own copy — the i18n seam. Merges under `<JenosizeUIProvider labels>`;
   *  a per-instance key wins. See `docs/i18n-policy.md`. */
  labels?: TagInputLabels;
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
  /** Which keystrokes commit the draft into a tag — each also splits a pasted list on its own
   *  character (`enter` → newline, `tab` → tab). @default ["enter", "comma"] */
  separators?: TagInputSeparator[];
  /** Maximum number of tags. */
  max?: number;
  /** Allow the same tag more than once. @default false */
  allowDuplicates?: boolean;
  /** Reject a candidate tag when this returns false — the input-side filter.
   *  (Named like the native `accept` attribute: what the control will take in. The form
   *  layer's `validate` bag is a different axis — what PASSES on submit.) */
  accept?: (tag: string) => boolean;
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
  /** Suppress the visual `*` while keeping `required` semantics — for forms where every
   *  field is required and the asterisks become noise (UUI parity). @default false */
  hideRequiredIndicator?: boolean;
  /** Disables the field and removal. @default false */
  disabled?: boolean;
  /** Whether the field column takes `w-full`. Only OBSERVABLE where the parent would otherwise let
   *  the column shrink-to-fit (a flex row / grid cell) — in a plain block container it fills either
   *  way. Bound the field with a width in `className` (`w-64`, `max-w-56`). @default true */
  fullWidth?: boolean;
  /** Start slot: a **node** renders as an icon (`fg-quaternary`); a **string** as a muted text
   *  affix. Sits before the pill row. */
  leading?: React.ReactNode;
  /** End slot: a **node** renders as an icon; a **string** as a muted text affix. */
  trailing?: React.ReactNode;
  /** Bordered/interactive segment flush to the START edge — a unit, a `<NativeSelect seamless>`, or
   *  an icon `<Button seamless>`. Wrap static content in `<InputAddon>`. @see InputAddon */
  leadingAddon?: React.ReactNode;
  /** Bordered/interactive segment flush to the END edge (a "Clear all" button, a scope select, …). @see InputAddon */
  trailingAddon?: React.ReactNode;
  /** Cap the visible height to N rows of tags — the same contract as `Select`/`Combobox`
   *  (`field/tag-row.tsx`): unset = pills wrap and the control grows · `1` = one row, scrolling
   *  sideways · `n>1` = n rows, then scrolling vertically. Inner: scrolls the field shell.
   *  Outer: scrolls the pill block below. */
  maxRows?: number;
  /** Form name — one hidden `<input>` per tag is emitted under it. */
  name?: string;
  /** Id of the draft input. */
  id?: string;
  /** Layout/spacing only (margin, width, flex/grid placement), merged via `cn()`. */
  className?: string;
}

// Box geometry (ring/height/h-padding/radius) — NO gap and NO v-padding: those live on the
// flex-wrap content element (`field/tag-row.tsx`: TAG_GAP_CLASS / tagShellPy), which is a separate
// inner layer when maxRows nests it inside the chrome. Built from CONTROL_TEXT/CONTROL_RADIUS so
// text/radius can never drift from the field family again; px = UUI input-tags sizes (sm/md px-3,
// lg px-3.5 = BAR_PX).
export const TAG_SHELL_SIZE: Record<TagInputSize, string> = {
  sm: `min-h-9 px-3 ${CONTROL_TEXT.sm} ${CONTROL_RADIUS}`,
  md: `min-h-10 px-3 ${CONTROL_TEXT.md} ${CONTROL_RADIUS}`,
  lg: `min-h-11 px-3.5 ${CONTROL_TEXT.lg} ${CONTROL_RADIUS}`,
};

// UUI left-tightens the shell once pills are present (`!isEmpty && "pl-2"` / lg `"pl-2.5"`) so the
// first pill sits 8/8/10px from the edge. Compose AFTER TAG_SHELL_SIZE via cn() so pl wins the px.
export const TAG_SHELL_PL_WITH_TAGS: Record<TagInputSize, string> = { sm: "pl-2", md: "pl-2", lg: "pl-2.5" };

/** Focused-pill ring (UUI passes the same recipe into Tag from input-tags): merged with the pill's
 *  base `ring-1 ring-inset ring-primary`, focus-visible turns it into a 2px inset brand ring —
 *  the same look as UUI's `ring-2 ring-focus-ring ring-offset-[-2px]`. */
export const TAG_PILL_FOCUS_RING = "outline-none focus-visible:ring-2 focus-visible:ring-focus-ring";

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
  /** Returns whether the tag was actually committed (it can be rejected by `max`/duplicate/`accept`) —
   *  the `tab` separator needs that answer to decide whether to swallow the focus move. */
  addTag: (raw: string) => boolean;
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
  const { value, defaultValue, onValueChange, onTagAdded, onTagRemoved, max, disabled, accept } = opts;
  const separators = opts.separators ?? DEFAULT_SEPARATORS;
  /** `KeyboardEvent.key` → the separator that owns it, so the keydown path is a lookup, not a scan. */
  const byKey = React.useMemo(() => new Map(separators.map((s) => [SEPARATOR[s].key, s])), [separators]);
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
      return !(accept && !accept(tag));
    },
    [max, allowDuplicates, accept]
  );

  const addTag = React.useCallback(
    (raw: string) => {
      const t = raw.trim();
      if (!accepts(tags, t)) return false;
      commit([...tags, t]);
      onTagAdded?.(t);
      setDraft("");
      return true;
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
      const sep = byKey.get(e.key);
      if (sep === "tab") {
        // Tab must never trap focus: it only swallows the focus move when a tag was actually
        // committed. An empty draft — or one rejected by max/duplicate/accept — tabs out normally.
        if (addTag(draft)) e.preventDefault();
        return;
      }
      if (sep) {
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
    [disabled, byKey, draft, tags.length, addTag, focusLastPill]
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
      if (separators.length === 0) return;
      const re = new RegExp(`[${separators.map((s) => escapeRegExp(SEPARATOR[s].paste)).join("")}]`);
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
