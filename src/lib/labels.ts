/**
 * The ONE place the library decides what its own copy says.
 *
 * **Why this is a shared layer and not 108 props.** Twenty-two components author user-facing text
 * the caller never passes in — `aria-label="Select row"`, a `sr-only` "Actions", the live region's
 * `"Move cancelled. Card returned to Backlog."`. A Thai app could restyle every pixel of this
 * library and still ship an English screen reader, because none of that text has a way in.
 *
 * **This is not a new mechanism.** `src/form/messages.tsx` already solved it for validation copy,
 * and its header states the rule: ONE key space, TWO scopes that cascade like CSS, app-level IS
 * i18n and field-level IS the one-off. This generalises that from 24 rule names to the whole
 * library:
 *
 *     instance `labels` prop  →  <JenosizeUIProvider labels={…}>  →  the built-in English default
 *
 * **Three things it deliberately does NOT do.**
 *
 * 1. **It does not hold a central defaults registry.** A `DEFAULT_LABELS` importing all 22
 *    components would make `import { Badge }` pull in Table, Calendar and the whole board —
 *    `pnpm treeshake:check` exists to catch exactly that. So a component passes its OWN defaults
 *    in, and the context carries only the caller's plain nested object, which imports nothing.
 * 2. **It does not translate.** There is no `th` bundle here and never will be; the library ships
 *    English defaults and a seam, and the app feeds it from whatever i18n runtime it already has.
 * 3. **It does not replace content props.** `placeholder`, `emptyMessage`, `label`, `aria-label`
 *    are per-instance CONTENT and still win — a label table only supplies what they fall back to.
 *
 * The guarantee that makes it safe to adopt: **every built-in default is byte-identical to the
 * literal it replaced**, so a provider that is not mounted renders exactly what shipped before this
 * layer existed. Same DOM, same accessible names, same pixels.
 */

import * as React from "react";

import { devWarn } from "./dev-warn";

import type { AvatarLabels } from "../components/avatar/labels";
import type { BadgeLabels } from "../components/badge/labels";
import type { BreadcrumbLabels } from "../components/breadcrumb/labels";
import type { CloseButtonLabels } from "../components/button/labels";
import type { CalendarLabels } from "../components/calendar/labels";
import type { CarouselLabels } from "../components/carousel/labels";
import type { ChartLabels } from "../components/chart/labels";
import type { ColorPickerLabels } from "../components/color-picker/labels";
import type { ComboboxLabels } from "../components/combobox/labels";
import type { MapLabels } from "../components/data-map/labels";
import type { DateInputLabels } from "../components/date-input/labels";
import type { DatePickerLabels } from "../components/date-picker/labels";
import type { DropzoneLabels, FileListLabels } from "../components/dropzone/labels";
import type { FieldLabels } from "../components/field/labels";
import type { HeaderNavigationLabels } from "../components/header-navigation/labels";
import type { InputLabels } from "../components/input/labels";
import type { KanbanBoardLabels } from "../components/kanban-board/labels";
import type { NumberInputLabels } from "../components/number-input/labels";
import type { PaginationLabels } from "../components/pagination/labels";
import type { PaymentInputLabels } from "../components/payment-input/labels";
import type { QrCodeLabels } from "../components/qr-code/labels";
import type { RichTextEditorLabels } from "../components/rich-text-editor/labels";
import type { SelectLabels } from "../components/select/labels";
import type { SidebarNavigationLabels } from "../components/sidebar-navigation/labels";
import type { SliderLabels } from "../components/slider/labels";
import type { TableLabels } from "../components/table/labels";
import type { TagLabels } from "../components/tag/labels";
import type { TagInputLabels } from "../components/tag-input/labels";
import type { ToastLabels } from "../components/toast/labels";
import type { TreeLabels } from "../components/tree/labels";
import type { FormLabels } from "../form/labels";

/* ------------------------------------------------------------------ the value type */

/**
 * A translatable string.
 *
 * `Ctx` is `void` for the ~77 fixed keys ("Select row") and an object for the ~31 that interpolate
 * caller data (`` `About ${header}` ``). Deliberately the same shape as `FormMessage` — a plain
 * string where a string is enough, a function where the sentence has a hole in it.
 *
 * **A ctx always carries already-FORMATTED display strings**, never a `Date`, a node or a domain
 * object. Formatting is the component's decision (it owns the locale, the timezone and the era);
 * the label function only reorders words. A translator must never have to reimplement `formatIn`.
 */
export type Label<Ctx = void> = [Ctx] extends [void] ? string : (ctx: Ctx) => string;

/** The shape every component's defaults table satisfies. */
export type LabelTable = Record<string, string | ((ctx: never) => string)>;

/**
 * A component's table as the CALLER may override it — every key optional, and a key that takes a
 * ctx also accepts a plain constant string (a language that does not need the interpolation should
 * not have to write `() => "…"`).
 */
export type LabelOverrides<T extends LabelTable> = {
  [K in keyof T]?: T[K] extends (ctx: infer C) => string ? string | ((ctx: C) => string) : string;
};

/**
 * What `useLabels` hands back: the same shape as the defaults table, with every override already
 * folded in and every ctx key normalised to a function. So a component reads a fixed key as a
 * property (`t.selectRow`) and an interpolated one as a call (`t.columnInfo({ header })`) — no
 * key-name string is repeated at the call site, which is what keeps the table and its uses in sync
 * under rename.
 */
export type LabelReader<T extends LabelTable> = { readonly [K in keyof T]: T[K] };

/* ------------------------------------------------------------------ the app-wide table */

/**
 * Every scope the app can override, keyed by component.
 *
 * These are **type-only** imports — erased at build, so naming all 22 scopes here costs no runtime
 * import and cannot drag a component into a bundle that did not ask for it.
 */
export interface LibraryLabels {
  avatar?: AvatarLabels;
  badge?: BadgeLabels;
  breadcrumb?: BreadcrumbLabels;
  calendar?: CalendarLabels;
  carousel?: CarouselLabels;
  chart?: ChartLabels;
  closeButton?: CloseButtonLabels;
  colorPicker?: ColorPickerLabels;
  combobox?: ComboboxLabels;
  dateInput?: DateInputLabels;
  datePicker?: DatePickerLabels;
  dropzone?: DropzoneLabels;
  field?: FieldLabels;
  form?: FormLabels;
  fileList?: FileListLabels;
  headerNavigation?: HeaderNavigationLabels;
  input?: InputLabels;
  kanbanBoard?: KanbanBoardLabels;
  map?: MapLabels;
  numberInput?: NumberInputLabels;
  pagination?: PaginationLabels;
  paymentInput?: PaymentInputLabels;
  qrCode?: QrCodeLabels;
  richTextEditor?: RichTextEditorLabels;
  select?: SelectLabels;
  sidebarNavigation?: SidebarNavigationLabels;
  slider?: SliderLabels;
  tagInput?: TagInputLabels;
  table?: TableLabels;
  tag?: TagLabels;
  toast?: ToastLabels;
  tree?: TreeLabels;
}

/** Read by {@link useLabels}. Exported for the provider that publishes it, nothing else. */
export const LabelsContext = React.createContext<LibraryLabels | undefined>(undefined);

if (process.env.NODE_ENV !== "production") LabelsContext.displayName = "JenosizeUILabelsContext";

/* ------------------------------------------------------------------ resolution */

/**
 * Normalise ONE key against its default.
 *
 * The interesting case is a ctx key overridden with a constant string: a language that does not
 * need the interpolation writes `selectionCount: "เลือกแล้ว"`, and the component still calls it.
 * Wrapping here means every call site can call unconditionally — a `typeof` test at 31 call sites
 * is 31 chances to forget one.
 */
function resolveOne(scope: string, key: string, fallback: unknown, override: unknown): unknown {
  if (override === undefined) return fallback;
  if (typeof fallback === "function") return typeof override === "function" ? override : () => override;
  if (typeof override === "string") return override;
  // A function where the table declares a plain string has no ctx to receive, so calling it would
  // be a guess. Report it and keep English rather than render `[object Function]`.
  devWarn(`labels.${scope}.${key} must be a string — a function was given for a key that takes no context. Ignored.`);
  return fallback;
}

/**
 * Resolve one component's labels: its own defaults, under the app-wide table, under the instance's
 * `labels` prop.
 *
 * ```tsx
 * const t = useLabels("table", TABLE_LABELS, labels);
 * t.selectRow;                     // "Select row"
 * t.columnInfo({ header: "Email" }); // "About Email"
 * ```
 *
 * `defaults` is an argument rather than a lookup so this file never imports a component — see the
 * tree-shaking note in the header.
 */
export function useLabels<S extends keyof LibraryLabels, T extends LabelTable>(scope: S, defaults: T, local: LabelOverrides<T> | undefined): LabelReader<T> {
  const app = React.useContext(LabelsContext)?.[scope] as LabelOverrides<T> | undefined;
  return React.useMemo(() => {
    if (app === undefined && local === undefined) return defaults as LabelReader<T>;
    const merged: Record<string, unknown> = {};
    for (const [key, fallback] of Object.entries(defaults)) {
      const override = (local as Record<string, unknown> | undefined)?.[key] ?? (app as Record<string, unknown> | undefined)?.[key];
      merged[key] = resolveOne(scope, key, fallback, override);
    }
    return merged as LabelReader<T>;
  }, [scope, defaults, app, local]);
}

/**
 * Republish ONE scope for a subtree, so parts rendered several levels down — or through a portal —
 * resolve the same copy without a prop thread.
 *
 * Two components need this and they are the two whose visible parts are not their own children:
 * `ToastProvider` (a card lives inside `BaseToast.Portal`, three levels below) and `Combobox` (its
 * trigger, clear, loading and create rows are separate internal components inside a popup portal).
 * Everywhere else, `labels` reaches its call site as an argument and this is unnecessary.
 */
export function usePublishedLabels<S extends keyof LibraryLabels>(scope: S, local: LibraryLabels[S]): LibraryLabels | undefined {
  const outer = React.useContext(LabelsContext);
  return React.useMemo(() => (local === undefined ? outer : mergeLabels(outer, { [scope]: local } as LibraryLabels)), [outer, scope, local]);
}

/**
 * Merge a nested labels table under an outer one, per scope.
 *
 * Nested providers compose the way `FormMessages` does — an inner one overrides only the keys it
 * declares, and a scope it never mentions passes through untouched. Used by the provider only.
 */
export function mergeLabels(outer: LibraryLabels | undefined, inner: LibraryLabels | undefined): LibraryLabels | undefined {
  if (outer === undefined) return inner;
  if (inner === undefined) return outer;
  const merged: Record<string, unknown> = { ...outer };
  for (const [scope, table] of Object.entries(inner)) {
    const before = merged[scope];
    merged[scope] = before === undefined ? table : { ...(before as object), ...(table as object) };
  }
  return merged as LibraryLabels;
}
