import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup } from "@base-ui/react/toggle-group";
import * as React from "react";

import { cn } from "../../lib/cn";

import { TagCheckbox, TagLeading } from "./pieces";
import { TAG_SELECTED, type TagDotColor, type TagSize, tagCloseClass, tagContentClass, tagCountClass, tagLabelClass, tagRootClass } from "./shared";

import type { Option } from "../field/options";

/* ── Icons (inline SVG — repo convention) ───────────────────────────────────── */

/** UUI XClose geometry (10/24 span) — lighter than lucide's 12/24 X. */
function XIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      <path d="M17 7 7 17M7 7l10 10" />
    </svg>
  );
}

/* ── Tag (display / removable pill — a <span>) ──────────────────────────────── */

export interface TagProps extends Omit<React.ComponentPropsWithoutRef<"span">, "children" | "color"> {
  /** Label (keep short). */
  children?: React.ReactNode;
  /** Control size. @default "md" */
  size?: TagSize;
  /** Trailing count badge. */
  count?: number;
  /** Leading 16px avatar image. Wins over `dot` if both are set. */
  avatarSrc?: string;
  /** Alt text for the avatar image. @default "" */
  avatarAlt?: string;
  /** Leading dot. Ignored when `avatarSrc` is set. @default false */
  dot?: boolean;
  /** Dot color over the `utility-*-accent` roles. @default "success" */
  dotColor?: TagDotColor;
  /** When set, renders a trailing close `<button>` that calls this on activate. */
  onRemove?: () => void;
  /** Accessible label for the close button. @default `Remove ${children}` (string label) or "Remove tag". */
  removeLabel?: string;
  /** Take the close button out of the tab order (removal is driven elsewhere, e.g. `TagInput`'s Backspace). @default false */
  removeExcludeFromTabOrder?: boolean;
  /** `cursor-not-allowed` + disables the close button (the pill keeps full color, per UUI). @default false */
  disabled?: boolean;
  /**
   * Allow the label to **wrap onto multiple lines** (for unpredictable / user-generated
   * text). Off by default — a tag is normally a short one-line pill. When wrapping, the
   * leading slot, count, and close button stay **vertically centered** against the whole
   * multi-line pill. Needs a bounded width (a `max-w-*` in `className`, or a constrained
   * parent) to have anything to wrap against. Mutually exclusive with `truncate` (wins). @default false
   */
  wrap?: boolean;
  /**
   * Keep the label on a **single line and truncate it with an ellipsis** when it exceeds the
   * pill's width — the fixed-width-cell counterpart to `wrap`. Needs a bounded width (a
   * `max-w-*` in `className`, or a constrained parent); with none it never triggers. @default false
   */
  truncate?: boolean;
  /** **Layout/spacing only** (margin, alignment, order), merged via `cn()`. Never restyles internals. */
  className?: string;
}

export function Tag(props: TagProps) {
  const {
    children,
    size = "md",
    count,
    avatarSrc,
    avatarAlt,
    dot = false,
    dotColor,
    onRemove,
    removeLabel,
    removeExcludeFromTabOrder = false,
    disabled = false,
    wrap = false,
    truncate = false,
    className,
    ...rest
  } = props;

  const isDev = typeof process !== "undefined" && process.env.NODE_ENV !== "production";
  if (isDev && dot && avatarSrc) {
    console.warn("[jenosizeui] <Tag> received both `avatarSrc` and `dot`; the avatar wins and `dot` is ignored.");
  }
  if (isDev && wrap && truncate) {
    console.warn("[jenosizeui] <Tag> received both `wrap` and `truncate`; they are mutually exclusive — `wrap` wins and `truncate` is ignored.");
  }

  const label = removeLabel ?? (typeof children === "string" ? `Remove ${children}` : "Remove tag");
  const bounded = wrap || truncate;

  return (
    <span
      className={cn(
        // `cursor-default` FIRST so the disabled flag's `cursor-not-allowed`
        // (appended inside tagRootClass) wins the tailwind-merge.
        "cursor-default",
        tagRootClass(size, {
          withAvatar: !!avatarSrc,
          withDot: dot && !avatarSrc,
          withCount: typeof count === "number",
          withClose: !!onRemove,
          disabled,
          wrap,
          truncate,
        }),
        className
      )}
      {...rest}
    >
      <span className={tagContentClass(size, bounded)}>
        <TagLeading avatarSrc={avatarSrc} avatarAlt={avatarAlt} dot={dot} dotColor={dotColor} />
        {bounded ? <span className={tagLabelClass(wrap, truncate && !wrap)}>{children}</span> : children}
        {typeof count === "number" ? <span className={tagCountClass(size)}>{count}</span> : null}
      </span>

      {onRemove ? (
        <button
          type="button"
          aria-label={label}
          disabled={disabled}
          tabIndex={removeExcludeFromTabOrder ? -1 : undefined}
          onClick={onRemove}
          className={tagCloseClass(size)}
        >
          <XIcon />
        </button>
      ) : null}
    </span>
  );
}

Tag.displayName = "Tag";

/* ── TagGroup (selectable pills on Base UI ToggleGroup) ─────────────────────── */

interface TagGroupContextValue {
  size: TagSize;
  disabled: boolean;
  showCheck: boolean;
  wrap: boolean;
  truncate: boolean;
}

const TagGroupContext = React.createContext<TagGroupContextValue>({ size: "md", disabled: false, showCheck: true, wrap: false, truncate: false });

/** A data-first option for `TagGroup` `options` — the flat-props shape each
 *  `TagGroup.Item` takes. `label` (base `Option.label`) becomes the pill content. */
export interface TagOption extends Option {
  /** Trailing count badge. */
  count?: number;
  /** Leading 16px avatar image. Wins over `dot` if both are set. */
  avatarSrc?: string;
  /** Alt text for the avatar image. @default "" */
  avatarAlt?: string;
  /** Leading dot. Ignored when `avatarSrc` is set. @default false */
  dot?: boolean;
  /** Dot color over the `utility-*-accent` roles. @default "success" */
  dotColor?: TagDotColor;
  /** Wrap this item's label onto multiple lines. Overrides the group's `wrap`. */
  wrap?: boolean;
  /** Truncate this item's label to one line. Overrides the group's `truncate`. */
  truncate?: boolean;
}

export interface TagGroupProps extends Omit<React.ComponentPropsWithoutRef<"div">, "defaultValue" | "onChange" | "dir" | "color"> {
  /** Controlled selected keys. */
  value?: string[];
  /** Initial selected keys (uncontrolled). @default [] */
  defaultValue?: string[];
  /** Fires with the full selected-key array whenever it changes. */
  onValueChange?: (value: string[]) => void;
  /** Allow more than one selected tag at a time. `false` = single-select, which
   *  also disallows an empty selection (clicking the pressed tag keeps it, per UUI). @default true */
  multiple?: boolean;
  /** Control size; inherited by every `TagGroup.Item`. @default "md" */
  size?: TagSize;
  /** Disables every item in the group. @default false */
  disabled?: boolean;
  /** Show the persistent mini checkbox on every item (UUI's selection indicator).
   *  Set `false` to fall back to the house brand-tint selected look instead. @default true */
  showCheck?: boolean;
  /** Loop arrow-key focus at the ends. @default true */
  loopFocus?: boolean;
  /** Wrap every item's label onto multiple lines (group default; a `TagGroup.Item` /
   *  option can override). Needs a bounded item width. Mutually exclusive with
   *  `truncate` (wins). @default false */
  wrap?: boolean;
  /** Truncate every item's label to a single line with an ellipsis (group default;
   *  a `TagGroup.Item` / option can override). Needs a bounded item width. @default false */
  truncate?: boolean;
  /** Data-first options — renders one `TagGroup.Item` per entry. The canonical
   *  API; `children` (raw `TagGroup.Item`s) still work and render after them. */
  options?: TagOption[];
  /** **Layout/spacing only**, merged via `cn()`. */
  className?: string;
  /** One or more `TagGroup.Item` (escape hatch — prefer `options`). */
  children?: React.ReactNode;
}

function TagGroupRoot(props: TagGroupProps) {
  const {
    value,
    defaultValue,
    onValueChange,
    multiple = true,
    size = "md",
    disabled = false,
    showCheck = true,
    loopFocus = true,
    wrap = false,
    truncate = false,
    options,
    className,
    children,
    ...rest
  } = props;

  if (typeof process !== "undefined" && process.env.NODE_ENV !== "production") {
    if (!("aria-label" in rest) && !("aria-labelledby" in rest)) {
      console.warn("[jenosizeui] <TagGroup> needs an accessible name — pass `aria-label` or `aria-labelledby`.");
    }
    if (wrap && truncate) {
      console.warn("[jenosizeui] <TagGroup> received both `wrap` and `truncate`; they are mutually exclusive — `wrap` wins and `truncate` is ignored.");
    }
  }

  const ctx = React.useMemo<TagGroupContextValue>(() => ({ size, disabled, showCheck, wrap, truncate }), [size, disabled, showCheck, wrap, truncate]);

  // Always semi-controlled so single-select can disallow an empty selection
  // (UUI passes disallowEmptySelection when selectionMode === "single").
  const isControlled = value !== undefined;
  const [innerValue, setInnerValue] = React.useState<string[]>(defaultValue ?? []);
  const currentValue = isControlled ? value : innerValue;

  const handleValueChange = (next: string[]) => {
    if (!multiple && next.length === 0) return; // keep at-least-one in single mode
    if (!isControlled) setInnerValue(next);
    onValueChange?.(next);
  };

  return (
    <TagGroupContext.Provider value={ctx}>
      <ToggleGroup
        value={currentValue}
        onValueChange={(groupValue) => handleValueChange(groupValue as string[])}
        multiple={multiple}
        disabled={disabled}
        loopFocus={loopFocus}
        className={cn("inline-flex flex-wrap items-center gap-2", className)}
        {...rest}
      >
        {options?.map((o) => (
          <TagGroupItem
            key={o.value}
            value={o.value}
            count={o.count}
            avatarSrc={o.avatarSrc}
            avatarAlt={o.avatarAlt}
            dot={o.dot}
            dotColor={o.dotColor}
            disabled={o.disabled}
            wrap={o.wrap}
            truncate={o.truncate}
          >
            {o.label}
          </TagGroupItem>
        ))}
        {children}
      </ToggleGroup>
    </TagGroupContext.Provider>
  );
}

TagGroupRoot.displayName = "TagGroup";

export interface TagGroupItemProps {
  /** **Required.** Unique selection key. */
  value: string;
  /** Label (keep short). */
  children?: React.ReactNode;
  /** Trailing count badge. */
  count?: number;
  /** Leading 16px avatar image. Wins over `dot` if both are set. */
  avatarSrc?: string;
  /** Alt text for the avatar image. @default "" */
  avatarAlt?: string;
  /** Leading dot. Ignored when `avatarSrc` is set. @default false */
  dot?: boolean;
  /** Dot color over the `utility-*-accent` roles. @default "success" */
  dotColor?: TagDotColor;
  /** Disables this single item. @default false */
  disabled?: boolean;
  /** Wrap this item's label onto multiple lines. Overrides the group's `wrap`. */
  wrap?: boolean;
  /** Truncate this item's label to one line. Overrides the group's `truncate`. */
  truncate?: boolean;
  /** **Layout/spacing only**, merged via `cn()`. */
  className?: string;
}

function TagGroupItem(props: TagGroupItemProps) {
  const { value, children, count, avatarSrc, avatarAlt, dot = false, dotColor, disabled = false, wrap, truncate, className } = props;
  const ctx = React.useContext(TagGroupContext);
  const isDisabled = ctx.disabled || disabled;
  // Item props override the group default; `undefined` inherits (like `disabled`).
  const isWrap = wrap ?? ctx.wrap;
  const isTruncate = truncate ?? ctx.truncate;
  const bounded = isWrap || isTruncate;

  return (
    <Toggle
      value={value}
      disabled={isDisabled}
      className={cn(
        // The pill stays neutral at every state (UUI): no hover, no selected tint,
        // no disabled dim — the persistent mini checkbox carries selection +
        // disabled feedback. The whole pill IS the toggle button, so `cursor-pointer`
        // covers all of it; kept FIRST so the disabled flag's `cursor-not-allowed`
        // (appended inside tagRootClass) wins the merge.
        "cursor-pointer",
        tagRootClass(ctx.size, {
          withCheckbox: ctx.showCheck,
          withAvatar: !!avatarSrc,
          withDot: dot && !avatarSrc,
          withCount: typeof count === "number",
          disabled: isDisabled,
          wrap: isWrap,
          truncate: isTruncate,
        }),
        // House fallback: with the checkbox hidden, selection reads from the brand tint.
        !ctx.showCheck && TAG_SELECTED,
        "outline-ring focus-visible:outline-2 focus-visible:outline-offset-2",
        className
      )}
    >
      <span className={tagContentClass(ctx.size, bounded)}>
        {ctx.showCheck ? <TagCheckbox size={ctx.size} /> : null}
        <TagLeading avatarSrc={avatarSrc} avatarAlt={avatarAlt} dot={dot} dotColor={dotColor} />
        {bounded ? <span className={tagLabelClass(isWrap, isTruncate && !isWrap)}>{children}</span> : children}
        {typeof count === "number" ? <span className={tagCountClass(ctx.size)}>{count}</span> : null}
      </span>
    </Toggle>
  );
}

TagGroupItem.displayName = "TagGroup.Item";

export const TagGroup = Object.assign(TagGroupRoot, { Item: TagGroupItem });

export { type TagSize, type TagDotColor } from "./shared";
