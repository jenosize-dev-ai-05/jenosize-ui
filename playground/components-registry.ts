import { lazy } from "react";

import type { ComponentType, LazyExoticComponent } from "react";

/** Lazily load a page by its NAMED export, so one broken/in-progress page can't throw
 *  through this barrel and white-screen the whole playground — the failure is caught by
 *  the per-route ErrorBoundary in App.tsx instead. */
function page<K extends string>(loader: () => Promise<Record<K, ComponentType>>, name: K): LazyExoticComponent<ComponentType> {
  return lazy(async () => {
    const mod = await loader();
    return { default: mod[name] };
  });
}

const AvatarPage = page(() => import("./pages/AvatarPage"), "AvatarPage");
const ColorsPage = page(() => import("./pages/ColorsPage"), "ColorsPage");
const TypographyPage = page(() => import("./pages/TypographyPage"), "TypographyPage");
const BadgePage = page(() => import("./pages/BadgePage"), "BadgePage");
const BreadcrumbPage = page(() => import("./pages/BreadcrumbPage"), "BreadcrumbPage");
const ButtonPage = page(() => import("./pages/ButtonPage"), "ButtonPage");
const CheckboxPage = page(() => import("./pages/CheckboxPage"), "CheckboxPage");
const ComboboxPage = page(() => import("./pages/ComboboxPage"), "ComboboxPage");
const DateInputPage = page(() => import("./pages/DateInputPage"), "DateInputPage");
const DateCalendarPage = page(() => import("./pages/DateCalendarPage"), "DateCalendarPage");
const DatePickerPage = page(() => import("./pages/DatePickerPage"), "DatePickerPage");
const DialogPage = page(() => import("./pages/DialogPage"), "DialogPage");
const PopoverPage = page(() => import("./pages/PopoverPage"), "PopoverPage");
const DrawerPage = page(() => import("./pages/DrawerPage"), "DrawerPage");
const SidebarNavigationPage = page(() => import("./pages/SidebarNavigationPage"), "SidebarNavigationPage");
const HeaderNavigationPage = page(() => import("./pages/HeaderNavigationPage"), "HeaderNavigationPage");
const DropdownMenuPage = page(() => import("./pages/DropdownMenuPage"), "DropdownMenuPage");
const FileTriggerPage = page(() => import("./pages/FileTriggerPage"), "FileTriggerPage");
const DropzonePage = page(() => import("./pages/DropzonePage"), "DropzonePage");
const FormPage = page(() => import("./pages/FormPage"), "FormPage");
const IconsPage = page(() => import("./pages/IconsPage"), "IconsPage");
const HelperPage = page(() => import("./pages/HelperPage"), "HelperPage");
const IllustrationPage = page(() => import("./pages/IllustrationPage"), "IllustrationPage");
const ProviderPage = page(() => import("./pages/ProviderPage"), "ProviderPage");
const IndicatorPage = page(() => import("./pages/IndicatorPage"), "IndicatorPage");
const InputPage = page(() => import("./pages/InputPage"), "InputPage");
const NumberInputPage = page(() => import("./pages/NumberInputPage"), "NumberInputPage");
const PaymentInputPage = page(() => import("./pages/PaymentInputPage"), "PaymentInputPage");
const ProgressPage = page(() => import("./pages/ProgressPage"), "ProgressPage");
const ProgressStepsPage = page(() => import("./pages/ProgressStepsPage"), "ProgressStepsPage");
const RadioPage = page(() => import("./pages/RadioPage"), "RadioPage");
const SelectPage = page(() => import("./pages/SelectPage"), "SelectPage");
const SwitchPage = page(() => import("./pages/SwitchPage"), "SwitchPage");
const TabsPage = page(() => import("./pages/TabsPage"), "TabsPage");
const TagInputPage = page(() => import("./pages/TagInputPage"), "TagInputPage");
const TagPage = page(() => import("./pages/TagPage"), "TagPage");
const TextareaPage = page(() => import("./pages/TextareaPage"), "TextareaPage");
const VerificationCodeInputPage = page(() => import("./pages/VerificationCodeInputPage"), "VerificationCodeInputPage");
const ToastPage = page(() => import("./pages/ToastPage"), "ToastPage");
const InlineBannerPage = page(() => import("./pages/InlineBannerPage"), "InlineBannerPage");
const QrCodePage = page(() => import("./pages/QrCodePage"), "QrCodePage");
const CarouselPage = page(() => import("./pages/CarouselPage"), "CarouselPage");
const ColorPickerPage = page(() => import("./pages/ColorPickerPage"), "ColorPickerPage");
const ColorInputPage = page(() => import("./pages/ColorInputPage"), "ColorInputPage");
const TablePage = page(() => import("./pages/TablePage"), "TablePage");
const TreePage = page(() => import("./pages/TreePage"), "TreePage");
const DataMapPage = page(() => import("./pages/DataMapPage"), "DataMapPage");
const CalendarPage = page(() => import("./pages/CalendarPage"), "CalendarPage");
const PaginationPage = page(() => import("./pages/PaginationPage"), "PaginationPage");
const CalloutPage = page(() => import("./pages/CalloutPage"), "CalloutPage");
const CardPage = page(() => import("./pages/CardPage"), "CardPage");
const SkeletonPage = page(() => import("./pages/SkeletonPage"), "SkeletonPage");
const ScrollAreaPage = page(() => import("./pages/ScrollAreaPage"), "ScrollAreaPage");
const SeparatorPage = page(() => import("./pages/SeparatorPage"), "SeparatorPage");
const AreaChartPage = page(() => import("./pages/AreaChartPage"), "AreaChartPage");
const BarChartPage = page(() => import("./pages/BarChartPage"), "BarChartPage");
const LineChartPage = page(() => import("./pages/LineChartPage"), "LineChartPage");
const PieChartPage = page(() => import("./pages/PieChartPage"), "PieChartPage");
const RadarChartPage = page(() => import("./pages/RadarChartPage"), "RadarChartPage");
const RadialChartPage = page(() => import("./pages/RadialChartPage"), "RadialChartPage");
const KanbanBoardPage = page(() => import("./pages/KanbanBoardPage"), "KanbanBoardPage");
const TooltipPage = page(() => import("./pages/TooltipPage"), "TooltipPage");
const RichTextEditorPage = page(() => import("./pages/RichTextEditorPage"), "RichTextEditorPage");
const SliderPage = page(() => import("./pages/SliderPage"), "SliderPage");

export type ComponentStatus = "ready" | "todo";

export interface RegistryEntry {
  /** URL slug → `/components/<slug>`. */
  slug: string;
  title: string;
  page: LazyExoticComponent<ComponentType>;
  status: ComponentStatus;
  /** Opt this page out of the default reading-width column — for data-dense demos
   *  (Table) whose previews need every pixel the viewport can give. */
  wide?: boolean;
}

export interface RegistryGroup {
  label: string;
  items: RegistryEntry[];
}

/** Groups mirror the phase comments in `src/index.ts`. The single source for
 *  both the sidebar nav and the route table. */
export const REGISTRY: RegistryGroup[] = [
  {
    label: "Buttons",
    items: [{ slug: "button", title: "Button", page: ButtonPage, status: "ready" }],
  },
  {
    label: "Form controls",
    items: [
      { slug: "input", title: "Input", page: InputPage, status: "ready" },
      { slug: "number-input", title: "Number input", page: NumberInputPage, status: "ready" },
      { slug: "payment-input", title: "Payment input", page: PaymentInputPage, status: "ready" },
      { slug: "file-trigger", title: "File trigger", page: FileTriggerPage, status: "ready" },
      { slug: "dropzone", title: "Dropzone", page: DropzonePage, status: "ready" },
      { slug: "date-input", title: "Date input", page: DateInputPage, status: "ready" },
      // The two bare month grids. They sit HERE rather than under Data because the job is picking a
      // value for a form — `DatePicker` IS this grid behind a trigger — and a reader after "a calendar
      // in a Card" looks beside `date-picker`, not beside the event scheduler. That scheduler is the
      // `Event calendar` row under Data: different value (an instant), opposite serializer.
      { slug: "date-calendar", title: "Date calendar", page: DateCalendarPage, status: "ready" },
      { slug: "date-picker", title: "Date picker", page: DatePickerPage, status: "ready" },
      // Both colour entries live HERE rather than under Display & feedback: `ColorInput` is a Field
      // control (the whole `FieldFrame` contract, gated by `pnpm field:check`, plus a
      // `Form.ColorInput` binding), and the panel it stages belongs beside it.
      { slug: "color-input", title: "Color input", page: ColorInputPage, status: "ready" },
      { slug: "color-picker", title: "Color picker", page: ColorPickerPage, status: "ready" },
      { slug: "tag-input", title: "Tag input", page: TagInputPage, status: "ready" },
      { slug: "verification-code-input", title: "Verification code", page: VerificationCodeInputPage, status: "ready" },
      { slug: "textarea", title: "Textarea", page: TextareaPage, status: "ready" },
      { slug: "rich-text-editor", title: "Rich text editor", page: RichTextEditorPage, status: "ready", wide: true },
      { slug: "select", title: "Select", page: SelectPage, status: "ready" },
      { slug: "combobox", title: "Combobox", page: ComboboxPage, status: "ready" },
      { slug: "checkbox", title: "Checkbox", page: CheckboxPage, status: "ready" },
      { slug: "radio", title: "Radio", page: RadioPage, status: "ready" },
      { slug: "switch", title: "Switch", page: SwitchPage, status: "ready" },
      { slug: "slider", title: "Slider", page: SliderPage, status: "ready" },
    ],
  },
  {
    label: "Overlays & navigation",
    items: [
      { slug: "breadcrumb", title: "Breadcrumb", page: BreadcrumbPage, status: "ready" },
      { slug: "dialog", title: "Dialog", page: DialogPage, status: "ready" },
      { slug: "popover", title: "Popover", page: PopoverPage, status: "ready" },
      { slug: "drawer", title: "Drawer", page: DrawerPage, status: "ready" },
      { slug: "dropdown-menu", title: "Dropdown menu", page: DropdownMenuPage, status: "ready" },
      { slug: "tooltip", title: "Tooltip", page: TooltipPage, status: "ready" },
      { slug: "tabs", title: "Tabs", page: TabsPage, status: "ready" },
      { slug: "sidebar-navigation", title: "SidebarNavigation", page: SidebarNavigationPage, status: "ready" },
      { slug: "header-navigation", title: "HeaderNavigation", page: HeaderNavigationPage, status: "ready" },
    ],
  },
  {
    label: "Display & feedback",
    items: [
      { slug: "tag", title: "Tag", page: TagPage, status: "ready" },
      { slug: "badge", title: "Badge", page: BadgePage, status: "ready" },
      { slug: "indicator", title: "Indicator", page: IndicatorPage, status: "ready" },
      { slug: "avatar", title: "Avatar", page: AvatarPage, status: "ready" },
      { slug: "progress", title: "Progress", page: ProgressPage, status: "ready" },
      { slug: "progress-steps", title: "ProgressSteps", page: ProgressStepsPage, status: "ready" },
      { slug: "toast", title: "Toast", page: ToastPage, status: "ready" },
      { slug: "inline-banner", title: "Inline banner", page: InlineBannerPage, status: "ready" },
      { slug: "qr-code", title: "QR code", page: QrCodePage, status: "ready" },
      { slug: "carousel", title: "Carousel", page: CarouselPage, status: "ready", wide: true },
    ],
  },
  {
    label: "Data",
    items: [
      { slug: "table", title: "Table", page: TablePage, status: "ready", wide: true },
      { slug: "tree", title: "Tree", page: TreePage, status: "ready" },
      // ONE component, ONE slug. The old `map` slug shipped two (`ChoroplethMap` ＋ `PinMap`) and
      // needed a family waiver in `check:component`; `DataMap` replaces both, so the slug names the
      // component and the waiver dissolved.
      { slug: "data-map", title: "Data map", page: DataMapPage, status: "ready", wide: true },
      // Retitled for the SIDEBAR only. The slug, the export (`Calendar`), `src/components/calendar/`,
      // the `jenosize-ui/calendar` subpath and the `calendar-*-darwin.png` baselines are all unchanged —
      // this is a display string, not an identity. Two calendars ship and the nav could not tell them
      // apart: this one owns EVENTS (instants, `toISOString()` required); `date-calendar` owns a DATE
      // (local midnight, `toISOString()` banned).
      { slug: "calendar", title: "Event calendar", page: CalendarPage, status: "ready", wide: true },
      { slug: "pagination", title: "Pagination", page: PaginationPage, status: "ready" },
      { slug: "callout", title: "Callout", page: CalloutPage, status: "ready" },
      { slug: "kanban-board", title: "Kanban board", page: KanbanBoardPage, status: "ready", wide: true },
    ],
  },
  {
    // The six chart components share ONE hidden recharts engine and one `series[]`/`ChartDatum[]`
    // vocabulary, so they read as a family rather than as six more `Data` rows.
    label: "Charts",
    items: [
      { slug: "area-chart", title: "Area chart", page: AreaChartPage, status: "ready", wide: true },
      { slug: "bar-chart", title: "Bar chart", page: BarChartPage, status: "ready", wide: true },
      { slug: "line-chart", title: "Line chart", page: LineChartPage, status: "ready", wide: true },
      { slug: "pie-chart", title: "Pie chart", page: PieChartPage, status: "ready", wide: true },
      { slug: "radar-chart", title: "Radar chart", page: RadarChartPage, status: "ready", wide: true },
      { slug: "radial-chart", title: "Radial chart", page: RadialChartPage, status: "ready", wide: true },
    ],
  },
  {
    // Foundations are the raw material a page is built FROM — an icon, a drawing — rather than a
    // control a user operates. Illustration moved here from `Data` for the same reason.
    label: "Foundations",
    items: [
      { slug: "colors", title: "Colors", page: ColorsPage, status: "ready", wide: true },
      { slug: "typography", title: "Typography", page: TypographyPage, status: "ready" },
      { slug: "icons", title: "Icons", page: IconsPage, status: "ready", wide: true },
      { slug: "helper", title: "Helpers", page: HelperPage, status: "ready" },
      { slug: "illustration", title: "Illustration", page: IllustrationPage, status: "ready" },
      // App-level configuration, so it is raw material the same way a token or an icon is —
      // `JenosizeUIProvider` is not a control a user operates. There is no `src/components/provider/`
      // (it ships from `src/provider/` on the `jenosize-ui/provider` subpath), which is why the slug
      // is waived in `scripts/check-component.mjs`, exactly as `helper` is.
      { slug: "provider", title: "Provider", page: ProviderPage, status: "ready" },
    ],
  },
  {
    label: "Layout",
    items: [
      { slug: "card", title: "Card", page: CardPage, status: "ready" },
      { slug: "scroll-area", title: "Scroll area", page: ScrollAreaPage, status: "ready" },
      { slug: "separator", title: "Separator", page: SeparatorPage, status: "ready" },
      { slug: "skeleton", title: "Skeleton", page: SkeletonPage, status: "ready" },
    ],
  },
  {
    label: "Forms",
    items: [{ slug: "form", title: "Form", page: FormPage, status: "ready" }],
  },
];

export const bySlug = new Map<string, RegistryEntry>(REGISTRY.flatMap((g) => g.items.map((i) => [i.slug, i] as const)));
