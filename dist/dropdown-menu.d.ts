import * as React from 'react';
import { P as PanelDividers } from './panel-El4oI68p.js';
import './rule-BqzaIwJy.js';

type DropdownMenuSize = "sm" | "md" | "lg";
type DropdownMenuSide = "top" | "right" | "bottom" | "left";
type DropdownMenuAlign = "start" | "center" | "end";
type DropdownMenuItemVariant = "default" | "destructive";
/** Selection marker on a checkbox item: brand checkmark (default) or a real checkbox box. */
type DropdownMenuSelectionIndicator = "checkmark" | "checkbox";
/** A horizontal rule between rows. */
interface DropdownMenuSeparatorItem {
    separator: true;
}
/** A titled cluster (aria-labelledby-wired). Its `items` nest further. */
interface DropdownMenuGroupItem<V extends string = string> {
    /**
     * Stable identity for this row, used as its React key.
     *
     * Set it whenever `items` can be REORDERED or FILTERED and the row holds uncontrolled state
     * (`defaultChecked` / `defaultValue`) or open state (a submenu). Without it a row keys by array
     * POSITION, so React reuses the instance that was there before and the state stays with the
     * slot rather than the row: filter a menu and item 3's toggle is now item 1's. Nothing errors,
     * and the wrong row reads as checked.
     *
     * There is no identity to derive here — `label` is a `ReactNode`, not a string — which is why
     * this is explicit rather than inferred. Controlled rows (`checked` / `value`) don't need it.
     */
    id?: string;
    /** Group heading. */
    group: React.ReactNode;
    /** Rows in the cluster (any item kind, recursively). */
    items: readonly DropdownMenuItem<V>[];
}
/** A submenu row — presence of `items` (with a `label`) makes it a submenu. Recursive. */
interface DropdownMenuSubmenuItem<V extends string = string> {
    /**
     * Stable identity for this row, used as its React key.
     *
     * Set it whenever `items` can be REORDERED or FILTERED and the row holds uncontrolled state
     * (`defaultChecked` / `defaultValue`) or open state (a submenu). Without it a row keys by array
     * POSITION, so React reuses the instance that was there before and the state stays with the
     * slot rather than the row: filter a menu and item 3's toggle is now item 1's. Nothing errors,
     * and the wrong row reads as checked.
     *
     * There is no identity to derive here — `label` is a `ReactNode`, not a string — which is why
     * this is explicit rather than inferred. Controlled rows (`checked` / `value`) don't need it.
     */
    id?: string;
    /** Row label. */
    label: React.ReactNode;
    /** Nested menu (same item union → multi-level). */
    items: readonly DropdownMenuItem<V>[];
    /** Leading icon, auto-sized to the menu `size`. */
    leading?: React.ReactNode;
    /**
     * The branch that holds the current destination — takes the same brand mark as an
     * active action row, but no `aria-current`: it is a path, not a destination, and
     * only one element on a page may claim `aria-current`.
     */
    active?: boolean;
    /** Disable the row (dimmed, not openable). */
    disabled?: boolean;
    /** Layout/spacing only, merged via `cn()`. */
    className?: string;
}
/** A checkbox (toggle) row. */
interface DropdownMenuCheckboxItem {
    type: "checkbox";
    /**
     * Stable identity for this row, used as its React key.
     *
     * Set it whenever `items` can be REORDERED or FILTERED and the row holds uncontrolled state
     * (`defaultChecked` / `defaultValue`) or open state (a submenu). Without it a row keys by array
     * POSITION, so React reuses the instance that was there before and the state stays with the
     * slot rather than the row: filter a menu and item 3's toggle is now item 1's. Nothing errors,
     * and the wrong row reads as checked.
     *
     * There is no identity to derive here — `label` is a `ReactNode`, not a string — which is why
     * this is explicit rather than inferred. Controlled rows (`checked` / `value`) don't need it.
     */
    id?: string;
    /** Row label. */
    label: React.ReactNode;
    /** Controlled checked state. */
    checked?: boolean;
    /** Uncontrolled initial state. @default false */
    defaultChecked?: boolean;
    /** Fires on toggle. */
    onCheckedChange?: (checked: boolean) => void;
    /** Optional leading icon (moves the selection marker trailing). */
    leading?: React.ReactNode;
    /** Selection marker: brand checkmark or a real checkbox box. @default "checkmark" */
    selectionIndicator?: DropdownMenuSelectionIndicator;
    /** Disable the row. */
    disabled?: boolean;
    /** Layout/spacing only, merged via `cn()`. */
    className?: string;
}
/** A radio cluster — single-select among `options`.
 *
 *  `V` is the union of radio values in the WHOLE menu, not just this cluster: `items` is one
 *  heterogeneous recursive array, so TypeScript infers a single `V` across every cluster in it and
 *  cannot give each cluster its own union without changing the authoring shape to a factory call
 *  (which AGENTS §11 rules out — `items` is plain data). The check that matters still lands: a
 *  `value` matching NO radio option anywhere in the menu is a compile error instead of a cluster
 *  that renders nothing selected. See `docs/type-safety-policy.md`. */
interface DropdownMenuRadioItem<V extends string = string> {
    type: "radio";
    /**
     * Stable identity for this row, used as its React key.
     *
     * Set it whenever `items` can be REORDERED or FILTERED and the row holds uncontrolled state
     * (`defaultChecked` / `defaultValue`) or open state (a submenu). Without it a row keys by array
     * POSITION, so React reuses the instance that was there before and the state stays with the
     * slot rather than the row: filter a menu and item 3's toggle is now item 1's. Nothing errors,
     * and the wrong row reads as checked.
     *
     * There is no identity to derive here — `label` is a `ReactNode`, not a string — which is why
     * this is explicit rather than inferred. Controlled rows (`checked` / `value`) don't need it.
     */
    id?: string;
    /** Value → single-select cluster of `options`. */
    options: ReadonlyArray<{
        /** Value this row selects. */
        value: V;
        /** Row label. */
        label: React.ReactNode;
        /** Optional leading icon (moves the checkmark trailing). */
        leading?: React.ReactNode;
        /** Disable the row. */
        disabled?: boolean;
        /** Layout/spacing only, merged via `cn()`. */
        className?: string;
    }>;
    /** Controlled selected value — checked against the menu's radio options. */
    value?: NoInfer<V>;
    /** Uncontrolled initial value — checked the same way. */
    defaultValue?: NoInfer<V>;
    /** Fires on selection change. */
    onValueChange?: (value: V) => void;
    /** Optional heading above the cluster. */
    label?: React.ReactNode;
}
/** A plain action row (the default kind). */
interface DropdownMenuActionItem {
    /**
     * Stable identity for this row, used as its React key.
     *
     * Set it whenever `items` can be REORDERED or FILTERED and the row holds uncontrolled state
     * (`defaultChecked` / `defaultValue`) or open state (a submenu). Without it a row keys by array
     * POSITION, so React reuses the instance that was there before and the state stays with the
     * slot rather than the row: filter a menu and item 3's toggle is now item 1's. Nothing errors,
     * and the wrong row reads as checked.
     *
     * There is no identity to derive here — `label` is a `ReactNode`, not a string — which is why
     * this is explicit rather than inferred. Controlled rows (`checked` / `value`) don't need it.
     */
    id?: string;
    /** Row label. */
    label: React.ReactNode;
    /** Leading icon, auto-sized to the menu `size`. */
    leading?: React.ReactNode;
    /** Trailing node (icon/badge/kbd) — renders after `shortcut`. */
    trailing?: React.ReactNode;
    /** Trailing keyboard-shortcut hint (muted). */
    shortcut?: string;
    /** Tone; `destructive` renders error fg + error-soft highlight. @default "default" */
    variant?: DropdownMenuItemVariant;
    /**
     * This row is where you already are — renders the brand current-destination mark and
     * `aria-current="page"`. It is NOT selection (`type: "checkbox"` / `"radio"`), which
     * answers "what did you pick": this answers "which one are you on", the state a menu
     * used as navigation needs — a collapsed `<SidebarNavigation>` branch flies out as one of these.
     */
    active?: boolean;
    /** Disable the row. */
    disabled?: boolean;
    /** Click handler (the menu closes on click unless `closeOnClick={false}`). */
    onClick?: (event: React.MouseEvent<HTMLElement>) => void;
    /** Render the row as a link to this href. */
    href?: string;
    /**
     * Render the row as your own element — the router escape hatch, same shape and same name as
     * `NavLink.render`, `BreadcrumbItem.render` and `TabItem.render`. **Wins over {@link href}**, and
     * over the app-wide `link` on `<JenosizeUIProvider>`, because it is the more specific statement.
     *
     * It exists because the menu is not always the caller's own: a collapsed `<SidebarNavigation>`
     * branch flies out as one of these, and `toMenuItems` had nothing to forward a row's `render` INTO
     * — so a nav row carrying a hand-picked `<Link>` silently degraded to the provider's link (or a
     * bare anchor) the moment the rail collapsed. The two-layer promise ("per item wins") was true of
     * every site except the one where the row was built by us.
     */
    render?: React.ReactElement;
    /** Keep the menu open after a click. @default false (closes) */
    closeOnClick?: boolean;
    /** Layout/spacing only, merged via `cn()`. */
    className?: string;
}
type DropdownMenuItem<V extends string = string> = DropdownMenuSeparatorItem | DropdownMenuGroupItem<V> | DropdownMenuCheckboxItem | DropdownMenuRadioItem<V> | DropdownMenuSubmenuItem<V> | DropdownMenuActionItem;
interface DropdownMenuProps<V extends string = string> {
    /** The whole menu, as data (action / separator / group / submenu / checkbox / radio; recursive). */
    items: readonly DropdownMenuItem<V>[];
    /** Element that opens the menu (e.g. a `<Button>` / `<ButtonUtility>`), wired via Base UI's render. */
    trigger?: React.ReactElement;
    /** Density of every row. @default "md" */
    size?: DropdownMenuSize;
    /** Preferred placement against the trigger. @default "bottom" */
    side?: DropdownMenuSide;
    /** Alignment along the chosen side. @default "start" */
    align?: DropdownMenuAlign;
    /** Controlled open state. */
    open?: boolean;
    /** Uncontrolled initial open state. @default false */
    defaultOpen?: boolean;
    /** Fires when the open state changes. */
    onOpenChange?: (open: boolean) => void;
    /** Trap focus + lock background scroll while open. @default true */
    modal?: boolean;
    /** Pinned node above the item list (e.g. a profile card). Renders with a bottom rule. */
    header?: React.ReactNode;
    /** Pinned node below the item list (e.g. an action button). Renders with a top rule. */
    footer?: React.ReactNode;
    /**
     * How the rules under `header` and above `footer` are drawn — the library-wide texture vocabulary
     * (`src/lib/rule.ts`), with `"none"` naming the off state. Same prop, same type and same default
     * spelling as `Card` / `Dialog` / `Drawer` / `Popover`, because it is the same band seam.
     *
     * Only ever visible when `header` or `footer` is set: with neither, the popup has no bands to
     * separate. The rule BETWEEN two menu items is a `{ separator: true }` item, not this.
     * @default "line"
     */
    dividers?: PanelDividers;
    /** Layout/spacing overrides for the popup only (merged via `cn()`). */
    className?: string;
}
declare function DropdownMenu<V extends string = string>(props: DropdownMenuProps<V>): React.JSX.Element;
declare namespace DropdownMenu {
    var displayName: string;
}

export { DropdownMenu, type DropdownMenuActionItem, type DropdownMenuAlign, type DropdownMenuCheckboxItem, type DropdownMenuGroupItem, type DropdownMenuItem, type DropdownMenuItemVariant, type DropdownMenuProps, type DropdownMenuRadioItem, type DropdownMenuSelectionIndicator, type DropdownMenuSeparatorItem, type DropdownMenuSide, type DropdownMenuSize, type DropdownMenuSubmenuItem };
