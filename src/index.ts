// Foundation
export { cn } from "./lib/cn";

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
export type { SurfacePadding, SurfaceVariant } from "./lib/surface";
export { SURFACE_PADDINGS, SURFACE_VARIANTS } from "./lib/surface";

// Phase 1 — pilots
export * from "./components/button/Button";
export * from "./components/input/Input";

// Phase 2 — form controls
export * from "./components/number-input/NumberInput";
export * from "./components/textarea/Textarea";
export * from "./components/select/Select";
export * from "./components/combobox/Combobox";
export * from "./components/checkbox/Checkbox";
export * from "./components/radio/Radio";
export * from "./components/switch/Switch";

// Phase 5 — specialized inputs
export * from "./components/file-trigger/FileTrigger";
export * from "./components/payment-input/PaymentInput";
export * from "./components/payment-input/detect-card-type";
export * from "./components/date-input/DateInput";
export * from "./components/tag-input/TagInput";
export * from "./components/tag-input/TagInputOuter";

// Phase 3 — overlays & navigation
export * from "./components/breadcrumb/Breadcrumb";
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
export * from "./components/toast/Toast";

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
export * from "./components/date-picker/DateCalendar";
export * from "./components/date-picker/DateRangeCalendar";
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
export * from "./components/card/Card";

// Theming — ThemeProvider / useTheme / ThemeScript / ThemeToggle (mount inside a
// client boundary in your app; see docs/install.md).
export * from "./theme";

// Form adapter (React Hook Form + Zod) ships on a separate subpath to keep RHF
// optional — import from "jenosize-ui/form", not the main entry.
