import * as React from "react";
import { Avatar as AvatarPrimitive } from "@base-ui/react/avatar";
import { cn } from "../../lib/cn";

export type AvatarSize = "xs" | "sm" | "md" | "lg" | "xl";
export type AvatarShape = "circle" | "square";
export type AvatarStatus = "online" | "offline";

export interface AvatarProps {
  /** Image URL. When omitted or it fails to load, the fallback (initials/icon) renders. */
  src?: string;
  /** Alt text for the `<img>`. Falls back to `name`. Pass an explicit empty string for a purely decorative image. */
  alt?: string;
  /** Person's name. Drives the derived initials (up to 2 letters, uppercased) and the root `aria-label`. */
  name?: string;
  /** Fixed pixel size of the avatar. @default "md" */
  size?: AvatarSize;
  /** Outer corner radius. @default "circle" */
  shape?: AvatarShape;
  /** Renders a presence dot at bottom-right. Omit for no dot. */
  status?: AvatarStatus;
  /** **Layout/spacing only** (margins, positioning), merged via `cn()`. Never restyles internals. */
  className?: string;
}

/** Fallback de-flicker window: only applied while a real `src` is loading so a
 *  cached image that resolves instantly never flashes the initials/icon. */
const FALLBACK_DELAY = 600;

const SIZE: Record<
  AvatarSize,
  { box: string; text: string; icon: string; dot: string }
> = {
  xs: { box: "size-6", text: "text-xs", icon: "size-3.5", dot: "size-1.5" },
  sm: { box: "size-8", text: "text-sm", icon: "size-4", dot: "size-2" },
  md: { box: "size-10", text: "text-sm", icon: "size-5", dot: "size-2.5" },
  lg: { box: "size-12", text: "text-md", icon: "size-6", dot: "size-3" },
  xl: { box: "size-14", text: "text-lg", icon: "size-7", dot: "size-3.5" },
};

const SHAPE: Record<AvatarShape, string> = {
  circle: "rounded-full",
  square: "rounded-md",
};

const STATUS: Record<AvatarStatus, { dot: string; label: string }> = {
  online: { dot: "bg-fg-success", label: "Online" },
  offline: { dot: "bg-fg-subtle", label: "Offline" },
};

/** First letter of the first and last word, uppercased (up to 2 letters). */
function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "";
  if (parts.length === 1) return parts[0]!.charAt(0).toUpperCase();
  return (
    parts[0]!.charAt(0) + parts[parts.length - 1]!.charAt(0)
  ).toUpperCase();
}

function UserIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  );
}

export function Avatar(props: AvatarProps) {
  const {
    src,
    alt,
    name,
    size = "md",
    shape = "circle",
    status,
    className,
  } = props;

  const hasName = typeof name === "string" && name.trim().length > 0;
  const initials = hasName ? getInitials(name!) : "";
  const sizing = SIZE[size];
  const radius = SHAPE[shape];

  return (
    <AvatarPrimitive.Root
      // Exposes the initials/icon fallback as a single named image. A bare
      // Base UI `Avatar.Root` <span> is role=generic, where `aria-label` is not
      // reliably announced — so we set role="img" explicitly whenever there is
      // an accessible name. With no name (the icon-only case) the avatar stays
      // decorative with no role/label.
      role={hasName ? "img" : undefined}
      aria-label={hasName ? name : undefined}
      className={cn(
        "relative inline-flex shrink-0 select-none align-middle",
        sizing.box,
        radius,
        className,
      )}
    >
      {src ? (
        <AvatarPrimitive.Image
          src={src}
          alt={alt ?? name ?? ""}
          className={cn("absolute inset-0 size-full object-cover", radius)}
        />
      ) : null}

      <AvatarPrimitive.Fallback
        delay={src ? FALLBACK_DELAY : undefined}
        className={cn(
          "absolute inset-0 flex items-center justify-center overflow-hidden",
          "bg-bg-muted font-medium text-fg-muted",
          sizing.text,
          radius,
        )}
      >
        {initials ? initials : <UserIcon className={sizing.icon} />}
      </AvatarPrimitive.Fallback>

      {/* 1px inset hairline over the avatar in every state so light images /
          initials stay separated from the page background. Decorative top layer
          so it paints above the image/fallback. */}
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-0 ring-1 ring-inset ring-border",
          radius,
        )}
      />

      {status ? (
        <>
          <span
            aria-hidden="true"
            data-status={status}
            className={cn(
              "absolute right-0 bottom-0 block rounded-full ring-2 ring-bg",
              sizing.dot,
              STATUS[status].dot,
            )}
          />
          <span className="sr-only">{STATUS[status].label}</span>
        </>
      ) : null}
    </AvatarPrimitive.Root>
  );
}
