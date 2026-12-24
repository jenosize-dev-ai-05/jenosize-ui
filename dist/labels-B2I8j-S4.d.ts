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

declare const CAROUSEL_LABELS: {
    /** The region's `aria-roledescription`. A screen reader reads it after the name, so a site that
     *  ships a Thai UI says "แกลเลอรี" rather than the English word. */
    roleDescription: string;
    /** Each slide's `aria-roledescription`. */
    slideRoleDescription: string;
    previous: string;
    next: string;
    /**
     * The live region's text, and each slide's fallback accessible name.
     *
     * `index` is 1-based and `total` is the slide count — both already decided by the component, which
     * is what a ctx carries: formatted display values, never an engine index. A language that puts the
     * total first overrides the whole function rather than fighting the word order.
     */
    slideOf: (ctx: {
        index: number;
        total: number;
    }) => string;
    /** Each indicator button, and each thumbnail. Deliberately not just "Slide 3" — the position is the
     *  whole information a dot carries, and "3" alone does not say how far there is to go. */
    goToSlide: (ctx: {
        index: number;
        total: number;
    }) => string;
    /**
     * Each indicator button once one press moves SEVERAL slides — `slides.perView > 1` or `step > 1`.
     *
     * A second key rather than a re-numbered `goToSlide`, because the component now has two countable
     * things and they do not agree: the pips count PAGES (four items three-per-view is two pages, and
     * `containScroll: "trimSnaps"` is what drops the third), while the thumbnail strip stays one thumb
     * per SLIDE — a picture of slide 3 is not a picture of page 2. `goToSlide` keeps the strip and every
     * ungrouped carousel's pips, so the default English of a one-slide-per-view carousel is unchanged.
     */
    goToPage: (ctx: {
        index: number;
        total: number;
    }) => string;
    /** The indicator strip's group name. */
    slides: string;
    /** The thumbnail strip's group name. */
    thumbnails: string;
    /** The autoplay toggle, whose LABEL is the state (there is no `aria-pressed` — a toggle that
     *  changes both announces twice). */
    pause: string;
    play: string;
    /** Announced when the toggle is used. */
    paused: string;
    playing: string;
};
type CarouselLabels = LabelOverrides<typeof CAROUSEL_LABELS>;

/**
 * Every string the colour family authors on the caller's behalf.
 *
 * Almost all of it is an accessible name or a live value readout — the half of a picker a sighted
 * user never sees and a screen-reader user has nothing BUT. The value texts are `Label<Ctx>`
 * functions rather than a `{token}` grammar, and their ctx carries already-FORMATTED display strings
 * (`"62%"`, `"259"`), never numbers: rounding and percent notation are the component's decision, and
 * the label only reorders words.
 */
declare const COLOR_PICKER_LABELS: {
    /** The saturation plane, and the two tracks. */
    area: string;
    hue: string;
    alpha: string;
    /** A track that edits opacity as its OWN subject rather than as a colour's channel. */
    opacity: string;
    /** The Solid / Gradient strip. A single mode renders no strip, so these appear together. */
    mode: string;
    solid: string;
    gradient: string;
    /** The value row. */
    format: string;
    value: string;
    alphaPercent: string;
    eyedropper: string;
    /** `<ColorInput>` — the bar, and the staged footer under `commit="confirm"`. */
    placeholder: string;
    openPicker: string;
    required: string;
    cancel: string;
    apply: string;
    /** The gradient body: the direction area, the type row, and the stop list. */
    direction: string;
    gradientType: string;
    typeLinear: string;
    typeRadial: string;
    typeAngular: string;
    typeDiamond: string;
    reverse: string;
    stops: string;
    stopRail: string;
    addStop: string;
    stopOffset: string;
    /** Each endpoint handle and each rail thumb names the stop it moves. */
    stopAt: (c: {
        percent: string;
    }) => string;
    removeStop: (c: {
        percent: string;
    }) => string;
    /** The swatch grid and its header. */
    saved: string;
    add: string;
    swatches: string;
    emptyPalette: string;
    gradientSwatches: string;
    emptyGradients: string;
    areaValue: (c: {
        saturation: string;
        brightness: string;
    }) => string;
    hueValue: (c: {
        degrees: string;
    }) => string;
    alphaValue: (c: {
        percent: string;
    }) => string;
    swatch: (c: {
        color: string;
    }) => string;
    addSwatch: (c: {
        color: string;
    }) => string;
    gradientSwatch: (c: {
        gradient: string;
    }) => string;
    addGradientSwatch: (c: {
        gradient: string;
    }) => string;
};
type ColorPickerLabels = LabelOverrides<typeof COLOR_PICKER_LABELS>;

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
 * Every user-facing string the map authors that the caller never passes in.
 *
 * AGENTS §4: the library never owns the words. Each default here is the exact English it would
 * otherwise have been hard-coded as, reachable through the same two composing layers as everything
 * else — an app-wide `<JenosizeUIProvider labels={{ map: {…} }}>` and a per-instance `labels` prop,
 * which wins because it is the more specific statement.
 *
 * **Per-instance CONTENT is not a label and stays a prop.** A layer's `label`, a `MapLevel.label`
 * (จังหวัด / อำเภอ / ตำบล), a `MapCategory.label` and `renderPopup`'s output are the caller's own
 * words and win outright. What lives here is the chrome: the region's name, the controls, the states,
 * the legend's own words, and the announcements a screen-reader user needs because the canvas says
 * nothing.
 *
 * **A ctx carries already-FORMATTED strings** — `count: string`, never `count: number`. The component
 * owns locale and number formatting; the label only reorders words, because a `{token}` grammar
 * cannot express a plural and `Intl.PluralRules` belongs to the app.
 *
 * ## D4 — the engine's own strings are in here too
 *
 * `10-corrections.md` C1 found the hole: MapLibre ships `MapOptions.locale`, a patch table of 26
 * namespaced UI strings, and we never passed it — so `Marker.Title` and the cooperative-gesture help
 * text rendered **English from inside the contained engine adapter, where `pnpm i18n:check` cannot
 * see**. A Thai app showed a Thai UI with an English "Map marker" on every pin. The `engineLocale`
 * group below is what closes it; `style.ts` threads it into the constructor.
 */
declare const MAP_LABELS: {
    /** The map region's accessible name, when the caller gives no `aria-label`. */
    region: string;
    /** `aria-roledescription` on the region — a screen reader reads it after the name, so a Thai UI
     *  says "แผนที่" instead of the English word. */
    roleDescription: string;
    zoomIn: string;
    zoomOut: string;
    resetView: string;
    /** Frame everything currently drawn. R5 §A — ~84% of the canvas was empty and there was no way to
     *  say "fill the frame". */
    fitToData: string;
    fullscreen: string;
    exitFullscreen: string;
    scaleBar: string;
    /** The button that leaves the current level. Distinct from a browser "back". */
    drillUp: string;
    /**
     * The ROOT crumb — the whole dataset, before any drill.
     *
     * Its own key because the root frame has no `parentLabel` by construction (nothing was drilled
     * INTO to reach it), and the trail borrowed `labels.legend` for the fallback — so the first crumb
     * of every drill on every map read the word **"Legend"**.
     */
    drillRoot: string;
    /** A crumb that is a real destination. `level` is the caller's own word for it. */
    drillTo: (ctx: {
        level: string;
    }) => string;
    layers: string;
    showLayer: (ctx: {
        layer: string;
    }) => string;
    hideLayer: (ctx: {
        layer: string;
    }) => string;
    /** The kind's own word, used when a layer has no `label` of its own. */
    kindChoropleth: string;
    kindPoints: string;
    kindHeatmap: string;
    kindLines: string;
    kindAreas: string;
    kindRaster: string;
    /** The popup's own close button. It used to be an `sr-only` "×", so a mouse user had a card and no
     *  visible way to dismiss it. */
    closePopup: string;
    play: string;
    pause: string;
    timeFrame: string;
    loading: string;
    /** Shown when WebGL is unavailable — a permanent state, so it must not offer a retry. */
    unsupported: string;
    loadError: string;
    retry: string;
    /** No feature joined at all: the geometry loaded and nothing matched. Usually a `joinOn` mismatch,
     *  which is why the wording points at the data rather than at the network. */
    empty: string;
    legend: string;
    /** The collapse toggle — `legend="collapsed"` only; no other form folds. */
    showLegend: string;
    hideLegend: string;
    /** A section heading in a STACKED legend — with N layers, "Legend" no longer identifies a ramp. */
    legendFor: (ctx: {
        layer: string;
    }) => string;
    /**
     * The `no data` swatch.
     *
     * Load-bearing, not decoration: without it a reader has no way to tell an unjoined region from a
     * region whose value is genuinely `0`, which is the classic choropleth lie.
     */
    noData: string;
    /** A class whose range is a single value — every feature in it shares one number. */
    binExact: (ctx: {
        value: string;
    }) => string;
    /** A class's range. `from`/`to` arrive ALREADY FORMATTED. */
    binRange: (ctx: {
        from: string;
        to: string;
    }) => string;
    /** The topmost class, which is open-ended. */
    binFrom: (ctx: {
        from: string;
    }) => string;
    /** The denominator, carried into the legend. R3 row 21: a rate whose base is not stated lies. */
    rateSuffix: (ctx: {
        per: string;
    }) => string;
    /** A density surface has no classes, so its legend is a gradient with two ends. */
    heatLow: string;
    heatHigh: string;
    /**
     * A cluster bubble's accessible name. `count` arrives ALREADY FORMATTED — see the header.
     */
    clusterOf: (ctx: {
        count: string;
    }) => string;
    /** The list that IS the accessible rendering of a point layer. */
    markerList: string;
    /** The whole projection's heading, when it is shown rather than `sr-only`. */
    tableHeading: string;
    /** One section per layer. `kind` is already the localised word from the `kind*` keys above. */
    layerSection: (ctx: {
        layer: string;
        kind: string;
    }) => string;
    /** The accessible table's caption. Layer-qualified AND level-qualified: with N layers "Provinces"
     *  no longer identifies which table this is. */
    tableCaption: (ctx: {
        layer: string;
        level: string;
    }) => string;
    tableRegionColumn: string;
    tableValueColumn: string;
    tableCategoryColumn: string;
    /** Above the budget, a section summarises instead of enumerating — see `text-alternative.tsx`. */
    summaryOf: (ctx: {
        count: string;
        layer: string;
    }) => string;
    rangeOf: (ctx: {
        from: string;
        to: string;
    }) => string;
    topN: (ctx: {
        n: string;
    }) => string;
    showAllRows: (ctx: {
        count: string;
    }) => string;
    /** A layer the reader has switched OFF. Rendered `hidden`, not `sr-only`: it is genuinely not being
     *  shown, and the two spellings mean different things. */
    hiddenLayer: (ctx: {
        layer: string;
    }) => string;
    /** Imagery has no data to project, and claiming otherwise is a false green. */
    rasterOnly: (ctx: {
        layer: string;
    }) => string;
    /** A density surface has no features to enumerate. */
    densityOnly: (ctx: {
        layer: string;
        count: string;
    }) => string;
    /** D2 — the data export the projection makes free, because we hold the rows and nobody else does. */
    copyData: string;
    copiedData: string;
    drilledInto: (ctx: {
        parent: string;
        level: string;
        count: number;
    }) => string;
    drilledUpTo: (ctx: {
        level: string;
        count: number;
    }) => string;
    layerShown: (ctx: {
        layer: string;
    }) => string;
    layerHidden: (ctx: {
        layer: string;
    }) => string;
    frameChanged: (ctx: {
        frame: string;
    }) => string;
    selectionCleared: string;
    /**
     * One layer's clause in the live region's opening description, for a map with NO choropleth —
     * the five kinds the announcement used to return `""` for.
     *
     * Its own key rather than a second use of `summaryOf`: that one is the accessible TABLE's section
     * summary and reads as a caption ("Stores: 400 items shown."), while this is spoken the moment the
     * map appears. Sharing the string made both sentences the same words in two places, which is how
     * a translator gets one of them wrong. `count` arrives ALREADY FORMATTED.
     */
    showingLayer: (ctx: {
        layer: string;
        count: string;
    }) => string;
    /** MapLibre's `Marker.Title` — a DOM marker's `title` attribute. English on every pin today. */
    engineMarkerTitle: string;
    /** `CooperativeGesturesHandler.WindowsHelpText`. */
    engineGestureCtrl: string;
    /** `CooperativeGesturesHandler.MacHelpText`. */
    engineGestureMac: string;
    /** `CooperativeGesturesHandler.MobileHelpText`. */
    engineGestureTouch: string;
    /** `Popup.Close`. We render our own popups, but the engine's is one `addProtocol` away from being
     *  reachable and the string costs nothing to cover. */
    engineClosePopup: string;
};
type MapLabels = LabelOverrides<typeof MAP_LABELS>;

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
    /**
     * The field's OWN errors — it reports what it cannot represent instead of rewriting it, and the
     * digits stay as typed. They win over a caller's `error` while they last (the caller only saw `null`), so this table is
     * where an app rewords them.
     *
     * `invalidDate`: a date segment outside its range (day 32, month 13, a year that is not CE 1–9999)
     * or a day its month does not have (29/02/2027, 31/04).
     */
    invalidDate: string;
    /** A time segment outside its range — hour 25 (or 13 on a 12-hour clock), minute 75. */
    invalidTime: string;
    /** A complete value outside `min`/`max`. Each bound arrives FORMATTED in the field's own `format`
     *  and `era` (so a พ.ศ. field names a พ.ศ. year), or `null` when that side is open. */
    outOfRange: (ctx: {
        min: string | null;
        max: string | null;
    }) => string;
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
 * Four strings. The accessible name is the interesting one: it is a sentence with a hole, so it is a
 * `Label<Ctx>` function rather than a `{token}` grammar — a grammar cannot express a plural and `Intl`
 * belongs to the app. Its ctx carries the value as an already-FORMATTED display string, never a URL
 * object, because reordering words is all a translator should have to do.
 */
declare const QR_CODE_LABELS: {
    /** The `sr-only` text the `role="img"` svg is named by. */
    name: (ctx: {
        value: string;
    }) => string;
    /** Shown in place of the name when `value` did not encode. */
    unavailable: string;
    downloadPng: string;
    downloadSvg: string;
};
type QrCodeLabels = LabelOverrides<typeof QR_CODE_LABELS>;

/**
 * The editor's copy. **Every toolbar control's accessible name lives here**, because a toolbar is
 * ~13 icon-only buttons and an icon-only button's name IS its whole announcement — a hard-coded
 * literal there is a component that cannot be translated at all, not a cosmetic slip.
 *
 * Two things deliberately NOT in this table:
 *
 * - **`placeholder`** — it is per-instance CONTENT, so it stays a prop. Same rule as
 *   `emptyMessage`/`label` elsewhere in the library: the table only supplies what a prop DEFAULTS
 *   to, and this one has no default worth having.
 * - **The keyboard shortcut hints** (`⌘B`). They are not copy — the modifier glyph is a platform
 *   fact and the letter comes from Tiptap's own keymap, so a translator overriding them could only
 *   make them wrong. They are composed at the call site from {@link RICH_TEXT_EDITOR_LABELS.shortcut}
 *   plus the registry's own `shortcut` string.
 *
 * Per AGENTS §4, every default here is the exact English the component would otherwise have
 * hard-coded, so adding this table changes no rendered pixel.
 */
declare const RICH_TEXT_EDITOR_LABELS: {
    /** The `role="toolbar"` container's accessible name. */
    toolbar: string;
    /** The editable region itself, when the caller supplies no `label`/`aria-label`. */
    editor: string;
    /** The bubble strip's own name. **Distinct from {@link RICH_TEXT_EDITOR_LABELS.toolbar} on purpose**:
     *  with a `bubbleToolbar` configured there are two `role="toolbar"` regions on the page, and two of
     *  them answering to "Text formatting" is a landmark list a screen-reader user cannot navigate. */
    bubbleToolbar: string;
    /** The slash menu's `role="listbox"`. It is not "Commands" — the name has to say how it was reached,
     *  because it is the only surface here a user opens by typing a punctuation mark. */
    slashMenu: string;
    /** The `@` menu's `role="listbox"`. */
    mentionMenu: string;
    /** Shown in the `@` menu while the caller's `mentions` function has not answered yet. */
    mentionLoading: string;
    /** Shown when it answered with nobody. **The one status message that is not optional**: an empty
     *  directory result is an ANSWER, and a surface that closed instead would read as the feature being
     *  broken. The SLASH menu still has no equivalent — there, no rows means the character was prose. */
    mentionEmpty: string;
    bold: string;
    italic: string;
    underline: string;
    strike: string;
    clearFormat: string;
    /** The block-type `<Select>`'s accessible name. */
    blockType: string;
    paragraph: string;
    heading1: string;
    heading2: string;
    heading3: string;
    bulletList: string;
    orderedList: string;
    indent: string;
    outdent: string;
    link: string;
    /** The popover's own heading, when editing an existing link rather than adding one. */
    editLink: string;
    /** The URL field's visible label. */
    linkUrl: string;
    /** Confirm button in the link popover. */
    linkApply: string;
    /** Removes the mark without touching the text it covered. */
    linkRemove: string;
    /** Opens the current target in a new tab. */
    linkOpen: string;
    /** The strip that appears over a link the caret is sitting in. **Distinct from every other toolbar
     *  name in this table on purpose**, on the grounds {@link RICH_TEXT_EDITOR_LABELS.bubbleToolbar}
     *  gives: two `role="toolbar"` regions answering to one name is a landmark list nobody can
     *  navigate. "Actions" rather than "Link", which is already the TOOL's name. */
    linkToolbar: string;
    blockquote: string;
    hr: string;
    code: string;
    codeBlock: string;
    /** The code-block language `<Select>`'s accessible name. The language NAMES themselves are not copy
     *  — they are proper nouns, and live in `CODE_LANGUAGES` (see its TSDoc). */
    codeLanguage: string;
    /** The `plain` member's display name — the one language option that IS a word rather than a name. */
    codeLanguagePlain: string;
    taskList: string;
    alignLeft: string;
    alignCenter: string;
    alignRight: string;
    alignJustify: string;
    superscript: string;
    subscript: string;
    /** The text-colour tool's accessible name and its popover's heading. */
    textColor: string;
    /** The highlight tool's. */
    highlight: string;
    /**
     * The "no colour" chip in each grid, and it is a REMOVE rather than a colour — the only way back
     * without it is Clear formatting, which also takes bold and italic with it.
     *
     * One key for both grids on purpose: a chip that removes a text colour and one that removes a
     * highlight say the same word in every language this could be translated into, and two keys would
     * be two things to keep in step for no gain.
     */
    colorNone: string;
    /**
     * How a colour chip announces itself — the swatch is a coloured square with no text, so this is
     * its whole accessible name.
     *
     * A `Label<Ctx>` rather than a plain string because the colour's own name is the hole in the
     * sentence, and that name may be the CALLER's (a custom `{ name, label }` slot brings its own
     * label, which arrives here as `ctx.color`). The ctx carries an already-DISPLAY string, never a
     * token or a hue id — formatting is the component's decision and the label only orders words.
     */
    colorSwatch: (ctx: {
        color: string;
    }) => string;
    /** The highlight grid's equivalent. Separate from {@link colorSwatch} because the two grids are on
     *  screen at different times and "Highlight blue" is not "Text colour blue". */
    markSwatch: (ctx: {
        color: string;
    }) => string;
    /** The cell grid's equivalent. A third key rather than reusing {@link markSwatch}, even though the
     *  two grids paint from the SAME `--color-prose-*-mark` roles: what is being coloured is a table
     *  cell, not a run of text, and "Highlight blue" over a cell would name the wrong object. */
    cellSwatch: (ctx: {
        color: string;
    }) => string;
    /**
     * The two group headings in the colour surface.
     *
     * `colorPalette` names the chips the SITE chose (`colors`); `colorCustom` names everything else —
     * a literal already in the document, one the caller passed, and one saved this session. "Custom"
     * rather than "Recent" or "In document" because it is the only word true of all three sources, and
     * it is also what the second pane is: the same word does both jobs, so a reader who presses `+`
     * lands somewhere that is still called what they pressed.
     */
    colorPalette: string;
    colorCustom: string;
    /**
     * The `+` that opens the picker.
     *
     * Its visible text is the picker's own `add` ("Add"), because the button belongs to the row it
     * sits in — but "Add" alone is not a name a screen-reader user can act on when the same panel also
     * offers eight colours, so the accessible name says what is added.
     */
    colorAddCustom: string;
    /** Back to the swatch groups. The picker pane is a SECOND pane of the same popover, not a second
     *  popover — so the way out of it is Back, and Esc still closes the whole thing. */
    colorBack: string;
    colorNeutral: string;
    colorBrand: string;
    colorRed: string;
    colorAmber: string;
    colorGreen: string;
    colorBlue: string;
    colorPurple: string;
    colorPink: string;
    image: string;
    /** The popover's heading when an image is already selected. */
    editImage: string;
    imageUrl: string;
    /** The alt field's visible label. Deliberately not marked optional in the copy: an empty alt is a
     *  decision (a decorative image), and the hint below says so. */
    imageAlt: string;
    imageAltHint: string;
    imageApply: string;
    imageRemove: string;
    /** Turns the picture back into a text link to its own URL — the discoverable form of the undo that
     *  a paste already offers, for anyone who does not know ⌘Z reverts a transformation before it
     *  reverts content. Deliberately NOT worded like `imageHref` below: that one says where a picture
     *  NAVIGATES when clicked, this one says the picture should not be a picture at all. */
    imageToLink: string;
    /** Where the picture goes when clicked. Its own field rather than the link tool, because a picture is
     *  a block and cannot carry the link MARK — see `extensions.ts`. */
    imageHref: string;
    imageHrefHint: string;
    /** Announced when a pasted URL turned out to be an image and the link was swapped for one. The
     *  document changed without the user acting — a few hundred milliseconds after they pasted — so it
     *  is the one edit in this component that owes a live region. */
    imagePasteReplaced: string;
    /** The strip that appears over a selected picture. **Distinct from both other toolbars on purpose**,
     *  for the reason {@link RICH_TEXT_EDITOR_LABELS.bubbleToolbar} gives: two regions answering to one
     *  name is two regions a screen-reader user cannot tell apart. */
    imageToolbar: string;
    /**
     * Announced after a resize — by drag or by `Shift`+arrow — because the width is the one thing about
     * the picture that changed and nothing on screen says it in words.
     *
     * `ctx.width` arrives **already formatted**, as a display string. Formatting a percentage is the
     * component's decision (it owns the locale), and a label only orders the words around it — see
     * `docs/i18n-policy.md`.
     */
    imageWidth: (ctx: {
        width: string;
    }) => string;
    /** The other end of the same announcement: a picture narrower than the smallest painted step carries
     *  no width at all, so there is no percentage to read out — see `applyImageWidth`. */
    imageNaturalWidth: string;
    /** The full-screen toggle's name — and it does NOT flip to "Exit full screen" when it is on. The
     *  button carries `aria-pressed`, which is what states the mode, and a control that renames itself
     *  on press is one a screen-reader user cannot find twice. The GLYPH flips (see `ToolSpec.iconActive`),
     *  because sighted users read the arrows as the action rather than the state. */
    fullscreen: string;
    table: string;
    tableRows: string;
    tableColumns: string;
    tableHeaderRow: string;
    tableInsert: string;
    /** **Level 1 of the table menu — the four group names**, which are also the tooltips on the floating
     *  strip's four group triggers. Each one names the AXIS PAIR rather than the group's internal key
     *  ("Insert row or column", not "Insert"): a submenu row and a tooltip are both read on their own,
     *  with nothing beside them to say what is being inserted. */
    tableGroupInsert: string;
    tableGroupDelete: string;
    tableGroupCells: string;
    tableGroupHeader: string;
    tableAddRowBefore: string;
    tableAddRowAfter: string;
    tableAddColumnBefore: string;
    tableAddColumnAfter: string;
    tableDeleteRow: string;
    tableDeleteColumn: string;
    tableMergeCells: string;
    tableSplitCell: string;
    /** The two header toggles. Distinct from {@link tableHeaderRow}, which names the CHECKBOX in the
     *  insert grid ("should the table I am about to make have one") — this one names the op that turns
     *  an existing row into a header and back, and a translation that reused the noun would read as a
     *  state rather than an action. */
    tableToggleHeaderRow: string;
    tableToggleHeaderColumn: string;
    tableDelete: string;
    /**
     * The three grips — a bar per column along the table's top edge, one per row down its left, and the
     * corner that takes every cell.
     *
     * A `Label<Ctx>` for the two that name a band, because the band's NUMBER is the hole in the sentence
     * and a `{token}` grammar could not express a language that orders it differently. The ctx carries an
     * already-formatted display string (the component decides that it is 1-based and how it is written),
     * never an index — same rule the colour swatch labels follow.
     */
    tableSelectColumn: (ctx: {
        index: string;
    }) => string;
    tableSelectRow: (ctx: {
        index: string;
    }) => string;
    /** The corner grip. "All cells" rather than "table": what it selects is every CELL, which is what the
     *  ops act on — selecting the table as a NODE is a different thing this does not do. */
    tableSelectAll: string;
    /** The floating strip under a table the caret is inside. A SECOND `role="toolbar"` on the page, so it
     *  must not answer to the band's name — two toolbars called "Text formatting" is a list a screen
     *  reader user cannot navigate. Same rule as `bubbleToolbar` / `imageToolbar` / `linkToolbar`. */
    /** **Level 1 · the two style groups.** They name an axis pair for the reason the four structural
     *  groups do — a submenu row and a strip tooltip are both read with nothing beside them. */
    tableGroupMove: string;
    tableGroupStyle: string;
    tableMoveRowUp: string;
    tableMoveRowDown: string;
    tableMoveColumnLeft: string;
    tableMoveColumnRight: string;
    /** The three sub-headings inside the style group. Each names the axis, so the members below it can
     *  be one word each without losing what they are one word ABOUT. */
    /** Heading for the treatment cluster. "Table" rather than "Rows": the axis decides how the whole
     *  grid is ruled — `Grid` is not a statement about rows at all — and the members below it are the
     *  three looks. */
    tableTreatment: string;
    tableCellAlign: string;
    tableColumnWidth: string;
    /** The treatment members. "Grid" is the resting state and has a real name for the reason the union
     *  does (AGENTS §4 — the neither state gets a name), so a reader can choose it back deliberately
     *  rather than hunting for an off switch. */
    tableTreatmentGrid: string;
    tableTreatmentStriped: string;
    tableTreatmentPlain: string;
    tableAlignTop: string;
    tableAlignMiddle: string;
    tableAlignBottom: string;
    tableWidthAuto: string;
    tableWidthNarrow: string;
    tableWidthWide: string;
    /** The colour surface a cell opens — the THIRD target of the one shared grid, after the two text
     *  marks and the divider. It names what is filled ("Cell"), never how, because the same surface
     *  offers a palette name, a literal and a gradient. */
    tableCellFill: string;
    tableToolbar: string;
    /** The floating strip over a selected divider — a FIFTH `role="toolbar"` on the page, so it takes a
     *  distinct name for the reason every sibling above does. "Divider" alone is already the TOOL's
     *  name ({@link RICH_TEXT_EDITOR_LABELS.hr}), same collision `linkToolbar` avoids. */
    hrToolbar: string;
    /** The three textures. They are the HOUSE vocabulary's members (`src/lib/rule.ts`), so the words
     *  here name what a reader sees rather than translating the code's spelling: `line` is drawn solid,
     *  and "Solid" is what every other editor calls it. */
    hrTextureLine: string;
    hrTextureDashed: string;
    hrTextureDot: string;
    /** The weight toggle. One button rather than a hairline/thick pair, because the axis has exactly
     *  two steps and the resting one needs no button of its own to return to. */
    hrThick: string;
    /** The divider's colour surface. Distinct from {@link RICH_TEXT_EDITOR_LABELS.textColor} because the
     *  two write different things — a run's colour and a rule's — and a shared word would name one
     *  popover for both. */
    hrColor: string;
    undo: string;
    redo: string;
    /** The drag handle's accessible name. It is a real `<button>`, so it is reachable by keyboard and
     *  announces itself; pressing it selects the block, which is the keyboard-usable half of a feature
     *  whose main gesture is a mouse drag. */
    dragBlock: string;
    /** The band's `role="search"` region. */
    findReplace: string;
    /** The search field's accessible name AND its placeholder — the same word does both jobs here, and
     *  a placeholder that repeats a visible label is the correct pattern for a control with no room for
     *  one. */
    findLabel: string;
    replaceLabel: string;
    /** The `n of m` readout. A function, because the two numbers arrive already formatted and a
     *  translation may want them in the other order. */
    findCount: (ctx: {
        position: string;
        total: string;
    }) => string;
    findPrevious: string;
    findNext: string;
    /** The button that replaces the CURRENT match only. */
    replace: string;
    replaceAll: string;
    findClose: string;
    /**
     * The character and word readouts, and the limited form of the first.
     *
     * **Functions, because a count is a sentence with a hole in it** — and the hole carries an
     * already-FORMATTED string, never the raw number (`docs/i18n-policy.md`). The component owns the
     * formatting because it owns the locale; the label only decides where the number sits and what the
     * word around it is. That is also what makes a plural rule expressible: an override can call
     * `Intl.PluralRules` on its own, which a `{count} characters` token grammar could not.
     */
    characterCount: (ctx: {
        count: string;
    }) => string;
    wordCount: (ctx: {
        count: string;
    }) => string;
    /** The limited form. Deliberately not "N characters of M": the readout sits under a live editor and
     *  is read at a glance, so it is a fraction. */
    characterLimit: (ctx: {
        count: string;
        limit: string;
    }) => string;
    /** The counter strip's own accessible name — it is a `role="status"`, so it needs one to be
     *  navigable rather than announced as a bare number. */
    counter: string;
    /**
     * How a shortcut is appended to a control's name in its tooltip — NOT in its accessible name.
     *
     * A screen reader already announces the key binding from the platform, so folding it into
     * `aria-label` would make every button announce its shortcut twice. This key exists so the
     * bracketing punctuation is translatable; the keys themselves are not copy (see the header).
     */
    shortcut: (ctx: {
        name: string;
        keys: string;
    }) => string;
};
type RichTextEditorLabels = LabelOverrides<typeof RICH_TEXT_EDITOR_LABELS>;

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

/** The three strings a slider authors that the caller never passes in.
 *
 *  `minimum` / `maximum` name the two thumbs of a RANGE — a single-thumb slider takes its name from
 *  the field label instead and needs neither. Base UI already announces which end a thumb is
 *  through `aria-valuetext` ("1,500 start range"), but that string is hard-coded English inside the
 *  primitive, so it cannot be the only channel that says it: these are the translatable ones. */
declare const SLIDER_LABELS: {
    /** `getAriaLabel(0)` on a range — the lower thumb. */
    minimum: string;
    /** `getAriaLabel(1)` on a range — the upper thumb. */
    maximum: string;
    /** The `editable` bubble's text input. It is a SECOND focusable control inside the slider, so it
     *  owes its own name — the thumbs keep theirs. */
    editValue: string;
};
type SliderLabels = LabelOverrides<typeof SLIDER_LABELS>;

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

/** One scope for all six charts — they share `ChartFrame`, so they share the sentence it renders
 *  in place of a plot. The per-instance `emptyMessage` prop still wins. */
declare const CHART_LABELS: {
    empty: string;
};
type ChartLabels = LabelOverrides<typeof CHART_LABELS>;

export type { AvatarLabels as A, BadgeLabels as B, ChartLabels as C, DatePickerLabels as D, FieldLabels as F, HeaderNavigationLabels as H, InputLabels as I, KanbanBoardLabels as K, Label as L, MapLabels as M, NumberInputLabels as N, PaginationLabels as P, QrCodeLabels as Q, RichTextEditorLabels as R, SelectLabels as S, TableLabels as T, BreadcrumbLabels as a, CalendarLabels as b, CarouselLabels as c, CloseButtonLabels as d, ColorPickerLabels as e, ComboboxLabels as f, DateInputLabels as g, DropzoneLabels as h, FileListLabels as i, LabelOverrides as j, LibraryLabels as k, PaymentInputLabels as l, SidebarNavigationLabels as m, SliderLabels as n, TagLabels as o, ToastLabels as p, TreeLabels as q, TagInputLabels as r };
