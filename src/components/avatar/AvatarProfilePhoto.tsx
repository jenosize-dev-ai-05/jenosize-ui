import { Avatar as AvatarPrimitive } from "@base-ui/react/avatar";
import * as React from "react";

import { cn } from "../../lib/cn";

import { UserIcon, AvatarIndicator } from "./indicators";
import { getInitials } from "./shared";

import type { AvatarShape, AvatarStatus } from "./shared";

/** Profile photos use a larger, profile-only scale (72 / 96 / 160px). */
export type AvatarProfilePhotoSize = "sm" | "md" | "lg";

export interface AvatarProfilePhotoProps {
  /** Image URL. When omitted or it fails to load, the fallback (initials/icon) renders. */
  src?: string;
  /** Alt text for the `<img>`. Falls back to `name`. */
  alt?: string;
  /** Person's name. Drives the derived initials and the root `aria-label`. */
  name?: string;
  /** Box size: `sm` 72px · `md` 96px · `lg` 160px. @default "md" */
  size?: AvatarProfilePhotoSize;
  /** Outer corner radius. @default "circle" */
  shape?: AvatarShape;
  /** Presence dot in the bottom-right slot. Hidden when `verified`/`badge` is set. */
  status?: AvatarStatus;
  /** Verification seal in the bottom-right slot. Wins over `status`; hidden when `badge` is set. */
  verified?: boolean;
  /** Overrides the default icon fallback. */
  placeholderIcon?: React.ReactNode;
  /** Custom node (e.g. a company logo) in the bottom-right slot. Highest priority. */
  badge?: React.ReactNode;
  /** **Layout/spacing only**, merged via `cn()`. */
  className?: string;
}

const FALLBACK_DELAY = 600;

const PROFILE: Record<AvatarProfilePhotoSize, { box: string; icon: string; text: string; badge: string; dot: string; pos: string; shadow: string }> = {
  sm: {
    box: "size-18",
    icon: "size-9",
    text: "text-2xl",
    badge: "size-5",
    dot: "size-3.5",
    pos: "right-0.5 bottom-0.5",
    // Untitled UI: sm profile photo carries no elevation.
    shadow: "",
  },
  md: {
    box: "size-24",
    icon: "size-12",
    text: "text-3xl",
    badge: "size-6",
    dot: "size-4",
    pos: "right-1 bottom-1",
    shadow: "shadow-xl",
  },
  lg: {
    box: "size-40",
    icon: "size-20",
    text: "text-4xl",
    badge: "size-8",
    dot: "size-5",
    pos: "right-2 bottom-2",
    shadow: "shadow-2xl",
  },
};

const SHAPE: Record<AvatarShape, string> = {
  circle: "rounded-full",
  square: "rounded-2xl",
};

export function AvatarProfilePhoto(props: AvatarProfilePhotoProps) {
  const { src, alt, name, size = "md", shape = "circle", status, verified = false, placeholderIcon, badge, className } = props;

  const hasName = typeof name === "string" && name.trim().length > 0;
  const initials = hasName ? getInitials(name!) : "";
  const sizing = PROFILE[size];
  const radius = SHAPE[shape];

  return (
    <AvatarPrimitive.Root
      role={hasName ? "img" : undefined}
      aria-label={hasName ? name : undefined}
      className={cn("relative inline-flex shrink-0 align-middle select-none", sizing.box, sizing.shadow, radius, className)}
    >
      {src ? <AvatarPrimitive.Image src={src} alt={alt ?? name ?? ""} className={cn("absolute inset-0 size-full object-cover", radius)} /> : null}

      <AvatarPrimitive.Fallback
        delay={src ? FALLBACK_DELAY : undefined}
        className={cn("absolute inset-0 flex items-center justify-center overflow-hidden", "bg-bg-muted font-semibold text-fg-subtle", sizing.text, radius)}
      >
        {initials ? (
          initials
        ) : (
          <span aria-hidden="true" className={cn("inline-flex items-center justify-center text-fg-quaternary [&_svg]:size-full", sizing.icon)}>
            {placeholderIcon ?? <UserIcon />}
          </span>
        )}
      </AvatarPrimitive.Fallback>

      {/* Untitled UI double contrast ring: outer black/10% + inner white/30. */}
      <span aria-hidden="true" className={cn("pointer-events-none absolute inset-0 ring-1 ring-black/10 ring-inset", radius)} />
      <span aria-hidden="true" className={cn("pointer-events-none absolute inset-px ring-1 ring-white/30 ring-inset", radius)} />

      <AvatarIndicator badge={badge} verified={verified} status={status} boxClass={sizing.badge} dotClass={sizing.dot} positionClass={sizing.pos} />
    </AvatarPrimitive.Root>
  );
}
