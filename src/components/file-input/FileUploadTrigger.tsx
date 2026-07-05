import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import * as React from "react";

/* Headless port of Untitled UI's `FileTrigger` (file-upload-trigger.tsx): wrap ANY
 * trigger element so pressing it opens the OS file dialog. No visuals of its own —
 * pair it with `render={<Button …/>}` (house polymorphism via `useRender`, not a
 * cloned child like UUI's React Aria version). */

export interface FileUploadTriggerProps extends useRender.ComponentProps<"button"> {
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
}

/** A headless file-dialog opener: renders its trigger (a `<button>` by default, or
 *  anything via `render`) plus a hidden `<input type="file">`. Clearing the input
 *  before each open means re-selecting the same file still fires `onFilesChange`
 *  (UUI `FileTrigger` behavior). */
export function FileUploadTrigger(props: FileUploadTriggerProps) {
  const { render, accept, multiple = false, defaultCamera, acceptDirectory = false, onFilesChange, type = "button", ...rest } = props;

  const inputRef = React.useRef<HTMLInputElement>(null);

  function handleClick() {
    const node = inputRef.current;
    if (!node) return;
    // UUI FileTrigger: clear before opening so picking the same file re-fires change.
    if (node.value) node.value = "";
    node.click();
  }

  const element = useRender({
    defaultTagName: "button",
    render,
    props: mergeProps<"button">({ type, onClick: handleClick }, rest),
  });

  return (
    <>
      {element}
      <input
        ref={inputRef}
        type="file"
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
    </>
  );
}
