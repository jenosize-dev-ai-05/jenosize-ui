import { Dialog as BaseDialog } from "@base-ui/react/dialog";
import * as React from "react";

import { cn } from "../../lib/cn";
import { PanelChrome, type PanelDividers } from "../../lib/panel";
import { CloseButton } from "../button/CloseButton";
import { BACKDROP_TREATMENT, type OverlayBackdrop } from "../overlay/backdrop";
import { BACKDROP_MOTION, DIALOG_POPUP_MOTION } from "../overlay/motion";

/* -------------------------------------------------------------------------- */
/*  Internal flat scaffold shared by `Dialog` and `AlertDialog`.              */
/*                                                                             */
/*  Base UI's AlertDialog re-exports Dialog's Portal / Backdrop / Popup /      */
/*  Title / Description / Close parts verbatim (they read the same context),   */
/*  so ONE styled surface renders inside EITHER primitive's Root — only Root   */
/*  and Trigger differ. The two public components (`Dialog` / `AlertDialog`)   */
/*  each own their primitive's Root + dismiss contract, then hand the surface  */
/*  a `close()` so a flat `footer` render-fn can dismiss in any mode.          */
/* -------------------------------------------------------------------------- */

export type DialogSize = "sm" | "md" | "lg";

const DIALOG_SIZE: Record<DialogSize, string> = {
  sm: "max-w-sm",
  md: "max-w-lg",
  lg: "max-w-2xl",
};

/** A footer is a plain node, or a render-fn given a `close()` helper — the latter
 *  lets footer buttons dismiss the dialog in BOTH controlled and uncontrolled
 *  (`trigger`) modes without a `Dialog.Close` part. */
export type DialogFooter = React.ReactNode | ((close: () => void) => React.ReactNode);

/** The flat surface props both public components share (their only differences
 *  are defaults + the primitive's dismiss behavior, handled in each Root). */
export interface DialogSurfaceProps {
  /** Opens the dialog from your own element and wires focus-return automatically.
   *  Use for simple, sync "click to open" cases; omit and control `open` for
   *  async flows / opening from anywhere. */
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
  /** Render the top-right close icon button. */
  showClose?: boolean;
  /**
   * Full-bleed rule between the header and body, and the body and footer — in the library-wide
   * texture vocabulary (`line` · `dot` · `dashed`), with `"none"` naming the off state. All three
   * draw the same token; the texture changes the ink, never the colour. See `docs/rule-policy.md`.
   * @default "line"
   */
  dividers?: PanelDividers;
  /** Keep the portal mounted (hidden) while closed, preserving body state (form
   *  values, scroll) instead of unmounting on close. @default false */
  keepMounted?: boolean;
  /** Title text (wired to `aria-labelledby`). Provide this or `aria-label`. */
  title?: React.ReactNode;
  /** Supporting description (wired to `aria-describedby`). */
  description?: React.ReactNode;
  /** Leading header node — an `<Avatar>`, a feature icon. The node keeps its own a11y semantics. */
  leading?: React.ReactNode;
  /** Trailing header node — a `<Badge>`, a menu trigger. Sits left of the close icon when both show. */
  trailing?: React.ReactNode;
  /** Right-aligned action row. A render-fn receives a `close()` helper. */
  footer?: DialogFooter;
  /** Accessible name when no `title` is rendered. */
  "aria-label"?: string;
  /** Layout/spacing overrides for the popup only (merged via `cn()`). Cannot recolor the surface or scrim. */
  className?: string;
  /** Main content — rendered in the scrollable body (auto scroll-fade). */
  children?: React.ReactNode;
}

/* -------------------------------------------------------------------------- */
/*  Controllable open state — one internal source of truth so `trigger`,      */
/*  Esc/backdrop, the close icon, and the footer `close()` all drive one path  */
/*  whether the consumer controls `open` or not.                              */
/* -------------------------------------------------------------------------- */

export function useControllableOpen(open: boolean | undefined, defaultOpen: boolean, onOpenChange?: (open: boolean) => void) {
  const [uncontrolled, setUncontrolled] = React.useState(defaultOpen);
  const isControlled = open !== undefined;
  const value = isControlled ? open : uncontrolled;
  const setOpen = React.useCallback(
    (next: boolean) => {
      if (!isControlled) setUncontrolled(next);
      onOpenChange?.(next);
    },
    [isControlled, onOpenChange]
  );
  return [value, setOpen] as const;
}

/* -------------------------------------------------------------------------- */
/*  DialogSurface — Portal + Backdrop (scrim) + centered Popup + slots.       */
/*  Uses Base UI Dialog parts, which resolve against whichever Root wraps it.  */
/* -------------------------------------------------------------------------- */

type SurfaceRenderProps = Pick<
  DialogSurfaceProps,
  | "size"
  | "backdrop"
  | "showClose"
  | "dividers"
  | "keepMounted"
  | "title"
  | "description"
  | "leading"
  | "trailing"
  | "footer"
  | "className"
  | "children"
  | "aria-label"
> & {
  /** Dismisses the dialog (drives the shared controllable state). */
  close: () => void;
};

export function DialogSurface(props: SurfaceRenderProps) {
  const {
    size = "md",
    backdrop = "scrim",
    showClose,
    dividers,
    keepMounted,
    title,
    description,
    leading,
    trailing,
    footer,
    className,
    children,
    close,
  } = props;
  const ariaLabel = props["aria-label"];

  return (
    <BaseDialog.Portal keepMounted={keepMounted}>
      {/*
        Scrim: the semantic --color-bg-overlay role (gray-950 @ 50%, dark in both
        themes). Utility name is `bg-overlay` per the @theme color convention.
      */}
      {/* A `keepMounted` scrim must not blanket (or click-block) the page while closed. That was
          a `data-[closed]:hidden` here, on the belief that Base UI stamps `data-closed` on the
          settled-closed state only, after any exit transition, "so the fade still plays". It
          does not: `data-closed` and `data-ending-style` arrive on the same frame, so the scrim
          was `display: none` from frame 1 and the fade never played at all. The resting state is
          now opacity + pointer-events, inside `BACKDROP_MOTION`. */}
      <BaseDialog.Backdrop className={cn("fixed inset-0 z-50", BACKDROP_TREATMENT[backdrop], BACKDROP_MOTION)} />

      {/* Centering layer — flex centers the popup and gives side gutters so it
          never goes edge-to-edge on small viewports. `pointer-events-none` so this
          full-viewport wrapper never captures clicks: only the Popup does (and, when
          open, the sibling Backdrop for outside-press). Critical with `keepMounted`,
          where the wrapper stays mounted while closed and would otherwise blanket the
          page and swallow every click. */}
      <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center p-4">
        {/* The Popup owns the BOX (edge, elevation, motion, height bound); `PanelChrome` owns the
            [header][body][footer] stack inside it — the same scaffold `Card` and `Drawer` render,
            so the rhythm, the divider bleed and the close-icon gutter cannot drift between them.
            See `src/lib/panel.tsx`. */}
        <PanelChrome
          render={<BaseDialog.Popup aria-label={ariaLabel} />}
          className={cn(
            "pointer-events-auto relative w-full outline-none",
            "max-h-[calc(100dvh-2rem)]",
            // Floating-surface edge: inset alpha ring (border-alt), not a layout
            // border — the locked recipe shared with the Select/Combobox popups.
            "rounded-2xl bg-primary shadow-xl ring-1 ring-secondary_alt ring-inset",
            "text-primary",
            DIALOG_POPUP_MOTION,
            DIALOG_SIZE[size],
            className
          )}
          padding="lg"
          titleScale="lg"
          footerAlign="end"
          scrollBody
          dividers={dividers}
          title={title}
          description={description}
          leading={leading}
          trailing={trailing}
          footer={footer != null ? (typeof footer === "function" ? footer(close) : footer) : null}
          renderTitle={(p) => <BaseDialog.Title {...p} />}
          renderDescription={(p) => <BaseDialog.Description {...p} />}
          closeSlot={showClose ? (cls) => <BaseDialog.Close render={<CloseButton size="sm" />} className={cls} /> : undefined}
        >
          {children}
        </PanelChrome>
      </div>
    </BaseDialog.Portal>
  );
}
