import * as React from "react";

import { cn } from "../../lib/cn";
import { Indicator } from "../indicator/Indicator";

import { STATUS } from "./shared";

import type { AvatarStatus } from "./shared";

/** Default fallback glyph (no image, no initials). Sized by its wrapper. */
export function UserIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  );
}

/** Vertical mask for the white gloss: opaque only at the very top & bottom, fully
 *  transparent through the middle band — so the highlight kisses the top/bottom
 *  edge and vanishes on the sides (never a full white ring). Mirrors Untitled UI. */
const GLOSS_MASK = "linear-gradient(to bottom, black 0%, transparent 25%, transparent 75%, black 100%)";

/** Untitled UI's avatar contrast treatment, painted above the image/fallback:
 *  a hairline dark outline drawn just inside the edge (keeps the avatar legible
 *  over pale images/backgrounds in both themes) plus an optional white gloss that
 *  only kisses the top & bottom edge — masked out on the sides so it reads as a
 *  soft highlight, not the uneven white outline a full ring makes over a photo.
 *  UUI shows the gloss only over loaded images and only at `sm`+; the profile
 *  treatment scales both weights up at md/lg (`hairline`/`glossWidth`). */
export function ContrastBorder({
  radius,
  gloss = false,
  hairline = "0.5",
  glossWidth = "1",
}: {
  radius: string;
  gloss?: boolean;
  /** Dark hairline outline weight (px). UUI: 0.5 on avatars + sm profile, 0.75 on md/lg profile. */
  hairline?: "0.5" | "0.75";
  /** White gloss border weight (px). UUI: 1 on avatars + sm profile, 1.5 on md/lg profile. */
  glossWidth?: "1" | "1.5";
}) {
  return (
    <>
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-0 outline outline-black/16",
          hairline === "0.75" ? "outline-[0.75px] -outline-offset-[0.75px]" : "outline-[0.5px] -outline-offset-[0.5px]",
          radius
        )}
      />
      {gloss ? (
        <span
          aria-hidden="true"
          style={{ maskImage: GLOSS_MASK, WebkitMaskImage: GLOSS_MASK }}
          className={cn("pointer-events-none absolute inset-0 border-white/32", glossWidth === "1.5" ? "border-[1.5px]" : "border", radius)}
        />
      ) : null}
    </>
  );
}

export interface AvatarIndicatorProps {
  badge?: React.ReactNode;
  verified?: boolean;
  status?: AvatarStatus;
  /** Numeric micro-badge (notification count). Lowest priority in the slot. */
  count?: number;
  /** Tailwind size class for the verified seal / custom badge box (e.g. `size-3.5`). */
  boxClass: string;
  /** Tailwind size class for the presence dot (e.g. `size-2.5`). */
  dotClass: string;
  /** Corner placement of the slot. @default "right-0 bottom-0" */
  positionClass?: string;
}

/** A clean centered check — the default glyph for the `verified` seal (white on the
 *  scalloped info fill). Auto-sized by `Indicator`'s icon slot. */
function CheckGlyph() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}

/** The single bottom-right indicator slot, shared by Avatar + AvatarProfilePhoto.
 *  Mutually exclusive with precedence `badge` > `verified` > `status` > `count` —
 *  every mode delegates to the shared `Indicator` primitive (the marker visual
 *  lives there); Avatar only supplies the corner position + the per-size box via
 *  the layout-only `className`. `verified` composes the seal from the primitive's
 *  orthogonal knobs (scalloped shape + info tone + a check glyph). */
export function AvatarIndicator({ badge, verified, status, count, boxClass, dotClass, positionClass = "right-0 bottom-0" }: AvatarIndicatorProps) {
  const pos = cn("absolute", positionClass);

  if (badge != null) return <Indicator icon={badge} color="brand" bordered className={cn(pos, boxClass)} />;
  if (verified) return <Indicator shape="scalloped" color="info" icon={<CheckGlyph />} label="Verified" className={cn(pos, boxClass)} />;
  if (status != null) {
    return <Indicator raised bordered color={status === "online" ? "success" : "neutral"} label={STATUS[status].label} className={cn(pos, dotClass)} />;
  }
  if (count != null) return <Indicator count={count} bordered className={cn(pos, boxClass)} />;
  return null;
}
