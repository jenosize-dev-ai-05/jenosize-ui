import { Popover as BasePopover } from "@base-ui/react/popover";
import * as React from "react";

import { useControllableOpen } from "../dialog/shared";
import { EXPLICIT_CLOSE } from "../overlay/close-reasons";

import { PopoverSurface, type PopoverAlign, type PopoverFooter, type PopoverSide, type PopoverSize } from "./shared";

import type { PanelDividers } from "../../lib/panel";

export type { PopoverSize, PopoverFooter, PopoverSide, PopoverAlign } from "./shared";

/* -------------------------------------------------------------------------- */
/*  Popover — a flat, ANCHORED, non-modal surface on Base UI Popover.         */
/*                                                                             */
/*  Dialog's prop shape plus positioning, minus the modality. No compound      */
/*  parts: the whole surface is prop-driven. Open it from a `trigger` (sync,    */
/*  focus-return for free) OR control `open`. Header/footer are node props;     */
/*  children are the scrollable body. Closing is `onOpenChange(false)`, the     */
/*  close icon, Esc/outside-press, or the `close()` handed to a `footer`        */
/*  render-fn — no `Popover.Close` needed.                                     */
/* -------------------------------------------------------------------------- */

export interface PopoverProps {
  /** Opens the popover from your own element (e.g. a `<Button>`) and wires focus-return
   *  automatically. Use for simple, sync cases; omit and control `open` for async flows. */
  trigger?: React.ReactElement;
  /** Controlled open state. */
  open?: boolean;
  /** Uncontrolled initial open state. @default false */
  defaultOpen?: boolean;
  /** Fires whenever the popover requests to open or close. */
  onOpenChange?: (open: boolean) => void;
  /** Side of the trigger to place the surface on. Flips automatically on collision. @default "bottom" */
  side?: PopoverSide;
  /** Alignment along that side. @default "center" */
  align?: PopoverAlign;
  /** Gap between the trigger and the surface, in px. @default 8 */
  sideOffset?: number;
  /** Extra shift along the alignment axis, in px. @default 0 */
  alignOffset?: number;
  /** Max width of the surface: `sm` 16rem · `md` 20rem · `lg` 24rem. @default "md" */
  size?: PopoverSize;
  /** Render the top-right close icon button. A popover already dismisses on outside-press
   *  and Esc and sits beside its trigger, so this is off unless you ask for it. @default false */
  showClose?: boolean;
  /**
   * Full-bleed rule between the header and body, and the body and footer — in the library-wide
   * texture vocabulary (`line` · `dot` · `dashed`), with `"none"` naming the off state. All three
   * draw the same token; the texture changes the ink, never the colour. See `docs/rule-policy.md`.
   * @default "none"
   */
  dividers?: PanelDividers;
  /** Enter a modal state when open — scrim-free focus trap plus scroll lock, so `Tab` stays
   *  inside. Off by default: non-modal is what lets a footer or a preset rail be reachable
   *  without a trap, and it is the structural difference from `Dialog`. @default false */
  modal?: boolean;
  /** Keep the portal mounted (hidden) while closed, preserving body state instead of unmounting. @default false */
  keepMounted?: boolean;
  /** Allow closing via outside-press and `Esc`. The close icon and footer still close when `false`. @default true */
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
  footer?: PopoverFooter;
  /** Accessible name when no `title` is rendered. */
  "aria-label"?: string;
  /** Layout/spacing overrides for the surface only (merged via `cn()`). Cannot recolor it. */
  className?: string;
  /** Main content — rendered in the scrollable body (auto scroll-fade). */
  children?: React.ReactNode;
}

export function Popover(props: PopoverProps) {
  const {
    trigger,
    open,
    defaultOpen = false,
    onOpenChange,
    side = "bottom",
    align = "center",
    sideOffset = 8,
    alignOffset = 0,
    size = "md",
    showClose = false,
    dividers = "none",
    modal = false,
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

  // The popup's `finalFocus` needs the REASON the popover closed, which only `onOpenChange` sees.
  // Latched on the open→closed edge below and read in `PopoverSurface` — see `NO_RETURN_FOCUS`.
  const closeReasonRef = React.useRef<string | undefined>(undefined);

  return (
    <BasePopover.Root
      modal={modal}
      open={value}
      onOpenChange={(nextOpen, details) => {
        // The primitive has no single "not dismissible" switch (Popover has no
        // `disablePointerDismissal` the way Dialog does), so the veto is by REASON — and it is
        // an ALLOWLIST of explicit closes (`overlay/close-reasons.ts`), shared with Dialog and
        // Drawer. Naming `escape-key` alone left `close-watcher` — Android's back gesture, a
        // separate reason from Esc — closing a surface the caller had declared non-dismissible,
        // and a Base UI upgrade that adds a gesture reason would punch the same hole again. An
        // allowlist fails closed.
        if (!dismissible && nextOpen === false && !EXPLICIT_CLOSE.has(details.reason)) {
          details.cancel();
          return;
        }
        if (!nextOpen) closeReasonRef.current = details.reason;
        setOpen(nextOpen);
      }}
    >
      {trigger ? <BasePopover.Trigger render={trigger} /> : null}
      <PopoverSurface
        size={size}
        side={side}
        align={align}
        sideOffset={sideOffset}
        alignOffset={alignOffset}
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
        closeReasonRef={closeReasonRef}
      >
        {children}
      </PopoverSurface>
    </BasePopover.Root>
  );
}

Popover.displayName = "Popover";
