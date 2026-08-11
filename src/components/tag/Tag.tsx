import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup } from "@base-ui/react/toggle-group";
import * as React from "react";

import { cn } from "../../lib/cn";
import { warnNeedsName } from "../../lib/dev-warn";
import { useLabels } from "../../lib/labels";
import { overflowBounded, type OverflowMode } from "../../lib/overflow";
import { Slot } from "../../lib/slot";
import { XIcon } from "../icons/core";

import { TAG_LABELS, type TagLabels } from "./labels";
import { TagCheckbox } from "./pieces";
import { TAG_SELECTED, type TagSize, tagCloseClass, tagContentClass, tagLabelClass, tagRootClass, tagSlotClass } from "./shared";

import type { Option } from "../field/options";

/* ── Tag (display / removable pill — a <span>) ──────────────────────────────── */

export interface TagProps extends Omit<React.ComponentPropsWithoutRef<"span">, "children" | "color"> {
  /** Label (keep short). */
  children?: React.ReactNode;
  /** Control size. @default "md" */
  size?: TagSize;
  /** Leading node (decorative) — a status `<Indicator/>`, a 16px `<Avatar size="xxs"/>`, or an
   *  icon. The caller composes and sizes the node; the tag just places it (`aria-hidden`, `shrink-0`). */
  leading?: React.ReactNode;
  /** Trailing node — a count `<Badge seamless size="sm">`, a glyph. `seamless` makes the badge take
   *  the pill's own color (it inherits it) instead of its `color`/`variant`, exactly like a `seamless`
   *  control in an `<Input>` add-on slot. Rendered before the close button.
   *
   *  The chip's `size` is the caller's (inheritance can't carry a padding step) and it steps with the
   *  TAG, not with itself: `sm`/`md` tags take `size="sm"`, an `lg` tag takes `size="md"` — UUI's own
   *  count span is `text-xs` at the first two sizes and `text-sm` at `lg`. Unlike a tab or sidebar
   *  chip this one keeps the default `shape="badge"` (UUI's tight bespoke span, not the pill badge). */
  trailing?: React.ReactNode;
  /** When set, renders a trailing close `<button>` that calls this on activate. */
  onRemove?: () => void;
  /** Accessible label for the close button. @default `Remove ${children}` (string label) or "Remove tag". */
  removeLabel?: string;
  /** Override the component's own copy — what the remove button is named when `removeLabel` is
   *  absent. Merges under `<JenosizeUIProvider labels={{ tag }}>`; see `docs/i18n-policy.md`. */
  labels?: TagLabels;
  /** Take the close button out of the tab order (removal is driven elsewhere, e.g. `TagInput`'s Backspace). @default false */
  removeExcludeFromTabOrder?: boolean;
  /** `cursor-not-allowed` + disables the close button (the pill keeps full color, per UUI). @default false */
  disabled?: boolean;
  /**
   * What the label does when it exceeds the pill's width — see {@link OverflowMode}. Either
   * non-`visible` mode needs a bounded width (a `max-w-*` in `className`, or a constrained
   * parent) to have anything to act against. When wrapping, the leading slot, count, and close
   * button stay **vertically centered** against the whole multi-line pill. @default "visible"
   */
  overflow?: OverflowMode;
  /** **Layout/spacing only** (margin, alignment, order), merged via `cn()`. Never restyles internals. */
  className?: string;
}

export function Tag(props: TagProps) {
  const {
    children,
    size = "md",
    leading,
    trailing,
    onRemove,
    removeLabel,
    labels,
    removeExcludeFromTabOrder = false,
    disabled = false,
    overflow = "visible",
    className,
    ...rest
  } = props;

  const t = useLabels("tag", TAG_LABELS, labels);
  const label = removeLabel ?? (typeof children === "string" ? t.remove({ label: children }) : t.removeGeneric);
  const bounded = overflowBounded(overflow);

  return (
    <span
      className={cn(
        // `cursor-default` FIRST so the disabled flag's `cursor-not-allowed`
        // (appended inside tagRootClass) wins the tailwind-merge.
        "cursor-default",
        tagRootClass(size, {
          withLeading: leading != null,
          withTrailing: trailing != null,
          withClose: !!onRemove,
          disabled,
          overflow,
        }),
        className
      )}
      {...rest}
    >
      {/* The tag tints its own content, so a `<Badge seamless>` in `trailing` inherits it as the
          count chip — no context, like a `seamless` control in an <Input> add-on slot. */}
      <span className={tagContentClass(size, bounded)}>
        {leading != null ? <Slot className={tagSlotClass(size)}>{leading}</Slot> : null}
        {bounded ? <span className={tagLabelClass(overflow)}>{children}</span> : children}
        {trailing != null ? <Slot className={tagSlotClass(size)}>{trailing}</Slot> : null}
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
  overflow: OverflowMode;
}

const TagGroupContext = React.createContext<TagGroupContextValue>({ size: "md", disabled: false, showCheck: true, overflow: "visible" });

/** A data-first option for `TagGroup` `options` — the flat-props shape each
 *  selectable pill takes. `label` (base `Option.label`) becomes the pill content. */
export interface TagOption<V extends string = string> extends Option<V> {
  /** Leading node (decorative) — a status `<Indicator/>`, a 16px `<Avatar size="xxs"/>`, or an icon. */
  leading?: React.ReactNode;
  /** Trailing node — a count `<Badge seamless size="sm">` (inherits the pill's color; `size="md"`
   *  under an `lg` tag), a glyph. */
  trailing?: React.ReactNode;
  /** How this item's label handles an over-long value. Overrides the group's `overflow`. */
  overflow?: OverflowMode;
  /** **Layout/spacing only** for this pill (margin, order, basis), merged via `cn()`. Never restyles internals. */
  className?: string;
}

export interface TagGroupProps<V extends string = string> extends Omit<
  React.ComponentPropsWithoutRef<"div">,
  "defaultValue" | "onChange" | "dir" | "color" | "children"
> {
  /** Controlled selected keys. **Checked against `options`** — `V` is inferred from the values you
   *  passed there, so a key that matches no pill is a compile error rather than a selection that
   *  never shows. `NoInfer` keeps this prop out of inference so the union can't widen to admit it.
   *  A widened `options` annotation leaves `V = string`. See `docs/type-safety-policy.md`. */
  value?: NoInfer<V>[];
  /** Initial selected keys (uncontrolled) — checked against `options` like {@link value}. @default [] */
  defaultValue?: NoInfer<V>[];
  /** Fires with the full selected-key array whenever it changes. */
  onValueChange?: (value: V[]) => void;
  /** Allow more than one selected tag at a time. `false` = single-select, which
   *  also disallows an empty selection (clicking the pressed tag keeps it, per UUI). @default true */
  multiple?: boolean;
  /** Control size; inherited by every pill. @default "md" */
  size?: TagSize;
  /** Disables every item in the group. @default false */
  disabled?: boolean;
  /** Show the persistent mini checkbox on every item (UUI's selection indicator).
   *  Set `false` to fall back to the house brand-tint selected look instead. @default true */
  showCheck?: boolean;
  /** Loop arrow-key focus at the ends. @default true */
  loopFocus?: boolean;
  /** How every item's label handles an over-long value (group default; a `TagOption` can
   *  override). Needs a bounded item width to act against. @default "visible" */
  overflow?: OverflowMode;
  /** Data-first options — the canonical (and only) API: renders one selectable
   *  pill per entry. `TagGroup` is flat-only (no compound parts). */
  options?: readonly TagOption<V>[];
  /** **Layout/spacing only**, merged via `cn()`. */
  className?: string;
}

function TagGroupRoot<V extends string = string>(props: TagGroupProps<V>) {
  const {
    value,
    defaultValue,
    onValueChange,
    multiple = true,
    size = "md",
    disabled = false,
    showCheck = true,
    loopFocus = true,
    overflow = "visible",
    options,
    className,
    ...rest
  } = props;

  warnNeedsName("TagGroup", "aria-label" in rest || "aria-labelledby" in rest, "`aria-label` or `aria-labelledby`");

  const ctx = React.useMemo<TagGroupContextValue>(() => ({ size, disabled, showCheck, overflow }), [size, disabled, showCheck, overflow]);

  // Always semi-controlled so single-select can disallow an empty selection
  // (UUI passes disallowEmptySelection when selectionMode === "single").
  const isControlled = value !== undefined;
  const [innerValue, setInnerValue] = React.useState<string[]>(defaultValue ?? []);
  const currentValue = isControlled ? value : innerValue;

  const handleValueChange = (next: string[]) => {
    if (!multiple && next.length === 0) return; // keep at-least-one in single mode
    if (!isControlled) setInnerValue(next);
    // Base UI's ToggleGroup speaks `string[]`; every member came from a pill we rendered out of
    // `options`, which is what `V` denotes. Asserted ONCE here so the public callback hands the
    // caller the narrow union rather than `string`.
    onValueChange?.(next as V[]);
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
            leading={o.leading}
            trailing={o.trailing}
            disabled={o.disabled}
            overflow={o.overflow}
            className={o.className}
          >
            {o.label}
          </TagGroupItem>
        ))}
      </ToggleGroup>
    </TagGroupContext.Provider>
  );
}

TagGroupRoot.displayName = "TagGroup";

/** Internal — `TagGroup` is flat-only; pills are authored via the `options` prop. */
interface TagGroupItemProps {
  /** **Required.** Unique selection key. */
  value: string;
  /** Label (keep short). */
  children?: React.ReactNode;
  /** Leading node (decorative) — a status `<Indicator/>`, a 16px `<Avatar size="xxs"/>`, or an icon. */
  leading?: React.ReactNode;
  /** Trailing node — a count `<Badge seamless size="sm">` (inherits the pill's color; `size="md"`
   *  under an `lg` tag), a glyph. */
  trailing?: React.ReactNode;
  /** Disables this single item. @default false */
  disabled?: boolean;
  /** How this item's label handles an over-long value. Overrides the group's `overflow`. */
  overflow?: OverflowMode;
  /** **Layout/spacing only**, merged via `cn()`. */
  className?: string;
}

function TagGroupItem(props: TagGroupItemProps) {
  const { value, children, leading, trailing, disabled = false, overflow, className } = props;
  const ctx = React.useContext(TagGroupContext);
  const isDisabled = ctx.disabled || disabled;
  // The item prop overrides the group default; `undefined` inherits (like `disabled`).
  const itemOverflow = overflow ?? ctx.overflow;
  const bounded = overflowBounded(itemOverflow);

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
          withLeading: leading != null,
          withTrailing: trailing != null,
          disabled: isDisabled,
          overflow: itemOverflow,
        }),
        // House fallback: with the checkbox hidden, selection reads from the brand tint —
        // and, since the checkbox is also the sole carrier of the disabled dim, the pill
        // itself has to dim here (the UUI-faithful `showCheck` path keeps full color).
        !ctx.showCheck && cn(TAG_SELECTED, "data-[disabled]:opacity-50"),
        "outline-focus-ring focus-visible:outline-2 focus-visible:outline-offset-2",
        className
      )}
    >
      {/* Same as `Tag`: the pill tints its content, a `<Badge seamless>` in `trailing` inherits it. */}
      <span className={tagContentClass(ctx.size, bounded)}>
        {ctx.showCheck ? <TagCheckbox size={ctx.size} /> : null}
        {leading != null ? <Slot className={tagSlotClass(ctx.size)}>{leading}</Slot> : null}
        {bounded ? <span className={tagLabelClass(itemOverflow)}>{children}</span> : children}
        {trailing != null ? <Slot className={tagSlotClass(ctx.size)}>{trailing}</Slot> : null}
      </span>
    </Toggle>
  );
}

TagGroupItem.displayName = "TagGroupItem";

/** Data-first, flat-only (AGENTS §11 / docs/api-policy.md): `<TagGroup options=… />`
 *  renders the whole selectable-pill set from data. No public compound parts. */
export const TagGroup = TagGroupRoot;

export { type TagSize } from "./shared";
