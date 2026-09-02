// Foundation
export { cn } from "./lib/cn";

// A house colour as a CSS VALUE, for the few places that take a colour rather
// than a class — a chart `palette`, a caller's own `style`. The argument is a
// GENERATED closed union, because `var(--color-nope)` fails silently.
// See src/lib/token.ts. Also its own subpath: `jenosize-ui/helper`.
export { token, type ColorToken } from "./lib/token";

// Shared option vocabulary for the data-first list controls (Select / Combobox /
// RadioGroup / TagGroup). See docs/api-policy.md + AGENTS §11.
export type { Option, OptionGroup, OptionOrGroup } from "./components/field/options";
export { isOptionGroup } from "./components/field/options";

// The library's semantic COLOR axis — the six tones shared by Badge / Button /
// Indicator (`color` prop). See src/lib/color.ts + AGENTS §7.
export type { SemanticColor } from "./lib/color";
export { SEMANTIC_COLORS, isSemanticColor } from "./lib/color";

// The library's label-OVERFLOW axis — the three modes shared by Button / Badge /
// Tag / TagGroup (`overflow` prop). One union, not a pair of mutually exclusive
// booleans. See src/lib/overflow.ts + AGENTS §4 (Typing).
export type { OverflowMode } from "./lib/overflow";

// The library's in-flow SURFACE axis — one card recipe shared by `Card`, Table's
// shell and the `bordered` option row, so the three cannot drift apart again.
// See src/lib/surface.ts. (The floating/overlay surface is a separate recipe.)
// Two axes, never fused: `CardSurfaceVariant` is edge + fill, `SurfaceShadow` is
// the lift. (A fused `SurfaceVariant` with an `elevated` member is deleted — it
// could only offer one step of a seven-step scale, and it made that step the default.)
export type { CardSurfaceVariant, SurfacePadding, SurfaceShadow } from "./lib/surface";
export { CARD_SURFACE_VARIANTS, SURFACE_PADDINGS, SURFACE_SHADOWS } from "./lib/surface";

// Phase 1 — pilots
export * from "./components/button/Button";
export * from "./components/input/Input";

// Phase 2 — form controls
export * from "./components/number-input/NumberInput";
export * from "./components/textarea/Textarea";
export * from "./components/rich-text-editor/RichTextEditor";
export * from "./components/rich-text-editor/RichTextContent";
export type { RichTextTool, RichTextToolbar, RichTextBlockType } from "./components/rich-text-editor/tools";
export type { RichTextEditorLabels } from "./components/rich-text-editor/labels";
export * from "./components/select/Select";
export * from "./components/combobox/Combobox";
export * from "./components/checkbox/Checkbox";
export * from "./components/radio/Radio";
export * from "./components/switch/Switch";
export * from "./components/slider/Slider";

// Phase 5 — specialized inputs
export * from "./components/file-trigger/FileTrigger";
// Three components, ONE slug — the Avatar precedent. `FileTypeGlyph` is NOT under
// `jenosize-ui/icons`: it takes a data string, not `IconProps`. Named `…Glyph` because `FileIcon`
// and `FileTypeIcon` are both taken there. See the header of `dropzone/FileTypeGlyph.tsx`.
export * from "./components/dropzone/Dropzone";
export * from "./components/dropzone/FileList";
export * from "./components/dropzone/FileTypeGlyph";
export * from "./components/dropzone/shared";
export * from "./components/dropzone/use-uploads";
export * from "./components/payment-input/PaymentInput";
export * from "./components/payment-input/detect-card-type";
export * from "./components/date-input/DateInput";
export * from "./components/tag-input/TagInput";
export * from "./components/tag-input/TagInputOuter";
export * from "./components/verification-code-input/VerificationCodeInput";

// Phase 3 — overlays & navigation
export * from "./components/breadcrumb/Breadcrumb";
// The modal scrim's treatment — ONE union shared by Dialog, AlertDialog and
// Drawer, so the prop means the same thing on all three. See
// src/components/overlay/backdrop.ts.
export type { OverlayBackdrop } from "./components/overlay/backdrop";
export { OVERLAY_BACKDROPS } from "./components/overlay/backdrop";

export * from "./components/dialog/Dialog";
export * from "./components/popover/Popover";
export * from "./components/drawer/Drawer";
export * from "./components/dropdown-menu/DropdownMenu";
export * from "./components/tooltip/Tooltip";
export * from "./components/tabs/Tabs";
export * from "./components/sidebar-navigation/SidebarNavigation";
export * from "./components/header-navigation/HeaderNavigation";

// Phase 4 — display & feedback
export * from "./components/tag/Tag";
export * from "./components/badge/Badge";
export * from "./components/indicator/Indicator";
export * from "./components/avatar/Avatar";
export * from "./components/avatar/AvatarGroup";
export * from "./components/avatar/AvatarLabelGroup";
export * from "./components/avatar/AvatarProfilePhoto";
export * from "./components/progress/Progress";
// The ordered, GATED sequence — `Progress` is a determinate bar and says so in its own spec, and a
// `<Breadcrumb>` describes hierarchy rather than progress. Three exports because the engine is the
// state owner and the two views are siblings: `<ProgressSteps>` is the rail, `<StepPanel>` the body,
// and `useSteps()` owns current/completed/errors/validation for both (AGENTS §11).
export * from "./components/progress-steps/ProgressSteps";
export * from "./components/progress-steps/StepPanel";
export * from "./components/progress-steps/steps";
export * from "./components/progress-steps/use-steps";
// The loading placeholder. Public because a PAGE-shaped skeleton (a dashboard's stat tiles, a
// detail page's field grid) is the app's to compose — the library cannot know those shapes. Where a
// component DOES know its own, because it derives it from data it owns (`Table`'s columns, `Tree`'s
// depth, `SidebarNavigation`'s rows), that stays a built-in `loading` prop rendering this same
// component, so there is one pulse timing and one corner in the whole library.
export * from "./components/skeleton/Skeleton";
export * from "./components/toast/Toast";
// The compact in-flow notice, and the other half of the split `Callout`'s own naming note predicted:
// that one REPLACES a region with no content, this one sits BESIDE content that is present.
export * from "./components/inline-banner/InlineBanner";
// A QR code we DRAW: `uqr` hands over a module matrix and nothing else, the way `useTable` hides
// TanStack. Two layers, because the two known call sites need different ones — the component when
// there is a centre mark (only a node inside our own `<svg>` survives a download), and the two utils
// when there is a page of batch codes and no DOM to spare. The `useUploads` / `reduceUpload` shape.
export * from "./components/qr-code/QrCode";
export * from "./components/qr-code/to-file";

// The colour family — six flat siblings over one hand-written maths module. `ColorPicker` is the
// panel (no surface, no draft), and `ColorSwatchPicker` / `ColorPalettePicker` / `ColorSlider` /
// `GradientPicker` are the bodies worth having alone. The value is a discriminated union rather than
// a CSS string, so a gradient's stops survive a reopen — `toCss` / `parseCss` are the opt-in boundary
// for anyone who does want the string.
//
// `ColorInput` lives in its OWN folder (`components/color-input/`) rather than here, because it is a
// Field-family bar first and a colour thing second: it owes the whole `FieldFrame` contract that
// `pnpm field:check` gates, and it is the only member with a `Form.ColorInput` binding. The panel it
// stages is imported across the folder boundary, one direction only.
export * from "./components/color-picker/ColorPicker";
export * from "./components/color-input/ColorInput";
export * from "./components/color-picker/ColorSwatchPicker";
export * from "./components/color-picker/ColorPalettePicker";
export * from "./components/color-picker/ColorSlider";
export * from "./components/color-picker/GradientPicker";
// A swatch may be a `var()` reference — a house token or the app's own — so a chip carries a NAME and
// a pick reports which reference it came from. The VALUE stays canonical hex; the reference rides
// `onValueChange`'s second argument, so a caller who wants to store the name (and get dark mode for
// free) can, and one who does not sees no change. Spell a house colour with `token()` above, not a
// hand-written `var(--color-…)`: same string, but one of them is checked.
export type { ColorPickMeta, ColorSwatch, GradientSwatch } from "./components/color-picker/swatches";
export {
  COLOR_FORMATS,
  convertKind,
  formatColor,
  parseColor,
  parseCss,
  reverseStops,
  sampleStops,
  sortStops,
  toCss,
  toHex,
  type ColorFormat,
  type ColorKind,
  type ColorPickerValue,
  type GradientStop,
  type GradientType,
} from "./lib/color-value";

// Data — the table family. `Table` is flat/data-first (`columns` + `rows`, no public parts);
// `useTable` is OURS and hides @tanstack/react-table completely, the way `useForm` hides
// react-hook-form. `Pagination` and `Callout` stand alone too — a paged card grid and an
// empty/error panel both want them without a table in sight.
export * from "./components/table/Table";
export * from "./components/table/columns";
export * from "./components/table/use-table";
// The tree family — a content hierarchy (file browsers, org charts, permission trees), flat/data-first
// on a FIFTH data channel: `nodes` reaching it through `useTree()`, never through `<Tree>`. It is the
// one component in the library that claims `role="tree"`, which is why it also owes the whole APG
// keyboard model — Table's refusal of `treegrid` is the same rule read from the other side.
// `applyTreeMove` / `attachChildren` are exported because the CALLER owns their nodes, so applying a
// move or a fetch result is theirs to do (see docs/components/tree.md § Who owns the data).
export * from "./components/tree/Tree";
// The board family — work in flight across named stages (task boards, pipelines, review queues), and
// the one component whose CONTENT is not the library's: `card: (item) => ReactNode` is Table's
// `columns` carve-out with `card` substituted for `cell`, so the library dictates the SLOT (column
// box, header, empty state, scroller, rail) while the caller owns what a card says. Flat/data-first
// on a fifth channel — `columns` + `items` + accessors, all reaching it through `useKanban()`, never
// through `<KanbanBoard>` — and `getItemLabel` is the ONE string the library reads, because an
// opaque card body leaves the move announcement and the drag ghost with nothing else to say.
export * from "./components/kanban-board/KanbanBoard";
export * from "./components/kanban-board/columns";
export * from "./components/kanban-board/use-kanban";
// The chart family — six components on ONE hidden recharts engine, contained to
// `chart/primitives.ts` the way `useTable` contains TanStack. All Tier A flat/data-first: wide-row
// `data` + an ordered `series[]` for the cartesian trio and the radar, `ChartDatum[]` for the polar
// pair. `src/components/chart/` is an UNREGISTERED internals directory (the `field/` pattern) — the
// renderer, frame, tooltip, legend, palette and band maths all six share. Zero public parts, no
// engine vocabulary in any prop, and no `useChart()`: a chart is stateless, so there is no state for
// an exclusive hook to own.
export * from "./components/area-chart/AreaChart";
export * from "./components/bar-chart/BarChart";
export * from "./components/line-chart/LineChart";
export * from "./components/pie-chart/PieChart";
export * from "./components/radar-chart/RadarChart";
export * from "./components/radial-chart/RadialChart";
export type {
  CartesianChartBaseProps,
  ChartColor,
  ChartCurve,
  ChartDatum,
  ChartLegendPlacement,
  ChartPalette,
  ChartSeries,
  ChartSize,
  PieDonut,
} from "./components/chart/types";
// The calendar family. `Calendar` is flat/data-first on a FOURTH data channel — `events` reaching
// it through `useCalendar()`, never through `<Calendar>` — the same posture Table holds with
// `useTable()`. `serializeEvent` is exported because choosing between the two wire forms must
// never be a caller judgment call (see docs/components/calendar.md § Values, timezones and the wire).
export * from "./components/calendar/Calendar";
// The date family — two standalone grids and two field-plus-popover pickers, all flat/data-first with
// no public parts. `react-day-picker` is the hidden engine, contained to ONE file the same way
// `useTable` contains TanStack; every value is a LOCAL-MIDNIGHT `Date` (never `toISOString()` — see
// docs/components/date-picker.md § Values). `DATE_PRESETS` is exported because a quick-range rail is
// data a caller extends, not a concept they re-invent.
//
// The two GRIDS live in their own folder (`components/date-calendar/`) rather than beside the pickers,
// because the grid is the primitive and the picker composes it: `DatePicker` IS this grid behind a
// trigger, and the import has always run one way (no picker ever imported a calendar). A bare grid has
// no label, no `commit`, no footer and no error, so the two contracts shared a folder without sharing
// anything else. Their shared engine sits in `src/lib/` (`day-grid.tsx`, `date-types.ts`) so neither
// component folder has to name the other.
export * from "./components/date-calendar/DateCalendar";
export * from "./components/date-calendar/DateRangeCalendar";
export * from "./components/date-picker/DatePicker";
export * from "./components/date-picker/DateRangePicker";
export * from "./components/date-picker/presets";
export * from "./components/date-picker/types";
export * from "./components/pagination/Pagination";
export * from "./components/callout/Callout";
// The artwork a Callout can show instead of a glyph. Public in its own right — a 404 body or a
// first-run screen wants the drawing without the block around it.
export * from "./components/illustration/Illustration";

// Layout — the in-flow panel surface. Flat like Dialog (`title`/`description`/
// `footer` props + a `children` body, no public parts); it is the ONE place the
// card recipe is spelled, so consumers never hand-roll `rounded-xl border …`.
export * from "./components/carousel/Carousel";
export { DataMap } from "./components/data-map/DataMap";
export type { DataMapProps, MapControl, MapFallback, MapTextAlternative } from "./components/data-map/DataMap";
export { useMapView } from "./components/data-map/use-map-view";
export { areasLayer, choroplethLayer, heatmapLayer, linesLayer, pointsLayer, rasterLayer } from "./components/data-map/layers";
export { DEFAULT_MAP_SOURCE } from "./components/data-map/style";
// The map's aux types, which the component's and the hook's signatures NAME but neither module
// re-exports — `onReady` cannot be typed without `MapHandle`, `load` cannot without `LevelData`, and
// a layer builder's argument cannot without its spec. They ship on the `jenosize-ui/data-map` subpath
// too; the root barrel is what every doc snippet imports from, so it must be able to express the
// component's own signatures. Same list as `src/entries/data-map.ts`.
export type {
  UseMapViewOptions,
  UseMapViewResult,
  MapCameraOptions,
  MapZoomRange,
  MapFit,
  MapFitFraming,
  MapFitOptions,
  MapIntro,
  MapSelectionOptions,
  MapTimeOptions,
  MapTimeFrame,
  MapTimeState,
  MapFeatureRef,
  MapLayerState,
  MapDrillState,
  MapFitTarget,
} from "./components/data-map/use-map-view";
export type {
  MapLayer,
  MapLayerKind,
  MapLayerBase,
  MapOpacity,
  MapLayerLegend,
  MapScale,
  MapQuantitativeValue,
  MapRamp,
  MapDivergingRamp,
  MapCategory,
  MapAggregate,
  MapLevel,
  MapLevels,
  MapOutline,
  MapFeatureLabels,
  MapMarkerShape,
  MapSizeRange,
  MapPointsMode,
  MapClusterOptions,
  MapHeatRadius,
  MapLineWeight,
  MapAreaFill,
  MapImageCorners,
  MapRasterSource,
  MapGeoJson,
  MapChoroplethLayerSpec,
  MapPointsLayerSpec,
  MapHeatmapLayerSpec,
  MapLinesLayerSpec,
  MapAreasLayerSpec,
  MapRasterLayerSpec,
} from "./components/data-map/layers";
export type { MapTileSource } from "./components/data-map/style";
export type { MapLegendDisplay, MapLegendCollapse, MapLegendLayout, MapLegendOptions } from "./components/data-map/legend";
export type {
  MapHandle,
  LngLatTuple,
  BoundsTuple,
  PaddingBox,
  RenderedFeature,
  CameraPosition,
  CameraMove,
  FitBoundsMove,
} from "./components/data-map/engine-types";
export type { MapStyleMode, MapStylePart, MapTone, MapDivergingRampName } from "./components/data-map/style-colors.generated";
export type { MapEngineStatus } from "./components/data-map/use-map-engine";
export type { MapViewInternal, UseMapViewBaseOptions } from "./components/data-map/use-map-view";
export type { MapLabels } from "./components/data-map/labels";
export type { LevelData, LevelFeature, DrillFrame } from "./components/data-map/drill";
export type { JoinFeature } from "./components/data-map/join";
export type { BinStrategy } from "./components/data-map/bins";
export * from "./components/card/Card";

// Layout — the scroll region. The public face of the ONE recipe nine components
// already scroll through (`src/lib/scroll-area.tsx`), so a consumer's own
// container gets the same overlay bar instead of the platform's.
export * from "./components/scroll-area/ScrollArea";

// Layout — the visible rule between two peer contents. The public face of the shared paint in
// `src/lib/rule.ts`, whose `line`/`dot`/`dashed` vocabulary a nav separator, a panel's `dividers`
// and a step connector all spell the same way. `RuleTexture`/`RuleTone` ship with it because they
// are that vocabulary, not this component's private enums. See `docs/rule-policy.md`.
export * from "./components/separator/Separator";
export type { RuleTexture, RuleTone, RuleAxis, RuleWeight } from "./lib/rule";
// The same vocabulary plus a named off state, as worn by Card / Dialog / AlertDialog / Drawer /
// Popover's `dividers`. Public because it IS their prop type.
export type { PanelDividers } from "./lib/panel";

// App-level configuration — mount once at the app root. Optional: every setting defaults to what
// the library rendered before the provider existed, so mounting nothing changes nothing.
export { JenosizeUIProvider, type JenosizeUIProviderProps } from "./provider/Provider";
export type { LinkComponent, LinkProps } from "./lib/link";

// The i18n seam. `LibraryLabels` is the provider's whole key space; the per-component types are
// what each component's own `labels` prop takes. Full doc: docs/i18n-policy.md.
export type { Label, LabelOverrides, LibraryLabels } from "./lib/labels";
export type { AvatarLabels } from "./components/avatar/labels";
export type { BadgeLabels } from "./components/badge/labels";
export type { BreadcrumbLabels } from "./components/breadcrumb/labels";
export type { CloseButtonLabels } from "./components/button/labels";
export type { CalendarLabels } from "./components/calendar/labels";
export type { ChartLabels } from "./components/chart/labels";
export type { ComboboxLabels } from "./components/combobox/labels";
export type { DateInputLabels } from "./components/date-input/labels";
export type { DatePickerLabels } from "./components/date-picker/labels";
export type { DropzoneLabels, FileListLabels } from "./components/dropzone/labels";
export type { FieldLabels } from "./components/field/labels";
export type { HeaderNavigationLabels } from "./components/header-navigation/labels";
export type { InputLabels } from "./components/input/labels";
export type { KanbanBoardLabels } from "./components/kanban-board/labels";
export type { NumberInputLabels } from "./components/number-input/labels";
export type { PaginationLabels } from "./components/pagination/labels";
export type { PaymentInputLabels } from "./components/payment-input/labels";
export type { ColorPickerLabels } from "./components/color-picker/labels";
export type { QrCodeLabels } from "./components/qr-code/labels";
export type { SidebarNavigationLabels } from "./components/sidebar-navigation/labels";
export type { SliderLabels } from "./components/slider/labels";
export type { TableLabels } from "./components/table/labels";
export type { TagLabels } from "./components/tag/labels";
export type { ToastLabels } from "./components/toast/labels";
export type { TreeLabels } from "./components/tree/labels";

// Theming — ThemeProvider / useTheme / ThemeScript / ThemeToggle (mount inside a
// client boundary in your app; see docs/install.md).
export * from "./theme";

// Form adapter (React Hook Form + Zod) ships on a separate subpath to keep RHF
// optional — import from "jenosize-ui/form", not the main entry.
