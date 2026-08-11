import { AlertDialog as BaseAlertDialog } from "@base-ui/react/alert-dialog";
import * as React from "react";

import { DialogSurface, useControllableOpen, type DialogFooter, type DialogSize } from "./shared";

import type { PanelDividers } from "../../lib/panel";
import type { OverlayBackdrop } from "../overlay/backdrop";

/* -------------------------------------------------------------------------- */
/*  AlertDialog — a flat blocking confirmation on Base UI's AlertDialog.      */
/*                                                                             */
/*  Same styled surface as Dialog (Base UI's AlertDialog shares Dialog's       */
/*  Portal/Backdrop/Popup/Title/Description parts), but the popup gets          */
/*  role="alertdialog" and the primitive is non-dismissible by design: a       */
/*  backdrop click never closes it (Esc still works, per WAI-ARIA), and the    */
/*  close icon is off by default. Use it for destructive / irreversible        */
/*  confirmations — a deliberate choice the user must answer.                  */
/* -------------------------------------------------------------------------- */

export interface AlertDialogProps {
  /** Opens the dialog from your own element (e.g. a `<Button>`) and wires focus-return
   *  automatically. Use for simple, sync cases; omit and control `open` for async flows. */
  trigger?: React.ReactElement;
  /** Controlled open state. */
  open?: boolean;
  /** Uncontrolled initial open state. @default false */
  defaultOpen?: boolean;
  /** Fires whenever the dialog requests to open or close. */
  onOpenChange?: (open: boolean) => void;
  /** Max width of the popup surface. @default "md" */
  size?: DialogSize;
  /**
   * The scrim behind the dialog. `scrim` (default) is the flat `bg-overlay` wash (gray-950 @ 50%) —
   * the page is dimmed and plainly out of play. `blur` is the ALTERNATIVE, not an addition: a LIGHTER
   * 20% wash ＋ a 6px backdrop blur, so the page is frosted rather than curtained — layout still
   * legible, content not. The 20% is not decoration: with no wash the panel's own fill stops
   * contrasting with its surroundings (light, measured: 3.74:1 → 1.00:1). Both numbers, and the seven
   * combinations they were chosen from, are in `src/components/overlay/backdrop.ts`.
   * @default "scrim"
   */
  backdrop?: OverlayBackdrop;
  /** Render the top-right close icon button. @default false */
  showClose?: boolean;
  /**
   * Full-bleed rule between the header and body, and the body and footer — in the library-wide
   * texture vocabulary (`line` · `dot` · `dashed`), with `"none"` naming the off state. All three
   * draw the same token; the texture changes the ink, never the colour. See `docs/rule-policy.md`.
   * @default "line"
   */
  dividers?: PanelDividers;
  /** Keep the portal mounted (hidden) while closed, preserving body state instead of unmounting. @default false */
  keepMounted?: boolean;
  /** Title text (wired to `aria-labelledby`). Provide this or `aria-label`. */
  title?: React.ReactNode;
  /** Supporting description (wired to `aria-describedby`). */
  description?: React.ReactNode;
  /** Leading header node — an `<Avatar>`, a feature icon. The node keeps its own a11y semantics. */
  leading?: React.ReactNode;
  /** Trailing header node — a `<Badge>`, a menu trigger. Sits left of the close icon when both show. */
  trailing?: React.ReactNode;
  /** Right-aligned action row; a render-fn receives a `close()` helper. */
  footer?: DialogFooter;
  /** Accessible name when no `title` is rendered. */
  "aria-label"?: string;
  /** Layout/spacing overrides for the popup only (merged via `cn()`). Cannot recolor the surface or scrim. */
  className?: string;
  /** Main content — rendered in the scrollable body (auto scroll-fade). */
  children?: React.ReactNode;
}

export function AlertDialog(props: AlertDialogProps) {
  const {
    trigger,
    open,
    defaultOpen = false,
    onOpenChange,
    size = "md",
    backdrop = "scrim",
    showClose = false,
    dividers = "line",
    keepMounted = false,
    title,
    description,
    leading,
    trailing,
    footer,
    className,
    children,
  } = props;
  const ariaLabel = props["aria-label"];

  const [value, setOpen] = useControllableOpen(open, defaultOpen, onOpenChange);
  const close = React.useCallback(() => setOpen(false), [setOpen]);

  return (
    // Fixed by the primitive: always modal, role="alertdialog", and backdrop /
    // outside-press dismissal is disabled (no `dismissible` escape hatch here).
    <BaseAlertDialog.Root open={value} onOpenChange={(nextOpen) => setOpen(nextOpen)}>
      {trigger ? <BaseAlertDialog.Trigger render={trigger} /> : null}
      <DialogSurface
        size={size}
        backdrop={backdrop}
        showClose={showClose}
        dividers={dividers}
        keepMounted={keepMounted}
        title={title}
        description={description}
        leading={leading}
        trailing={trailing}
        footer={footer}
        className={className}
        aria-label={ariaLabel}
        close={close}
      >
        {children}
      </DialogSurface>
    </BaseAlertDialog.Root>
  );
}

AlertDialog.displayName = "AlertDialog";
