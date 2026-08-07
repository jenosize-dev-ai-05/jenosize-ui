import * as React from "react";

import { cn } from "../../lib/cn";
import { Button } from "../button/Button";
import { ButtonUtility } from "../button/ButtonUtility";
import { Callout } from "../callout/Callout";
import { AlertDialog } from "../dialog/AlertDialog";
import { DropdownMenu, type DropdownMenuItem } from "../dropdown-menu/DropdownMenu";
import { CircleAlertIcon, EllipsisVerticalIcon, InboxIcon } from "../icons/core";

import type { RowAction, RowActions, RowMenuItem, TableColumn } from "./columns";
import type { TableSize } from "./shared";

/**
 * An action waiting on its confirmation dialog. `run` is the already-bound effect, so the dialog
 * never has to know whether it came from one row or from a bulk selection.
 *
 * Declared HERE rather than in `columns.ts` on purpose: `src/index.ts` re-exports `columns` with
 * `export *`, so anything named there becomes public API on two paths and is then expensive to
 * change. This is internal plumbing between three sibling modules — `cells.tsx` is in no barrel.
 */
export interface PendingConfirm {
  label: string;
  tone?: RowAction["tone"];
  confirm?: RowAction["confirm"];
  run: () => void;
}

/* Cell-level rendering shared by BOTH render paths — the table and the card stack.
 *
 * It lives in its own module rather than in `Table.tsx` so `cards.tsx` can use it without a
 * circular import, and — more importantly — so the two paths cannot drift. What a cell says and
 * what an action does must be identical whether you are on a phone or a desktop; there is
 * deliberately no `cardCell` prop for them to disagree through. */

/** What a cell renders: the column's own `cell`, else the raw `row[key]`, stringified sensibly. */
export function cellContent<Row, K extends string>(column: TableColumn<Row, K>, row: Row): React.ReactNode {
  if (column.cell) return column.cell(row);
  const raw = (row as Record<string, unknown>)[column.key];
  if (raw === null || raw === undefined) return null;
  // The UTC ISO day, NOT `toLocaleDateString()`. Two independent reasons:
  //
  // 1. `toLocaleDateString()` reads the runtime's zone AND locale, so the same instant renders
  //    differently on the server and in the browser — `1/5/2024` in a UTC container, `1/4/2024` in
  //    New York, and `05/01/2024` under a non-US default locale. That is a hydration mismatch on a
  //    text node, the loudest kind.
  // 2. It disagreed with this table's OWN filter. `dateRangeFilterFn` compares
  //    `asText(value).slice(0, 10)`, i.e. the UTC ISO day, so a date range could match a row whose
  //    visible cell showed the day either side of it — filter to Jan 5, read "1/4/2024".
  //
  // A `Date` is an instant, so rendering "a date" always picks a zone; the only choice that is both
  // deterministic and consistent with the filter is the one the filter already made. This is the
  // fallback for a caller who put a raw `Date` in their row data — locale and zone are the app's to
  // know, so a caller who wants either supplies `cell`, which is already the documented way to say
  // what a cell renders.
  if (raw instanceof Date) return raw.toISOString().slice(0, 10);
  if (React.isValidElement(raw)) return raw;
  return String(raw);
}

/**
 * `RowMenuItem[]` → `DropdownMenuItem[]`, recursively.
 *
 * The dispatch order is DropdownMenu's OWN (`separator` → `type` → `group` → `items` → action, see
 * `ItemList` in `DropdownMenu.tsx`) so the two structural discriminations cannot disagree about what
 * a given object literal means. Only the action row is translated — a separator, checkbox or radio
 * row carries no row-action semantics and passes through untouched; a group or submenu recurses, so a
 * `confirm`-guarded Delete nested inside one still routes through the table's dialog.
 */
function toMenuItems(items: readonly RowMenuItem[], run: (action: RowAction) => void): DropdownMenuItem[] {
  return items.map((item) => {
    if ("separator" in item) return item;
    if ("type" in item) return item;
    if ("group" in item) return { group: item.group, items: toMenuItems(item.items, run) };
    if ("items" in item) {
      const { icon, items: children, ...rest } = item;
      return { ...rest, leading: icon, items: toMenuItems(children, run) };
    }
    return {
      label: item.label,
      leading: item.icon,
      disabled: item.disabled,
      // The one lossy part of the map, and deliberately so: a menu row has `default | destructive`,
      // not the library's six-tone colour axis, because a menu is a stack of text rows and five
      // tints of text in one popup is noise. `error` is the tone that MEANS something here.
      //
      // It was previously dropped entirely, so the same `tone: "error"` Delete rendered red under
      // `icons`/`links` and plain under `menu` — the destructive action was the one action the
      // variants disagreed about.
      variant: item.tone === "error" ? ("destructive" as const) : undefined,
      // A disabled action is never a link — `<a>` has no disabled state, and dropping the href is
      // what actually makes it inert (`DropdownMenu` still marks it `aria-disabled`).
      href: item.disabled ? undefined : item.href,
      onClick: () => run(item),
    };
  });
}

/**
 * The `render` element that turns a control into a real `<a>`, or `undefined` to leave it a button.
 *
 * Same idiom as `DropdownMenu`'s row (`render={href ? <a href={href} /> : undefined}`) so the three
 * row-action variants cannot disagree about what `href` means.
 */
function linkRender(action: RowAction): React.ReactElement | undefined {
  return action.href && !action.disabled ? <a href={action.href} /> : undefined;
}

export interface RowActionsCellProps<Row> {
  row: Row;
  config: RowActions<Row>;
  size: TableSize;
  /** Hands a confirm-guarded action up to the table's single shared dialog. */
  onConfirm: (action: PendingConfirm) => void;
}

export function RowActionsCell<Row>({ row, config, size, onConfirm }: RowActionsCellProps<Row>) {
  const run = (action: RowAction) => {
    if (action.disabled) return;
    const fire = () => action.onClick?.();
    if (action.confirm) onConfirm({ label: action.label, tone: action.tone, confirm: action.confirm, run: fire });
    else fire();
  };

  // Every icon control here is `variant="tertiary"` — a ghost. The affordance answers the GLYPH,
  // not the row: the wash appears when the pointer is on the button itself. A row-hover reveal was
  // tried and rejected — 10 rows of boxes lighting up as the pointer crosses the table is louder
  // than the data, and it tells you a control is there without telling you which one you are on.
  //
  // Narrowed on `config.variant`, NOT on a destructured copy: only the `menu` branch's `items`
  // returns `RowMenuItem[]`, and destructuring first would collapse the union back to `RowAction[]`.
  if (config.variant === "menu") {
    const items = config.items(row);
    if (items.length === 0) return null;
    return (
      <DropdownMenu
        trigger={<ButtonUtility size="sm" variant="tertiary" icon={<EllipsisVerticalIcon />} aria-label="Row actions" />}
        items={toMenuItems(items, run)}
        align="end"
      />
    );
  }

  const { variant = "icons", max = 3 } = config;
  const actions = config.items(row);
  if (actions.length === 0) return null;

  // Past `max` the tail collapses into a menu instead of widening the column — a row that grows
  // one more button per feature is how an actions column ends up wider than the data it serves.
  const inline = actions.length > max ? actions.slice(0, max - 1) : actions;
  const overflow = actions.length > max ? actions.slice(max - 1) : [];

  return (
    <div className={cn("flex items-center", variant === "links" ? "gap-3" : "gap-0.5")}>
      {inline.map((action) =>
        variant === "links" ? (
          <Button
            key={action.label}
            render={linkRender(action)}
            variant="link"
            color={action.tone ?? "neutral"}
            size={size === "sm" ? "sm" : "md"}
            disabled={action.disabled}
            onClick={() => run(action)}
          >
            {action.label}
          </Button>
        ) : (
          <ButtonUtility
            key={action.label}
            render={linkRender(action)}
            size="sm"
            variant="tertiary"
            icon={action.icon}
            aria-label={action.label}
            tooltip={action.label}
            disabled={action.disabled}
            onClick={() => run(action)}
          />
        )
      )}
      {overflow.length > 0 ? (
        <DropdownMenu
          trigger={<ButtonUtility size="sm" variant="tertiary" icon={<EllipsisVerticalIcon />} aria-label="More actions" />}
          items={toMenuItems(overflow, run)}
          align="end"
        />
      ) : null}
    </div>
  );
}

/** ONE confirmation dialog per table, not one per row — 200 rows must not mean 200 mounted
 *  dialogs. The table holds the pending action; this renders it.
 *
 *  Takes a `PendingConfirm` rather than a `RowAction` so a BULK action can route through the same
 *  dialog. It could not before: `BulkAction.confirm` was declared, documented and published in the
 *  API snapshot while nothing read it, so a bulk Delete carrying a confirm ran immediately. */
export function ConfirmAction({ action, onClose }: { action: PendingConfirm; onClose: () => void }) {
  return (
    <AlertDialog
      open
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
      title={action.confirm?.title ?? action.label}
      description={action.confirm?.description}
      footer={(close) => (
        <>
          <Button variant="secondary" onClick={close}>
            Cancel
          </Button>
          <Button
            variant="primary"
            color={action.tone ?? "brand"}
            onClick={() => {
              action.run();
              close();
            }}
          >
            {action.confirm?.confirmLabel ?? action.label}
          </Button>
        </>
      )}
    />
  );
}

/* ── The two non-row states, shared by the table and the card stack ───────────────────────────── */

/**
 * The load-failure state.
 *
 * Lives here, beside `cellContent`, for the reason stated at the top of this file: the desktop table
 * and the card stack must not drift. They did — `responsive="cards"` rendered NEITHER this nor the
 * empty state, because both were inline branches of the desktop `<tbody>`. A failed fetch on a phone
 * was a blank region with no message and no way to retry.
 */
export function TableErrorState({ error, onRetry }: { error: React.ReactNode; onRetry?: () => void }) {
  // A ReactNode error is the caller's own markup and is rendered as-is. Only a STRING gets framed —
  // and `onRetry` used to be read only inside that branch, so a node error silently killed retry on
  // desktop too.
  if (typeof error !== "string") return <>{error}</>;
  return (
    <Callout
      tone="error"
      icon={<CircleAlertIcon />}
      title={error}
      description="The data could not be loaded."
      actions={onRetry ? [{ label: "Try again", onClick: onRetry, variant: "primary" }] : undefined}
    />
  );
}

/**
 * The nothing-to-show state — three cases, not two.
 *
 * "Nothing matched" and "there is nothing here" are different messages, and offering "Clear filters"
 * when nothing is filtered would be nonsense. `isFiltered` is also true for a filter chip with NO
 * typed query, and quoting an empty string there would read as a bug — so the query is named only
 * when there is one.
 */
export function TableEmptyState({ isFiltered, query, onClearFilters }: { isFiltered: boolean; query: string; onClearFilters: () => void }) {
  const typed = query.trim();
  return (
    <Callout
      icon={<InboxIcon />}
      title={isFiltered ? "No matching results" : "Nothing here yet"}
      description={
        !isFiltered
          ? "Rows will appear here once there is data."
          : typed
            ? `Your search “${typed}” did not match any rows. Try a different search, or clear the filters.`
            : "Try a different search, or clear the filters to see everything."
      }
      actions={isFiltered ? [{ label: "Clear filters", onClick: onClearFilters }] : undefined}
    />
  );
}
