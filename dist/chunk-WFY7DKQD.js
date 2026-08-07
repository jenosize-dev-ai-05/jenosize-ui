import { Input } from './chunk-7HOIZ3UO.js';
import { NativeSelect } from './chunk-LME57Z6J.js';
import { ChevronsLeftIcon, ChevronLeftIcon, ChevronRightIcon, ChevronsRightIcon } from './chunk-24TO7E32.js';
import { TooltipExport } from './chunk-ZZA2LUTL.js';
import { warnPositiveInt, warnNonNegativeInt } from './chunk-GCVA3OIV.js';
import { cn } from './chunk-ZSNJ6UA3.js';
import * as React from 'react';
import { jsx, jsxs, Fragment } from 'react/jsx-runtime';

var ELLIPSIS = "\u2026";
function pageWindow(page, pageCount, siblingCount = 1) {
  const total = Math.max(1, pageCount);
  const slots = siblingCount * 2 + 5;
  if (total <= slots) return Array.from({ length: total }, (_, i) => i + 1);
  const current = Math.min(Math.max(1, page), total);
  if (current <= siblingCount + 2) {
    const head = Array.from({ length: siblingCount * 2 + 3 }, (_, i) => i + 1);
    return [...head, ELLIPSIS, total];
  }
  if (current >= total - (siblingCount + 1)) {
    const tail = Array.from({ length: siblingCount * 2 + 3 }, (_, i) => total - (siblingCount * 2 + 2) + i);
    return [1, ELLIPSIS, ...tail];
  }
  const middle = Array.from({ length: siblingCount * 2 + 1 }, (_, i) => current - siblingCount + i);
  return [1, ELLIPSIS, ...middle, ELLIPSIS, total];
}
var ALIGN = {
  start: "justify-start",
  center: "justify-center",
  end: "justify-end",
  between: "justify-between"
};
var PAGE_BUTTON = "flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-sm font-medium outline-focus-ring transition duration-100 ease-linear focus-visible:z-1 focus-visible:outline-2 focus-visible:outline-offset-2 disabled:pointer-events-none disabled:opacity-50";
var PAGE_BUTTON_IDLE = {
  brand: "text-fg-quaternary hover:bg-ghost-hover hover:text-brand-secondary",
  neutral: "text-fg-quaternary hover:bg-ghost-hover hover:text-secondary"
};
var PAGE_BUTTON_ACTIVE = {
  brand: "bg-brand-primary text-brand-secondary hover:bg-utility-brand-100",
  neutral: "bg-tertiary text-secondary hover:bg-tertiary"
};
var ARROW_ICON = "[&>svg]:size-5 [&>svg]:shrink-0 [&>svg]:pointer-events-none";
var ARROW_BOX = "bg-primary shadow-skeuomorphic ring-1 ring-inset ring-primary disabled:shadow-xs";
var TIER_SHOW = {
  30: "hidden @[30rem]:flex",
  42: "hidden @[42rem]:flex",
  46: "hidden @[46rem]:flex"
};
var PAGE_FIELD_WIDTH = ["w-12", "w-12", "w-12", "w-14", "w-16"];
var PAGE_FIELD_WIDTH_MAX = "w-20";
function Arrow({
  label,
  icon,
  color,
  disabled,
  onClick,
  className
}) {
  const button = /* @__PURE__ */ jsx(
    "button",
    {
      type: "button",
      "aria-label": label,
      disabled,
      onClick,
      className: cn(PAGE_BUTTON, PAGE_BUTTON_IDLE[color], ARROW_BOX, ARROW_ICON, className),
      children: icon
    }
  );
  return disabled ? button : /* @__PURE__ */ jsx(TooltipExport, { content: label, children: button });
}
function Pagination({
  page,
  pageCount,
  onPageChange,
  pageSize,
  pageSizeOptions = [10, 25, 50, 100],
  onPageSizeChange,
  totalItems,
  variant = "numbered",
  align = "between",
  color = "brand",
  goto = false,
  siblingCount = 1,
  disabled,
  className
}) {
  const total = Math.max(1, pageCount);
  const current = Math.min(Math.max(1, page), total);
  React.useEffect(() => {
    warnPositiveInt("Pagination", "page", page);
    warnPositiveInt("Pagination", "pageCount", pageCount);
    warnPositiveInt("Pagination", "pageSize", pageSize);
    warnNonNegativeInt("Pagination", "siblingCount", siblingCount);
  }, [page, pageCount, pageSize, siblingCount]);
  const go = (next) => {
    if (disabled) return;
    onPageChange(Math.min(Math.max(1, next), total));
  };
  const [draft, setDraft] = React.useState(null);
  const commitDraft = () => {
    if (draft === null) return;
    const trimmed = draft.trim();
    const parsed = Number(trimmed);
    if (trimmed !== "" && Number.isSafeInteger(parsed)) go(parsed);
    setDraft(null);
  };
  const pageField = /* @__PURE__ */ jsx(
    Input,
    {
      size: "sm",
      inputMode: "numeric",
      "aria-label": "Go to page",
      value: draft ?? String(current),
      disabled,
      onChange: (event) => setDraft(event.target.value),
      onBlur: commitDraft,
      onKeyDown: (event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          commitDraft();
        } else if (event.key === "Escape") {
          setDraft(null);
        }
      },
      style: { textAlign: "center", fontVariantNumeric: "tabular-nums" },
      className: PAGE_FIELD_WIDTH[String(total).length] ?? PAGE_FIELD_WIDTH_MAX
    }
  );
  const showReadout = variant !== "minimal" || goto;
  const showReadoutWords = variant !== "minimal";
  const gotoInMetadata = goto && variant === "numbered";
  const readoutBody = /* @__PURE__ */ jsxs(Fragment, { children: [
    showReadoutWords ? /* @__PURE__ */ jsx("span", { children: "Page" }) : null,
    goto ? pageField : /* @__PURE__ */ jsx("span", { className: "font-medium text-primary", children: current }),
    showReadoutWords ? /* @__PURE__ */ jsxs("span", { children: [
      "of ",
      total
    ] }) : null
  ] });
  const metadata = [];
  if (gotoInMetadata) {
    metadata.push({
      id: "goto",
      tier: 46,
      node: (tierClass) => /* @__PURE__ */ jsx("div", { className: cn("items-center gap-1.5 text-sm whitespace-nowrap text-tertiary", tierClass), children: readoutBody })
    });
  }
  if (onPageSizeChange && pageSize !== void 0) {
    metadata.push({
      id: "size",
      tier: 30,
      node: (tierClass) => /* @__PURE__ */ jsxs("div", { className: cn("items-center gap-2 text-sm text-tertiary", tierClass), children: [
        /* @__PURE__ */ jsx("span", { className: "whitespace-nowrap", children: "Rows per page" }),
        /* @__PURE__ */ jsx(
          NativeSelect,
          {
            size: "sm",
            "aria-label": "Rows per page",
            value: String(pageSize),
            disabled,
            onChange: (event) => onPageSizeChange(Number(event.target.value)),
            options: pageSizeOptions.map((option) => ({ value: String(option) }))
          }
        )
      ] })
    });
  }
  if (totalItems !== void 0) {
    metadata.push({
      id: "total",
      tier: 42,
      node: (tierClass) => /* @__PURE__ */ jsxs("span", { className: cn("text-sm whitespace-nowrap text-tertiary", tierClass), children: [
        totalItems.toLocaleString(),
        " ",
        totalItems === 1 ? "result" : "results"
      ] })
    });
  }
  return /* @__PURE__ */ jsx("div", { className: cn("@container w-full", className), children: /* @__PURE__ */ jsxs("nav", { "aria-label": "Pagination", className: cn("flex w-full flex-wrap items-center gap-2 @[46rem]:gap-3", ALIGN[align]), children: [
    /* @__PURE__ */ jsx("div", { className: "flex items-center gap-3", children: metadata.map((member, index) => {
      const previous = metadata[index - 1];
      return /* @__PURE__ */ jsxs(React.Fragment, { children: [
        previous ? /* @__PURE__ */ jsx(
          "span",
          {
            "aria-hidden": "true",
            className: cn("h-5 w-px shrink-0 bg-border-secondary", TIER_SHOW[Math.max(previous.tier, member.tier)])
          }
        ) : null,
        member.node(TIER_SHOW[member.tier])
      ] }, member.id);
    }) }),
    /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-1.5", children: [
      /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-1", children: [
        variant === "numbered" ? /* @__PURE__ */ jsx(
          Arrow,
          {
            label: "First page",
            icon: /* @__PURE__ */ jsx(ChevronsLeftIcon, {}),
            color,
            disabled: Boolean(disabled) || current <= 1,
            onClick: () => go(1),
            className: "hidden @[46rem]:flex"
          }
        ) : null,
        /* @__PURE__ */ jsx(
          Arrow,
          {
            label: "Previous page",
            icon: /* @__PURE__ */ jsx(ChevronLeftIcon, {}),
            color,
            disabled: Boolean(disabled) || current <= 1,
            onClick: () => go(current - 1)
          }
        )
      ] }),
      variant === "numbered" ? /* @__PURE__ */ jsx("div", { className: "hidden items-center gap-0.5 @[46rem]:flex", children: pageWindow(current, total, siblingCount).map(
        (entry, index) => entry === ELLIPSIS ? /* @__PURE__ */ jsx("span", { "aria-hidden": "true", className: "flex size-9 shrink-0 items-center justify-center text-tertiary", children: ELLIPSIS }, `gap-${index}`) : /* @__PURE__ */ jsx(
          "button",
          {
            type: "button",
            disabled,
            "aria-current": entry === current ? "page" : void 0,
            "aria-label": `Page ${entry}`,
            onClick: () => go(entry),
            className: cn(PAGE_BUTTON, entry === current ? PAGE_BUTTON_ACTIVE[color] : PAGE_BUTTON_IDLE[color]),
            children: entry
          },
          entry
        )
      ) }) : null,
      showReadout ? (
        /* A <div>, not a <span>: the field is a real `<Input>`, which renders a `Field.Root`
           <div> — illegal inside phrasing content. */
        /* @__PURE__ */ jsx(
          "div",
          {
            className: cn(
              "flex items-center gap-1.5 px-2 text-sm whitespace-nowrap text-tertiary",
              // The strip stands in for this whole cluster at the wide tier — including the
              // `goto` field, which moves to the metadata group up there.
              variant === "numbered" && "@[46rem]:hidden"
            ),
            children: readoutBody
          }
        )
      ) : null,
      /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-1", children: [
        /* @__PURE__ */ jsx(
          Arrow,
          {
            label: "Next page",
            icon: /* @__PURE__ */ jsx(ChevronRightIcon, {}),
            color,
            disabled: Boolean(disabled) || current >= total,
            onClick: () => go(current + 1)
          }
        ),
        variant === "numbered" ? /* @__PURE__ */ jsx(
          Arrow,
          {
            label: "Last page",
            icon: /* @__PURE__ */ jsx(ChevronsRightIcon, {}),
            color,
            disabled: Boolean(disabled) || current >= total,
            onClick: () => go(total),
            className: "hidden @[46rem]:flex"
          }
        ) : null
      ] })
    ] })
  ] }) });
}
Pagination.displayName = "Pagination";

export { Pagination, pageWindow };
//# sourceMappingURL=chunk-WFY7DKQD.js.map
//# sourceMappingURL=chunk-WFY7DKQD.js.map