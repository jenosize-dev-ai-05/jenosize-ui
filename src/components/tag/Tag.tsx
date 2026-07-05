import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup } from "@base-ui/react/toggle-group";
import * as React from "react";

import { cn } from "../../lib/cn";

import { TagCheckbox, TagLeading } from "./pieces";
import { TAG_SELECTED, type TagDotColor, type TagSize, tagCloseClass, tagContentClass, tagCountClass, tagRootClass } from "./shared";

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
    className,
    ...rest
  } = props;

  if (typeof process !== "undefined" && process.env.NODE_ENV !== "production" && dot && avatarSrc) {
    console.warn("[jenosizeui] <Tag> received both `avatarSrc` and `dot`; the avatar wins and `dot` is ignored.");
  }

  const label = removeLabel ?? (typeof children === "string" ? `Remove ${children}` : "Remove tag");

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
        }),
        className
      )}
      {...rest}
    >
      <span className={tagContentClass(size)}>
        <TagLeading avatarSrc={avatarSrc} avatarAlt={avatarAlt} dot={dot} dotColor={dotColor} />
        {children}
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
}

const TagGroupContext = React.createContext<TagGroupContextValue>({ size: "md", disabled: false, showCheck: true });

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
    options,
    className,
    children,
    ...rest
  } = props;

  if (typeof process !== "undefined" && process.env.NODE_ENV !== "production" && !("aria-label" in rest) && !("aria-labelledby" in rest)) {
    console.warn("[jenosizeui] <TagGroup> needs an accessible name — pass `aria-label` or `aria-labelledby`.");
  }

  const ctx = React.useMemo<TagGroupContextValue>(() => ({ size, disabled, showCheck }), [size, disabled, showCheck]);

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
  /** **Layout/spacing only**, merged via `cn()`. */
  className?: string;
}

function TagGroupItem(props: TagGroupItemProps) {
  const { value, children, count, avatarSrc, avatarAlt, dot = false, dotColor, disabled = false, className } = props;
  const ctx = React.useContext(TagGroupContext);
  const isDisabled = ctx.disabled || disabled;

  return (
    <Toggle
      value={value}
      disabled={isDisabled}
      className={cn(
        // The pill stays neutral at every state (UUI): no hover, no selected tint,
        // no disabled dim — the persistent mini checkbox carries selection +
        // disabled feedback. `cursor-default` FIRST so the disabled flag's
        // `cursor-not-allowed` (appended inside tagRootClass) wins the merge.
        "cursor-default",
        tagRootClass(ctx.size, {
          withCheckbox: ctx.showCheck,
          withAvatar: !!avatarSrc,
          withDot: dot && !avatarSrc,
          withCount: typeof count === "number",
          disabled: isDisabled,
        }),
        // House fallback: with the checkbox hidden, selection reads from the brand tint.
        !ctx.showCheck && TAG_SELECTED,
        "outline-ring focus-visible:outline-2 focus-visible:outline-offset-2",
        className
      )}
    >
      <span className={tagContentClass(ctx.size)}>
        {ctx.showCheck ? <TagCheckbox size={ctx.size} /> : null}
        <TagLeading avatarSrc={avatarSrc} avatarAlt={avatarAlt} dot={dot} dotColor={dotColor} />
        {children}
        {typeof count === "number" ? <span className={tagCountClass(ctx.size)}>{count}</span> : null}
      </span>
    </Toggle>
  );
}

TagGroupItem.displayName = "TagGroup.Item";

export const TagGroup = Object.assign(TagGroupRoot, { Item: TagGroupItem });

export { type TagSize, type TagDotColor } from "./shared";
