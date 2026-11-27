import * as React from 'react';
import { M as MultiDisplay } from './multi-value-CJb_tnvi.js';
import { O as OptionList, L as ListboxOption, a as ListboxAction } from './options-CPEIgjtd.js';
import { f as ComboboxLabels } from './labels-B2I8j-S4.js';
import { ComboboxRootProps as ComboboxRootProps$1 } from '@base-ui/react/combobox';

type ComboboxSize = "sm" | "md" | "lg";
/** Option display metadata for `Combobox` `options`. The shared `ListboxOption`
 *  shape (see `field/options.ts`) — identical to `Select`'s `SelectOption`:
 *  `value` + `label?` + `disabled?` + node slots `leading`/`trailing`/`supporting`. */
type ComboboxOption<V extends string = string> = ListboxOption<V>;
/** How the field renders the selection when `multiple` — the shared list-family contract
 *  (`field/multi-value.tsx`), identical on `Select`. */
type ComboboxDisplay = MultiDisplay;
/** Per-row selection marker. Defaults to `checkbox` for multi-select, `checkmark`
 *  for single — same contract as Select (Untitled UI `SelectItem`). */
type ComboboxIndicator = "checkmark" | "checkbox";
/** Side of the row the `checkbox` marker sits on (Untitled UI `SelectItem`
 *  `selectionIndicatorAlign`). The `checkmark` indicator is always trailing. */
type ComboboxIndicatorAlign = "left" | "right";
interface ComboboxRootProps<Value extends string = string, Multiple extends boolean | undefined = false> extends Omit<ComboboxRootProps$1<Value, Multiple>, "onInputValueChange" | "items" | "value" | "defaultValue"> {
    /** The current selection. **Checked against `options`:** `Value` is inferred from the values you
     *  passed there, so a value that isn't one of them is a compile error instead of a silent
     *  no-selection. `NoInfer` is load-bearing — without it TypeScript would infer `Value` from this
     *  prop too and widen the union to include the typo. A widened `options` annotation leaves
     *  `Value = string`, i.e. unchanged behaviour. See `docs/type-safety-policy.md`. */
    value?: (Multiple extends true ? NoInfer<Value>[] : NoInfer<Value>) | null;
    /** Uncontrolled initial selection — checked against `options` exactly like {@link value}. */
    defaultValue?: (Multiple extends true ? NoInfer<Value>[] : NoInfer<Value>) | null;
    /** Density of the field + items. Shared via context. @default "md" */
    size?: ComboboxSize;
    /** The rows to render — a flat list or nested `{ label, options }` groups (same shape
     *  as `Select` `options`). `<Combobox options>` renders AND filters the rows from this,
     *  and it is the mirror source for the multi-select chips + the ghost-text
     *  autocomplete. NOT the Base UI filter collection. */
    options?: OptionList<ComboboxOption<Value>>;
    /** Per-row selection marker. @default `multiple ? "checkbox" : "checkmark"` */
    selectionIndicator?: ComboboxIndicator;
    /** Which side of the row the `checkbox` marker sits on (Untitled UI
     *  `selectionIndicatorAlign`). Ignored by `checkmark` (always trailing, as in
     *  UUI). @default "left" */
    selectionIndicatorAlign?: ComboboxIndicatorAlign;
    /** Visible label above the field (`Field.Label`, associated with the input via `aria-labelledby`). */
    label?: string;
    /** Help-circle tooltip after the label (title line). @see tooltipDescription */
    tooltip?: string;
    /** Optional secondary line under {@link tooltip} in the tooltip surface. */
    tooltipDescription?: string;
    /** Helper text under the field (`Field.Description`). Hidden while an `error` shows. */
    hint?: React.ReactNode;
    /** Suppress the visual `*` while keeping `required` semantics — for forms where every
     *  field is required and the asterisks become noise (UUI parity). @default false */
    hideRequiredIndicator?: boolean;
    /** Error state: red border + error focus ring and `aria-invalid`. @default false */
    invalid?: boolean;
    /** Optional error message (Base UI `Field`, `aria-describedby`). A truthy `error` also implies `invalid`. */
    error?: string;
    /** Enables the `Clear` button when there is a value. Shared via context. @default false */
    clearable?: boolean;
    /** Whether the field column takes `w-full`. Only OBSERVABLE where the parent would otherwise let
     *  the column shrink-to-fit (a flex row / grid cell) — in a plain block container it fills either
     *  way. Bound the field with a width in `className` (`w-64`, `max-w-56`). @default true */
    fullWidth?: boolean;
    /** Fires as the user types. Maps to Base UI `onInputValueChange`; use it to drive an async fetch. */
    onInputChange?: ComboboxRootProps$1<Value, Multiple>["onInputValueChange"];
    /** Layout/spacing only on the field column (margin, width, flex/grid placement), merged via
     *  `cn()` — the same contract as every other Field control. Never restyles internals. */
    className?: string;
}
/** Display data for a selected chip (multiple mode). */
interface ComboboxChip {
    /** Pill label. Defaults to the value's `options` label, else the raw value. */
    label: React.ReactNode;
    /** Leading node in the pill (defaults to the option's `leading`). Keep it small
     *  (e.g. `<Avatar size="xxs" />`) — it renders as-is, not re-sized for the chip. */
    leading?: React.ReactNode;
}
/** The value space of a `<Combobox>`: the union drawn from `options`, or **any** string once
 *  `creatable` is on — because coining a value that is deliberately not in `options` is exactly what
 *  that mode is for. Encoding it here is the difference between a type that tells the truth and one
 *  that forces the honest caller to widen their own `options` to shut it up. */
type CoinedValue<Value extends string, Creatable extends boolean | undefined> = Creatable extends true ? string : NoInfer<Value>;
interface ComboboxProps<Value extends string = string, Multiple extends boolean | undefined = false, Creatable extends boolean | undefined = undefined> extends Omit<ComboboxRootProps<Value, Multiple>, "children" | "filter" | "value" | "defaultValue" | "creatable"> {
    /** See {@link ComboboxRootProps.value}. **`creatable` widens this back to `string`** — coining a
     *  value that is deliberately NOT in `options` is the whole point of that mode, so constraining
     *  the value there would make the honest usage a type error. Without `creatable` the value is
     *  checked against `options`. */
    value?: (Multiple extends true ? CoinedValue<Value, Creatable>[] : CoinedValue<Value, Creatable>) | null;
    /** Uncontrolled initial selection — same rule as {@link value}. */
    defaultValue?: (Multiple extends true ? CoinedValue<Value, Creatable>[] : CoinedValue<Value, Creatable>) | null;
    /** The rows to render — flat options or nested `{ label, options }` groups. */
    options: OptionList<ComboboxOption<Value>>;
    /** Row filter predicate. Default = case-insensitive substring on the label.
     *  Pass `null` to disable built-in filtering (parent pre-filters `options` and
     *  drives it via `onInputChange` — the async / server-search pattern). */
    filter?: ((option: ComboboxOption, query: string) => boolean) | null;
    /**
     * Milliseconds to hold a keystroke before {@link onInputChange} fires — the debounce a server
     * search needs, so `filter={null}` does not mean one request per character.
     *
     * **Only the callback lags.** The input, the ghost text and the built-in filter all stay on the
     * keystroke; what waits is the emission, which is the only thing a delay can apply to here (unlike
     * `useTable`, Combobox owns its input value, so there is no controlled value to freeze).
     *
     * Same name and meaning as `useTable({ searchDebounce })` — one spelling for one concept across
     * the library. Open `number` by design (a duration has no closed set); `warnNonNegativeInt`
     * reports a bad one instead of a clamp absorbing it, and `0` is a real answer.
     *
     * @default 0
     */
    searchDebounce?: number;
    /** Show the loading row instead of results (async pending). @default false */
    loading?: boolean;
    /** Copy for the loading row. @default "Loading…" */
    loadingMessage?: React.ReactNode;
    /** Copy for the no-results row. @default "No results found." */
    emptyMessage?: React.ReactNode;
    /** Placeholder shown (`--color-text-quaternary`) when the field is empty. @default "Search…" */
    placeholder?: string;
    /** Start slot: a **node** renders as an icon, a **string** as a muted text affix. Empty by
     *  default — Combobox owns no leading glyph, so a magnifier is `leading={<SearchIcon />}`. */
    leading?: React.ReactNode;
    /** End slot; sits OUTSIDE the chevron/clear, which shift inward. */
    trailing?: React.ReactNode;
    /** Bordered/interactive segment flush to the START edge — a unit, a `<NativeSelect seamless>`, or
     *  an icon `<Button seamless>`. Wrap static content in `<InputAddon>`. @see InputAddon */
    leadingAddon?: React.ReactNode;
    /** Bordered/interactive segment flush to the END edge. @see InputAddon */
    trailingAddon?: React.ReactNode;
    /** Fade the overflowing edge of a long query instead of a hard clip (single-select). @default false */
    scrollFade?: boolean;
    /** `multiple` mode: override a selected value's pill display (else it's read from `options`). */
    renderChip?: (value: string) => ComboboxChip;
    /** Multi-select field layout — the same contract as `Select`: `"tags"` renders one removable
     *  chip per selected value, `"count"` a compact `"N selected"` summary (removal then happens by
     *  unchecking popup rows, and the field keeps its bar height at any selection size).
     *  @default "tags" */
    display?: ComboboxDisplay;
    /** Trailing muted text next to the count (count display only). */
    supportingText?: React.ReactNode;
    /** Row cap for `display="tags"` — the same contract as `TagInput` and `Select`: unset = chips
     *  wrap and the field grows · `1` = one row, scrolling sideways at a fixed bar height ·
     *  `n>1` = wrap into n rows, the excess scrolling vertically. Both scroll modes use an edge fade
     *  rather than a visible scrollbar. */
    maxRows?: number;
    /** Bounded action row(s) pinned under the results — the opinionated replacement for a
     *  free-form footer (create / see-all / manage / bulk / load-more). Rendered in order. */
    actions?: ListboxAction[];
    /** A muted, non-interactive status line pinned in the footer above the actions
     *  (e.g. `"Showing 10 of 240"` — pairs with a "Load more" action). */
    meta?: React.ReactNode;
    /** Let the user COIN a value that isn't in `options` — the "suggest, then create"
     *  field (a Gmail recipient, a new label). A `Create “query”` row is appended after
     *  the matches whenever the trimmed query is non-empty and is not already an option
     *  or a selected value; choosing it selects the query itself as the value and fires
     *  {@link onCreate}. Also turns on `autoHighlight`, so the first match is highlighted
     *  while typing and `Enter` on a query that matches nothing creates it.
     *
     *  For a field with NO suggestions at all (keywords, hand-typed recipients — no list
     *  to filter) use `TagInput`, which is a plain textbox: separators, paste-splitting
     *  and `max`/`allowDuplicates` live there, and it never announces a popup. @default false */
    creatable?: Creatable;
    /** Fires with the freshly coined value the moment a `creatable` row is chosen (before
     *  `onValueChange`). Persist it and push it into `options` so it renders with its real
     *  metadata; without that it still works, displaying the raw value. */
    onCreate?: (value: string) => void;
    /** Copy for the `creatable` row. @default `Create “{query}”` */
    createLabel?: (query: string) => React.ReactNode;
    /** Gate the `creatable` row: return `false` and no row is offered for that query (so
     *  `Enter` cannot coin it either) — e.g. `(q) => /^\S+@\S+\.\S+$/.test(q)` for a
     *  recipient field. @default always creatable */
    validateCreate?: (query: string) => boolean;
    /** Override the component's own copy — the trigger, the clear button, a chip's remove name, the
     *  `creatable` row, and what `placeholder` / `emptyMessage` / the loading line default to. Merges
     *  under `<JenosizeUIProvider labels={{ combobox }}>`; see `docs/i18n-policy.md`. */
    labels?: ComboboxLabels;
}
declare function ComboboxFlat<Value extends string = string, Multiple extends boolean | undefined = false, Creatable extends boolean | undefined = undefined>(props: ComboboxProps<Value, Multiple, Creatable>): React.JSX.Element;
declare namespace ComboboxFlat {
    var displayName: string;
}
/** Data-first, flat-only Combobox: `<Combobox options=… />` renders + filters the
 *  field and popup from data — the entire public API (no compound parts). Async
 *  search via `filter={null}` + `onInputChange`; empty/loading via
 *  `emptyMessage`/`loading`; a pinned action row via `actions`. See
 *  docs/api-policy.md. */
declare const Combobox: typeof ComboboxFlat;

export { Combobox, type ComboboxChip, type ComboboxDisplay, type ComboboxIndicator, type ComboboxIndicatorAlign, type ComboboxOption, type ComboboxProps, type ComboboxRootProps, type ComboboxSize };
