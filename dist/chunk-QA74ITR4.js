import { SeamlessProvider, addonSlotClasses } from './chunk-KNYKWUYX.js';
import { Slot } from './chunk-52IFGFTL.js';
import { SHELL_SIZE, BAR_SIZE, SLOT_ICON } from './chunk-J2BCKBHC.js';
import { cn } from './chunk-ZSNJ6UA3.js';
import { mergeProps } from '@base-ui/react/merge-props';
import { useRender } from '@base-ui/react/use-render';
import 'react';
import { jsxs, Fragment, jsx } from 'react/jsx-runtime';

var ADDON_EDGE_PL = { sm: "pl-3", md: "pl-3", lg: "pl-3.5" };
var ADDON_EDGE_PR = { sm: "pr-3", md: "pr-3", lg: "pr-3.5" };
function Affix({ size, tone = "node", children }) {
  return /* @__PURE__ */ jsx(
    Slot,
    {
      tone,
      className: cn(
        "items-center",
        // The slot owns its icon cap — the shell carries no `[&_svg]` rule (see SLOT_ICON). Direct-child
        // form, so an <Avatar>/<Badge> the caller composed keeps the size the caller gave it.
        tone === "node" && SLOT_ICON[size],
        tone === "text" ? "text-tertiary" : "text-fg-quaternary"
      ),
      children
    }
  );
}
function FieldShell(props) {
  const {
    size = "md",
    fluid = false,
    invalid = false,
    disabled = false,
    leading,
    trailing,
    leadingAddon,
    trailingAddon,
    glyphLeading,
    glyphTrailing,
    segmentLeading,
    segmentTrailing,
    segmentDivider = true,
    children,
    className,
    render,
    boxRef,
    ...rest
  } = props;
  const hasLeadingAddon = leadingAddon != null || segmentLeading != null;
  const hasTrailingAddon = trailingAddon != null || segmentTrailing != null;
  const hasAddon = hasLeadingAddon || hasTrailingAddon;
  const className_ = cn(
    "flex w-full items-center bg-primary text-primary shadow-xs transition-all duration-100 ease-linear",
    // See the file header: an OUTLINE (not a ring) is what lets a full-height add-on divider sit
    // under the edge instead of eating it. Focus widens it to 2px brand — one clean line.
    "outline-1 -outline-offset-1 focus-within:outline-2 focus-within:-outline-offset-2",
    // Clip full-height add-on fills/dividers to the rounded corners (outlines are NOT clipped, so
    // the edge survives). This is also what squares off a nested add-on's inner corner for free.
    hasAddon && "overflow-hidden",
    fluid ? SHELL_SIZE[size] : BAR_SIZE[size],
    invalid ? "outline-error_subtle focus-within:outline-focus-ring-error" : "outline-primary focus-within:outline-focus-ring",
    disabled && "cursor-not-allowed opacity-50",
    // Data-attribute forms for hosts whose shell element is a Base UI part that sets them itself
    // (Combobox's `InputGroup`, NumberInput's `Group`). Harmless on a plain <div> — the selector
    // simply never matches — and they are VARIANT classes, so tailwind-merge keeps them alongside
    // the boolean-driven base colors above rather than collapsing one into the other.
    "data-[invalid]:outline-error_subtle data-[invalid]:focus-within:outline-focus-ring-error",
    "data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50",
    className,
    // AFTER `className` on purpose — an edge that carries an add-on belongs to the SHELL, not the
    // caller. `addonSlotClasses`'s negative bleed is calibrated against the standard `BAR_PX`, so a
    // host that re-tightens that side for its OWN inner geometry (PaymentInput's brand-plate inset,
    // TagInput's with-pills inset, the listbox family's tighter sm chevron edge) would leave the
    // segment hanging past the border box — `overflow-hidden` then clips it into a visibly short
    // inner padding, which is the "padding seems off" tell. Those insets exist to position content
    // against the field's own edge; once a bordered segment OWNS that edge they no longer apply.
    hasLeadingAddon && ADDON_EDGE_PL[size],
    hasTrailingAddon && ADDON_EDGE_PR[size]
  );
  const addon = (side, node, divider = true) => /* @__PURE__ */ jsx("span", { className: cn(addonSlotClasses(side, size), !divider && "border-0"), children: /* @__PURE__ */ jsx(SeamlessProvider, { value: { side, size }, children: node }) });
  const affix = (node) => /* @__PURE__ */ jsx(Affix, { size, tone: typeof node === "string" ? "text" : "node", children: node });
  const content = /* @__PURE__ */ jsxs(Fragment, { children: [
    segmentLeading != null ? addon("leading", segmentLeading, segmentDivider) : null,
    leadingAddon != null ? addon("leading", leadingAddon) : null,
    leading != null ? affix(leading) : null,
    glyphLeading,
    children,
    glyphTrailing,
    trailing != null ? affix(trailing) : null,
    trailingAddon != null ? addon("trailing", trailingAddon) : null,
    segmentTrailing != null ? addon("trailing", segmentTrailing, segmentDivider) : null
  ] });
  return useRender({
    defaultTagName: "div",
    render,
    ref: boxRef,
    props: mergeProps({ className: className_, children: content }, rest)
  });
}

export { FieldShell };
//# sourceMappingURL=chunk-QA74ITR4.js.map
//# sourceMappingURL=chunk-QA74ITR4.js.map