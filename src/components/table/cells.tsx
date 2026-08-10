import * as React from "react";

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

/** Table sizes map 1:1 onto Button's for now. A `Record` rather than `size={size}` so adding a
 *  `TableSize` member is a compile error here, not a silent `md`. */
const LINK_SIZE: Record<TableSize, "sm" | "md"> = { sm: "sm", md: "md" };

export interface RowActionsCellProps<Row> {
  row: Row;
  /** The resolver itself — there is no config object left, because there are no options. */
  actions: RowActions<Row>;
  size: TableSize;
  /** Hands a confirm-guarded action up to the table's single shared dialog. */
  onConfirm: (action: PendingConfirm) => void;
}

export function RowActionsCell<Row>({ row, actions, size, onConfirm }: RowActionsCellProps<Row>) {
  const run = (action: RowAction) => {
    if (action.disabled) return;
    const fire = () => action.onClick?.();
    if (action.confirm) onConfirm({ label: action.label, tone: action.tone, confirm: action.confirm, run: fire });
    else fire();
  };

  const slots = actions(row);
  if (slots.length === 0) return null;

  // Every icon control here is `variant="tertiary"` — a ghost. The affordance answers the GLYPH,
  // not the row: the wash appears when the pointer is on the button itself. A row-hover reveal was
  // tried and rejected — 10 rows of boxes lighting up as the pointer crosses the table is louder
  // than the data, and it tells you a control is there without telling you which one you are on.
  //
  // ONE gap for a mixed row, and it is a derivation rather than a taste call. The two controls carry
  // different amounts of built-in padding: a `ButtonUtility` is `p-1.5` around a `size-5` glyph, so
  // `gap-0.5` yields 6+2+6 = 14px glyph-to-glyph, while `Button variant="link"` has NO horizontal
  // padding of its own (see `LINK_BASE`), which is why it used to need `gap-3` to reach 12px. A
  // single declared gap cannot serve both, so the link gets the internal padding it was missing
  // (`px-1.5` below) and every adjacent pair lands on the same 14px — and every slot's outer edge
  // sits the same 6px inside the flex end, which is what stops the column's right edge jittering
  // between a row that ends in an icon and one that ends in a link.
  return (
    <div className="flex items-center gap-0.5">
      {slots.map((slot, index) => {
        // The index IS the identity: this array is the row's composition, written by the caller and
        // never sorted, filtered or reordered. It also replaces `key={action.label}`, which collided
        // whenever two slots shared a label.
        if (slot.display === "menu") {
          // An empty menu renders no slot at all — its siblings are untouched. (`disabled` is the
          // other spelling, and it keeps the trigger in place.)
          if (slot.items.length === 0) return null;
          const name = slot.label ?? "Row actions";
          return (
            <DropdownMenu
              key={index}
              trigger={
                // A bare `aria-label`, NOT `tooltip` — `ButtonUtility` wraps a tooltipped button in
                // `<Tooltip>`, and a wrapper between `Menu.Trigger` and the button ABSORBS the
                // `aria-haspopup`/`aria-expanded` the trigger needs to announce itself as a menu.
                // (SidebarNavigation hit the same edge and splits its trigger the same way.)
                <ButtonUtility size="sm" variant="tertiary" icon={<EllipsisVerticalIcon />} aria-label={name} disabled={slot.disabled} />
              }
              items={toMenuItems(slot.items, run)}
              align="end"
            />
          );
        }

        if (slot.display === "link") {
          return (
            <Button
              key={index}
              render={linkRender(slot)}
              variant="link"
              // The `?? "neutral"` is load-bearing: Button's own default `color` is VARIANT-AWARE
              // and sends `link` to `brand`, so omitting it would tint every untoned row action.
              color={slot.tone ?? "neutral"}
              size={LINK_SIZE[size]}
              leading={slot.icon}
              disabled={slot.disabled}
              className="px-1.5"
              onClick={() => run(slot)}
            >
              {slot.label}
            </Button>
          );
        }

        return (
          <ButtonUtility
            key={index}
            render={linkRender(slot)}
            size="sm"
            variant="tertiary"
            icon={slot.icon}
            // `variant` owns the box, `color` the glyph — so a destructive action is a GHOST button
            // with a red mark, never a red button. Before this axis existed the tone was silently
            // dropped here while `link` and `menu` both honoured it: one action, three presentations,
            // and the destructive one was the thing they disagreed about.
            color={slot.tone}
            // No `aria-label` — `ButtonUtility` already derives one from `tooltip`.
            tooltip={slot.label}
            disabled={slot.disabled}
            onClick={() => run(slot)}
          />
        );
      })}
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
