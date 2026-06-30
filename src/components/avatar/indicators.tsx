import * as React from "react";

import { cn } from "../../lib/cn";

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

/** Scalloped verification "seal" — eight rounded lobes around a core disc (built
 *  as a union of circles so it stays crisp at any size) with a white check.
 *  Filled with `currentColor`; callers set the verified color via `text-*`. */
const SEAL_LOBES: ReadonlyArray<readonly [number, number]> = [
  [19.4, 12],
  [17.23, 17.23],
  [12, 19.4],
  [6.77, 17.23],
  [4.6, 12],
  [6.77, 6.77],
  [12, 4.6],
  [17.23, 6.77],
];

export function VerifiedSeal({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <g fill="currentColor">
        <circle cx="12" cy="12" r="8" />
        {SEAL_LOBES.map(([cx, cy], i) => (
          <circle key={i} cx={cx} cy={cy} r="3.7" />
        ))}
      </g>
      <path d="M8.2 12.3l2.4 2.4 5.2-5.6" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export interface AvatarIndicatorProps {
  badge?: React.ReactNode;
  verified?: boolean;
  status?: AvatarStatus;
  /** Tailwind size class for the verified seal / custom badge box (e.g. `size-3.5`). */
  boxClass: string;
  /** Tailwind size class for the presence dot (e.g. `size-2.5`). */
  dotClass: string;
  /** Corner placement of the slot. @default "right-0 bottom-0" */
  positionClass?: string;
}

/** The single bottom-right indicator slot, shared by Avatar + AvatarProfilePhoto.
 *  Mutually exclusive with precedence: `badge` > `verified` > `status`. */
export function AvatarIndicator({ badge, verified, status, boxClass, dotClass, positionClass = "right-0 bottom-0" }: AvatarIndicatorProps) {
  if (badge != null) {
    return (
      <span
        aria-hidden="true"
        className={cn(
          "absolute inline-flex items-center justify-center overflow-hidden rounded-full ring-[1.5px] ring-bg",
          "[&_img]:size-full [&_img]:object-cover [&_svg]:size-full",
          positionClass,
          boxClass
        )}
      >
        {badge}
      </span>
    );
  }

  if (verified) {
    return (
      <>
        <VerifiedSeal className={cn("absolute text-verified [filter:drop-shadow(0_0_1.5px_var(--color-bg))]", positionClass, boxClass)} />
        <span className="sr-only">Verified</span>
      </>
    );
  }

  if (status != null) {
    return (
      <>
        <span
          aria-hidden="true"
          data-status={status}
          className={cn("absolute block rounded-full ring-[1.5px] ring-bg", positionClass, dotClass, STATUS[status].dot)}
        />
        <span className="sr-only">{STATUS[status].label}</span>
      </>
    );
  }

  return null;
}
