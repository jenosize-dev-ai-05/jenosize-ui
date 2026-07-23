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

/** Untitled UI's exact VerifiedTick geometry — a 10×10 scalloped flower path
 *  filled with `currentColor` plus a solid white check. Callers set the verified
 *  color via `text-*` (we use `text-verified`). No halo/ring — UUI draws none. */
export function VerifiedSeal({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 10 10" fill="none" className={className} aria-hidden="true">
      <path
        d="M7.72237 1.77098C7.81734 2.00068 7.99965 2.18326 8.2292 2.27858L9.03413 2.61199C9.26384 2.70714 9.44635 2.88965 9.5415 3.11936C9.63665 3.34908 9.63665 3.60718 9.5415 3.83689L9.20833 4.64125C9.11313 4.87106 9.113 5.12943 9.20863 5.35913L9.54122 6.16325C9.58839 6.27702 9.61268 6.39897 9.6127 6.52214C9.61272 6.6453 9.58847 6.76726 9.54134 6.88105C9.4942 6.99484 9.42511 7.09823 9.33801 7.18531C9.2509 7.27238 9.14749 7.34144 9.03369 7.38854L8.22934 7.72171C7.99964 7.81669 7.81706 7.99899 7.72174 8.22855L7.38833 9.03348C7.29318 9.26319 7.11067 9.4457 6.88096 9.54085C6.65124 9.636 6.39314 9.636 6.16343 9.54085L5.35907 9.20767C5.12935 9.11276 4.87134 9.11295 4.64177 9.20821L3.83684 9.54115C3.60725 9.63608 3.34937 9.636 3.11984 9.54092C2.89032 9.44585 2.70791 9.26356 2.6127 9.03409L2.27918 8.22892C2.18421 7.99923 2.0019 7.81665 1.77235 7.72133L0.967421 7.38792C0.737807 7.29281 0.555355 7.11041 0.460169 6.88083C0.364983 6.65125 0.364854 6.39327 0.45981 6.16359L0.792984 5.35924C0.8879 5.12952 0.887707 4.87151 0.792445 4.64193L0.459749 3.83642C0.41258 3.72265 0.388291 3.60069 0.388272 3.47753C0.388252 3.35436 0.412501 3.2324 0.459634 3.11861C0.506767 3.00482 0.57586 2.90144 0.662965 2.81436C0.75007 2.72728 0.853479 2.65822 0.967283 2.61113L1.77164 2.27795C2.00113 2.18306 2.1836 2.00099 2.27899 1.7717L2.6124 0.966768C2.70755 0.737054 2.89006 0.554547 3.11978 0.459397C3.34949 0.364246 3.60759 0.364246 3.83731 0.459397L4.64166 0.792571C4.87138 0.887487 5.12939 0.887293 5.35897 0.792031L6.16424 0.459913C6.39392 0.364816 6.65197 0.364836 6.88164 0.459968C7.11131 0.555099 7.29379 0.737554 7.38895 0.967208L7.72247 1.77238L7.72237 1.77098Z"
        fill="currentColor"
      />
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M6.95829 3.68932C7.02509 3.58439 7.04747 3.45723 7.02051 3.3358C6.99356 3.21437 6.91946 3.10862 6.81454 3.04182C6.70961 2.97502 6.58245 2.95264 6.46102 2.97959C6.33959 3.00655 6.23384 3.08064 6.16704 3.18557L4.33141 6.06995L3.49141 5.01995C3.41375 4.92281 3.30069 4.8605 3.17709 4.84673C3.05349 4.83296 2.92949 4.86885 2.83235 4.94651C2.73522 5.02417 2.67291 5.13723 2.65914 5.26083C2.64536 5.38443 2.68125 5.50843 2.75891 5.60557L4.00891 7.16807C4.0555 7.22638 4.11533 7.27271 4.18344 7.30323C4.25154 7.33375 4.32595 7.34757 4.40047 7.34353C4.47499 7.3395 4.54747 7.31773 4.61188 7.28004C4.67629 7.24234 4.73077 7.18981 4.77079 7.12682L6.95829 3.68932Z"
        fill="white"
      />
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

/** Untitled UI's skeuomorphic presence-dot treatment: three stacked radial white
 *  overlays (a faint top sheen, an edge rim light, and a soft upper glow). Pure
 *  white alphas — theme-agnostic, so no token is needed. */
const DOT_GRADIENTS =
  "radial-gradient(43.75% 43.75% at 50% 28.75%, rgba(255, 255, 255, 0.05) 0%, rgba(255, 255, 255, 0.00) 100%), " +
  "radial-gradient(50% 50% at 50% 50%, rgba(255, 255, 255, 0.00) 74.66%, rgba(255, 255, 255, 0.18) 100%), " +
  "radial-gradient(75% 75% at 50% 0%, rgba(255, 255, 255, 0.00) 0%, rgba(255, 255, 255, 0.00) 50%, rgba(255, 255, 255, 0.08) 99%, rgba(255, 255, 255, 0.00) 100%)";

/** The top "reflection" ellipse Untitled UI paints inside the presence dot. */
function DotReflection() {
  const id = React.useId();
  return (
    <svg viewBox="0 0 7.2 2.85" fill="none" className="mt-[10%] h-[20%] w-[60%]" aria-hidden="true">
      <path
        d="M7.2 1.83107C7.2 2.84235 5.58823 2.19729 3.6 2.19729C1.61177 2.19729 0 2.84235 0 1.83107C0 0.8198 1.61177 0 3.6 0C5.58823 0 7.2 0.8198 7.2 1.83107Z"
        fill={`url(#${id})`}
        fillOpacity="0.4"
      />
      <defs>
        <linearGradient id={id} x1="3.6" y1="0" x2="3.6" y2="2.4" gradientUnits="userSpaceOnUse">
          <stop stopColor="white" />
          <stop offset="1" stopColor="white" stopOpacity="0.1" />
        </linearGradient>
      </defs>
    </svg>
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

/** The single bottom-right indicator slot, shared by Avatar + AvatarProfilePhoto.
 *  Mutually exclusive with precedence: `badge` > `verified` > `status` > `count`. */
export function AvatarIndicator({ badge, verified, status, count, boxClass, dotClass, positionClass = "right-0 bottom-0" }: AvatarIndicatorProps) {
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
        <VerifiedSeal className={cn("absolute text-verified", positionClass, boxClass)} />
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
          style={{ backgroundImage: DOT_GRADIENTS }}
          className={cn("absolute flex justify-center rounded-full ring-[1.5px] ring-bg", positionClass, dotClass, STATUS[status].dot)}
        >
          <DotReflection />
        </span>
        <span className="sr-only">{STATUS[status].label}</span>
      </>
    );
  }

  if (count != null) {
    // Error-solid numeric badge sharing the SAME slot geometry as the verified seal /
    // custom badge: `boxClass` (per-size) + `positionClass` + the page-bg cutout ring,
    // so count sits and scales identically to the other indicators.
    return (
      <span
        aria-hidden="true"
        className={cn(
          "absolute inline-flex items-center justify-center rounded-full bg-bg-error font-bold text-fg-on-brand ring-[1.5px] ring-bg",
          positionClass,
          boxClass
        )}
      >
        <span className="text-[0.625rem] leading-none">{count}</span>
      </span>
    );
  }

  return null;
}
