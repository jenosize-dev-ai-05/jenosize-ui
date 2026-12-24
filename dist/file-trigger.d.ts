import { useRender } from '@base-ui/react/use-render';
import * as React from 'react';

interface FileTriggerState {
    /** Opens the OS file dialog. Wire it to every element that should pick a file. */
    open: () => void;
}
interface FileTriggerProps extends Omit<useRender.ComponentProps<"button">, "children"> {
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
/** A headless file-dialog opener: renders its trigger (a `<button>` by default, or
 *  anything via `render`) plus a hidden `<input type="file">`. Clearing the input
 *  before each open means re-selecting the same file still fires `onFilesChange`
 *  (UUI `FileTrigger` behavior). */
declare function FileTrigger(props: FileTriggerProps): React.JSX.Element;

export { FileTrigger, type FileTriggerProps, type FileTriggerState };
