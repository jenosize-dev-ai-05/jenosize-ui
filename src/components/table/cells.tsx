import * as React from "react";

import { cn } from "../../lib/cn";
import { Button } from "../button/Button";
import { ButtonUtility } from "../button/ButtonUtility";
import { AlertDialog } from "../dialog/AlertDialog";
import { DropdownMenu, type DropdownMenuItem } from "../dropdown-menu/DropdownMenu";
import { DotsVerticalIcon } from "../icons";

import type { RowAction, RowActions, TableColumn } from "./columns";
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
  if (raw instanceof Date) return raw.toLocaleDateString();
  if (React.isValidElement(raw)) return raw;
  return String(raw);
}

function toMenuItems(actions: readonly RowAction[], run: (action: RowAction) => void): DropdownMenuItem[] {
  return actions.map((action) => ({
    label: action.label,
    leading: action.icon,
    disabled: action.disabled,
    onClick: () => run(action),
  }));
}

export interface RowActionsCellProps<Row> {
  row: Row;
  config: RowActions<Row>;
  size: TableSize;
  /** Hands a confirm-guarded action up to the table's single shared dialog. */
  onConfirm: (action: PendingConfirm) => void;
}

export function RowActionsCell<Row>({ row, config, size, onConfirm }: RowActionsCellProps<Row>) {
  const { variant = "icons", max = 3 } = config;
  const actions = config.items(row);
  if (actions.length === 0) return null;

  const run = (action: RowAction) => {
    if (action.disabled) return;
    const fire = () => action.onClick?.();
    if (action.confirm) onConfirm({ label: action.label, tone: action.tone, confirm: action.confirm, run: fire });
    else fire();
  };

  if (variant === "menu") {
    return (
      <DropdownMenu
        trigger={<ButtonUtility size="sm" variant="tertiary" icon={<DotsVerticalIcon />} aria-label="Row actions" />}
        items={toMenuItems(actions, run)}
        align="end"
      />
    );
  }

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
          trigger={<ButtonUtility size="sm" variant="tertiary" icon={<DotsVerticalIcon />} aria-label="More actions" />}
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
