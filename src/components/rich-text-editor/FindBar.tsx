/**
 * **The find & replace band.**
 *
 * A band inside the editor's own box rather than a floating panel, and that is a decision the plan
 * pointed at ("its own small surface; not a `TOOL_REGISTRY` toggle"). Three reasons it is not a
 * popover: it has to stay open while the caret walks the document, it must not steal the caret
 * (a popover's default is to take focus), and it holds two text fields — the one surface in this
 * component where focus SHOULD be somewhere other than the document.
 *
 * **It opens on ⌘F / Ctrl+F, and nothing else opens it.** That means taking the browser's own find
 * shortcut, which is why the feature is off by default: a component that silently hijacks a
 * platform-wide key is one people discover by being surprised. Turned on, the trade is the one every
 * document editor makes — the browser's find cannot see a virtualised or scrolled-away part of the
 * document anyway, and ours can.
 *
 * Internal — `RichTextEditor` is Tier A and ships no public parts.
 */
import * as React from "react";

import { cn } from "../../lib/cn";
import { ruleEdge } from "../../lib/rule";
import { Button } from "../button/Button";
import { ButtonUtility } from "../button/ButtonUtility";
import { CONTROL_ICON } from "../field/control-size";
import { ChevronDownIcon, ChevronUpIcon, XIcon } from "../icons/core";
import { Input } from "../input/Input";

import { useEditorState } from "./engine";
import { readFindState, replaceAllMatches, replaceCurrent, setFindTerm, stepFindMatch } from "./find";

import type { Editor } from "./engine";
import type { RICH_TEXT_EDITOR_LABELS } from "./labels";
import type { LabelReader } from "../../lib/labels";
import type { ControlSize } from "../field/control-size";

type Labels = LabelReader<typeof RICH_TEXT_EDITOR_LABELS>;

/** The band's bottom seam — the same `ruleEdge` recipe the toolbar and the counter use. */
const BAR_SEAM = ruleEdge("line", "bottom");

/** The band. `flex-wrap` because two fields plus five controls does not fit a narrow column, and a
 *  band that overflows horizontally would hide the Replace all button rather than move it. */
const BAR: Record<ControlSize, string> = {
  sm: "flex flex-wrap items-center gap-1.5 px-2 py-1.5",
  md: "flex flex-wrap items-center gap-2 px-2.5 py-2",
  lg: "flex flex-wrap items-center gap-2 px-3 py-2",
};

/** The `n of m` readout. `tabular-nums` so the digits do not jitter as the arrows walk the matches. */
const COUNT = "shrink-0 px-1 text-xs text-tertiary tabular-nums";

/** Both fields are bounded rather than filling: this is the toolbar case `fullWidth` exists to opt out
 *  of — several controls inline in one row (AGENTS §6). */
const FIELD = "w-40";

export interface UseFindBarOptions {
  editor: Editor | null;
  /** `false` turns the feature off entirely — no shortcut, no band. */
  enabled: boolean;
  /** The element the capture-phase shortcut listener attaches to. */
  containerRef: React.RefObject<HTMLElement | null>;
}

export interface FindBarState {
  open: boolean;
  onClose: () => void;
}

/**
 * The open/closed state and the shortcut that drives it.
 *
 * The listener is on the shell rather than on `document`, so an editor that is not being typed into
 * does not swallow the page's ⌘F. It is capture-phase for the same reason the suggestion menus' is:
 * ProseMirror's own handler is registered on the editable element and would otherwise win.
 */
export function useFindBar(options: UseFindBarOptions): FindBarState {
  const { editor, enabled, containerRef } = options;
  const [open, setOpen] = React.useState(false);

  // Turning the feature off with the band open must close it, or the band outlives its own switch.
  React.useEffect(() => {
    if (!enabled) setOpen(false);
  }, [enabled]);

  React.useEffect(() => {
    if (!enabled || !editor) return;
    const container = containerRef.current;
    if (!container) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "f" || !(event.metaKey || event.ctrlKey)) return;
      const target = event.target;
      // Only from inside the editor's own box — the band's own fields included, so ⌘F while the cursor
      // is in the search field re-focuses it rather than opening the browser's find on top of ours.
      if (!(target instanceof Node) || !container.contains(target)) return;
      event.preventDefault();
      event.stopPropagation();
      setOpen(true);
    };

    container.addEventListener("keydown", onKeyDown, { capture: true });
    return () => container.removeEventListener("keydown", onKeyDown, { capture: true });
  }, [enabled, editor, containerRef]);

  const onClose = React.useCallback(() => setOpen(false), []);
  return { open: open && enabled, onClose };
}

export interface FindBarProps {
  editor: Editor;
  state: FindBarState;
  size: ControlSize;
  labels: Labels;
}

export function FindBar({ editor, state, size, labels }: FindBarProps) {
  const { open, onClose } = state;
  const [term, setTerm] = React.useState("");
  const [replacement, setReplacement] = React.useState("");
  const barRef = React.useRef<HTMLDivElement | null>(null);

  // The band's whole point is to be typed into, so it takes focus on open — the one surface in this
  // component that does. `select()` rather than a bare focus: reopening with a term already in the
  // field should let the next keystroke replace it, which is what every find bar does.
  //
  // Reached through the BAND's own ref rather than a ref on the field, because `<Input>` exposes none —
  // and adding one is not a one-component change: AGENTS §6 makes any addition to the frame contract a
  // fan-out across the whole Field family. A scoped query for the first input in a band this file
  // renders is the smaller, more honest answer.
  React.useEffect(() => {
    if (!open) return;
    const field = barRef.current?.querySelector("input");
    if (!field) return;
    // `focus()` AND `select()`: in a browser `select()` implies focus, but that is a side effect of the
    // platform rather than a guarantee of the method — and it is not one jsdom makes, so relying on it
    // is a test that fails for a reason the production code does not have.
    field.focus();
    field.select();
  }, [open]);

  // The term lives in React state (it is a form field) and in the plugin (it is what decorates the
  // document). Pushed one way only, from here — the plugin never writes back, so there is one owner.
  React.useEffect(() => {
    if (!open) {
      // Closing clears the highlight. A band nobody can see, still painting matches over the document,
      // is the state a user cannot get out of without guessing that ⌘F then Escape does it. Guarded on
      // there being something to clear, so merely mounting the feature dispatches no transaction.
      if (readFindState(editor).term !== "") setFindTerm(editor, "", false);
      return;
    }
    setFindTerm(editor, term, false);
  }, [editor, open, term]);

  const found = useEditorState({
    editor,
    selector: ({ editor: instance }) => {
      const current = instance ? readFindState(instance) : null;
      return { total: current?.matches.length ?? 0, index: current?.index ?? 0 };
    },
    equalityFn: (a, b) => a?.total === b?.total && a?.index === b?.index,
  });
  if (!open) return null;

  const total = found?.total ?? 0;
  const position = total === 0 ? 0 : (found?.index ?? 0) + 1;

  /** Enter walks the matches (Shift+Enter backwards) and Escape hands focus back to the document. Both
   *  fields share it: a find bar where Enter works in one field and not the other is one people learn
   *  to distrust. */
  const onFieldKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "Escape") {
      event.preventDefault();
      onClose();
      // Focus goes back where it came from, or the next keystroke lands on the page.
      editor.commands.focus();
      return;
    }
    if (event.key !== "Enter") return;
    event.preventDefault();
    stepFindMatch(editor, event.shiftKey ? -1 : 1);
  };

  return (
    <div ref={barRef} className={cn(BAR_SEAM, BAR[size])} role="search" aria-label={labels.findReplace}>
      <Input
        size="sm"
        fullWidth={false}
        className={FIELD}
        aria-label={labels.findLabel}
        placeholder={labels.findLabel}
        value={term}
        onChange={(event) => setTerm(event.target.value)}
        onKeyDown={onFieldKeyDown}
      />
      <span className={COUNT}>{labels.findCount({ position: String(position), total: String(total) })}</span>
      <ButtonUtility
        size="xs"
        icon={<ChevronUpIcon className={CONTROL_ICON.sm} />}
        tooltip={labels.findPrevious}
        disabled={total === 0}
        onClick={() => stepFindMatch(editor, -1)}
      />
      <ButtonUtility
        size="xs"
        icon={<ChevronDownIcon className={CONTROL_ICON.sm} />}
        tooltip={labels.findNext}
        disabled={total === 0}
        onClick={() => stepFindMatch(editor, 1)}
      />
      <Input
        size="sm"
        fullWidth={false}
        className={FIELD}
        aria-label={labels.replaceLabel}
        placeholder={labels.replaceLabel}
        value={replacement}
        onChange={(event) => setReplacement(event.target.value)}
        onKeyDown={onFieldKeyDown}
      />
      <Button size="sm" variant="secondary" disabled={total === 0} onClick={() => replaceCurrent(editor, replacement)}>
        {labels.replace}
      </Button>
      <Button size="sm" variant="secondary" disabled={total === 0} onClick={() => replaceAllMatches(editor, replacement)}>
        {labels.replaceAll}
      </Button>
      <ButtonUtility
        size="xs"
        className="ml-auto"
        icon={<XIcon className={CONTROL_ICON.sm} />}
        tooltip={labels.findClose}
        onClick={() => {
          onClose();
          editor.commands.focus();
        }}
      />
    </div>
  );
}
