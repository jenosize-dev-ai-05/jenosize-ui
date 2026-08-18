import { enGB, th } from "date-fns/locale";
import * as React from "react";

import {
  Badge,
  Button,
  Calendar,
  Card,
  Indicator,
  Tabs,
  cn,
  serializeEvent,
  useCalendar,
  type CalendarEvent,
  type CalendarSize,
  type CalendarView,
  type SemanticColor,
  type SlotDuration,
  type TabItem,
  type WeekStart,
} from "../../src";
import { ChevronLeftIcon, ChevronRightIcon } from "../../src/entries/icons";
import { Category } from "../ui/Category";
import { CodeBlock } from "../ui/CodeBlock";
import { ControlToggle } from "../ui/controls/ControlToggle";
import { Field } from "../ui/controls/Field";
import { SegmentedControl } from "../ui/controls/SegmentedControl";
import { ExampleBlock } from "../ui/ExampleBlock";
import { LabelsBlock } from "../ui/LabelsBlock";
import { PageHeader } from "../ui/PageHeader";
import { SectionNav } from "../ui/SectionNav";
import { StoryPlayground } from "../ui/StoryPlayground";

import type { Locale } from "date-fns";

/* ============================================================================ */
/*  TODAY — every story runs on the REAL clock                                  */
/* ============================================================================ */

/**
 * No story pins `now`, and no event carries an absolute date.
 *
 * `useCalendar` already defaults `now` to the wall clock and re-ticks it each minute
 * (`use-calendar.ts`), so leaving it unpinned is what makes the now-line the actual now and "today"
 * the actual today. A demo that pins a fake today is stale the day after it is written — this page
 * shipped pinned to Wed 5 Aug 2026 and was already showing yesterday on 6 Aug.
 *
 * **Determinism is a TEST concern, not a data one.** `tests/visual/pages.spec.ts` freezes the clock
 * for this slug with `page.clock.setFixedTime` before navigating, so the module-scope `new Date()`
 * below reads the frozen instant and the baseline is stable. Same mechanism `date-picker` uses.
 *
 * Read ONCE at module load, never per render: a fresh `new Date()` inside a component would hand
 * `useCalendar` a new `events` identity every render and never hit its layout memo.
 */
const LOADED_AT = new Date();

/** Local midnight today — a DATE (y/m/d fields), never an instant. */
const TODAY = new Date(LOADED_AT.getFullYear(), LOADED_AT.getMonth(), LOADED_AT.getDate());

/** `at(0, 9, 30)` = today 09:30 · `at(2)` = midnight two days out. Day overflow rolls the month. */
const at = (dayOffset: number, h = 0, m = 0) => new Date(TODAY.getFullYear(), TODAY.getMonth(), TODAY.getDate() + dayOffset, h, m);

/** Day-of-month in the CURRENT month — for the month-view stories, whose grid is a month, not a week. */
const thisMonth = (day: number) => new Date(TODAY.getFullYear(), TODAY.getMonth(), day);

/** 0 = Monday … 6 = Sunday. The page's `weekStartsOn` is Monday, so this is also today's column index. */
const DOW = (TODAY.getDay() + 6) % 7;

/**
 * Two more days for the week stories to spread events onto, both kept INSIDE today's week whichever
 * day the page is opened — otherwise a Sunday visitor sees half the demo in a week they are not
 * looking at. Normally two back and one forward; flipped at the week's edges (Monday has no day
 * before it, Sunday none after). Always distinct from each other and from today, so no two stories
 * pile onto one column.
 */
const OTHER_DAY = DOW >= 2 ? -2 : DOW === 1 ? -1 : 2;
const NEXT_DAY = DOW <= 5 ? 1 : -1;

const SECTIONS = [
  { id: "playground", label: "Playground" },
  { id: "views", label: "Views" },
  { id: "events", label: "Events" },
  { id: "toolbar", label: "Toolbar" },
  { id: "interaction", label: "Interaction" },
  { id: "why", label: "Why" },
  { id: "scenes", label: "Real screens" },
  { id: "reference", label: "Reference" },
] as const;

const VIEW_OPTIONS = ["month", "week", "day", "agenda"] as const satisfies readonly CalendarView[];
const SIZE_OPTIONS = ["sm", "md", "lg"] as const satisfies readonly CalendarSize[];
const SLOT_OPTIONS = ["15", "30", "60"] as const;

const VIEW_TABS: TabItem[] = VIEW_OPTIONS.map((v) => ({ value: v, label: v.charAt(0).toUpperCase() + v.slice(1) }));

/** Wall-clock readout, used by the playground's selected-event chip and by the gesture logs. */
const hhmm = (d: Date) => d.toTimeString().slice(0, 5);

/**
 * A day of a product team's week. Timed, overlapping, all-day and multi-day.
 *
 * The busy cluster sits on **today** on purpose: day view focuses today by default, so this is what
 * gives that story content AND puts the now-line among real chips instead of on an empty column.
 */
const DEMO_EVENTS: CalendarEvent[] = [
  { id: "1", title: "Standup", start: at(0, 9, 0), end: at(0, 9, 30), color: "brand" },
  { id: "2", title: "Design review", start: at(0, 11, 0), end: at(0, 12, 30), color: "success" },
  { id: "3", title: "1:1 with Olivia", start: at(0, 11, 30), end: at(0, 12, 0), color: "warning" },
  { id: "4", title: "Incident retro", start: at(0, 15, 0), end: at(0, 16, 0), color: "error" },
  { id: "5", title: "Sprint planning", start: at(OTHER_DAY, 10, 0), end: at(OTHER_DAY, 11, 30), color: "brand" },
  { id: "6", title: "Customer call", start: at(NEXT_DAY, 14, 0), end: at(NEXT_DAY, 15, 0), color: "info" },
  { id: "7", title: "Offsite", start: at(NEXT_DAY), end: at(NEXT_DAY + 3), allDay: true, color: "neutral" },
];

/* ============================================================================ */
/*  KITCHEN-SINK PLAYGROUND                                                     */
/* ============================================================================ */

interface Cfg {
  view: CalendarView;
  size: CalendarSize;
  slotDuration: SlotDuration;
  businessHours: boolean;
  showNowLine: boolean;
  locale: "enUS" | "enGB" | "th";
  weekStartsOn: WeekStart;
  era: "ce" | "be";
  timeZone: "local" | "Asia/Bangkok" | "America/New_York";
}

const LOCALES: Record<Cfg["locale"], Locale | undefined> = { enUS: undefined, enGB, th };

const COLOR_OPTIONS = ["brand", "success", "warning", "error", "info", "neutral"] as const satisfies readonly SemanticColor[];

/**
 * `2026, 7, 6` — the y/m/d fields of a date.
 *
 * Every shown snippet builds its dates from the SAME values the preview renders (which are relative
 * to today), so the two cannot drift. That is why they are serialized rather than hand-written.
 */
const ymd = (d: Date) => `${d.getFullYear()}, ${d.getMonth()}, ${d.getDate()}`;

/** `new Date(2026, 7, 5, 9, 30)` — or the date-only form for an all-day event, whose fields ARE a date. */
function dateLiteral(d: Date, allDay: boolean): string {
  return allDay ? `new Date(${ymd(d)})` : `new Date(${ymd(d)}, ${d.getHours()}, ${d.getMinutes()})`;
}

/** One event object per line, serialized from the LIVE array — so a drag updates the shown source. */
function eventLiteral(e: CalendarEvent): string {
  const allDay = e.allDay === true;
  return [
    `  { id: "${e.id}", title: "${e.title}"`,
    `, start: ${dateLiteral(e.start, allDay)}`,
    `, end: ${dateLiteral(e.end, allDay)}`,
    allDay ? ", allDay: true" : "",
    e.color === undefined ? "" : `, color: "${e.color}"`,
    e.disabled === true ? ", disabled: true" : "",
    " },",
  ].join("");
}

function buildCalendarCode(c: Cfg, events: readonly CalendarEvent[]): string {
  const options = [
    "  events,",
    "  view,",
    "  onViewChange: setView,",
    ...(c.slotDuration === 30 ? [] : [`  slotDuration: ${c.slotDuration},`]),
    ...(c.businessHours ? ["  hours: [8, 18],"] : []),
    ...(c.locale === "enUS" ? [] : [`  locale: ${c.locale},`]),
    ...(c.weekStartsOn === "monday" ? [] : [`  weekStartsOn: "${c.weekStartsOn}",`]),
    ...(c.era === "ce" ? [] : ['  era: "be",']),
    ...(c.timeZone === "local" ? [] : [`  timeZone: "${c.timeZone}",`]),
    "  // No `now` and no `defaultFocusedDate`: both default to the real clock, and `now` re-ticks",
    "  // each minute. Pass `now` only to FREEZE it — a test, a story, an SSR snapshot.",
    "",
    "  // <Calendar> owns NO events — every gesture lands here, on your array.",
    "  onEventClick: (event) => setSelectedId(event.id),",
    "  onEventChange: (event, next) =>",
    "    setEvents((all) => all.map((e) => (e.id === event.id ? { ...e, ...next } : e))),",
    "  onSlotClick: (range) =>",
    '    setEvents((all) => [...all, { id: crypto.randomUUID(), title: "New event", ...range }]),',
  ];
  const view = ["<Calendar", "  instance={cal}", ...(c.size === "md" ? [] : [`  size="${c.size}"`]), ...(c.showNowLine ? [] : ["  showNowLine={false}"]), "/>"];
  return [
    "const [events, setEvents] = React.useState([",
    ...events.map(eventLiteral),
    "]);",
    `const [view, setView] = React.useState("${c.view}");`,
    "const [selectedId, setSelectedId] = React.useState(null);",
    "",
    "const cal = useCalendar({",
    ...options,
    "});",
    "",
    ...view,
  ].join("\n");
}

function CalendarPlayground() {
  const [cfg, setCfg] = React.useState<Cfg>({
    view: "week",
    size: "md",
    slotDuration: 30,
    businessHours: true,
    showNowLine: true,
    locale: "enUS",
    weekStartsOn: "monday",
    era: "ce",
    timeZone: "local",
  });

  /* The events are STATE, not a const — the whole point of the one-state-owner API is that the
   * gestures land on the caller's array, so a playground that fed a frozen const would demo the
   * component with its main interaction dead. */
  const [events, setEvents] = React.useState<readonly CalendarEvent[]>(DEMO_EVENTS);
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const selected = events.find((e) => e.id === selectedId) ?? null;

  function set<K extends keyof Cfg>(key: K, value: Cfg[K]) {
    setCfg((c) => ({ ...c, [key]: value }));
  }

  function patchSelected(patch: Partial<CalendarEvent>) {
    setEvents((all) => all.map((e) => (e.id === selectedId ? { ...e, ...patch } : e)));
  }

  const cal = useCalendar({
    events,
    // Controlled BOTH ways: the panel drives the calendar, and the toolbar's own tabs write back
    // here — without `onViewChange` a controlled `view` makes the toolbar a dead control.
    view: cfg.view,
    onViewChange: (view) => set("view", view),
    slotDuration: cfg.slotDuration,
    hours: cfg.businessHours ? [8, 18] : [0, 24],
    locale: LOCALES[cfg.locale],
    weekStartsOn: cfg.weekStartsOn,
    era: cfg.era,
    timeZone: cfg.timeZone === "local" ? undefined : cfg.timeZone,
    onEventClick: (event) => setSelectedId(event.id),
    onEventChange: (event, next) => setEvents((all) => all.map((e) => (e.id === event.id ? { ...e, ...next } : e))),
    onSlotClick: (range) => {
      const id = crypto.randomUUID();
      setEvents((all) => [...all, { id, title: "New event", start: range.start, end: range.end, allDay: range.allDay, color: "brand" }]);
      setSelectedId(id);
    },
  });

  return (
    <StoryPlayground
      title="Calendar playground"
      description={
        <>
          Every prop, on one instance — and it works <strong>both ways</strong>. Drag a chip to move it, its top/bottom edge to resize, and sweep empty space to
          create; click a chip to select it and edit it below. The toolbar's own tabs write <code>view</code> back into the panel, and the code updates with
          every gesture. Note that <code>view</code>, <code>slotDuration</code>, <code>hours</code>, <code>locale</code>, <code>era</code> and{" "}
          <code>timeZone</code> are all <strong>hook</strong> options — the view itself takes only the instance plus <code>size</code> and{" "}
          <code>showNowLine</code>.
        </>
      }
      splitAt="lg"
      stageClassName="items-stretch p-0"
      preview={
        // Month sizes to its content; week and day scroll inside a bounded box. A single fixed height
        // clipped month's sixth row.
        <Card
          variant="outlined"
          padding="none"
          className={cn("flex w-full min-w-0 flex-col overflow-hidden", cfg.view === "week" || cfg.view === "day" ? "h-[560px]" : "h-auto")}
        >
          <DemoToolbar instance={cal} />
          <Calendar instance={cal} size={cfg.size} showNowLine={cfg.showNowLine} className="min-h-0 flex-1" />
        </Card>
      }
      controls={
        <>
          <Field label="View" hint="two-way — the toolbar's tabs land here too">
            <SegmentedControl aria-label="View" value={cfg.view} options={VIEW_OPTIONS} onChange={(v) => set("view", v)} />
          </Field>
          <Field label="Size">
            <SegmentedControl aria-label="Size" value={cfg.size} options={SIZE_OPTIONS} onChange={(v) => set("size", v)} />
          </Field>
          <Field label="Slot duration" hint="the snap step, the onSlotClick range, and the grab step">
            <SegmentedControl
              aria-label="Slot duration"
              value={String(cfg.slotDuration)}
              options={SLOT_OPTIONS}
              onChange={(v) => set("slotDuration", Number(v) as SlotDuration)}
            />
          </Field>
          <Field label="Locale" hint="weekday names and formats only — the grid does not move">
            <SegmentedControl aria-label="Locale" value={cfg.locale} options={["enUS", "enGB", "th"]} onChange={(v) => set("locale", v)} />
          </Field>
          <Field label="Week starts on" hint={'Monday in every locale; "locale" hands it back (enUS/th are Sunday)'}>
            <SegmentedControl
              aria-label="Week starts on"
              value={cfg.weekStartsOn}
              options={[
                { value: "monday", label: "Mon" },
                { value: "sunday", label: "Sun" },
                { value: "saturday", label: "Sat" },
                { value: "locale", label: "locale" },
              ]}
              onChange={(v) => set("weekStartsOn", v)}
            />
          </Field>
          <Field label="Era" hint="display only — emitted Dates stay CE">
            <SegmentedControl aria-label="Era" value={cfg.era} options={["ce", "be"]} onChange={(v) => set("era", v)} />
          </Field>
          <Field label="Time zone">
            <SegmentedControl
              aria-label="Time zone"
              value={cfg.timeZone}
              options={[
                { value: "local", label: "local" },
                { value: "Asia/Bangkok", label: "Bangkok" },
                { value: "America/New_York", label: "New York" },
              ]}
              onChange={(v) => set("timeZone", v)}
            />
          </Field>
          <ControlToggle label="hours: [8, 18]" checked={cfg.businessHours} onChange={(v) => set("businessHours", v)} />
          <ControlToggle label="Show now-line" checked={cfg.showNowLine} onChange={(v) => set("showNowLine", v)} />

          {/* The other direction: what the CALENDAR wrote into the panel. `border-t` is a rule, not a
              surface — a bordered/rounded panel here would owe a <Card> (pnpm surface:check). */}
          <div className="flex flex-col gap-3 border-t border-secondary pt-4">
            {/* No `hint` — a Field prints it AFTER the children, which would strand a caption under
                the Remove button. The empty state carries the instruction instead. */}
            <Field label="Selected event">
              {selected ? (
                <div className="flex flex-col gap-3">
                  <div className="flex items-center gap-2">
                    <Indicator color={selected.color ?? "brand"} />
                    <span className="min-w-0 truncate text-sm font-medium text-primary">{selected.title}</span>
                    <Badge size="sm" color={selected.allDay === true ? "warning" : "brand"}>
                      {selected.allDay === true ? "all-day" : hhmm(selected.start)}
                    </Badge>
                  </div>
                  <SegmentedControl
                    aria-label="Event color"
                    value={selected.color ?? "brand"}
                    options={COLOR_OPTIONS}
                    onChange={(color) => patchSelected({ color })}
                  />
                  <ControlToggle
                    label="disabled"
                    hint="not draggable, not resizable, rendered muted"
                    checked={selected.disabled === true}
                    onChange={(v) => patchSelected({ disabled: v })}
                  />
                  <Button
                    variant="secondary"
                    color="error"
                    size="sm"
                    onClick={() => {
                      setEvents((all) => all.filter((e) => e.id !== selectedId));
                      setSelectedId(null);
                    }}
                  >
                    Remove event
                  </Button>
                </div>
              ) : (
                <span className="text-sm text-tertiary">Click a chip in the calendar.</span>
              )}
            </Field>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setEvents(DEMO_EVENTS);
                setSelectedId(null);
              }}
            >
              Reset events ({events.length})
            </Button>
          </div>
        </>
      }
      footer={<CodeBlock code={buildCalendarCode(cfg, events)} />}
    />
  );
}

/* ============================================================================ */
/*  THE TOOLBAR — the caller's, always                                          */
/* ============================================================================ */

/**
 * The toolbar every demo on this page reuses. It is the caller's code, not the component's.
 *
 * **The date identifies the period; the controls act on it** — so the date block takes the start and
 * every control flushes to the end. The previous shape put prev/next/Today ahead of the heading, which
 * read as three anonymous buttons followed by an explanation of what they had just done.
 *
 * Two lines in the heading: `periodLabel` ("August 2026") over `rangeLabel` ("Aug 1, 2026 – Aug 31,
 * 2026"). Both come off the hook — a caller cannot format either without date-fns, the configured
 * zone and era handling, which is the whole reason the hook exists.
 */
function DemoToolbar({ instance }: { instance: ReturnType<typeof useCalendar<CalendarEvent>> }) {
  return (
    <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-secondary p-3">
      <div className="flex min-w-0 items-center gap-3">
        {/* The today chip — a JUMP control, so it is a real `<button>` wired to `today()`, not a
            decorative box. Its own box, which is why it is hand-drawn rather than a `<Card>`: the
            surface rule exempts a control's own edge (`<button>`/`<a>`/`<label>`). It reads `now`,
            so it never moves as you navigate. */}
        <button
          type="button"
          onClick={instance.today}
          aria-label={`Go to today, ${instance.todayLabel.month} ${instance.todayLabel.day}`}
          className="w-13 shrink-0 overflow-hidden rounded-lg border border-secondary text-center outline-focus-ring focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          {/* A real `border`, NOT `ring-1 ring-inset`. An inset ring is a box-shadow, and an inset
              box-shadow paints BELOW the element's descendants — so this band's opaque fill covered
              the edges it touched and the chip read as a broken box. A border reserves its own space
              outside the content box, where a child cannot reach it. Same family as
              `full-bleed-row-needs-guide-in-row`.

              **No hover effect**, deliberately: the chip is a date read-out that happens to be
              clickable, and it sits beside a `Today` button that already carries the hover
              affordance for the same action. `focus-visible` stays — that is keyboard reachability,
              not a hover treatment. */}
          {/* The divider is the BAND's own `border-b`, not a `border-t` on the day below it. Same
              reason the outer edge is a border: it belongs to the element whose box it bounds, so
              nothing can paint over it and the two halves stay independently restyleable. */}
          <span className="block border-b border-secondary bg-sunken px-2.5 py-0.5 text-2xs font-semibold text-tertiary uppercase">
            {instance.todayLabel.month}
          </span>
          <span className="block px-2.5 py-0 text-md font-semibold text-brand-secondary tabular-nums">{instance.todayLabel.day}</span>
        </button>

        <div className="min-w-0">
          {/* `monthLabel`, not `periodLabel` — always the NAME, so the pair below it is always
              name-over-span. `periodLabel` spans in week/agenda ("Aug 3 – 9, 2026"), which made the
              two lines restate each other. */}
          <div className="flex items-center gap-2">
            <h3 className="truncate text-md font-semibold text-primary">{instance.monthLabel}</h3>
            <Badge size="sm" color="neutral" variant="outline">
              {instance.weekLabel}
            </Badge>
          </div>
          <p className="text-sm text-tertiary tabular-nums">{instance.rangeLabel}</p>
        </div>
      </div>

      {/* Everything that ACTS sits together at the end, in the order you reach for it: step, reset,
          switch view. `ml-auto` rather than `justify-between` alone, so a wrapped row still
          right-aligns instead of springing apart. */}
      <div className="ml-auto flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1">
          <Button variant="secondary" size="sm" iconOnly onClick={instance.prev} aria-label="Previous period" leading={<ChevronLeftIcon />} />
          <Button variant="secondary" size="sm" iconOnly onClick={instance.next} aria-label="Next period" leading={<ChevronRightIcon />} />
        </div>
        <Button variant="secondary" size="sm" onClick={instance.today}>
          Today
        </Button>
        <Tabs
          aria-label="Calendar view"
          items={VIEW_TABS}
          value={instance.view}
          onValueChange={(v) => instance.setView(v as CalendarView)}
          variant="pill"
          size="sm"
        />
      </div>
    </div>
  );
}

const TOOLBAR_CODE = `{/* There is no built-in header. The hook echoes everything a toolbar needs, so the caller
    composes it from the library's own Button + Badge + Tabs and needs no date-fns of its
    own — including every label: monthLabel ("August 2026"), weekLabel ("Week 1"),
    rangeLabel ("Aug 1, 2026 – Aug 31, 2026") and todayLabel ({ month, day }), each
    locale-, era- and timezone-aware. */}
const cal = useCalendar({ events });

<div className="flex flex-wrap items-center justify-between gap-3 border-b border-secondary p-3">
  {/* the date identifies the period — it takes the start */}
  <div className="flex min-w-0 items-center gap-3">
    {/* the today chip is a JUMP control, wired to today() and reading cal.now,
        so it never moves as you navigate */}
    <button
      type="button"
      onClick={cal.today}
      aria-label={\`Go to today, \${cal.todayLabel.month} \${cal.todayLabel.day}\`}
      className="w-13 shrink-0 overflow-hidden rounded-lg border border-secondary text-center"
    >
      {/* a real border, not ring-inset: an inset box-shadow paints BELOW descendants, so the
          band's opaque fill would cover the edges it touches. no hover treatment — the
          Today button beside it already carries one for the same action */}
      <span className="block border-b border-secondary bg-sunken px-2.5 py-0.5 text-2xs font-semibold text-tertiary uppercase">
        {cal.todayLabel.month}
      </span>
      <span className="block px-2.5 py-0 text-md font-semibold text-brand-secondary tabular-nums">{cal.todayLabel.day}</span>
    </button>

    {/* monthLabel is always the NAME ("August 2026"), so the pair reads name-over-span.
        periodLabel would SPAN in week view and restate the line below it. */}
    <div className="min-w-0">
      <div className="flex items-center gap-2">
        <h3 className="truncate text-md font-semibold text-primary">{cal.monthLabel}</h3>
        <Badge size="sm" color="neutral" variant="outline">{cal.weekLabel}</Badge>
      </div>
      <p className="text-sm text-tertiary tabular-nums">{cal.rangeLabel}</p>
    </div>
  </div>

  {/* everything that ACTS flushes to the end: step, reset, switch view */}
  <div className="ml-auto flex flex-wrap items-center gap-2">
    <div className="flex items-center gap-1">
      <Button variant="secondary" size="sm" iconOnly onClick={cal.prev} aria-label="Previous period" leading={<ChevronLeftIcon />} />
      <Button variant="secondary" size="sm" iconOnly onClick={cal.next} aria-label="Next period" leading={<ChevronRightIcon />} />
    </div>
    <Button variant="secondary" size="sm" onClick={cal.today}>Today</Button>
    <Tabs
      aria-label="Calendar view"
      items={[
        { value: "month", label: "Month" },
        { value: "week", label: "Week" },
        { value: "day", label: "Day" },
        { value: "agenda", label: "Agenda" },
      ]}
      value={cal.view}
      onValueChange={(v) => cal.setView(v)}
      variant="pill"
      size="sm"
    />
  </div>
</div>
<Calendar instance={cal} />`;

/* ============================================================================ */
/*  A stage every story reuses                                                  */
/* ============================================================================ */

interface StageProps {
  view: CalendarView;
  events?: readonly CalendarEvent[];
  hours?: [number, number];
  size?: CalendarSize;
  /** Overrides `STAGE_HEIGHT[view]`. */
  height?: string;
  toolbar?: boolean;
  onSlotClick?: (range: { start: Date; end: Date; allDay: boolean }) => void;
  onEventClick?: (event: CalendarEvent) => void;
  canPlace?: (draft: { event: CalendarEvent | null; start: Date; end: Date; allDay: boolean }) => boolean;
}

/**
 * The default stage height, per view.
 *
 * **Month and agenda size to their CONTENT; week and day scroll.** A month grid is 6 rows × the
 * size's cell minimum, so a fixed height either clips the sixth row (which is exactly what happened —
 * `h-[560px]` cut off the 30/31 row) or leaves dead space. Week and day genuinely want a bounded box,
 * because their grid is 10–24 hours tall and the scroller inside is the point.
 */
const STAGE_HEIGHT: Record<CalendarView, string> = {
  month: "h-auto",
  agenda: "h-auto",
  week: "h-[420px]",
  day: "h-[420px]",
};

/**
 * The width every stage on this page is capped at.
 *
 * **`<Calendar>` has no width of its own and should not get one** — the root carries type and layout
 * only, and where a calendar stops growing is a page-shell decision, not a component one. But a month
 * grid left to fill a 2560px window draws 340px-wide cells against a ~140px row, which is a shape no
 * calendar wants. So the cap lives HERE, in the caller, and the page documents it — the same place
 * Untitled UI's own screenshots get their near-square cells from (their container, not a rule).
 */
const STAGE_MAX_W = "max-w-[1100px]";

function Stage({ view, events = DEMO_EVENTS, hours, size, height, toolbar = false, onSlotClick, onEventClick, canPlace }: StageProps) {
  const cal = useCalendar({
    // No `defaultFocusedDate` and no `now`: both default to today / the wall clock, which is where
    // every event in this page's demo data is anchored. An explicit focus date here would be a second
    // source for "which period is on screen" and could disagree with the events.
    events,
    defaultView: view,
    hours,
    onSlotClick,
    onEventClick,
    canPlace,
  });
  return (
    // `w-full` is load-bearing: an `ExampleBlock` stage is a FLEX ROW, and a flex item whose
    // content is itself `min-w-0` (every grid in here) has no automatic minimum left, so the whole
    // calendar collapsed to zero width and the stage rendered as an empty box. The mirror image of
    // the usual `min-w-0` bug: there, a missing one floors a box at its content; here, a present
    // one floors it at nothing.
    <Card variant="outlined" padding="none" className={cn("flex w-full min-w-0 flex-col overflow-hidden", STAGE_MAX_W, height ?? STAGE_HEIGHT[view])}>
      {toolbar ? <DemoToolbar instance={cal} /> : null}
      <Calendar instance={cal} size={size} className="min-h-0 flex-1" />
    </Card>
  );
}

/* ============================================================================ */
/*  VIEWS                                                                       */
/* ============================================================================ */

const MONTH_CODE = `{/* Month — 7 columns × ALWAYS 6 rows, so navigating a 5-row month to a 6-row one never
    jumps the grid height. Multi-day events render as one spanning bar per week row. */}
const cal = useCalendar({ events, defaultView: "month" });
<Calendar instance={cal} />`;

const WEEK_CODE = `{/* Week — a sticky hour gutter + 7 day columns, plus a sticky all-day row on top fed by
    the SAME lane assignment month view draws its bars from. Overlapping events split the
    column width; touching ones (a.end === b.start) do not. */}
const cal = useCalendar({ events, defaultView: "week", hours: [8, 18] });
<Calendar instance={cal} />`;

const DAY_CODE = `{/* Day — the same grid with one column. Not a second implementation: a dayCount of 1.

    No \`hours\` here, deliberately: the now-line is what this story is for, and a business-hours
    window only contains it between 08:00 and 18:00. The full 24h grid always does. */}
const cal = useCalendar({ events, defaultView: "day" });
<Calendar instance={cal} />`;

const AGENDA_CODE = `{/* Agenda — the same week as a <dl> list. Empty days keep their heading, because a quiet
    week must not read as a short one. */}
const cal = useCalendar({ events, defaultView: "agenda" });
<Calendar instance={cal} />`;

/* ============================================================================ */
/*  EVENTS                                                                      */
/* ============================================================================ */

/** One per colour, walking this week's columns from its Monday — so all six sit in one week view. */
const COLOR_EVENTS: CalendarEvent[] = (["brand", "success", "warning", "error", "info", "neutral"] as SemanticColor[]).map((color, i) => ({
  id: color,
  title: color,
  start: at(i - DOW, 9),
  end: at(i - DOW, 10, 30),
  color,
}));

const COLOR_CODE = `{/* The six-tone axis, same as Badge/Button — a chip and a badge of one colour match. */}
const events = (["brand", "success", "warning", "error", "info", "neutral"] as const).map((color, i) => ({
  id: color,
  title: color,
  start: new Date(${ymd(at(-DOW))} + i, 9),
  end: new Date(${ymd(at(-DOW))} + i, 10, 30),
  color,
}));

const cal = useCalendar({ events, defaultView: "week" });
<Calendar instance={cal} />`;

const SLOT_EVENTS: CalendarEvent[] = [
  { id: "a", title: "Triage", start: at(0, 9), end: at(0, 10), color: "brand", leading: <Indicator color="brand" /> },
  {
    id: "b",
    title: "Backlog grooming",
    start: at(0, 11),
    end: at(0, 12),
    color: "success",
    trailing: (
      <Badge seamless size="sm">
        4
      </Badge>
    ),
  },
];

const SLOT_CODE = `{/* Slots only — there is no renderEvent. A status dot is an <Indicator>, a count is a
    <Badge seamless> inheriting the chip's own colour. A slot never aria-hidden's the
    caller's node, so the count IS announced. */}
const events = [
  { id: "a", title: "Triage", start: ${dateLiteral(at(0, 9), false)}, end: ${dateLiteral(at(0, 10), false)},
    color: "brand", leading: <Indicator color="brand" /> },
  { id: "b", title: "Backlog grooming", start: ${dateLiteral(at(0, 11), false)}, end: ${dateLiteral(at(0, 12), false)},
    color: "success", trailing: <Badge seamless size="sm">4</Badge> },
];

const cal = useCalendar({ events, defaultView: "day", hours: [8, 14] });
<Calendar instance={cal} />`;

const OVERFLOW_EVENTS: CalendarEvent[] = Array.from({ length: 5 }, (_, i) => ({
  id: `o${i}`,
  title: `Sprint ${i + 1}`,
  start: at(-1),
  end: at(2),
  allDay: true,
  color: (["brand", "success", "warning", "error", "info"] as SemanticColor[])[i],
}));

const OVERFLOW_CODE = `{/* Month view budgets 3 lanes per cell. Past that the rest become a "+N more" trigger
    that opens a non-modal Popover listing them — never silently hidden, and never a
    Dialog (which would blank the page to show three rows). */}
const events = Array.from({ length: 5 }, (_, i) => ({
  id: "o" + i,
  title: "Sprint " + (i + 1),
  start: ${dateLiteral(at(-1), true)},
  end: ${dateLiteral(at(2), true)},
  allDay: true,
}));

const cal = useCalendar({ events });
<Calendar instance={cal} />`;

const OVERLAP_EVENTS: CalendarEvent[] = [
  { id: "x", title: "Back-to-back A", start: at(0, 9), end: at(0, 10), color: "neutral" },
  { id: "y", title: "Back-to-back B", start: at(0, 10), end: at(0, 11), color: "neutral" },
  { id: "p", title: "Overlapping A", start: at(0, 12), end: at(0, 14), color: "brand" },
  { id: "q", title: "Overlapping B", start: at(0, 13), end: at(0, 15), color: "success" },
  { id: "r", title: "Overlapping C", start: at(0, 13, 30), end: at(0, 14, 30), color: "warning" },
];

const OVERLAP_CODE = `{/* TOUCHING is not OVERLAPPING. The first pair is back-to-back (a.end === b.start) and
    stays full width; the second three genuinely overlap and split it. A strict test is the
    whole difference between a clean day and one where every consecutive pair is half-width. */}
const events = [
  { id: "x", title: "Back-to-back A", start: ${dateLiteral(at(0, 9), false)}, end: ${dateLiteral(at(0, 10), false)} },
  { id: "y", title: "Back-to-back B", start: ${dateLiteral(at(0, 10), false)}, end: ${dateLiteral(at(0, 11), false)} },

  { id: "p", title: "Overlapping A", start: ${dateLiteral(at(0, 12), false)}, end: ${dateLiteral(at(0, 14), false)} },
  { id: "q", title: "Overlapping B", start: ${dateLiteral(at(0, 13), false)}, end: ${dateLiteral(at(0, 15), false)} },
  { id: "r", title: "Overlapping C", start: ${dateLiteral(at(0, 13, 30), false)}, end: ${dateLiteral(at(0, 14, 30), false)} },
];

const cal = useCalendar({ events, defaultView: "day", hours: [8, 18] });
<Calendar instance={cal} />`;

/* ============================================================================ */
/*  INTERACTION — drag, resize, create, and grab mode                           */
/* ============================================================================ */

/* A shown snippet that itself contains template literals and `${}` cannot be a `String.raw`
 * template — the inner backtick terminates the outer one and the interpolation runs. So these three
 * are line ARRAYS of plain strings. */
const RESCHEDULE_CODE = [
  "{/* Drag the chip body to MOVE it, its top or bottom edge to RESIZE, and sweep empty",
  "    space to CREATE. Everything snaps in MINUTES and derives its pixels, so the ghost and",
  "    the committed value can never disagree — the whole reason no drag library was adopted.",
  "",
  "    Keyboard: focus a chip, press Enter to grab it, then arrows to move (Shift+arrows to",
  "    resize the end), Enter to confirm, Escape to cancel. Same geometry, different input. */}",
  "const [log, setLog] = React.useState([]);",
  "",
  "const hhmm = (d) => d.toTimeString().slice(0, 5);",
  "",
  "const cal = useCalendar({",
  "  events,",
  '  defaultView: "week",',
  "  hours: [8, 18],",
  "  onEventChange: (event, next) =>",
  '    setLog((l) => [event.title + " → " + hhmm(next.start) + "–" + hhmm(next.end), ...l].slice(0, 4)),',
  "  onSlotClick: (range) =>",
  '    setLog((l) => ["created " + hhmm(range.start) + "–" + hhmm(range.end), ...l].slice(0, 4)),',
  "});",
  "",
  "<Calendar instance={cal} />",
].join("\n");

const BLACKOUT_CODE = [
  "{/* canPlace refuses the 12:00 hour. While it is false the ghost renders with an error",
  "    ring and cursor-not-allowed, and the drop is REFUSED — so nothing ever lands somewhere",
  "    the rules forbid, and there is no land-then-snap-back flicker.",
  "",
  "    In grab mode a refused arrow press announces NOTHING and moves nothing: a refused",
  "    move should feel like a wall, not an error. */}",
  "const cal = useCalendar({",
  "  events,",
  '  defaultView: "day",',
  "  hours: [8, 18],",
  "  canPlace: ({ start }) => start.getHours() !== 12,",
  "  onEventChange: (event, next) => save(event, next),",
  "});",
  "",
  "<Calendar instance={cal} />",
].join("\n");

const GRAB_CODE = [
  "{/* Grab mode needs no props — it is on for every chip. WCAG 2.1.1 for rescheduling: a",
  '    pointer-only drag makes the feature unreachable, and "edit it in a dialog" is a',
  "    different feature, not an equivalent.",
  "",
  "      Enter / Space   pick up            (announced immediately)",
  "      Up / Down       move one slot",
  "      Left / Right    move one day",
  "      Shift+Up/Down   resize the end",
  "      Enter           confirm  -> onEventChange",
  "      Escape          cancel   -> nothing fires",
  "      blur            release  -> a mode must not survive losing focus  */}",
  'const cal = useCalendar({ events, defaultView: "day", hours: [8, 18], onEventChange: save });',
  "<Calendar instance={cal} />",
].join("\n");

/** A short readout of what the gestures committed, so a reader can see the values. */
function GestureLog({ lines, idle }: { lines: readonly string[]; idle: string }) {
  return (
    <Card variant="subtle" padding="sm" className="flex min-w-0 flex-col gap-1">
      <div className="flex items-center gap-2">
        <Indicator color={lines.length > 0 ? "success" : "neutral"} />
        <span className="text-sm font-medium text-primary">{lines.length > 0 ? "Committed" : idle}</span>
      </div>
      {lines.length > 0 ? (
        <ul className="flex flex-col gap-0.5">
          {lines.map((line, i) => (
            <li key={i} className="text-xs text-tertiary tabular-nums">
              {line}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-xs text-tertiary">
          Or focus a chip and press <kbd>Enter</kbd>, then the arrow keys.
        </p>
      )}
    </Card>
  );
}

function RescheduleScene() {
  const [log, setLog] = React.useState<readonly string[]>([]);
  const cal = useCalendar({
    events: DEMO_EVENTS,
    defaultView: "week",
    hours: [8, 18],
    onEventChange: (event, next) => setLog((l) => [`${event.title} → ${hhmm(next.start)}–${hhmm(next.end)}`, ...l].slice(0, 4)),
    onSlotClick: (range) => setLog((l) => [`created ${hhmm(range.start)}–${hhmm(range.end)}`, ...l].slice(0, 4)),
  });
  return (
    // `data-scene` is a test hook for the tier-3 Playwright spec — the same shape as DialogPage's
    // `data-hero-open`, which the gallery capture already relies on.
    <div data-scene="reschedule" className="flex w-full flex-col gap-3">
      <Card variant="outlined" padding="none" className="flex h-[420px] w-full min-w-0 flex-col overflow-hidden">
        <DemoToolbar instance={cal} />
        <Calendar instance={cal} className="min-h-0 flex-1" />
      </Card>
      <GestureLog lines={log} idle="Drag a chip, an edge, or empty space" />
    </div>
  );
}

function BlackoutScene() {
  const [log, setLog] = React.useState<readonly string[]>([]);
  const cal = useCalendar({
    events: CLINIC_EVENTS,
    defaultView: "day",
    hours: [8, 18],
    canPlace: ({ start }) => start.getHours() !== 12,
    onEventChange: (event, next) => setLog((l) => [`${event.title} → ${hhmm(next.start)}–${hhmm(next.end)}`, ...l].slice(0, 4)),
  });
  return (
    <div data-scene="blackout" className="flex w-full flex-col gap-3">
      <Card variant="outlined" padding="none" className="flex h-[420px] w-full min-w-0 flex-col overflow-hidden">
        <Calendar instance={cal} className="min-h-0 flex-1" />
      </Card>
      <GestureLog lines={log} idle="Drag onto the 12:00 hour to see it refused" />
    </div>
  );
}

/* ============================================================================ */
/*  WHY                                                                         */
/* ============================================================================ */

const WHY_STATE_CODE = `{/* ONE state owner. <Calendar> takes ONLY the instance — there is no events /
    view / timeZone prop beside it, so nothing can be silently dead and no two
    channels can disagree. The cost, paid deliberately: two statements, not one. */}
const cal = useCalendar({ events, defaultView: "week" });
<Calendar instance={cal} />

{/* Each of these is a TYPE error, and Calendar.test-d.tsx asserts that it stays one:
      <Calendar />                              ← instance is required
      <Calendar instance={cal} events={…} />    ← no second data channel
      <Calendar instance={cal} view="week" />   ← no second view channel */}`;

/**
 * The two events this block explains — one timed, one all-day.
 *
 * Declared here rather than picked out of `DEMO_EVENTS`, so the snippet below and `WireDemo` beside it
 * read from ONE pair: the wire strings the snippet prints in its comments are literally what
 * `serializeEvent` returns for the events the demo renders, and the block cannot claim one value and
 * print another.
 */
const WIRE_TIMED: CalendarEvent = { id: "1", title: "Standup", start: at(0, 9), end: at(0, 9, 30) };
const WIRE_ALLDAY: CalendarEvent = { id: "2", title: "Offsite", start: at(NEXT_DAY), end: at(NEXT_DAY + 3), allDay: true };

const WHY_WIRE_CODE = `{/* Date in, UTC out — with ONE exception the library refuses to leave to a caller.
    A timed event's start is an INSTANT; an all-day event's start is a calendar DATE, and
    toISOString() on a local midnight is the PREVIOUS day everywhere east of UTC.
    serializeEvent picks the right form per event, so the choice is never a judgment call. */}
import { serializeEvent } from "jenosize-ui";

const timed = { id: "1", title: "Standup", start: ${dateLiteral(WIRE_TIMED.start, false)}, end: ${dateLiteral(WIRE_TIMED.end, false)} };
const holiday = { id: "2", title: "Offsite", start: ${dateLiteral(WIRE_ALLDAY.start, true)}, end: ${dateLiteral(WIRE_ALLDAY.end, true)}, allDay: true };

serializeEvent(timed);    // { start: "${serializeEvent(WIRE_TIMED).start}", end: … }   ← an instant
serializeEvent(holiday);  // { start: "${serializeEvent(WIRE_ALLDAY).start}",              end: … }   ← a date`;

function WireDemo() {
  const shown = [WIRE_TIMED, WIRE_ALLDAY];
  return (
    <div className="flex w-full flex-col gap-3">
      {shown.map((event) => {
        const wire = serializeEvent(event);
        return (
          <Card key={event.id} variant="subtle" padding="md" className="flex flex-col gap-1">
            <div className="flex items-center gap-2">
              <Indicator color={event.allDay === true ? "warning" : "brand"} />
              <span className="text-sm font-medium text-primary">{event.title}</span>
              <Badge color={event.allDay === true ? "warning" : "brand"} size="sm">
                {event.allDay === true ? "all-day → a DATE" : "timed → an INSTANT"}
              </Badge>
            </div>
            <code className="text-xs text-tertiary">
              start: {JSON.stringify(wire.start)} · end: {JSON.stringify(wire.end)}
            </code>
          </Card>
        );
      })}
    </div>
  );
}

const WHY_RESPONSIVE_CODE = `{/* Responsive is pure CSS, and cal.view is NEVER mutated. Narrow the window (or this
    block) and week view collapses to one column with the hour axis intact, while month
    keeps its 7 columns and turns chips into dots. No ResizeObserver, no first-paint
    flash, no hydration mismatch — and the toolbar's view switcher never jumps to "Day". */}
const cal = useCalendar({ events, defaultView: "week", hours: [8, 18] });
<Calendar instance={cal} />`;

/* ============================================================================ */
/*  REAL SCREENS                                                                */
/* ============================================================================ */

/** Today's clinic list — the scene is a DAY view, and a day view opens on today. */
const CLINIC_EVENTS: CalendarEvent[] = [
  { id: "c1", title: "A. Rivera — follow-up", start: at(0, 9), end: at(0, 9, 30), color: "brand" },
  { id: "c2", title: "M. Chen — new patient", start: at(0, 10), end: at(0, 11), color: "success" },
  { id: "c3", title: "Lunch", start: at(0, 12), end: at(0, 13), color: "neutral" },
  { id: "c4", title: "K. Osei — review", start: at(0, 14), end: at(0, 14, 30), color: "brand" },
  { id: "c5", title: "Theatre list", start: at(0, 15), end: at(0, 17), color: "warning" },
];

const CLINIC_CODE = `{/* A clinic day: hours [8, 18] so the empty night is not drawn, 15-minute slots, and a
    canPlace that refuses the lunch hour — a refused slot is disabled and says so in its
    accessible name, so nothing ever lands somewhere the rules forbid. */}
const events = [
  { id: "c1", title: "A. Rivera — follow-up", start: ${dateLiteral(at(0, 9), false)}, end: ${dateLiteral(at(0, 9, 30), false)} },
  { id: "c3", title: "Lunch", start: ${dateLiteral(at(0, 12), false)}, end: ${dateLiteral(at(0, 13), false)} },
];

const cal = useCalendar({
  events,
  defaultView: "day",
  hours: [8, 18],
  slotDuration: 15,
  canPlace: ({ start }) => start.getHours() !== 12,
  onSlotClick: (range) => book(range),
});

<Calendar instance={cal} />`;

function ClinicScene() {
  const [last, setLast] = React.useState<string | null>(null);
  const cal = useCalendar({
    events: CLINIC_EVENTS,
    defaultView: "day",
    hours: [8, 18],
    slotDuration: 15,
    canPlace: ({ start }) => start.getHours() !== 12,
    onSlotClick: (range) => setLast(`${range.start.toTimeString().slice(0, 5)} – ${range.end.toTimeString().slice(0, 5)}`),
  });
  return (
    <div className="flex w-full flex-col gap-3">
      <Card variant="outlined" padding="none" className="flex h-[420px] min-w-0 flex-col overflow-hidden">
        <DemoToolbar instance={cal} />
        <Calendar instance={cal} className="min-h-0 flex-1" />
      </Card>
      <Card variant="subtle" padding="sm" className="flex items-center gap-2">
        <Indicator color={last ? "success" : "neutral"} />
        <span className="text-sm text-tertiary">{last ? `Booked ${last}. The 12:00 hour refuses every slot.` : "Click an empty slot to book it."}</span>
      </Card>
    </div>
  );
}

/**
 * Stays across THIS month, by day-of-month rather than by an offset from today.
 *
 * The scene is a month view, so the run must read as a booked month — offsets from today would slide
 * the whole ladder off the grid's start or end depending on the day the page is opened.
 */
/** Broken out so `BOOKING_CODE` can print this stay's REAL wire value rather than assert one. */
const FIRST_STAY: CalendarEvent = { id: "b1", title: "Suite 4 — Rhye", start: thisMonth(3), end: thisMonth(6), allDay: true, color: "brand" };

const BOOKING_EVENTS: CalendarEvent[] = [
  FIRST_STAY,
  { id: "b2", title: "Suite 1 — Chen", start: thisMonth(5), end: thisMonth(9), allDay: true, color: "success" },
  { id: "b3", title: "Suite 2 — Osei", start: thisMonth(8), end: thisMonth(12), allDay: true, color: "warning" },
  { id: "b4", title: "Suite 3 — Ferrari", start: thisMonth(11), end: thisMonth(14), allDay: true, color: "info" },
  { id: "b5", title: "Deep clean", start: thisMonth(17), end: thisMonth(18), allDay: true, color: "neutral" },
];

const BOOKING_CODE = `{/* A booking calendar. Every stay is an ALL-DAY event, so its start/end carry DATE
    semantics and serializeEvent ships "${serializeEvent(FIRST_STAY).start}", not an instant. Multi-day stays render
    as one bar per week row, with a continuation chevron where the week cuts them. */}
const events = [
  { id: "b1", title: "Suite 4 — Rhye", start: ${dateLiteral(thisMonth(3), true)}, end: ${dateLiteral(thisMonth(6), true)}, allDay: true },
  { id: "b2", title: "Suite 1 — Chen", start: ${dateLiteral(thisMonth(5), true)}, end: ${dateLiteral(thisMonth(9), true)}, allDay: true },
];

const cal = useCalendar({ events });
<Calendar instance={cal} />`;

/* ============================================================================ */
/*  PAGE                                                                        */
/* ============================================================================ */

const CALENDAR_LABELS_NOTE =
  "The view switcher, the empty agenda line, an unavailable slot — and the four keyboard-drag announcements a screen-reader user hears while moving an event, which no screenshot and no design review can surface.";

const CALENDAR_LABELS_CODE = `import { Calendar, JenosizeUIProvider, useCalendar } from "jenosize-ui";

{/* The live-region keys are the ones worth translating first: they are the only thing a
    keyboard-drag user hears, and they are invisible to every visual check. */}
<JenosizeUIProvider
  labels={{
    calendar: {
      agendaEmpty: "ไม่มีกิจกรรม",
      unavailable: "ไม่ว่าง",
      // \`when\` arrives ALREADY FORMATTED in the app's locale, zone and era — a translator
      // must never have to reimplement a date format, only reorder the words around it.
      movedTo: (c) => \`ย้าย \${c.title} ไปที่ \${c.when}\`,
      grabbed: (c) => \`จับ \${c.title} แล้ว\`,
    },
  }}
>
  {children}
</JenosizeUIProvider>

{/* Per instance. \`labels\` is republished through the portal, so all three views and the
    grab-mode announcer read the same override. */}
<Calendar instance={calendar} labels={{ agendaEmpty: "ว่างทั้งวัน" }} />`;

export function CalendarPage() {
  return (
    <div className="flex flex-col gap-10">
      <PageHeader
        title="Event calendar"
        description={
          <>
            An event calendar — month, week, day and agenda — on a required <code>useCalendar()</code> instance. The caller owns the toolbar; the hook gives it
            everything it needs. The component is exported as <code>&lt;Calendar&gt;</code>; the row is named for what it shows, because this is{" "}
            <strong>not</strong> the month grid you pick a date from — that is <code>DateCalendar</code>, on the Date calendar page. An event's{" "}
            <code>start</code> is an <em>instant</em> and needs <code>toISOString()</code>; a picked date is local midnight and must never see it.
          </>
        }
        importLine={'import { Calendar, useCalendar } from "jenosize-ui"'}
      />

      <SectionNav sections={SECTIONS} />

      <section id="playground" className="flex scroll-mt-28 flex-col gap-10">
        <CalendarPlayground />
      </section>

      <section id="views" className="flex scroll-mt-28 flex-col gap-10">
        <Category title="Views" description="Four views, one instance, one set of events. `view` lives on the hook, so a switcher is the caller's Tabs." />

        <ExampleBlock title="Month" description="7 columns × always 6 rows. Multi-day events span as bars." code={MONTH_CODE} hero>
          <Stage view="month" />
        </ExampleBlock>

        <ExampleBlock
          title="Week"
          description={
            <>
              A sticky hour gutter and a sticky all-day row, both of which route through the shared <code>warnStickyNoScrollport</code> tripwire — a calendar
              dropped into an <code>overflow-hidden</code> panel would otherwise lose both silently.
            </>
          }
          code={WEEK_CODE}
        >
          <Stage view="week" hours={[8, 18]} />
        </ExampleBlock>

        <ExampleBlock title="Day" description="The same grid with one column — a `dayCount` of 1, not a second implementation." code={DAY_CODE}>
          {/* The ONE stage with no `hours`, because this is where the now-line has to be visible: an
              [8, 18] window only contains it during business hours, so opening the page in the evening
              read as the line being broken in day view. The full grid always contains it. */}
          <Stage view="day" />
        </ExampleBlock>

        <ExampleBlock title="Agenda" description="The week as a list. Empty days keep their heading." code={AGENDA_CODE}>
          <Stage view="agenda" />
        </ExampleBlock>
      </section>

      <section id="events" className="flex scroll-mt-28 flex-col gap-10">
        <Category title="The event model" description="An extensible interface plus a generic — extend it and your payload survives every callback." />

        <ExampleBlock title="Six colours, from the shared axis" code={COLOR_CODE}>
          <Stage view="week" events={COLOR_EVENTS} hours={[8, 12]} />
        </ExampleBlock>

        <ExampleBlock
          title="leading / trailing slots — and no renderEvent"
          description={
            <>
              The chip's whole surface is <code>title</code> ＋ <code>color</code> ＋ two node slots. A render prop would be a data→node carve-out to argue
              about; the slots express every case that has come up.
            </>
          }
          code={SLOT_CODE}
        >
          <Stage view="day" events={SLOT_EVENTS} hours={[8, 14]} height="h-[320px]" />
        </ExampleBlock>

        <ExampleBlock
          title="Touching is not overlapping"
          description="Back-to-back meetings stay full width; genuinely overlapping ones split it. The first pair below is back-to-back, the next three overlap."
          code={OVERLAP_CODE}
        >
          <Stage view="day" events={OVERLAP_EVENTS} hours={[8, 18]} />
        </ExampleBlock>

        <ExampleBlock
          title="Overflow — the “+N more” popover"
          description="A month cell budgets 3 lanes. The rest are counted per day and listed in a non-modal Popover, never silently dropped."
          code={OVERFLOW_CODE}
        >
          <Stage view="month" events={OVERFLOW_EVENTS} />
        </ExampleBlock>
      </section>

      <section id="toolbar" className="flex scroll-mt-28 flex-col gap-10">
        <Category title="The toolbar is yours" description="Why the hook exists at all." />
        <ExampleBlock
          title="periodLabel · prev · next · today · view"
          description={
            <>
              The heading is locale-, era- <strong>and</strong> zone-dependent, and so is every step. Without the hook every consumer would re-implement that
              arithmetic; with it they read <code>cal.periodLabel</code> and call <code>cal.prev()</code>.
            </>
          }
          code={TOOLBAR_CODE}
        >
          <Stage view="week" hours={[8, 18]} toolbar />
        </ExampleBlock>
      </section>

      <section id="interaction" className="flex scroll-mt-28 flex-col gap-10">
        <Category
          title="Rescheduling"
          description={
            <>
              Move, resize and create — by pointer, by touch, and by keyboard. Every path calls the same pure functions, so they cannot disagree about what a
              step means.
            </>
          }
        />

        <ExampleBlock
          title="Drag to move · drag an edge to resize · sweep to create"
          description={
            <>
              A drag starts after 4px (mouse) or a 250ms long-press (touch), so a click is never a drag and a swipe still scrolls the grid. The source stays put
              at half opacity while a ghost previews the snapped target and prints the time it will land on. <code>Escape</code> mid-drag restores everything
              and fires nothing.
            </>
          }
          code={RESCHEDULE_CODE}
        >
          <RescheduleScene />
        </ExampleBlock>

        <ExampleBlock
          title="canPlace refuses a blackout window"
          description={
            <>
              Try dragging anything onto the 12:00 hour. The ghost turns to an error ring with <code>cursor-not-allowed</code> and the drop is refused — nothing
              ever lands where the rules forbid, and there is no land-then-snap-back flicker. In grab mode a refused arrow announces nothing and moves nothing:
              a wall, not an error.
            </>
          }
          code={BLACKOUT_CODE}
        >
          <BlackoutScene />
        </ExampleBlock>

        <ExampleBlock
          title="Grab mode — the keyboard equivalent"
          description={
            <>
              Tab to a chip and press <kbd>Enter</kbd> or <kbd>Space</kbd> to pick it up, then <kbd>↑</kbd>/<kbd>↓</kbd> to move by one slot, <kbd>←</kbd>/
              <kbd>→</kbd> by one day, <kbd>Shift</kbd>+<kbd>↑</kbd>/<kbd>↓</kbd> to resize the end, <kbd>Enter</kbd> to confirm and <kbd>Escape</kbd> to
              cancel. One <code>aria-live</code> region announces the pick-up immediately and each committed move once — debounced, because a held arrow would
              otherwise flood the buffer. Losing focus releases the hold.
            </>
          }
          code={GRAB_CODE}
        >
          <Stage view="day" hours={[8, 18]} />
        </ExampleBlock>
      </section>

      <section id="why" className="flex scroll-mt-28 flex-col gap-10">
        <Category title="Why it looks like this" description="The three decisions a reader will question." />

        <ExampleBlock
          title="One state owner"
          description={
            <>
              A hook instance is <strong>exclusive</strong>, not additive: <code>&lt;Calendar&gt;</code> takes only <code>instance</code>, plus the two
              presentational props that are genuinely the view's. The cost is two statements instead of one, paid deliberately.
            </>
          }
          code={WHY_STATE_CODE}
        >
          <Stage view="week" hours={[8, 18]} height="h-[320px]" />
        </ExampleBlock>

        <ExampleBlock
          title="Date in, UTC out — and the one exception"
          description={
            <>
              A <code>Date</code> is a UTC instant, but an all-day event's <code>start</code> is a calendar <em>date</em>, and <code>toISOString()</code> on a
              local midnight is the previous day everywhere east of UTC. That is the most-shipped bug in calendar products, so <code>serializeEvent</code> makes
              the choice instead of the caller.
            </>
          }
          code={WHY_WIRE_CODE}
        >
          <WireDemo />
        </ExampleBlock>

        <ExampleBlock
          title="Responsive is CSS, and cal.view is never mutated"
          description="Narrow this block's width: week collapses to one column, month turns chips into dots. No ResizeObserver, no flash, no effectiveView — so the view switcher never visibly jumps."
          code={WHY_RESPONSIVE_CODE}
        >
          <Stage view="week" hours={[8, 18]} />
        </ExampleBlock>
      </section>

      <section id="scenes" className="flex scroll-mt-28 flex-col gap-10">
        <Category
          title="Real screens"
          description={
            <>
              What it looks like doing its actual job. Note that <strong>click-to-create ships and pointer drag does not yet</strong> — the hook already exposes
              the whole reschedule surface (<code>draft</code>, <code>grabbed</code>, <code>commit</code>) and the pure geometry behind it, but no gesture
              drives them; see the spec&apos;s <em>Rescheduling</em> section.
            </>
          }
        />

        <ExampleBlock
          title="A clinic day — hours, 15-minute slots, and a canPlace blackout"
          description="Click an empty slot to book it — or sweep across several to book a longer visit. The 12:00 hour refuses every slot, and a refused slot is disabled and says so in its accessible name."
          code={CLINIC_CODE}
        >
          <ClinicScene />
        </ExampleBlock>

        <ExampleBlock
          title="A booking calendar — every stay is an all-day range"
          description="Multi-day stays render as one bar per week row, with a continuation chevron where the week cuts them."
          code={BOOKING_CODE}
        >
          <Stage view="month" events={BOOKING_EVENTS} />
        </ExampleBlock>
      </section>

      <section id="reference" className="flex scroll-mt-28 flex-col gap-10">
        <Category title="Reference" description="The exhaustive appendix — every view × every size. Flip each block to dark." />

        {SIZE_OPTIONS.map((size) => (
          <ExampleBlock
            key={size}
            title={`size="${size}"`}
            description={`Slot ${{ sm: 32, md: 40, lg: 48 }[size]}px · month cell ${{ sm: 88, md: 104, lg: 120 }[size]}px · chip ${size === "sm" ? "text-xs" : "text-sm"}`}
            code={[
              `{/* size="${size}" — the ladder moves the slot height, the month cell height and the chip type step. */}`,
              `const cal = useCalendar({ events, defaultView: "week", hours: [8, 18] });`,
              `<Calendar instance={cal} size="${size}" />`,
            ].join("\n")}
          >
            <div className="flex w-full flex-col gap-4">
              <Stage view="week" size={size} hours={[8, 18]} height="h-[360px]" />
              <Stage view="month" size={size} />
            </div>
          </ExampleBlock>
        ))}

        <ExampleBlock
          title="Every view, at one size"
          code={[
            "{/* All four views over the same events, each reading the same wall clock. */}",
            "{(['month', 'week', 'day', 'agenda'] as const).map((view) => {",
            "  const cal = useCalendar({ events, defaultView: view });",
            "  return <Calendar key={view} instance={cal} />;",
            "})}",
          ].join("\n")}
        >
          <div className="flex w-full flex-col gap-4">
            {VIEW_OPTIONS.map((view) => (
              <Stage
                key={view}
                view={view}
                hours={view === "month" || view === "agenda" ? undefined : [8, 18]}
                height={view === "month" || view === "agenda" ? undefined : "h-[360px]"}
              />
            ))}
          </div>
        </ExampleBlock>
      </section>
      <LabelsBlock note={CALENDAR_LABELS_NOTE} code={CALENDAR_LABELS_CODE} />
    </div>
  );
}
