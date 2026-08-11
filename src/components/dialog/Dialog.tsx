import { Dialog as BaseDialog } from "@base-ui/react/dialog";
import * as React from "react";

import { EXPLICIT_CLOSE } from "../overlay/close-reasons";

import { DialogSurface, useControllableOpen, type DialogFooter, type DialogSize } from "./shared";

import type { PanelDividers } from "../../lib/panel";
import type { OverlayBackdrop } from "../overlay/backdrop";

export type { DialogSize, DialogFooter } from "./shared";

/* -------------------------------------------------------------------------- */
/*  Dialog — a flat, modal, focus-trapping dialog on Base UI Dialog.          */
/*                                                                             */
/*  No compound parts: the whole surface is prop-driven. Open it from a        */
/*  `trigger` (sync, focus-return for free) OR control `open` (async / open-   */
/*  from-anywhere). Header/footer are node props; children are the scrollable  */
/*  body. Closing is `onOpenChange(false)`, the close icon, Esc/backdrop, or   */
/*  the `close()` handed to a `footer` render-fn — no `Dialog.Close` needed.   */
/* -------------------------------------------------------------------------- */

export interface DialogProps {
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
  /** Render the top-right close icon button. @default true */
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
  /** Allow closing via backdrop click and `Esc`. The close icon and footer still close when `false`. @default true */
  dismissible?: boolean;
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

export function Dialog(props: DialogProps) {
  const {
    trigger,
    open,
    defaultOpen = false,
    onOpenChange,
    size = "md",
    backdrop = "scrim",
    showClose = true,
    dividers = "line",
    keepMounted = false,
    dismissible = true,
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
    <BaseDialog.Root
      // Fixed by design: always modal (focus trap + scroll lock + inert background).
      modal
      open={value}
      // Backdrop / outside-press dismissal.
      disablePointerDismissal={!dismissible}
      onOpenChange={(nextOpen, details) => {
        // The primitive has no single "not dismissible" switch, so the veto is by REASON — and it is
        // an ALLOWLIST of explicit closes (`overlay/close-reasons.ts`), shared with Drawer. Naming
        // `escape-key` alone left `close-watcher` — Android's back gesture, a separate reason from
        // Esc — closing a dialog the caller had declared non-dismissible, and a Base UI upgrade that
        // adds a gesture reason would punch the same hole again. An allowlist fails closed.
        if (!dismissible && nextOpen === false && !EXPLICIT_CLOSE.has(details.reason)) {
          details.cancel();
          return;
        }
        setOpen(nextOpen);
      }}
    >
      {trigger ? <BaseDialog.Trigger render={trigger} /> : null}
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
    </BaseDialog.Root>
  );
}

Dialog.displayName = "Dialog";

/* Family sub-component: role="alertdialog" confirmations (same styled surface). */
export * from "./AlertDialog";
