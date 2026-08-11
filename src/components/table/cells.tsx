import * as React from "react";

import { useLinkResolver, type LinkResolver } from "../../lib/link";
import { Button } from "../button/Button";
import { ButtonUtility } from "../button/ButtonUtility";
import { Callout } from "../callout/Callout";
import { AlertDialog } from "../dialog/AlertDialog";
import { DropdownMenu, type DropdownMenuItem } from "../dropdown-menu/DropdownMenu";
import { CircleAlertIcon, EllipsisVerticalIcon, InboxIcon } from "../icons/core";
import { Tooltip } from "../tooltip/Tooltip";

import type { RowAction, RowActions, RowMenuItem, TableColumn } from "./columns";
import type { TableLabelReader } from "./labels";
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
  color?: RowAction["color"];
  confirm?: RowAction["confirm"];
  /** Only meaningful when the action is disabled — carried so the dialog can name what it stops. */
  disabledReason?: string;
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
    const reason = item.disabled ? item.disabledReason : undefined;
    return {
      /* A disabled MENU row states its reason as supporting text rather than a tooltip. Two reasons,
         both structural: a popover anchored inside an open popover is its own problem, and a menu row
         already has a second line to give. It rides in the `label` node — `DropdownMenuActionItem`
         types `label` as a `ReactNode` — so it lands in the row's accessible NAME too, and is read
         out without anyone hovering. */
      /* The VISIBLE two lines are hidden from the name, and the name is spelled out once beside them.
         Name computation concatenates descendant text with no regard for the box model and trims each
         node, so the lines ran together as "DeleteNo permission to manage" — and neither a ", "
         separator node nor a NBSP survives the trim. Composing the string is the only spelling that
         says what a screen reader will actually read, instead of hoping the layout leaks a space. */
      label: reason ? (
        <>
          <span aria-hidden="true" className="flex flex-col items-start gap-0.5">
            <span>{item.label}</span>
            <span className="text-xs font-normal text-tertiary">{reason}</span>
          </span>
          <span className="sr-only">{`${item.label}, ${reason}`}</span>
        </>
      ) : (
        item.label
      ),
      leading: item.icon,
      disabled: item.disabled,
      // The one lossy part of the map, and deliberately so: a menu row has `default | destructive`,
      // not the library's six-tone colour axis, because a menu is a stack of text rows and five
      // tints of text in one popup is noise. `error` is the one colour that MEANS something here.
      //
      // It was previously dropped entirely, so the same `color: "error"` Delete rendered red under
      // `icons`/`links` and plain under `menu` — the destructive action was the one action the
      // variants disagreed about.
      variant: item.color === "error" ? ("destructive" as const) : undefined,
      // A disabled action is never a link — `<a>` has no disabled state, and dropping the href is
      // what actually makes it inert (`DropdownMenu` still marks it `aria-disabled`).
      href: item.disabled ? undefined : item.href,
      onClick: () => run(item),
    };
  });
}

/**
 * The `render` element that turns a control into a real link, or `undefined` to leave it a button.
 *
 * Same idiom as `DropdownMenu`'s row, through the shared `useLinkResolver` — so the three
 * row-action variants cannot disagree about what `href` means, and all three follow the app's
 * router when one is configured.
 *
 * A DISABLED action never becomes a link: an `<a>` has no disabled state, so it would stay
 * clickable and navigate.
 */
function linkRender(action: RowAction, resolveLink: LinkResolver): React.ReactElement | undefined {
  return action.disabled ? undefined : resolveLink(action.href);
}

/** Table sizes map 1:1 onto Button's for now. A `Record` rather than `size={size}` so adding a
 *  `TableSize` member is a compile error here, not a silent `md`. */
const LINK_SIZE: Record<TableSize, "sm" | "md"> = { sm: "sm", md: "md" };

/** The reason, only while the action is actually disabled — one place, so the wrapper, the
 *  accessible name and the menu row can never disagree about whether there is one. */
function reasonOf(action: RowAction): string | undefined {
  return action.disabled ? action.disabledReason : undefined;
}

/** The reason folded into the control's accessible NAME, or nothing at all — spread, so a control
 *  without one keeps whatever name it derives for itself. */
function reasonLabel(action: RowAction): { "aria-label"?: string } {
  const reason = reasonOf(action);
  return reason ? { "aria-label": `${action.label} — ${reason}` } : {};
}

/**
 * The focusable wrapper that lets a DISABLED control explain itself.
 *
 * Two facts force it, and neither is fixable from a page. A disabled control emits no pointer
 * events, so a tooltip anchored on it never opens — `ButtonUtility` is explicit about this and
 * passes `disabled` straight into `Tooltip`. And a disabled control leaves the tab order, taking its
 * explanation with it. So the reason hangs off a wrapper that is NOT disabled: it hovers, and
 * `tabIndex={0}` puts it back on the keyboard path. (`PermissionGate` in the consuming app reached
 * the identical conclusion for a plain Button — the difference is that a page owns that element and
 * cannot own this one, which is the whole reason this lives in the library.)
 *
 * `inline-flex` so the wrapper is exactly the control's box and the row's gap is unchanged; the
 * focus ring is the wrapper's own, because the button inside it can no longer take focus.
 */
function withReason(action: RowAction, control: React.ReactElement, key: React.Key): React.ReactElement {
  const reason = reasonOf(action);
  if (!reason) return control;
  return (
    <Tooltip key={key} content={reason}>
      <span tabIndex={0} className="inline-flex rounded-md outline-focus-ring focus-visible:outline-2 focus-visible:outline-offset-2">
        {control}
      </span>
    </Tooltip>
  );
}

export interface RowActionsCellProps<Row> {
  row: Row;
  /** The resolver itself — there is no config object left, because there are no options. */
  actions: RowActions<Row>;
  size: TableSize;
  /** Hands a confirm-guarded action up to the table's single shared dialog. */
  onConfirm: (action: PendingConfirm) => void;
  t: TableLabelReader;
}

export function RowActionsCell<Row>({ row, actions, size, onConfirm, t }: RowActionsCellProps<Row>) {
  const run = (action: RowAction) => {
    if (action.disabled) return;
    const fire = () => action.onClick?.();
    if (action.confirm) onConfirm({ label: action.label, color: action.color, confirm: action.confirm, run: fire });
    else fire();
  };

  // ONE hook call for the whole row — the links are built inside a `.map()`.
  const resolveLink = useLinkResolver();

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
          const name = slot.label ?? t.rowActions;
          const menuReason = slot.disabled ? slot.disabledReason : undefined;
          /* A disabled trigger opens nothing, so there is no menu to mount — and mounting one would
             put the Tooltip wrapper between `Menu.Trigger` and the button, which is exactly what the
             note below says absorbs `aria-haspopup`. Rendering the bare button inside the wrapper
             sidesteps both: nothing to absorb, and the reason is reachable by pointer and by Tab. */
          if (menuReason) {
            return (
              <Tooltip key={index} content={menuReason}>
                <span tabIndex={0} className="inline-flex rounded-md outline-focus-ring focus-visible:outline-2 focus-visible:outline-offset-2">
                  <ButtonUtility size="sm" variant="tertiary" icon={<EllipsisVerticalIcon />} aria-label={`${name} — ${menuReason}`} disabled />
                </span>
              </Tooltip>
            );
          }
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
          return withReason(
            slot,
            <Button
              key={index}
              {...reasonLabel(slot)}
              render={linkRender(slot, resolveLink)}
              variant="link"
              // The `?? "neutral"` is load-bearing: Button's own default `color` is VARIANT-AWARE
              // and sends `link` to `brand`, so omitting it would tint every uncoloured row action.
              color={slot.color ?? "neutral"}
              size={LINK_SIZE[size]}
              leading={slot.icon}
              disabled={slot.disabled}
              className="px-1.5"
              onClick={() => run(slot)}
            >
              {slot.label}
            </Button>,
            index
          );
        }

        return withReason(
          slot,
          <ButtonUtility
            key={index}
            render={linkRender(slot, resolveLink)}
            size="sm"
            variant="tertiary"
            icon={slot.icon}
            // `variant` owns the box, `color` the glyph — so a destructive action is a GHOST button
            // with a red mark, never a red button. Before this axis existed the colour was silently
            // dropped here while `link` and `menu` both honoured it: one action, three presentations,
            // and the destructive one was the thing they disagreed about.
            color={slot.color}
            /* Normally no `aria-label` — `ButtonUtility` derives one from `tooltip`. A disabled action
               with a reason overrides it, because its `tooltip` never opens (`ButtonUtility` passes
               `disabled` straight into `Tooltip`, which then refuses to show) — so the reason has to
               reach the accessible NAME or a screen-reader user gets a bare "Delete, dimmed".

               SPREAD, never `aria-label={cond ? x : undefined}`: `mergeProps` lets the caller's props
               win, and an explicit `undefined` is still the caller having spoken — it wiped the
               derived name on every action that had no reason. */
            {...reasonLabel(slot)}
            tooltip={slot.label}
            disabled={slot.disabled}
            onClick={() => run(slot)}
          />,
          index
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
export function ConfirmAction({ action, onClose, t }: { action: PendingConfirm; onClose: () => void; t: TableLabelReader }) {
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
          {/* Per-action `cancelLabel` wins over the app-wide `table.cancel` label, which wins over the
              English default — the same cascade every other string in the library takes. It used to be
              this literal alone, so a Thai confirmation dialog asked its question, described it and
              labelled its red button in Thai, then said "Cancel" on the button that means STOP. */}
          <Button variant="secondary" onClick={close}>
            {action.confirm?.cancelLabel ?? t.cancel}
          </Button>
          <Button
            variant="primary"
            color={action.color ?? "brand"}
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
export function TableErrorState({ error, onRetry, t }: { error: React.ReactNode; onRetry?: () => void; t: TableLabelReader }) {
  // A ReactNode error is the caller's own markup and is rendered as-is. Only a STRING gets framed —
  // and `onRetry` used to be read only inside that branch, so a node error silently killed retry on
  // desktop too.
  if (typeof error !== "string") return <>{error}</>;
  return (
    <Callout
      color="error"
      icon={<CircleAlertIcon />}
      title={error}
      description={t.errorDescription}
      actions={onRetry ? [{ label: t.errorRetry, onClick: onRetry, variant: "primary" }] : undefined}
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
export function TableEmptyState({
  isFiltered,
  query,
  onClearFilters,
  t,
}: {
  isFiltered: boolean;
  query: string;
  onClearFilters: () => void;
  t: TableLabelReader;
}) {
  const typed = query.trim();
  return (
    <Callout
      icon={<InboxIcon />}
      title={isFiltered ? t.emptyFilteredTitle : t.emptyTitle}
      description={!isFiltered ? t.emptyDescription : typed ? t.emptySearch({ query: typed }) : t.emptyFilteredDescription}
      actions={isFiltered ? [{ label: t.clearFilters, onClick: onClearFilters }] : undefined}
    />
  );
}
