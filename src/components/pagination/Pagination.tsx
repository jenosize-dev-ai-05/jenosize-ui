import * as React from "react";

import { cn } from "../../lib/cn";
import { warnNonNegativeInt, warnPositiveInt } from "../../lib/dev-warn";
import { ButtonUtility } from "../button/ButtonUtility";
import { ChevronLeftIcon, ChevronRightIcon, ChevronsLeftIcon, ChevronsRightIcon } from "../icons";

/**
 * Page navigation for a table, a card grid, or any paged list.
 *
 * Standalone by design — `<Table pagination>` renders one in its footer, but nothing here knows
 * about tables. State is always the caller's (or `useTable`'s); this component renders it and
 * emits intent.
 *
 * Responsive via CONTAINER queries, not viewport breakpoints: the footer usually sits inside a
 * card whose width has nothing to do with the window (a table beside a sidebar is narrow on a
 * wide screen). Tiers, widest first: number strip → total readout → rows-per-page → the bare
 * `‹ Page 3 of 24 ›` that always survives.
 */
export type PaginationVariant = "numbered" | "compact" | "minimal";
export type PaginationAlign = "start" | "center" | "end" | "between";
export type PaginationDensity = "default" | "compact";

export interface PaginationProps {
  /** 1-based. */
  page: number;
  pageCount: number;
  onPageChange: (page: number) => void;

  pageSize?: number;
  /** @default [10, 25, 50, 100] */
  pageSizeOptions?: readonly number[];
  onPageSizeChange?: (size: number) => void;

  /** Total rows behind the pages — renders the "240 results" readout. */
  totalItems?: number;

  /** `numbered` — full strip · `compact` — arrows + "Page X of Y" · `minimal` — arrows only. @default "numbered" */
  variant?: PaginationVariant;
  /** @default "between" */
  align?: PaginationAlign;
  /** `compact` tightens DESKTOP gaps only — mobile touch targets never shrink. @default "default" */
  density?: PaginationDensity;
  /** Pages shown either side of the current one. @default 1 */
  siblingCount?: number;
  disabled?: boolean;
  /** Layout/spacing only. */
  className?: string;
}

const ELLIPSIS = "…" as const;
type PageEntry = number | typeof ELLIPSIS;

/**
 * The page window.
 *
 * Fixed width (`siblingCount * 2 + 5`) so the strip never reflows as you page through — the
 * ellipsis occupies the same square as a page button precisely so the arrows stay put. Four
 * cases: everything fits · near the start · near the end · somewhere in the middle.
 */
export function pageWindow(page: number, pageCount: number, siblingCount = 1): PageEntry[] {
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

const ALIGN: Record<PaginationAlign, string> = {
  start: "justify-start",
  center: "justify-center",
  end: "justify-end",
  between: "justify-between",
};

const PAGE_BUTTON =
  "flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-md text-sm font-medium text-fg-quaternary " +
  "outline-ring transition duration-100 ease-linear hover:bg-bg-muted hover:text-fg-secondary " +
  "focus-visible:z-1 focus-visible:outline-2 focus-visible:outline-offset-2 " +
  "disabled:pointer-events-none disabled:opacity-50";

const PAGE_BUTTON_ACTIVE = "bg-bg-muted text-fg-secondary";

export function Pagination({
  page,
  pageCount,
  onPageChange,
  pageSize,
  pageSizeOptions = [10, 25, 50, 100],
  onPageSizeChange,
  totalItems,
  variant = "numbered",
  align = "between",
  density = "default",
  siblingCount = 1,
  disabled,
  className,
}: PaginationProps) {
  const total = Math.max(1, pageCount);
  const current = Math.min(Math.max(1, page), total);

  React.useEffect(() => {
    warnPositiveInt("Pagination", "page", page);
    warnPositiveInt("Pagination", "pageCount", pageCount);
    warnPositiveInt("Pagination", "pageSize", pageSize);
    // Non-negative, not positive: `siblingCount={0}` is the legitimate compact window
    // (`[1 … 5 … 20]`), while `-1` renders two adjacent ellipses and `1.5` renders fractional
    // page buttons that call `onPageChange(3.5)`.
    warnNonNegativeInt("Pagination", "siblingCount", siblingCount);
  }, [page, pageCount, pageSize, siblingCount]);

  const go = (next: number) => {
    if (disabled) return;
    onPageChange(Math.min(Math.max(1, next), total));
  };

  /* The go-to-page field is a text input, not a number input: it must accept a partially-typed
   * value without the browser fighting it, and commit only on Enter or blur. Junk reverts
   * silently to the current page — an error message for "you typed a letter in a page box" is
   * noise, and an out-of-range page is clamped rather than rejected. */
  const [draft, setDraft] = React.useState<string | null>(null);
  const commitDraft = () => {
    if (draft === null) return;
    // An EMPTY draft is junk, and `Number("")` is `0` — finite, so it used to commit page 0 and
    // clamp to 1. Clearing the box to retype a page number therefore jumped you to the first page
    // the moment you tabbed away, which is the opposite of the "reverts silently" contract above.
    // `isInteger` rather than `isFinite` for the same reason: `"3.5"` is junk for a page box, and
    // committing it called `onPageChange(3.5)`.
    const trimmed = draft.trim();
    const parsed = Number(trimmed);
    if (trimmed !== "" && Number.isSafeInteger(parsed)) go(parsed);
    setDraft(null);
  };

  const gap = density === "compact" ? "gap-2 @[46rem]:gap-3" : "gap-3 @[46rem]:gap-4";

  return (
    <nav aria-label="Pagination" className={cn("@container flex w-full flex-wrap items-center", ALIGN[align], gap, className)}>
      {/* Left — rows per page + the total readout. Both drop out on a narrow card. */}
      <div className="flex items-center gap-3">
        {onPageSizeChange && pageSize !== undefined ? (
          <label className="hidden items-center gap-2 text-sm text-fg-muted @[30rem]:flex">
            <span className="whitespace-nowrap">Rows per page</span>
            <select
              value={pageSize}
              disabled={disabled}
              onChange={(event) => onPageSizeChange(Number(event.target.value))}
              className={cn(
                "h-9 cursor-pointer rounded-md bg-bg py-0 pr-8 pl-3 text-sm text-fg ring-1 ring-border ring-inset",
                "outline-ring focus-visible:outline-2 focus-visible:outline-offset-2",
                "disabled:pointer-events-none disabled:opacity-50"
              )}
            >
              {pageSizeOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>
        ) : null}

        {totalItems !== undefined ? (
          <span className="hidden text-sm text-fg-muted @[42rem]:inline">
            {totalItems.toLocaleString()} {totalItems === 1 ? "result" : "results"}
          </span>
        ) : null}
      </div>

      {/* Right — the controls themselves. Always present at every width. */}
      <div className="flex items-center gap-0.5">
        {variant === "numbered" ? (
          <ButtonUtility
            size="sm"
            variant="tertiary"
            icon={<ChevronsLeftIcon />}
            aria-label="First page"
            tooltip="First page"
            disabled={disabled || current <= 1}
            onClick={() => go(1)}
            className="hidden @[46rem]:inline-flex"
          />
        ) : null}

        <ButtonUtility
          size="sm"
          variant="tertiary"
          icon={<ChevronLeftIcon />}
          aria-label="Previous page"
          tooltip="Previous page"
          disabled={disabled || current <= 1}
          onClick={() => go(current - 1)}
        />

        {/* The number strip — widest tier only. Below it, the "Page X of Y" readout stands in. */}
        {variant === "numbered" ? (
          <div className="hidden items-center gap-0.5 @[46rem]:flex">
            {pageWindow(current, total, siblingCount).map((entry, index) =>
              entry === ELLIPSIS ? (
                <span key={`gap-${index}`} aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center text-fg-muted">
                  {ELLIPSIS}
                </span>
              ) : (
                <button
                  key={entry}
                  type="button"
                  disabled={disabled}
                  aria-current={entry === current ? "page" : undefined}
                  aria-label={`Page ${entry}`}
                  onClick={() => go(entry)}
                  className={cn(PAGE_BUTTON, entry === current && PAGE_BUTTON_ACTIVE)}
                >
                  {entry}
                </button>
              )
            )}
          </div>
        ) : null}

        {variant !== "minimal" ? (
          <span className={cn("flex items-center gap-1.5 px-2 text-sm whitespace-nowrap text-fg-muted", variant === "numbered" && "@[46rem]:hidden")}>
            <span>Page</span>
            {variant === "numbered" ? (
              <input
                type="text"
                inputMode="numeric"
                aria-label="Go to page"
                value={draft ?? String(current)}
                disabled={disabled}
                onChange={(event) => setDraft(event.target.value)}
                onBlur={commitDraft}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    commitDraft();
                  } else if (event.key === "Escape") {
                    setDraft(null);
                  }
                }}
                className={cn(
                  "h-9 w-12 rounded-md bg-bg text-center text-sm text-fg ring-1 ring-border ring-inset",
                  "outline-ring focus-visible:outline-2 focus-visible:outline-offset-2",
                  "disabled:pointer-events-none disabled:opacity-50"
                )}
              />
            ) : (
              <span className="font-medium text-fg">{current}</span>
            )}
            <span>of {total}</span>
          </span>
        ) : null}

        <ButtonUtility
          size="sm"
          variant="tertiary"
          icon={<ChevronRightIcon />}
          aria-label="Next page"
          tooltip="Next page"
          disabled={disabled || current >= total}
          onClick={() => go(current + 1)}
        />

        {variant === "numbered" ? (
          <ButtonUtility
            size="sm"
            variant="tertiary"
            icon={<ChevronsRightIcon />}
            aria-label="Last page"
            tooltip="Last page"
            disabled={disabled || current >= total}
            onClick={() => go(total)}
            className="hidden @[46rem]:inline-flex"
          />
        ) : null}
      </div>
    </nav>
  );
}

Pagination.displayName = "Pagination";
