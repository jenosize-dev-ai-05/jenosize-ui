import * as React from 'react';
import { P as PaginationLabels } from './labels-B2I8j-S4.js';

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
type PaginationVariant = "numbered" | "compact" | "minimal";
type PaginationAlign = "start" | "center" | "end" | "between";
type PaginationColor = "brand" | "neutral";
interface PaginationProps {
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
    /**
     * How every control in the strip is tinted — the current page's fill AND the hover state of the
     * numbers, the arrows and the first/last buttons, from ONE table.
     *
     * Two members, not the library's six-tone `SemanticColor`: a page strip is navigation, and
     * `success`/`warning`/`error` would state a condition the control cannot have. Same pair, same
     * default and same reasoning as `SidebarNavigation`'s `accent`.
     *
     * @default "brand"
     */
    color?: PaginationColor;
    /**
     * Turn the page readout into an editable jump field.
     *
     * INDEPENDENT of {@link variant} (AGENTS §4: a boolean is right when setting both is
     * meaningful) — it answers "can I type a page number?", not "how is the strip shaped":
     * `numbered` keeps its strip and gains the field at every tier, `compact` swaps its static
     * number for the field, and `minimal` renders the bare field with no words so it stays
     * wordless. Without it, `numbered`'s narrow tier reads exactly like `compact`.
     *
     * @default false
     */
    goto?: boolean;
    /** Pages shown either side of the current one. @default 1 */
    siblingCount?: number;
    disabled?: boolean;
    /** Override the component's own copy — the landmark, both readout words, the jump field and the
     *  five navigation buttons. This control has NO other overridable strings, so it is fully
     *  translatable only through here. Merges under `<JenosizeUIProvider labels={{ pagination }}>`;
     *  see `docs/i18n-policy.md`. */
    labels?: PaginationLabels;
    /** Layout/spacing only. */
    className?: string;
}
declare const ELLIPSIS: "\u2026";
type PageEntry = number | typeof ELLIPSIS;
/**
 * The page window.
 *
 * Fixed width (`siblingCount * 2 + 5`) so the strip never reflows as you page through — the
 * ellipsis occupies the same square as a page button precisely so the arrows stay put. Four
 * cases: everything fits · near the start · near the end · somewhere in the middle.
 */
declare function pageWindow(page: number, pageCount: number, siblingCount?: number): PageEntry[];
declare function Pagination({ page, pageCount, onPageChange, pageSize, pageSizeOptions, onPageSizeChange, totalItems, variant, align, color, goto, siblingCount, disabled, labels, className, }: PaginationProps): React.JSX.Element;
declare namespace Pagination {
    var displayName: string;
}

export { Pagination, type PaginationAlign, type PaginationColor, type PaginationProps, type PaginationVariant, pageWindow };
