/**
 * **The counter strip** — the band under the document that says how long it is.
 *
 * A separate component for one reason that is not tidiness: it subscribes to the document's SIZE, and
 * every keystroke changes that. Reading the counts in `RichTextEditor` would re-render the whole
 * editor — toolbar, popovers and all — on every character typed. Here the subscription is scoped to a
 * strip made of two spans, and `useEditorState`'s equality function stops even that when the numbers
 * did not change (typing inside a word changes neither count until a space arrives).
 *
 * Internal — `RichTextEditor` is Tier A and ships no public parts.
 */
import * as React from "react";

import { cn } from "../../lib/cn";
import { useLocaleConfig } from "../../lib/locale";
import { ruleEdge } from "../../lib/rule";

import { useEditorState } from "./engine";

import type { Editor } from "./engine";
import type { RICH_TEXT_EDITOR_LABELS } from "./labels";
import type { LabelReader } from "../../lib/labels";
import type { ControlSize } from "../field/control-size";

type Labels = LabelReader<typeof RICH_TEXT_EDITOR_LABELS>;

/**
 * What the strip shows.
 *
 * **One union, not `showWordCount` ＋ `showCharacterCount`.** Two booleans answering the same question
 * can express every combination including the one that has no name — "neither", which would then be
 * an unspellable default — and AGENTS §4 is explicit that a set of answers to one question is a union.
 * `"none"` is the named off state, and it is the default: a counter is chrome, and chrome nobody asked
 * for is chrome they have to look past.
 *
 * `maxLength` does NOT imply a member. A cap can be enforced silently — a `<textarea maxlength>` is —
 * and a caller who wants the user to see it coming asks for `"characters"`, which then renders the
 * fraction rather than the bare number.
 */
export type RichTextCount = "none" | "characters" | "words" | "both";

/** The counts, as one snapshot — the shape `useEditorState`'s equality function compares. */
interface Counts {
  characters: number;
  words: number;
}

const EMPTY_COUNTS: Counts = { characters: 0, words: 0 };

function countsEqual(a: Counts | null, b: Counts | null): boolean {
  if (a === null || b === null) return a === b;
  return a.characters === b.characters && a.words === b.words;
}

/** The strip's top seam — the same `ruleEdge` recipe the toolbar's bottom seam uses, from the other
 *  side. Never a hand-spelled `border-t border-secondary` (AGENTS §4 · Rules). */
const BAR_SEAM = ruleEdge("line", "top");

/** Geometry keyed to the control size, matching the toolbar strip's own padding ladder so the two
 *  bands that sandwich the document are visually the same object. */
const BAR: Record<ControlSize, string> = {
  sm: "gap-3 px-2 py-1",
  md: "gap-3 px-2.5 py-1.5",
  lg: "gap-4 px-3 py-1.5",
};

/** `text-tertiary` and `tabular-nums`: it is a quiet readout, and a proportional digit makes the number
 *  jitter horizontally on every keystroke — the one place in the library where that is unmissable. */
const BAR_TEXT = "flex shrink-0 items-center justify-end text-xs text-tertiary tabular-nums";

/** The over-limit colour. Reachable only through a `value` the caller set past the cap: typing cannot
 *  get there, because `CharacterCount` rejects the transaction that would exceed it. */
const OVER_LIMIT = "text-error-primary";

export interface CountBarProps {
  editor: Editor;
  count: RichTextCount;
  maxLength: number | undefined;
  size: ControlSize;
  labels: Labels;
}

export function CountBar({ editor, count, maxLength, size, labels }: CountBarProps) {
  const app = useLocaleConfig();
  // The date-fns locale's BCP-47 tag, which is what `Intl` takes. Absent outside a provider, and then
  // `Intl` falls back to the runtime's — correct, and safe from a hydration mismatch because the strip
  // only exists once the editor does, which is after hydration by construction (`immediatelyRender:
  // false`).
  const format = React.useMemo(() => new Intl.NumberFormat(app.locale?.code), [app.locale?.code]);

  const counts = useEditorState({
    editor,
    selector: ({ editor: instance }) =>
      instance ? { characters: instance.storage.characterCount.characters(), words: instance.storage.characterCount.words() } : null,
    equalityFn: countsEqual,
  });
  const { characters, words } = counts ?? EMPTY_COUNTS;

  const showCharacters = count === "characters" || count === "both";
  const showWords = count === "words" || count === "both";
  const over = maxLength !== undefined && characters > maxLength;

  return (
    // `role="status"` rather than a live region: the numbers must be READABLE on demand and must not be
    // announced on every keystroke, which is what a polite live region would do while someone types.
    <div role="status" aria-label={labels.counter} className={cn(BAR_SEAM, BAR[size], BAR_TEXT)}>
      {showWords ? <span>{labels.wordCount({ count: format.format(words) })}</span> : null}
      {showCharacters ? (
        <span className={cn(over && OVER_LIMIT)}>
          {maxLength === undefined
            ? labels.characterCount({ count: format.format(characters) })
            : labels.characterLimit({ count: format.format(characters), limit: format.format(maxLength) })}
        </span>
      ) : null}
    </div>
  );
}
