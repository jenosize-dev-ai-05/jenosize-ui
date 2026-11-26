import { overflowClasses } from './chunk-DWKILXHE.js';
import { cn } from './chunk-ZSNJ6UA3.js';

// src/components/tag/shared.ts
var TAG_BASE = "group/tag inline-flex items-center gap-0.75 rounded-md bg-primary text-secondary ring-1 ring-inset ring-primary font-medium select-none transition duration-50 ease-linear";
var TAG_SIZE = {
  sm: {
    root: "px-2 py-0.75 text-xs",
    padCheckbox: "pl-1.25",
    padLeading: "pl-1.25",
    padTrailing: "pr-1",
    padClose: "pr-1",
    content: "gap-1",
    checkboxBox: "size-3.5",
    checkIcon: "size-2.5",
    slotIcon: "[&>svg]:size-3",
    closeRoot: "p-0.5",
    closeIcon: "[&_svg]:size-2.5 [&_svg]:stroke-[3.6px]"
  },
  md: {
    root: "px-2.25 py-0.5 text-sm",
    padCheckbox: "pl-1",
    padLeading: "pl-1.5",
    padTrailing: "pr-0.75",
    padClose: "pr-1",
    content: "gap-1.25",
    checkboxBox: "size-4",
    checkIcon: "size-3",
    slotIcon: "[&>svg]:size-3.5",
    closeRoot: "p-0.5",
    closeIcon: "[&_svg]:size-3 [&_svg]:stroke-[2.86px]"
  },
  lg: {
    root: "px-2.5 py-1 text-sm",
    padCheckbox: "pl-1.25",
    padLeading: "pl-2",
    padTrailing: "pr-1",
    padClose: "pr-1",
    content: "gap-1.5",
    checkboxBox: "size-4.5",
    checkIcon: "size-3.5",
    slotIcon: "[&>svg]:size-4",
    closeRoot: "p-0.75",
    closeIcon: "[&_svg]:size-3.5 [&_svg]:stroke-3"
  }
};
function tagRootClass(size, flags) {
  const s = TAG_SIZE[size];
  return cn(
    TAG_BASE,
    // nowrap + the `min-w-0` that lets the pill shrink inside a `max-w-*` / constrained
    // parent both come from the ONE overflow table.
    overflowClasses(flags.overflow ?? "visible").root,
    s.root,
    flags.withLeading && s.padLeading,
    flags.withClose && s.padClose,
    flags.withTrailing && s.padTrailing,
    flags.withCheckbox && s.padCheckbox,
    flags.disabled && "cursor-not-allowed"
  );
}
var TAG_SELECTED = "data-[pressed]:bg-brand-primary data-[pressed]:text-brand-secondary data-[pressed]:ring-brand";
function tagContentClass(size, shrink = false) {
  return cn("flex items-center", shrink && "min-w-0", TAG_SIZE[size].content);
}
function tagSlotClass(size) {
  return cn("inline-flex shrink-0 items-center", TAG_SIZE[size].slotIcon);
}
function tagLabelClass(overflow) {
  return overflowClasses(overflow).label;
}
function tagCheckboxBoxClass(size) {
  return cn(
    "flex shrink-0 cursor-pointer appearance-none items-center justify-center rounded-sm bg-primary ring-1 ring-primary ring-inset",
    "transition duration-50 ease-linear",
    "group-data-[pressed]/tag:bg-brand-solid group-data-[pressed]/tag:ring-brand-solid",
    "group-data-[disabled]/tag:cursor-not-allowed group-data-[disabled]/tag:opacity-50",
    "group-data-[disabled]/tag:not-group-data-[pressed]/tag:bg-tertiary",
    TAG_SIZE[size].checkboxBox
  );
}
function tagCheckboxGlyphClass(size) {
  return cn(
    "pointer-events-none absolute text-fg-white opacity-0 transition duration-50 ease-linear",
    "group-data-[pressed]/tag:opacity-100",
    TAG_SIZE[size].checkIcon
  );
}
function tagCloseClass(size) {
  const s = TAG_SIZE[size];
  return cn(
    "inline-flex shrink-0 cursor-pointer items-center justify-center rounded-[3px] text-fg-quaternary outline-none",
    "transition duration-100 ease-linear hover:bg-secondary hover:text-quaternary",
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring",
    "disabled:cursor-not-allowed",
    s.closeRoot,
    s.closeIcon
  );
}

export { TAG_SELECTED, tagCheckboxBoxClass, tagCheckboxGlyphClass, tagCloseClass, tagContentClass, tagLabelClass, tagRootClass, tagSlotClass };
//# sourceMappingURL=chunk-4P2NBLBW.js.map
//# sourceMappingURL=chunk-4P2NBLBW.js.map