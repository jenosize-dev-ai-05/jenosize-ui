import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import * as React from "react";

/* Headless port of Untitled UI's `FileTrigger` (file-upload-trigger.tsx): wrap ANY
 * trigger element so pressing it opens the OS file dialog. No visuals of its own —
 * pair it with `render={<Button …/>}` (house polymorphism via `useRender`, not a
 * cloned child like UUI's React Aria version), or take the `open()` render-fn when
 * more than one element in a composition has to open the same dialog. */

export interface FileTriggerState {
  /** Opens the OS file dialog. Wire it to every element that should pick a file. */
  open: () => void;
}

export interface FileTriggerProps extends Omit<useRender.ComponentProps<"button">, "children"> {
  /** Accepted file types (native `accept` attribute, e.g. `"image/*"` or `".pdf,.docx"`). */
  accept?: string;
  /** Allow selecting more than one file. @default false */
  multiple?: boolean;
  /** Mobile capture: open the camera directly (native `capture` attribute) —
   *  `"user"` = front camera, `"environment"` = rear. Desktop falls back to the dialog. */
  defaultCamera?: "user" | "environment";
  /** Select a directory instead of individual files (`webkitdirectory`);
   *  the selection expands to every file inside it. @default false */
  acceptDirectory?: boolean;
  /** Fires with the selected files whenever the user picks. */
  onFilesChange?: (files: File[]) => void;
  /** Form name for the HIDDEN file input (not the trigger element) — set it and the
   *  selection rides a native `<form>` submit / `FormData`. The input is CSS-hidden, so
   *  it still submits, but the browser cannot anchor a `required` bubble to it: validate
   *  in `onFilesChange`, or bind the field through `jenosize-ui/form`. */
  name?: string;
  /**
   * Trigger content, in one of two forms:
   * - a **node** — it labels the trigger we render (a `<button>`, or whatever `render`
   *   supplies), which opens the dialog on click;
   * - a **function** `({ open }) => …` — we render NO trigger; you compose your own UI
   *   and call `open()` from as many elements as you like (an `<Input>` plus its add-on
   *   `<Button>`, a card, a menu item). `render` is ignored in this form.
   */
  children?: React.ReactNode | ((state: FileTriggerState) => React.ReactNode);
}

/** The `render`-element form: one trigger, polymorphic via `useRender` (no `as` prop).
 *  It lives in its own component so the render-fn form never calls the hook. */
function TriggerElement({ render, ...props }: useRender.ComponentProps<"button">) {
  return useRender({ defaultTagName: "button", render, props });
}

/** A headless file-dialog opener: renders its trigger (a `<button>` by default, or
 *  anything via `render`) plus a hidden `<input type="file">`. Clearing the input
 *  before each open means re-selecting the same file still fires `onFilesChange`
 *  (UUI `FileTrigger` behavior). */
export function FileTrigger(props: FileTriggerProps) {
  const { render, accept, multiple = false, defaultCamera, acceptDirectory = false, onFilesChange, name, children, type = "button", ...rest } = props;

  const inputRef = React.useRef<HTMLInputElement>(null);

  /**
   * Open the picker.
   *
   * The input is cleared first so re-selecting the SAME file still fires `change` — natively it
   * does not, and that is the behaviour callers expect. But clearing also empties `input.files`,
   * and a CANCELLED dialog fires no `change`, so the old code destroyed an already-committed
   * selection just by reopening the picker: with `name` set, the field kept showing "a.pdf" while
   * the form submitted nothing. Restoring on `cancel` keeps both properties.
   */
  const open = React.useCallback(() => {
    const node = inputRef.current;
    if (!node) return;
    const previous = node.files;
    const restore = () => {
      // A `change` already replaced the selection, or there was nothing to lose.
      if (node.files?.length || !previous?.length) return;
      const dt = new DataTransfer();
      for (const file of previous) dt.items.add(file);
      node.files = dt.files;
    };
    // Fires when the picker is dismissed without choosing. Guarded because `DataTransfer` is
    // unavailable in jsdom and older Safari — losing the restore is the pre-existing behaviour,
    // never a throw.
    node.addEventListener(
      "cancel",
      () => {
        try {
          restore();
        } catch {
          /* no DataTransfer — leave the input cleared, as before */
        }
      },
      { once: true }
    );
    if (node.value) node.value = "";
    node.click();
  }, []);

  const input = (
    <input
      ref={inputRef}
      type="file"
      name={name}
      className="hidden"
      tabIndex={-1}
      aria-hidden="true"
      accept={accept}
      multiple={multiple}
      capture={defaultCamera}
      onChange={(e) => onFilesChange?.(e.target.files ? [...e.target.files] : [])}
      // Non-standard but universally supported directory picker (UUI passes it the same way).
      {...(acceptDirectory ? { webkitdirectory: "" } : undefined)}
    />
  );

  // Render-fn form: the caller owns every clickable surface, so we render no trigger of
  // our own — and no `type`/`onClick` goes anywhere, since there is nothing to put it on.
  if (typeof children === "function") {
    return (
      <>
        {children({ open })}
        {input}
      </>
    );
  }

  return (
    <>
      <TriggerElement render={render} {...mergeProps<"button">({ type, onClick: open, children }, rest)} />
      {input}
    </>
  );
}
