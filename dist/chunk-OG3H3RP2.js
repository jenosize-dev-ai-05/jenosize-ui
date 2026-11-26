import { Indicator } from './chunk-EJKQGUUM.js';
import { Skeleton } from './chunk-MTOTPAYZ.js';
import { ScrollView } from './chunk-SKJC2KYD.js';
import { TooltipExport } from './chunk-KTWTYK5U.js';
import { POPUP_MOTION } from './chunk-O4GRKO3I.js';
import { PlusIcon, UserIcon, CheckIcon } from './chunk-KBI442IB.js';
import { cn } from './chunk-ZSNJ6UA3.js';
import { useLabels } from './chunk-ZIEGUI25.js';
import { warnExclusive, devWarn } from './chunk-SF3HCW4G.js';
import * as React4 from 'react';
import { jsx, jsxs, Fragment } from 'react/jsx-runtime';
import { Avatar as Avatar$1 } from '@base-ui/react/avatar';
import { Popover } from '@base-ui/react/popover';

var ADD_SIZE = {
  xs: { root: "size-6", icon: "size-4" },
  sm: { root: "size-8", icon: "size-4" },
  md: { root: "size-10", icon: "size-5" }
};
function AvatarAddButton(props) {
  const { size = "md", title = "Add user", className, type = "button", ...rest } = props;
  return /* @__PURE__ */ jsx(TooltipExport, { content: title, children: /* @__PURE__ */ jsx(
    "button",
    {
      "aria-label": title,
      ...rest,
      type,
      className: cn(
        // UUI: border-dashed border-primary bg-primary text-fg-quaternary →
        // gray-300 dashed ring-slot border on the page surface, resting-icon gray.
        "flex shrink-0 cursor-pointer items-center justify-center rounded-full border border-dashed border-primary bg-primary text-fg-quaternary",
        "transition duration-100 ease-linear hover:bg-secondary hover:text-fg-quaternary_hover",
        // OUTSET focus convention: CSS outline, 2px ring + 2px transparent gap.
        "outline-focus-ring focus-visible:outline-2 focus-visible:outline-offset-2",
        "disabled:cursor-not-allowed disabled:opacity-50",
        ADD_SIZE[size].root,
        className
      ),
      children: /* @__PURE__ */ jsx(PlusIcon, { className: ADD_SIZE[size].icon })
    }
  ) });
}

// src/components/avatar/labels.ts
var AVATAR_LABELS = {
  /** The verified indicator's accessible name — the one Avatar marker that carries meaning. */
  verified: "Verified",
  /** The `+N` tile's trigger, when the group's overflow opens a list. */
  showMore: (ctx) => `Show ${ctx.count} more`,
  /** The `+N` tile itself, which is a `role="img"` and needs a name of its own. */
  overflowCount: (ctx) => `${ctx.count} more`,
  /** The overflow list with nothing in it. */
  empty: "No one to show",
  /** A revealed avatar that carries no `name`. */
  unknownName: "Unknown",
  /** The presence dot's two states — the marker is a dot, so its name is all it says. */
  online: "Online",
  offline: "Offline"
};
var GLOSS_MASK = "linear-gradient(to bottom, black 0%, transparent 25%, transparent 75%, black 100%)";
function ContrastBorder({
  radius,
  gloss = false,
  hairline = "0.5",
  glossWidth = "1"
}) {
  return /* @__PURE__ */ jsxs(Fragment, { children: [
    /* @__PURE__ */ jsx(
      "span",
      {
        "aria-hidden": "true",
        className: cn(
          "pointer-events-none absolute inset-0 outline outline-black/16",
          hairline === "0.75" ? "outline-[0.75px] -outline-offset-[0.75px]" : "outline-[0.5px] -outline-offset-[0.5px]",
          radius
        )
      }
    ),
    gloss ? /* @__PURE__ */ jsx(
      "span",
      {
        "aria-hidden": "true",
        style: { maskImage: GLOSS_MASK, WebkitMaskImage: GLOSS_MASK },
        className: cn("pointer-events-none absolute inset-0 border-white/32", glossWidth === "1.5" ? "border-[1.5px]" : "border", radius)
      }
    ) : null
  ] });
}
function AvatarIndicator({ badge, verified, status, count, boxClass, dotClass, positionClass = "right-0 bottom-0" }) {
  const pos = cn("absolute", positionClass);
  const t = useLabels("avatar", AVATAR_LABELS, void 0);
  if (badge != null) return /* @__PURE__ */ jsx(Indicator, { icon: badge, color: "brand", bordered: true, className: cn(pos, boxClass) });
  if (verified) return /* @__PURE__ */ jsx(Indicator, { shape: "scalloped", color: "info", icon: /* @__PURE__ */ jsx(CheckIcon, {}), label: t.verified, className: cn(pos, boxClass) });
  if (status != null) {
    return /* @__PURE__ */ jsx(
      Indicator,
      {
        raised: true,
        bordered: true,
        color: status === "online" ? "success" : "neutral",
        label: status === "online" ? t.online : t.offline,
        className: cn(pos, dotClass)
      }
    );
  }
  if (count != null) return /* @__PURE__ */ jsx(Indicator, { count, bordered: true, className: cn(pos, boxClass) });
  return null;
}

// src/components/avatar/shared.ts
var AVATAR_SIZE = {
  xxs: { box: "size-4", text: "text-xs", icon: "size-2.5", dot: "size-1" },
  xs: { box: "size-6", text: "text-xs", icon: "size-4", dot: "size-1.5" },
  sm: { box: "size-8", text: "text-sm", icon: "size-5", dot: "size-2" },
  md: { box: "size-10", text: "text-md", icon: "size-6", dot: "size-2.5" },
  lg: { box: "size-12", text: "text-lg", icon: "size-7", dot: "size-3" },
  xl: { box: "size-14", text: "text-xl", icon: "size-8", dot: "size-3.5" },
  "2xl": { box: "size-16", text: "text-display-xs", icon: "size-8", dot: "size-4" }
};
var AVATAR_SHAPE = {
  circle: "rounded-full",
  // The non-rounded avatar takes the 6px corner, `rounded-md`.
  square: "rounded-md"
};
var BORDER_PAD = {
  xxs: "p-px",
  xs: "p-px",
  sm: "p-px",
  md: "p-px",
  lg: "p-[1.5px]",
  xl: "p-0.5",
  "2xl": "p-0.5"
};
var INDICATOR_BOX = {
  xxs: "size-2",
  xs: "size-2.5",
  sm: "size-3",
  md: "size-3.5",
  lg: "size-4",
  xl: "size-4.5",
  "2xl": "size-5"
};
function getInitials(name) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "";
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return (parts[0].charAt(0) + parts.at(-1).charAt(0)).toUpperCase();
}
var FALLBACK_DELAY = 600;
function Avatar(props) {
  const {
    src,
    alt,
    name,
    size = "md",
    shape = "circle",
    border = false,
    status,
    verified = false,
    count,
    placeholderIcon,
    placeholder,
    badge,
    focusable = false,
    imageProps,
    className
  } = props;
  warnExclusive("Avatar", "indicator slot", [
    ["badge", badge != null],
    ["verified", verified],
    ["status", status != null],
    ["count", count != null]
  ]);
  const [imageLoaded, setImageLoaded] = React4.useState(false);
  const hasName = typeof name === "string" && name.trim().length > 0;
  const useInitials = hasName && size !== "xxs";
  const initials = hasName ? getInitials(name) : "";
  const sizing = AVATAR_SIZE[size];
  const radius = AVATAR_SHAPE[shape];
  const indicatorPosition = badge != null || count != null ? "-right-0.5 -bottom-0.5" : verified && (size === "xxs" || size === "xs") ? "-right-px -bottom-px" : void 0;
  return /* @__PURE__ */ jsxs(
    Avatar$1.Root,
    {
      role: hasName ? "img" : void 0,
      "aria-label": hasName ? name : void 0,
      className: cn(
        "relative inline-flex shrink-0 align-middle select-none",
        sizing.box,
        radius,
        // UUI `focusable`: group-scoped CSS outline for link/button-wrapped avatars
        // (transparent 2px gap, never clipped — the OUTSET focus convention).
        focusable && "outline-transparent group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-focus-ring",
        // UUI `border`: outer hairline frame + per-size inner padding.
        border && "ring-1 ring-secondary_alt",
        border && BORDER_PAD[size],
        className
      ),
      children: [
        /* @__PURE__ */ jsxs("span", { className: cn("relative inline-flex size-full items-center justify-center overflow-hidden", radius), children: [
          src ? /* @__PURE__ */ jsx(
            Avatar$1.Image,
            {
              ...imageProps,
              src,
              alt: alt ?? name ?? "",
              onLoadingStatusChange: (imageStatus) => setImageLoaded(imageStatus === "loaded"),
              className: cn("absolute inset-0 size-full object-cover", radius, imageProps?.className)
            }
          ) : null,
          /* @__PURE__ */ jsx(
            Avatar$1.Fallback,
            {
              delay: src ? FALLBACK_DELAY : void 0,
              className: cn("absolute inset-0 flex items-center justify-center overflow-hidden", "bg-tertiary font-semibold text-quaternary", sizing.text, radius),
              children: useInitials ? initials : placeholderIcon != null ? /* @__PURE__ */ jsx("span", { "aria-hidden": "true", className: cn("inline-flex items-center justify-center text-fg-quaternary [&_svg]:size-full", sizing.icon), children: placeholderIcon }) : placeholder ?? /* @__PURE__ */ jsx("span", { "aria-hidden": "true", className: cn("inline-flex items-center justify-center text-fg-quaternary [&_svg]:size-full", sizing.icon), children: /* @__PURE__ */ jsx(UserIcon, {}) })
            }
          ),
          /* @__PURE__ */ jsx(ContrastBorder, { radius, gloss: src != null && imageLoaded && size !== "xxs" && size !== "xs" })
        ] }),
        /* @__PURE__ */ jsx(
          AvatarIndicator,
          {
            badge,
            verified,
            status,
            count,
            boxClass: INDICATOR_BOX[size],
            dotClass: sizing.dot,
            positionClass: indicatorPosition
          }
        )
      ]
    }
  );
}
var OVERLAP = {
  xxs: { normal: "-ml-1", tight: "-ml-1.5" },
  xs: { normal: "-ml-1.5", tight: "-ml-2" },
  sm: { normal: "-ml-2", tight: "-ml-3" },
  md: { normal: "-ml-2.5", tight: "-ml-4" },
  lg: { normal: "-ml-3", tight: "-ml-5" },
  xl: { normal: "-ml-3.5", tight: "-ml-6" },
  "2xl": { normal: "-ml-4", tight: "-ml-7" }
};
function AvatarGroup(props) {
  const {
    max,
    total,
    size = "md",
    shape = "circle",
    spacing = "normal",
    "aria-label": ariaLabel,
    onReveal,
    revealing = false,
    labels,
    children,
    className
  } = props;
  const t = useLabels("avatar", AVATAR_LABELS, labels);
  if (!ariaLabel) devWarn("<AvatarGroup> should have an `aria-label` to name the list of avatars.");
  const items = React4.Children.toArray(children).filter(React4.isValidElement);
  const limit = max != null ? Math.max(0, max) : items.length;
  const visible = items.slice(0, limit);
  const hidden = items.slice(limit);
  const stated = total != null ? total : items.length;
  const overflow = Math.max(hidden.length, stated - visible.length);
  if (total != null && total < items.length) {
    devWarn(
      `<AvatarGroup> \`total\` is ${total} but ${items.length} avatars were passed \u2014 \`total\` counts the WHOLE group, so it can never be below the children. Showing +${overflow} so none is dropped.`
    );
  }
  const canReveal = hidden.length > 0 || onReveal != null;
  const pendingRows = Math.min(overflow, 6);
  const radius = AVATAR_SHAPE[shape];
  const overlap = OVERLAP[size][spacing];
  const sizing = AVATAR_SIZE[size];
  const tile = cn("inline-flex items-center justify-center bg-tertiary font-semibold text-quaternary select-none", sizing.box, sizing.text, radius);
  return /* @__PURE__ */ jsxs("ul", { role: "list", "aria-label": ariaLabel, className: cn("flex items-center", className), children: [
    visible.map((child, i) => /* @__PURE__ */ jsx(
      "li",
      {
        style: { zIndex: items.length - i },
        className: cn(
          "relative inline-flex ring-[1.5px] ring-bg-primary transition-transform duration-100 ease-linear focus-within:z-10 hover:z-10",
          radius,
          i > 0 && overlap
        ),
        children: React4.cloneElement(child, { size, shape })
      },
      i
    )),
    overflow > 0 ? /* @__PURE__ */ jsx("li", { style: { zIndex: 0 }, className: cn("relative inline-flex ring-[1.5px] ring-bg-primary", radius, visible.length > 0 && overlap), children: canReveal ? /* @__PURE__ */ jsxs(Popover.Root, { onOpenChange: (open) => open && onReveal?.(), children: [
      /* @__PURE__ */ jsxs(
        Popover.Trigger,
        {
          "aria-label": t.showMore({ count: overflow }),
          className: cn(
            tile,
            "cursor-pointer transition-colors duration-100 ease-linear outline-none hover:bg-quaternary focus-visible:ring-2 focus-visible:ring-focus-ring"
          ),
          children: [
            "+",
            overflow
          ]
        }
      ),
      /* @__PURE__ */ jsx(Popover.Portal, { children: /* @__PURE__ */ jsx(Popover.Positioner, { side: "top", sideOffset: 8, className: "z-50 outline-none", children: /* @__PURE__ */ jsx(
        Popover.Popup,
        {
          className: cn("min-w-36 rounded-lg bg-primary p-1 text-sm text-primary shadow-lg ring-1 ring-secondary_alt ring-inset", POPUP_MOTION),
          children: /* @__PURE__ */ jsx(ScrollView, { viewportClassName: "max-h-72", children: /* @__PURE__ */ jsx("ul", { role: "list", "aria-busy": revealing || void 0, className: "flex flex-col gap-0.5", children: revealing ? Array.from({ length: pendingRows }, (_, i) => /* @__PURE__ */ jsxs("li", { className: "flex items-center gap-2 rounded-md px-2 py-1.5", children: [
            /* @__PURE__ */ jsx(Skeleton, { className: cn(AVATAR_SIZE.sm.box, radius) }),
            /* @__PURE__ */ jsx(Skeleton, { className: "h-3 w-24" })
          ] }, i)) : hidden.length > 0 ? hidden.map((child, i) => /* @__PURE__ */ jsxs("li", { className: "flex items-center gap-2 rounded-md px-2 py-1.5", children: [
            React4.cloneElement(child, { size: "sm", shape }),
            /* @__PURE__ */ jsx("span", { className: "truncate text-secondary", children: child.props.name ?? t.unknownName })
          ] }, i)) : /* @__PURE__ */ jsx("li", { className: "px-2 py-1.5 text-tertiary", children: t.empty }) }) })
        }
      ) }) })
    ] }) : /* @__PURE__ */ jsxs("span", { role: "img", "aria-label": t.overflowCount({ count: overflow }), className: tile, children: [
      "+",
      overflow
    ] }) }) : null
  ] });
}
var LABEL_TEXT = {
  sm: { title: "text-sm", subtitle: "text-xs" },
  md: { title: "text-sm", subtitle: "text-sm" },
  lg: { title: "text-md", subtitle: "text-md" }
};
var LABEL_GAP = {
  sm: "gap-2",
  md: "gap-2",
  lg: "gap-2"
};
var LABEL_SKELETON = {
  sm: { title: "h-3.5 w-24", subtitle: "h-3 w-32" },
  md: { title: "h-3.5 w-28", subtitle: "h-3.5 w-36" },
  lg: { title: "h-4 w-32", subtitle: "h-4 w-40" }
};
function AvatarLabelGroup(props) {
  const { src, alt, title, subtitle, size = "md", shape = "circle", status, verified, placeholderIcon, imageProps, loading = false, className } = props;
  if (loading) {
    const bars = LABEL_SKELETON[size];
    return (
      // `aria-busy` on the region, never on the bars — they are `aria-hidden`, so this is the one
      // place the "loading" state is announced (see `src/components/skeleton/Skeleton.tsx`).
      /* @__PURE__ */ jsxs("div", { "aria-busy": "true", className: cn("inline-flex items-center", LABEL_GAP[size], className), children: [
        /* @__PURE__ */ jsx(Skeleton, { shape: shape === "circle" ? "circle" : "bar", className: cn(AVATAR_SIZE[size].box, shape === "square" && AVATAR_SHAPE.square) }),
        /* @__PURE__ */ jsxs("div", { className: "flex min-w-0 flex-col gap-1.5", children: [
          /* @__PURE__ */ jsx(Skeleton, { className: bars.title }),
          /* @__PURE__ */ jsx(Skeleton, { className: bars.subtitle })
        ] })
      ] })
    );
  }
  const text = LABEL_TEXT[size];
  const name = typeof title === "string" ? title : void 0;
  return /* @__PURE__ */ jsxs("div", { className: cn("inline-flex items-center", LABEL_GAP[size], className), children: [
    /* @__PURE__ */ jsx(
      Avatar,
      {
        src,
        alt: alt ?? name,
        name,
        size,
        shape,
        border: true,
        status,
        verified,
        placeholderIcon,
        imageProps
      }
    ),
    /* @__PURE__ */ jsxs("div", { className: "flex min-w-0 flex-col", children: [
      /* @__PURE__ */ jsx("span", { className: cn("font-semibold text-primary", text.title), children: title }),
      subtitle != null ? /* @__PURE__ */ jsx("span", { className: cn("truncate font-normal text-tertiary", text.subtitle), children: subtitle }) : null
    ] })
  ] });
}
var FALLBACK_DELAY2 = 600;
var PROFILE = {
  sm: {
    box: "size-18",
    pad: "p-[3px]",
    padPlaceholder: "p-1",
    icon: "size-9",
    // display-sm (30/38).
    text: "text-display-sm",
    badge: "size-5",
    dot: "size-4",
    pos: "right-0.5 bottom-0.5",
    // Untitled UI: sm profile photo carries no elevation.
    shadow: "",
    hairline: "0.5",
    glossWidth: "1"
  },
  md: {
    box: "size-24",
    pad: "p-1",
    padPlaceholder: "p-[5px]",
    icon: "size-12",
    // display-md (36/44, -0.02em) — the first step that carries tracking.
    text: "text-display-md",
    badge: "size-6",
    dot: "size-[1.125rem]",
    pos: "right-1 bottom-1",
    shadow: "shadow-xl",
    hairline: "0.75",
    glossWidth: "1.5"
  },
  lg: {
    box: "size-40",
    pad: "p-1.5",
    padPlaceholder: "p-[7px]",
    icon: "size-20",
    // display-xl (60/72, -0.02em).
    text: "text-display-xl",
    badge: "size-8",
    dot: "size-5",
    pos: "right-2 bottom-2",
    shadow: "shadow-2xl",
    hairline: "0.75",
    glossWidth: "1.5"
  }
};
var SHAPE = {
  circle: "rounded-full",
  // House extension — UUI profile photos are circle-only.
  square: "rounded-2xl"
};
function AvatarProfilePhoto(props) {
  const {
    src,
    alt,
    name,
    size = "md",
    shape = "circle",
    status,
    verified = false,
    placeholderIcon,
    placeholder,
    badge,
    imageProps,
    loading = false,
    className
  } = props;
  const [imageLoaded, setImageLoaded] = React4.useState(false);
  const showImage = src != null && imageLoaded;
  const hasName = typeof name === "string" && name.trim().length > 0;
  const initials = hasName ? getInitials(name) : "";
  const sizing = PROFILE[size];
  const radius = SHAPE[shape];
  warnExclusive("AvatarProfilePhoto", "indicator slot", [
    ["badge", badge != null],
    ["verified", verified],
    ["status", status != null]
  ]);
  if (loading) {
    return (
      // `aria-busy` on the region, never on the bar — it is `aria-hidden`, so this is the one place
      // the "loading" state is announced (see `src/components/skeleton/Skeleton.tsx`).
      /* @__PURE__ */ jsx("div", { "aria-busy": "true", className: cn("inline-flex shrink-0", className), children: /* @__PURE__ */ jsx(Skeleton, { shape: shape === "circle" ? "circle" : "bar", className: cn(sizing.box, shape === "square" && SHAPE.square) }) })
    );
  }
  return /* @__PURE__ */ jsxs(
    Avatar$1.Root,
    {
      role: hasName ? "img" : void 0,
      "aria-label": hasName ? name : void 0,
      className: cn(
        // UUI frame: bg-primary + ring-1 ring-secondary_alt + per-size padding
        // (wider when showing the placeholder).
        "relative flex shrink-0 items-center justify-center bg-primary ring-1 ring-secondary_alt select-none",
        sizing.box,
        showImage ? sizing.pad : sizing.padPlaceholder,
        radius,
        className
      ),
      children: [
        /* @__PURE__ */ jsxs(
          "span",
          {
            className: cn(
              "relative flex size-full items-center justify-center overflow-hidden",
              radius,
              sizing.shadow,
              !showImage && "bg-tertiary ring-1 ring-secondary_alt"
            ),
            children: [
              src ? /* @__PURE__ */ jsx(
                Avatar$1.Image,
                {
                  ...imageProps,
                  src,
                  alt: alt ?? name ?? "",
                  onLoadingStatusChange: (imageStatus) => setImageLoaded(imageStatus === "loaded"),
                  className: cn("absolute inset-0 size-full object-cover", radius, imageProps?.className)
                }
              ) : null,
              /* @__PURE__ */ jsx(
                Avatar$1.Fallback,
                {
                  delay: src ? FALLBACK_DELAY2 : void 0,
                  className: cn("absolute inset-0 flex items-center justify-center overflow-hidden font-semibold text-quaternary", sizing.text, radius),
                  children: initials ? initials : placeholderIcon != null ? /* @__PURE__ */ jsx("span", { "aria-hidden": "true", className: cn("inline-flex items-center justify-center text-fg-quaternary [&_svg]:size-full", sizing.icon), children: placeholderIcon }) : placeholder ?? /* @__PURE__ */ jsx("span", { "aria-hidden": "true", className: cn("inline-flex items-center justify-center text-fg-quaternary [&_svg]:size-full", sizing.icon), children: /* @__PURE__ */ jsx(UserIcon, {}) })
                }
              ),
              showImage ? /* @__PURE__ */ jsx(ContrastBorder, { radius, gloss: true, hairline: sizing.hairline, glossWidth: sizing.glossWidth }) : null
            ]
          }
        ),
        /* @__PURE__ */ jsx(AvatarIndicator, { badge, verified, status, boxClass: sizing.badge, dotClass: sizing.dot, positionClass: sizing.pos })
      ]
    }
  );
}

export { Avatar, AvatarAddButton, AvatarGroup, AvatarLabelGroup, AvatarProfilePhoto };
//# sourceMappingURL=chunk-OG3H3RP2.js.map
//# sourceMappingURL=chunk-OG3H3RP2.js.map