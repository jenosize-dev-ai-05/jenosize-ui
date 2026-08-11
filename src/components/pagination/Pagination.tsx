import * as React from "react";

import { cn } from "../../lib/cn";
import { warnNonNegativeInt, warnPositiveInt } from "../../lib/dev-warn";
import { useLabels } from "../../lib/labels";
import { ChevronLeftIcon, ChevronRightIcon, ChevronsLeftIcon, ChevronsRightIcon } from "../icons/core";
import { Input } from "../input/Input";
import { NativeSelect } from "../select/NativeSelect";
import { Separator } from "../separator/Separator";
import { Tooltip } from "../tooltip/Tooltip";

import { PAGINATION_LABELS, type PaginationLabels } from "./labels";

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
export type PaginationColor = "brand" | "neutral";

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
  "flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-sm font-medium " +
  "outline-focus-ring transition duration-100 ease-linear " +
  "focus-visible:z-1 focus-visible:outline-2 focus-visible:outline-offset-2 " +
  "disabled:pointer-events-none disabled:opacity-50";

/* The ONE colour table for the strip — page numbers, arrows and first/last all read it, so `color`
 * cannot tint half the control (AGENTS §4: the member owns EVERY behaviour derived from it, in one
 * table). Two rows, IDLE and ACTIVE, each carrying its own `hover:` pair rather than sharing one in
 * BASE: a shared `hover:bg-tertiary` would repaint the current page gray on hover — invisible while
 * active was also gray, a regression the moment `brand` existed.
 *
 * `brand` is the default and says "you are here" the way the rest of the library does (SidebarNavigation's
 * current row, Tabs' underline). `neutral` is the previous look, kept whole for the quiet
 * admin-shell footer — and it is why ACTIVE must restate its hover: without it the current page
 * would take IDLE's hover and change under the pointer.
 *
 * Colour only, no weight step (Tabs' rule for a row of peers): every square is a fixed `size-9` so
 * a bolder glyph would not reflow, but the fill is already the mark. */
/* IDLE is a GHOST — no fill at rest — so its wash is the translucent `bg-ghost-hover` in BOTH
 * colours, not a ramp stop: it has to step off whatever the pager is sitting on (a page, a table's
 * card footer, a toolbar's `bg-subtle`), and every fixed stop is one of those somewhere. See
 * `--color-bg-ghost-hover` in `theme.css`.
 *
 * `brand` carries its colour on the TEXT, not the fill, and that is load-bearing: `bg-brand-primary`
 * on hover here was byte-identical to ACTIVE's RESTING look below, so pointing at any page painted
 * "you are here" — two identical purple chips at once, one of them a lie. The fill is the mark and
 * the mark belongs to `aria-current` alone; a hover previews, it does not impersonate. `color` still
 * reaches every square (numbers AND arrows) through `hover:text-brand-secondary`.
 *
 * ACTIVE below stays absolute, deliberately: `bg-tertiary` there is an opaque STATE fill ("you are
 * here"), not a wash over a host. */
const PAGE_BUTTON_IDLE: Record<PaginationColor, string> = {
  brand: "text-fg-quaternary hover:bg-ghost-hover hover:text-brand-secondary",
  neutral: "text-fg-quaternary hover:bg-ghost-hover hover:text-secondary",
};

const PAGE_BUTTON_ACTIVE: Record<PaginationColor, string> = {
  brand: "bg-brand-primary text-brand-secondary hover:bg-utility-brand-100",
  neutral: "bg-tertiary text-secondary hover:bg-tertiary",
};

/* The arrows carry the same recipe as the numbers — one square, one colour table, one focus ring.
 * They used to be `<ButtonUtility variant="tertiary">`, whose colour is baked into its own variant
 * map: `color` could reach the numbers but never the arrows, and the only ways to bridge that were
 * a `className` colour override (which AGENTS §4 forbids) or a six-tone axis on ButtonUtility that
 * nothing else asked for. Rendering them here also ends the 32-vs-36px mismatch that had the arrows
 * sitting a size below the numbers they flank. The tooltip is the same `<Tooltip>` ButtonUtility
 * used, and `disabled` suppresses it — a disabled trigger fires no pointer events, so a tooltip on
 * one would be a popup that can never open. */
const ARROW_ICON = "[&>svg]:size-5 [&>svg]:shrink-0 [&>svg]:pointer-events-none";

/* The arrow's outlined box — the house's outlined-control recipe, spelled identically at
 * `Button.tsx` (`secondary` + `color="neutral"`), `ButtonUtility.tsx` (`secondary`) and
 * `Callout.tsx` (`RAISED`). It is what separates the four arrows from the bare page numbers they
 * flank: the numbers are a value you pick, the arrows are controls you press.
 *
 * A RING, never a border. A border adds to the box, so a bordered arrow would render 2px larger
 * than the page button beside it — and the strip's whole promise is that every square measures the
 * same 36px so the arrows do not move as you page (see `pageWindow`, and `src/lib/surface.ts`'s
 * header, which measured 200×50 against 200×48).
 *
 * REST STATE ONLY — no `hover:` of its own, unlike every other spelling of this box (they all carry
 * `hover:bg-secondary`). tailwind-merge would collapse `PAGE_BUTTON_IDLE[color]`'s wash into such a
 * hover and `color` would stop reaching the arrows: exactly the regression they left ButtonUtility
 * to fix. The box says "this is a control"; the colour table still says what colour it is. `bg-primary`
 * and `hover:bg-ghost-hover` are different modifiers, so they do not collide — the wash simply
 * replaces the box's opaque fill for as long as the pointer is on it. */
const ARROW_BOX = "bg-primary shadow-skeuomorphic ring-1 ring-inset ring-primary disabled:shadow-xs";

/** The container width, in rem, at which a metadata member appears. */
type MetadataTier = 30 | 42 | 46;

/* A tier spelled as classes, both for a member and for the separator that precedes it. Literal
 * strings because Tailwind cannot see an interpolated `@[${n}rem]`. ONE map for both so a member and
 * its rule can never disagree about when they appear — the tier is declared once, on the member. */
const TIER_SHOW: Record<MetadataTier, string> = {
  30: "hidden @[30rem]:flex",
  42: "hidden @[42rem]:flex",
  46: "hidden @[46rem]:flex",
};

/**
 * A metadata member: its tier, and a render taking the visibility classes for that tier.
 *
 * The tier arrives as an ARGUMENT rather than being spelled inside the node, because the same number
 * also decides when the separator beside it appears. Hard-coding `@[42rem]` in the node and `42` in
 * the field is two truths for one fact, and the drift is invisible — the rule would simply show up a
 * tier early, against nothing.
 */
type MetadataMember = { id: string; tier: MetadataTier; node: (tierClass: string) => React.ReactNode };

/* The go-to field's width, keyed by how many digits the LAST page has — a flat width is either too
 * wide for `pageCount={12}` (the common case) or too narrow for `pageCount={4832}`. The shell
 * spends `BAR_PX` (12px a side) before the text, so these are 24px of chrome plus room for the
 * digits: 2 digits fit in `w-12`'s 24px, 3 need 32px, 4 need 40px. A literal map because Tailwind
 * cannot see an interpolated class — `w-${n}` emits nothing. */
const PAGE_FIELD_WIDTH = ["w-12", "w-12", "w-12", "w-14", "w-16"] as const;
const PAGE_FIELD_WIDTH_MAX = "w-20";

function Arrow({
  label,
  icon,
  color,
  disabled,
  onClick,
  className,
}: {
  label: string;
  icon: React.ReactNode;
  color: PaginationColor;
  disabled: boolean;
  onClick: () => void;
  className?: string;
}) {
  const button = (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className={cn(PAGE_BUTTON, PAGE_BUTTON_IDLE[color], ARROW_BOX, ARROW_ICON, className)}
    >
      {icon}
    </button>
  );
  return disabled ? button : <Tooltip content={label}>{button}</Tooltip>;
}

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
  color = "brand",
  goto = false,
  siblingCount = 1,
  disabled,
  labels,
  className,
}: PaginationProps) {
  const t = useLabels("pagination", PAGINATION_LABELS, labels);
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

  /* `textAlign`/`fontVariantNumeric` ride `style` — the one sanctioned escape hatch (AGENTS §4) —
   * because `className` on a Field control is layout-only and lands on the frame, not the control.
   * Tabular figures so the centred value does not jitter as you type past a `1`. */
  const pageField = (
    <Input
      size="sm"
      inputMode="numeric"
      aria-label={t.goToPage}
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
      style={{ textAlign: "center", fontVariantNumeric: "tabular-nums" }}
      className={PAGE_FIELD_WIDTH[String(total).length] ?? PAGE_FIELD_WIDTH_MAX}
    />
  );

  /* The readout — `Page 3 of 12` — which `goto` turns into a field.
   *
   * `numbered` is the one variant that renders the field TWICE (one copy always display:none, so
   * only ever one in the a11y tree and only ever one focusable). Its strip already ends in the last
   * page, so a `Page [3] of 12` beside it says "12" twice and reads as a bug; above the strip tier
   * the field therefore moves to the FRONT of the metadata group, far from the strip, and the
   * readout keeps the narrow tier where there is no strip to be redundant with. Both copies read
   * the same `draft`, so there is no second state to keep in sync.
   *
   * `minimal` renders the field with no words at all, so "arrows only" still describes it. */
  const showReadout = variant !== "minimal" || goto;
  const showReadoutWords = variant !== "minimal";
  const gotoInMetadata = goto && variant === "numbered";

  /* ONE body for both copies. They used to be spelled separately — the metadata one as a
   * `Go to page` label beside a bare field, the narrow one as `Page [3] of 12` — which is two
   * wordings for one control and two places to keep in step. The metadata copy is only ever
   * reached through `gotoInMetadata` (⇒ `goto && numbered`), so `showReadoutWords` and `goto` are
   * both true there and it renders exactly `Page [3] of 12`, as the reference spells it. The
   * input's `aria-label` stays "Go to page", so the accessible name still says what the field DOES
   * while the visible words say what it shows. */
  const readoutBody = (
    <>
      {showReadoutWords ? <span>{t.page}</span> : null}
      {goto ? pageField : <span className="font-medium text-primary">{current}</span>}
      {showReadoutWords ? <span>{t.ofTotal({ total })}</span> : null}
    </>
  );

  /* The metadata row, built as a LIST so the separators can be interleaved rather than hand-placed.
   * Every member is optional and each appears at its own container tier, so a hand-written rule
   * would need to answer "is there something on both sides of me?" — eight combinations, three of
   * which the `MetadataReference` matrix on the playground page renders side by side. Building the
   * list and interleaving makes a dangling rule unspellable: a separator exists only BETWEEN two
   * members, and it takes the LATER tier of the pair, so it cannot appear before its right-hand
   * neighbour does. Order is the reference's: the page field first, then the size select, then the
   * total. */
  const metadata: MetadataMember[] = [];

  if (gotoInMetadata) {
    metadata.push({
      id: "goto",
      tier: 46,
      node: (tierClass) => <div className={cn("items-center gap-1.5 text-sm whitespace-nowrap text-tertiary", tierClass)}>{readoutBody}</div>,
    });
  }

  /* A real `<NativeSelect>`, not a hand-rolled `<select>`. The hand-rolled one kept the platform
     `appearance`, so it drew Chrome's own arrow inside our ring — the ONE select in the library not
     wearing `ChevronDownIcon` — and it re-declared `h-9 rounded-lg ring-1` instead of tracking
     `control-size.ts`. A plain <div>+<span>, not a <label>: `NativeSelect` renders a `Field.Root`
     <div>, which is not phrasing content and so cannot legally sit inside a <label>. The visible text
     and `aria-label` are the same string, so the accessible name matches what is on screen. */
  if (onPageSizeChange && pageSize !== undefined) {
    metadata.push({
      id: "size",
      tier: 30,
      node: (tierClass) => (
        <div className={cn("items-center gap-2 text-sm text-tertiary", tierClass)}>
          <span className="whitespace-nowrap">{t.rowsPerPage}</span>
          <NativeSelect
            size="sm"
            aria-label={t.rowsPerPage}
            value={String(pageSize)}
            disabled={disabled}
            onChange={(event) => onPageSizeChange(Number(event.target.value))}
            options={pageSizeOptions.map((option) => ({ value: String(option) }))}
          />
        </div>
      ),
    });
  }

  if (totalItems !== undefined) {
    metadata.push({
      id: "total",
      tier: 42,
      node: (tierClass) => (
        <span className={cn("text-sm whitespace-nowrap text-tertiary", tierClass)}>
          {t.results({ count: totalItems, formatted: totalItems.toLocaleString() })}
        </span>
      ),
    });
  }

  /* The `@container` lives on a WRAPPER, not on the <nav> itself. An element can never match a
   * container query against its OWN container — `@container` resolves to the nearest ANCESTOR
   * container — so while `container-type` sat on the nav, every descendant query (the tier
   * reveals) worked and the nav's own `@[46rem]:gap-*` silently never applied. The wrapper has no
   * padding of its own, so its inline-size is exactly the nav's and every tier threshold is
   * unchanged. `className` moves out here with it — a caller's width bound has to constrain the
   * CONTAINER, or the tiers would answer for a width the control no longer has. */
  return (
    <div className={cn("@container w-full", className)}>
      <nav aria-label={t.nav} className={cn("flex w-full flex-wrap items-center gap-2 @[46rem]:gap-3", ALIGN[align])}>
        {/* Left — the page field, rows per page, the total readout, hairline-separated. Every member
            is optional and each drops out at its own width on a narrow card. */}
        <div className="flex items-center gap-3">
          {metadata.map((member, index) => {
            const previous = metadata[index - 1];
            return (
              <React.Fragment key={member.id}>
                {/* The rule takes the LATER of the two tiers it sits between, so it cannot outlive
                    either neighbour — the one thing a hand-placed separator gets wrong. `length`
                    stays the default `md` (the `text-sm` line box) rather than `full`: the row also
                    holds a 36px `NativeSelect`, and a 36px rule against 20px text reads as a table
                    border. That lesson is why `Separator` owns its vertical size at all. */}
                {previous ? <Separator orientation="vertical" decorative className={TIER_SHOW[Math.max(previous.tier, member.tier) as MetadataTier]} /> : null}
                {member.node(TIER_SHOW[member.tier])}
              </React.Fragment>
            );
          })}
        </div>

        {/* Right — the controls themselves. Always present at every width.

            The spacing grows with how DIFFERENT two neighbours are: 2px inside the strip (bare ↔
            bare), 4px between two arrows (boxed ↔ boxed), and 6px HERE, at the boundary between the
            two categories the `ARROW_BOX` note above draws — the numbers are a value you pick, the
            arrows are controls you press. One flat gap cannot say that, and it was wrong at both
            ends: 2px left the two 36px ringed arrows reading as a single double-box (and a focus
            outline, which sits +2px…+4px outside the square, overlapped its neighbour's box), while
            the bare numbers never wanted more — a `size-9` box around a ~9px glyph is already ~27px
            of air.

            Nesting, not margins: an `mx-*` on the strip to fake the wider gap would put the value on
            the wrong element, where the next reader cannot find it. Every box here owns ONE gap. */}
        <div className="flex items-center gap-1.5">
          {/* The leading arrow pair — boxed peers, so 4px: tight enough to read as one cluster, wide
              enough that a focus outline clears the box beside it. Below `@[46rem]` only `Previous`
              renders and this gap goes inert; the tier classes stay on the arrows themselves. */}
          <div className="flex items-center gap-1">
            {variant === "numbered" ? (
              <Arrow
                label={t.first}
                icon={<ChevronsLeftIcon />}
                color={color}
                disabled={Boolean(disabled) || current <= 1}
                onClick={() => go(1)}
                className="hidden @[46rem]:flex"
              />
            ) : null}

            <Arrow label={t.previous} icon={<ChevronLeftIcon />} color={color} disabled={Boolean(disabled) || current <= 1} onClick={() => go(current - 1)} />
          </div>

          {/* The number strip — widest tier only. Below it, the "Page X of Y" readout stands in.
              2px between bare squares, unchanged: the glyph is what you see, not the box. */}
          {variant === "numbered" ? (
            <div className="hidden items-center gap-0.5 @[46rem]:flex">
              {pageWindow(current, total, siblingCount).map((entry, index) =>
                entry === ELLIPSIS ? (
                  <span key={`gap-${index}`} aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center text-tertiary">
                    {ELLIPSIS}
                  </span>
                ) : (
                  <button
                    key={entry}
                    type="button"
                    disabled={disabled}
                    aria-current={entry === current ? "page" : undefined}
                    aria-label={t.pageNumber({ page: entry })}
                    onClick={() => go(entry)}
                    className={cn(PAGE_BUTTON, entry === current ? PAGE_BUTTON_ACTIVE[color] : PAGE_BUTTON_IDLE[color])}
                  >
                    {entry}
                  </button>
                )
              )}
            </div>
          ) : null}

          {showReadout ? (
            /* A <div>, not a <span>: the field is a real `<Input>`, which renders a `Field.Root`
               <div> — illegal inside phrasing content. */
            <div
              className={cn(
                "flex items-center gap-1.5 px-2 text-sm whitespace-nowrap text-tertiary",
                // The strip stands in for this whole cluster at the wide tier — including the
                // `goto` field, which moves to the metadata group up there.
                variant === "numbered" && "@[46rem]:hidden"
              )}
            >
              {readoutBody}
            </div>
          ) : null}

          {/* The trailing pair — the mirror of the leading one, same 4px. */}
          <div className="flex items-center gap-1">
            <Arrow label={t.next} icon={<ChevronRightIcon />} color={color} disabled={Boolean(disabled) || current >= total} onClick={() => go(current + 1)} />

            {variant === "numbered" ? (
              <Arrow
                label={t.last}
                icon={<ChevronsRightIcon />}
                color={color}
                disabled={Boolean(disabled) || current >= total}
                onClick={() => go(total)}
                className="hidden @[46rem]:flex"
              />
            ) : null}
          </div>
        </div>
      </nav>
    </div>
  );
}

Pagination.displayName = "Pagination";
