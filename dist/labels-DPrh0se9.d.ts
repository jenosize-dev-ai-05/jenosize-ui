declare const AVATAR_LABELS: {
    /** The verified indicator's accessible name — the one Avatar marker that carries meaning. */
    verified: string;
    /** The `+N` tile's trigger, when the group's overflow opens a list. */
    showMore: (ctx: {
        count: number;
    }) => string;
    /** The `+N` tile itself, which is a `role="img"` and needs a name of its own. */
    overflowCount: (ctx: {
        count: number;
    }) => string;
    /** The overflow list with nothing in it. */
    empty: string;
    /** A revealed avatar that carries no `name`. */
    unknownName: string;
    /** The presence dot's two states — the marker is a dot, so its name is all it says. */
    online: string;
    offline: string;
};
type AvatarLabels = LabelOverrides<typeof AVATAR_LABELS>;

/** The default behind the `dismissLabel` prop — the prop is still the per-instance answer. */
declare const BADGE_LABELS: {
    dismiss: string;
};
type BadgeLabels = LabelOverrides<typeof BADGE_LABELS>;

declare const BREADCRUMB_LABELS: {
    /** The "…" trigger. The English default owns its own `count === 1` branch — a language with a
     *  different plural rule owns the whole function, which is why this is not a string. */
    showHidden: (ctx: {
        count: number;
    }) => string;
};
type BreadcrumbLabels = LabelOverrides<typeof BREADCRUMB_LABELS>;

/** `CloseButton` is what Dialog, AlertDialog, Drawer and Popover render, so this one key names
 *  every overlay's close affordance. The `label` prop remains the per-instance override. */
declare const CLOSE_BUTTON_LABELS: {
    close: string;
};
type CloseButtonLabels = LabelOverrides<typeof CLOSE_BUTTON_LABELS>;

/**
 * Every ctx here carries an **already-formatted** display string (`when`, `time`, `period`),
 * produced by `formatIn` with the resolved locale, timezone and era. A label function never
 * receives a `Date` — formatting is the calendar's decision and translation only reorders words.
 */
declare const CALENDAR_LABELS: {
    /** The grid's landmark name, when the caller gave none. */
    nav: (ctx: {
        period: string;
    }) => string;
    agendaEmpty: string;
    /** VISIBLE — the time grid's all-day row, in the hour gutter. Lowercase, matching the hour labels
     *  beneath it ("9 AM"), and the one string in this scope a user READS rather than hears. */
    allDay: string;
    /** A day cell that cannot take an event. */
    unavailable: (ctx: {
        name: string;
    }) => string;
    /** A time-grid slot button — the same "(unavailable)" suffix, on a name that includes the hour. */
    slot: (ctx: {
        when: string;
        placeable: boolean;
    }) => string;
    /** The week-of-month readout. */
    weekNumber: (ctx: {
        week: number;
    }) => string;
    grabbed: (ctx: {
        title: string;
    }) => string;
    movedTo: (ctx: {
        title: string;
        when: string;
    }) => string;
    nowEndsAt: (ctx: {
        title: string;
        time: string;
    }) => string;
};
type CalendarLabels = LabelOverrides<typeof CALENDAR_LABELS>;

declare const COMBOBOX_LABELS: {
    /** The trigger that opens the list without typing. */
    showOptions: string;
    /** The ✕ that empties the input. */
    clear: string;
    /** A multi-value chip's remove button, named after the value it drops. */
    removeValue: (ctx: {
        label: string;
    }) => string;
    /** The free-text creation row. */
    create: (ctx: {
        query: string;
    }) => string;
    /** Defaults behind the `placeholder`, `emptyMessage` and loading props — each prop still wins. */
    placeholder: string;
    emptyMessage: string;
    loading: string;
};
type ComboboxLabels = LabelOverrides<typeof COMBOBOX_LABELS>;

/**
 * Each segment's accessible name. Untranslated, a DateInput announces "Month, spinbutton" in English
 * inside an otherwise Thai form — the segments are what the user actually focuses, so this is the
 * whole control as far as a screen reader is concerned.
 *
 * `dayPeriod` is a FORMAT rather than prose in many locales; the key exists because some do
 * translate it, and leaving one member of a seven-member table untranslatable is worse than
 * offering it.
 */
declare const DATE_INPUT_LABELS: {
    month: string;
    day: string;
    year: string;
    hour: string;
    minute: string;
    second: string;
    dayPeriod: string;
};
type DateInputLabels = LabelOverrides<typeof DATE_INPUT_LABELS>;

/** One scope for the whole picker family — `DatePicker`, `DateRangePicker` and the two calendars,
 *  which share `picker-shared.tsx`. */
declare const DATE_PICKER_LABELS: {
    /** The trigger's accessible name when the field has no `label`. */
    openCalendar: string;
    openRange: string;
    /** The two typed segments of a range. */
    startDate: string;
    endDate: string;
    /** The confirm footer, shown under `commit="confirm"`. */
    cancel: string;
    apply: string;
    /** Defaults behind the `placeholder` props — each prop still wins. */
    placeholder: string;
    rangePlaceholder: string;
    /** Defaults behind the standalone calendars' `aria-label`. */
    calendarName: string;
    rangeCalendarName: string;
    /**
     * Appended to the trigger's accessible name when the field is required, visually hidden —
     * `aria-required` is illegal on `role="button"`, so the requirement has to travel in the NAME.
     *
     * Deliberately the bare word, NOT the `", required"` that `FIELD_LABELS` and `DROPZONE_LABELS`
     * carry: this converts an existing literal and the pass's rule is that a default is byte-identical
     * to what it replaced. The three spellings SHOULD agree — the comma is a pause a screen reader
     * honours — but changing what a picker announces is a decision, not a conversion.
     */
    required: string;
};
type DatePickerLabels = LabelOverrides<typeof DATE_PICKER_LABELS>;

declare const DROPZONE_LABELS: {
    /** The bright half of the prompt — a real `<button>`, which is why it is its own key. */
    clickToUpload: string;
    /**
     * The muted remainder of the same sentence.
     *
     * The two halves are ONE sentence split across an element boundary for styling, and the styled
     * action always comes first. A language that cannot keep that order sets `clickToUpload` to the
     * whole phrase and `dragAndDrop` to `""` (or the reverse) — deliberately a documented workaround
     * rather than a third "whole sentence" key, because interpolating a styled NODE would mean a ctx
     * carrying markup, which this layer does not do.
     */
    dragAndDrop: string;
    /** Appended to the zone's accessible name when the field is required. */
    required: string;
};
type DropzoneLabels = LabelOverrides<typeof DROPZONE_LABELS>;
declare const FILE_LIST_LABELS: {
    /** The three status words, visible beside each row's glyph. */
    statusUploading: string;
    statusComplete: string;
    statusFailed: string;
    /** The row affordance's verb, which also composes into its accessible name. */
    cancel: string;
    remove: string;
    /** The retry link under a failed row. */
    retry: string;
    /** The fallback failure line, when the upload reported no error of its own. */
    uploadFailed: string;
    /** A bare "Remove" makes a five-row list announce five identical buttons, so the file's name is
     *  part of the name. */
    actionForFile: (ctx: {
        verb: string;
        name: string;
    }) => string;
    /** The progress bar's name while a row uploads. */
    uploading: (ctx: {
        name: string;
    }) => string;
};
type FileListLabels = LabelOverrides<typeof FILE_LIST_LABELS>;

/**
 * The Field frame's own copy. It lives on `FieldFrame` / `FieldGroupFrame`, so ONE table serves all
 * 14 Field controls — this is deliberately NOT a per-control `labels` prop, because the frame-parity
 * contract (AGENTS §6) is about the shared frame PROPS and this string is the frame's own.
 */
declare const FIELD_LABELS: {
    /** Appended to a required control's accessible name, visually hidden. Leading comma included:
     *  it is a name FRAGMENT ("Email, required"), not a sentence. */
    required: string;
};
type FieldLabels = LabelOverrides<typeof FIELD_LABELS>;

declare const HEADER_NAVIGATION_LABELS: {
    /** The mobile drawer trigger's tooltip, which is also its accessible name. */
    openNavigation: string;
    /** The brand lockup, which is a link with a logo inside and therefore no text of its own. */
    homepage: string;
};
type HeaderNavigationLabels = LabelOverrides<typeof HEADER_NAVIGATION_LABELS>;

/** The password reveal toggle, whose name flips with state — it names the ACTION, not the state. */
declare const INPUT_LABELS: {
    showPassword: string;
    hidePassword: string;
};
type InputLabels = LabelOverrides<typeof INPUT_LABELS>;

declare const KANBAN_BOARD_LABELS: {
    expandColumn: string;
    collapseColumn: string;
    /** The per-column overflow menu's trigger tooltip. */
    columnActions: string;
    /** The fallback behind a column's own `emptyMessage`. */
    emptyColumn: string;
    loadMore: string;
    loading: string;
    loadFailed: string;
    grabbed: (ctx: {
        label: string;
    }) => string;
    /**
     * The cursor's position, as a FRAGMENT composed into three other messages.
     *
     * It stays a separate key precisely because it is a fragment: a translation that reorders
     * "lane, column, position N of M" cannot do so if the phrase is baked into its three callers.
     * The ctx carries already-resolved display titles, never board internals.
     */
    positionText: (ctx: {
        lane?: string;
        column: string;
        index: number;
        total: number;
    }) => string;
    position: (ctx: {
        label: string;
        position: string;
    }) => string;
    dropped: (ctx: {
        label: string;
        position: string;
    }) => string;
    cancelled: (ctx: {
        label: string;
        column: string;
    }) => string;
    /** The COLUMN reorder (Alt+←/→ on a header), announced through the same one status region. */
    columnMoved: (ctx: {
        column: string;
        index: number;
        total: number;
    }) => string;
    /**
     * Every card's `aria-describedby` — the longest single sentence the board speaks, and the last one
     * still hard-coded. It hid in a module `const`, which is a shape no gate rule matches, behind a
     * `sr-only` the line-scoped `sr-only` rule could not see across.
     */
    grabHint: string;
    /**
     * `aria-roledescription` — spoken IN PLACE OF the role, so an untranslated value leaves a screen
     * reader with no fallback at all. Three of them, and the gate had no rule for the attribute.
     */
    roleBoard: string;
    roleColumn: string;
    roleCard: string;
};
type KanbanBoardLabels = LabelOverrides<typeof KANBAN_BOARD_LABELS>;

/** The stepper's two affordances. Both increment buttons (the ±  pair and the chevron stack) share
 *  one name — they are the same action drawn twice, and a screen reader should not learn two. */
declare const NUMBER_INPUT_LABELS: {
    decrease: string;
    increase: string;
};
type NumberInputLabels = LabelOverrides<typeof NUMBER_INPUT_LABELS>;

declare const PAGINATION_LABELS: {
    /** The `<nav>` landmark. */
    nav: string;
    /** VISIBLE — the readout word before the page number. */
    page: string;
    /**
     * VISIBLE — the words AFTER the page number, carrying the total: `Page` [3] `of 12`.
     *
     * Two keys bracketing the number rather than one whole-sentence key, because under `goto` the
     * middle of that sentence is an `<input>`. A label returns a STRING, so it cannot wrap a node —
     * the field has to sit between two labels. Thai keeps the same order (`หน้า` 3 `จาก 12`), so the
     * bracket is a fit here and not a compromise; a language that puts the total first would need
     * this pair rethought, and the existing `page` key already carried that constraint.
     */
    ofTotal: (ctx: {
        total: number;
    }) => string;
    /** The jump input's accessible name. */
    goToPage: string;
    /** Each numbered button. */
    pageNumber: (ctx: {
        page: number;
    }) => string;
    /** VISIBLE and also the select's accessible name — one key, both sites, because they are one
     *  phrase and a translation that split them would be saying two things. */
    rowsPerPage: string;
    /**
     * VISIBLE — the result count beside the pager.
     *
     * `formatted` arrives already locale-grouped (`"1,204"`), because formatting is the component's
     * decision and a translator must never have to reimplement `toLocaleString`. `count` is the raw
     * number, there for a plural rule: English owns its own two-form branch here, so a language with
     * three forms overrides the whole function rather than fighting a hard-coded `s`.
     */
    results: (ctx: {
        count: number;
        formatted: string;
    }) => string;
    first: string;
    previous: string;
    next: string;
    last: string;
};
type PaginationLabels = LabelOverrides<typeof PAGINATION_LABELS>;

/** The two validation sentences the control writes itself. Both already have per-instance props
 *  (`brandError` / `luhnError`); this is what those props default to. */
declare const PAYMENT_INPUT_LABELS: {
    brandError: string;
    luhnError: string;
};
type PaymentInputLabels = LabelOverrides<typeof PAYMENT_INPUT_LABELS>;

/**
 * `Select`'s one authored string.
 *
 * Small, and that is the point: `Select` was one of two Field controls with no scope at all, so an app
 * could configure `Combobox`'s and `DatePicker`'s placeholder app-wide and then had to pass
 * `<Select placeholder>` at every call site to reach the same word. A scope with one key is cheaper
 * than that asymmetry.
 */
declare const SELECT_LABELS: {
    /** Default behind the `placeholder` prop — the caller's own prop still wins. */
    placeholder: string;
};
type SelectLabels = LabelOverrides<typeof SELECT_LABELS>;

/** The rail's collapse toggle. The `<nav>` landmark's own name is already an `aria-label` prop
 *  (defaulting to "Main") and stays there — a landmark name is the app's, not the library's. */
declare const SIDEBAR_NAVIGATION_LABELS: {
    expand: string;
    collapse: string;
};
type SidebarNavigationLabels = LabelOverrides<typeof SIDEBAR_NAVIGATION_LABELS>;

/**
 * One scope for the whole table family — `Table.tsx`, `cells.tsx`, `toolbar.tsx` and `cards.tsx`.
 * `<Table>` resolves it once and threads the reader down as a prop, so an override lands everywhere
 * at once and the sub-files never re-resolve (there is no table context to hang it on).
 */
declare const TABLE_LABELS: {
    selectAll: string;
    selectRow: string;
    /** The selection column's header, visually hidden. */
    selectColumn: string;
    /** The expansion column's header, visually hidden. */
    expandColumn: string;
    /** The row-actions column's header, visually hidden. */
    actionsColumn: string;
    expandRow: string;
    collapseRow: string;
    /** A column header's help tooltip trigger. */
    columnInfo: (ctx: {
        header: string;
    }) => string;
    /** The column-visibility trigger in the toolbar. */
    columns: string;
    /** The fallback name for a row-action slot that brought none. */
    rowActions: string;
    /** The confirmation dialog's DISMISS button. Its sibling `confirmLabel` is per action (the verb
     *  belongs to the deed — "Delete", "Revoke"), but "stop" is one word for the whole app, so it
     *  lives here and a per-action `cancelLabel` still wins. */
    cancel: string;
    emptyTitle: string;
    emptyDescription: string;
    emptyFilteredTitle: string;
    emptyFilteredDescription: string;
    /** The filtered-empty description when a SEARCH is what emptied it — the query is quoted back. */
    emptySearch: (ctx: {
        query: string;
    }) => string;
    clearFilters: string;
    errorDescription: string;
    errorRetry: string;
    /** Default behind `search.placeholder` / `search.label`. */
    search: string;
    /** LIVE REGION. The English default owns its own plural branch — a language with three forms
     *  owns the whole function, and `Intl.PluralRules` belongs to the app. */
    selectionCount: (ctx: {
        count: number;
    }) => string;
    /** LIVE REGION, announced only after a selection has been made and then cleared. */
    selectionCleared: string;
    removeFilter: (ctx: {
        label: string;
    }) => string;
    filterMin: (ctx: {
        label: string;
    }) => string;
    filterMax: (ctx: {
        label: string;
    }) => string;
    /**
     * The SIGHTED half of those same two inputs. They were the tell that the gate had no
     * `placeholder` rule: both `aria-label`s above went through this table while the placeholder a
     * sighted user actually reads sat beside them as a literal.
     */
    filterMinPlaceholder: string;
    filterMaxPlaceholder: string;
    filterFrom: (ctx: {
        label: string;
    }) => string;
    filterTo: (ctx: {
        label: string;
    }) => string;
    sortBy: string;
    /** The "no sort" option in the card-mode sort select. */
    sortNone: string;
};
type TableLabels = LabelOverrides<typeof TABLE_LABELS>;

declare const TAG_LABELS: {
    /** Names the remove button after the tag it removes, so a row of five is five distinct names. */
    remove: (ctx: {
        label: string;
    }) => string;
    /** The fallback when the tag's children are a node, which has no text to name it with. */
    removeGeneric: string;
};
type TagLabels = LabelOverrides<typeof TAG_LABELS>;

/**
 * One scope for both spellings of the control — `TagInput` and `TagInputOuter` — which is the whole
 * reason it is a scope rather than two defaults. The literal was written twice, once per file, so a
 * caller wanting a different word had to pass `placeholder` at every call site of BOTH.
 */
declare const TAG_INPUT_LABELS: {
    /** Default behind the `placeholder` prop — the caller's own prop still wins. */
    placeholder: string;
};
type TagInputLabels = LabelOverrides<typeof TAG_INPUT_LABELS>;

declare const TOAST_LABELS: {
    /** The close affordance on every toast. */
    dismiss: string;
    /** The viewport landmark. A secondary viewport names its corner so two regions are tellable
     *  apart; the ctx carries the raw `position`, and the space-separated rendering is this default's
     *  decision, not the caller's. */
    region: (ctx: {
        position: string;
        primary: boolean;
    }) => string;
};
type ToastLabels = LabelOverrides<typeof TOAST_LABELS>;

declare const TREE_LABELS: {
    /** The default behind the `emptyMessage` prop. */
    emptyMessage: string;
    /** The OTHER empty state: "nothing matched" and "there is nothing here" are different sentences. */
    noMatches: (ctx: {
        query: string;
    }) => string;
    /** A branch whose lazy children failed to load, and the button beside it. */
    loadError: string;
    retry: string;
    /** The name a moved node falls back to when its label is a node, not a string. */
    itemFallback: string;
    /**
     * The reorder live region.
     *
     * The ctx carries the raw `position` union, not an English preposition — a translation should not
     * have to parse `"into"`, so the position → verb mapping is this default's job.
     */
    moved: (ctx: {
        name: string;
        position: "child" | "before" | "after";
        target: string;
    }) => string;
    /** The same move with no named target. */
    movedRoot: (ctx: {
        name: string;
    }) => string;
};
type TreeLabels = LabelOverrides<typeof TREE_LABELS>;

/**
 * The form layer's authored CHROME copy.
 *
 * Deliberately separate from `src/form/messages.tsx`, which is not the same thing under a different
 * name: that file holds VALIDATION copy, keyed by rule ("required", "minLength"), and it shipped this
 * exact cascade before `src/lib/labels.ts` generalised it. What lives here is the furniture — a row's
 * remove button, an array's add button, a file field's trigger and its empty text — none of which is
 * a rule name and none of which had anywhere to go.
 *
 * These were unreachable for a different reason than the components': the gate's scan root was
 * `src/components`, so the whole `jenosize-ui/form` subpath was never read at all. A scan root is a
 * claim about coverage, and that one quietly excluded a public entry point.
 */
declare const FORM_LABELS: {
    /** `FormArray`'s per-row remove button, when it renders icon-only and has no visible text. */
    removeRow: string;
    /** Default behind `FormArray`'s `addLabel` prop — the caller's own prop still wins. */
    addRow: string;
    /** Defaults behind `Form.FileInput`'s `buttonLabel` / `placeholder` props — each prop still wins. */
    uploadButton: string;
    filePlaceholder: string;
};
type FormLabels = LabelOverrides<typeof FORM_LABELS>;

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
type Label<Ctx = void> = [Ctx] extends [void] ? string : (ctx: Ctx) => string;
/** The shape every component's defaults table satisfies. */
type LabelTable = Record<string, string | ((ctx: never) => string)>;
/**
 * A component's table as the CALLER may override it — every key optional, and a key that takes a
 * ctx also accepts a plain constant string (a language that does not need the interpolation should
 * not have to write `() => "…"`).
 */
type LabelOverrides<T extends LabelTable> = {
    [K in keyof T]?: T[K] extends (ctx: infer C) => string ? string | ((ctx: C) => string) : string;
};
/**
 * Every scope the app can override, keyed by component.
 *
 * These are **type-only** imports — erased at build, so naming all 22 scopes here costs no runtime
 * import and cannot drag a component into a bundle that did not ask for it.
 */
interface LibraryLabels {
    avatar?: AvatarLabels;
    badge?: BadgeLabels;
    breadcrumb?: BreadcrumbLabels;
    calendar?: CalendarLabels;
    chart?: ChartLabels;
    closeButton?: CloseButtonLabels;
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
    numberInput?: NumberInputLabels;
    pagination?: PaginationLabels;
    paymentInput?: PaymentInputLabels;
    select?: SelectLabels;
    sidebarNavigation?: SidebarNavigationLabels;
    tagInput?: TagInputLabels;
    table?: TableLabels;
    tag?: TagLabels;
    toast?: ToastLabels;
    tree?: TreeLabels;
}

/** One scope for all six charts — they share `ChartFrame`, so they share the sentence it renders
 *  in place of a plot. The per-instance `emptyMessage` prop still wins. */
declare const CHART_LABELS: {
    empty: string;
};
type ChartLabels = LabelOverrides<typeof CHART_LABELS>;

export type { AvatarLabels as A, BadgeLabels as B, ChartLabels as C, DateInputLabels as D, FieldLabels as F, HeaderNavigationLabels as H, InputLabels as I, KanbanBoardLabels as K, Label as L, NumberInputLabels as N, PaginationLabels as P, SelectLabels as S, TableLabels as T, BreadcrumbLabels as a, CalendarLabels as b, CloseButtonLabels as c, ComboboxLabels as d, DatePickerLabels as e, DropzoneLabels as f, FileListLabels as g, LabelOverrides as h, LibraryLabels as i, PaymentInputLabels as j, SidebarNavigationLabels as k, TagLabels as l, ToastLabels as m, TreeLabels as n, TagInputLabels as o };
