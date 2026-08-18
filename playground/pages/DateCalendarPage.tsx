import { enUS, th } from "date-fns/locale";
import * as React from "react";

import { Button, Card, DateCalendar, DateRangeCalendar, type DateCalendarSize, type DateRangeValue, type Era, type WeekStart } from "../../src";
import { Category } from "../ui/Category";
import { CodeBlock } from "../ui/CodeBlock";
import { ControlPanel } from "../ui/controls/ControlPanel";
import { ControlToggle } from "../ui/controls/ControlToggle";
import { Field } from "../ui/controls/Field";
import { SegmentedControl } from "../ui/controls/SegmentedControl";
import { ExampleBlock } from "../ui/ExampleBlock";
import { LabelsBlock } from "../ui/LabelsBlock";
import { PageHeader } from "../ui/PageHeader";
import { StoryPlayground } from "../ui/StoryPlayground";

/* ============================================================================ */
/*  THIS MONTH — every date on this page is relative to the real clock          */
/* ============================================================================ */

/**
 * Every grid opens on the CURRENT month, and every seeded value is a day inside it.
 *
 * These were fixed `new Date(2026, 7, …)` literals so that a screenshot taken in November matched one
 * taken in August. The cost was worse than the problem: a grid marks today with a brand dot and brand
 * text, so a fixed `defaultMonth` put that dot on a real cell for one month a year and on NO cell for
 * the other eleven — the demo's most obvious affordance, missing, on a page about a month grid.
 *
 * Determinism now comes from the TEST: `tests/visual/pages.spec.ts` pins this slug's clock with
 * `page.clock.setFixedTime` before navigating, which the module-scope `new Date()` below reads.
 */
const LOADED_AT = new Date();

/** `day(5)` = the 5th of this month. Overflow rolls the month. */
const day = (date: number) => new Date(LOADED_AT.getFullYear(), LOADED_AT.getMonth(), date);

/**
 * `day(5)` → `new Date(2026, 7, 5)` — a shown snippet's dates come from the SAME values the preview
 * renders.
 *
 * This is also what keeps `pnpm snippet:check` green: a snippet may name only symbols the reader can
 * see, so interpolating the literal is correct where `min={DAY5}` would be a page-local const the
 * reader has no way to resolve.
 */
const dateLiteral = (d: Date) => `new Date(${d.getFullYear()}, ${d.getMonth()}, ${d.getDate()})`;

/** The month every `defaultMonth` opens on, and the days the stories seed. */
const MONTH_START = day(1);
const DAY5 = day(5);
const DAY9 = day(9);
const DAY12 = day(12);
const DAY20 = day(20);

const SIZE_OPTIONS = ["sm", "md", "lg"] as const satisfies readonly DateCalendarSize[];
const ERA_OPTIONS = ["ce", "be"] as const satisfies readonly Era[];

const CELL_META: Record<DateCalendarSize, string> = { sm: "32px cells", md: "40px cells", lg: "44px cells" };

/** A labelled example cell inside a reference block. */
function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <p className="font-mono text-xs text-tertiary">{label}</p>
      {children}
    </div>
  );
}

/* ============================================================================ */
/*  KITCHEN-SINK PLAYGROUND                                                     */
/* ============================================================================ */

type Which = "single" | "range";

interface Cfg {
  which: Which;
  size: DateCalendarSize;
  era: Era;
  thai: boolean;
  weekStartsOn: WeekStart;
  bounded: boolean;
  noWeekends: boolean;
  oneMonth: boolean;
}

const WHICH_LABEL: Record<Which, string> = { single: "DateCalendar", range: "DateRangeCalendar" };

/** The ONE config the preview and the code both read, so the two cannot drift. */
function resolveCfg(cfg: Cfg) {
  return {
    size: cfg.size,
    era: cfg.era,
    locale: cfg.thai ? th : enUS,
    weekStartsOn: cfg.weekStartsOn,
    min: cfg.bounded ? DAY5 : undefined,
    max: cfg.bounded ? DAY20 : undefined,
    disabledDates: cfg.noWeekends ? (d: Date) => d.getDay() === 0 || d.getDay() === 6 : undefined,
    months: (cfg.oneMonth ? 1 : 2) as 1 | 2,
  };
}

function buildGridCode(cfg: Cfg): string {
  const common = [
    ...(cfg.size === "md" ? [] : [`  size="${cfg.size}"`]),
    ...(cfg.era === "ce" ? [] : ['  era="be"']),
    ...(cfg.thai ? ["  locale={th}"] : []),
    ...(cfg.weekStartsOn === "monday" ? [] : [`  weekStartsOn="${cfg.weekStartsOn}"`]),
    ...(cfg.bounded ? [`  min={${dateLiteral(DAY5)}}`, `  max={${dateLiteral(DAY20)}}`] : []),
    ...(cfg.noWeekends ? ["  disabledDates={(d) => d.getDay() === 0 || d.getDay() === 6}"] : []),
  ];

  return cfg.which === "single"
    ? ["<DateCalendar", "  value={date}", "  onValueChange={setDate}", ...common, "/>"].join("\n")
    : ["<DateRangeCalendar", "  value={range}", "  onValueChange={setRange}", ...(cfg.oneMonth ? ["  months={1}"] : []), ...common, "/>"].join("\n");
}

function GridPlayground() {
  const [cfg, setCfg] = React.useState<Cfg>({
    which: "single",
    size: "md",
    era: "ce",
    thai: false,
    weekStartsOn: "monday",
    bounded: false,
    noWeekends: false,
    oneMonth: false,
  });
  const [date, setDate] = React.useState<Date | null>(DAY5);
  const [range, setRange] = React.useState<DateRangeValue>({ start: DAY5, end: DAY9 });

  function set<K extends keyof Cfg>(key: K, value: Cfg[K]) {
    setCfg((c) => ({ ...c, [key]: value }));
  }

  const r = resolveCfg(cfg);
  const shared = {
    size: r.size,
    era: r.era,
    locale: r.locale,
    weekStartsOn: r.weekStartsOn,
    min: r.min,
    max: r.max,
    disabledDates: r.disabledDates,
    defaultMonth: MONTH_START,
  };

  return (
    <StoryPlayground
      title="Grid playground"
      description={
        <>
          Everything a grid takes — and notice what is missing. There is no <code>label</code>, no <code>commit</code>, no <code>required</code>, no{" "}
          <code>error</code>, no <code>fullWidth</code>: those belong to <code>DatePicker</code>, which is this grid behind a trigger. The absence is the whole
          point of the split.
        </>
      }
      stageClassName="min-h-[380px] items-start"
      preview={
        <div className="flex w-full flex-col items-start">
          {cfg.which === "single" ? <DateCalendar {...shared} value={date} onValueChange={setDate} /> : null}
          {cfg.which === "range" ? <DateRangeCalendar {...shared} value={range} onValueChange={setRange} months={r.months} /> : null}
        </div>
      }
      controls={
        <ControlPanel>
          <Field label="Component">
            <SegmentedControl
              aria-label="Component"
              value={cfg.which}
              options={(["single", "range"] as const).map((w) => ({ value: w, label: WHICH_LABEL[w] }))}
              onChange={(v) => set("which", v)}
            />
          </Field>
          <Field label="Size" hint={CELL_META[cfg.size]}>
            <SegmentedControl aria-label="Size" value={cfg.size} options={SIZE_OPTIONS} onChange={(v) => set("size", v)} />
          </Field>
          <Field label="Era" hint={cfg.era === "be" ? "พ.ศ. — display only" : "ค.ศ."}>
            <SegmentedControl aria-label="Era" value={cfg.era} options={ERA_OPTIONS} onChange={(v) => set("era", v)} />
          </Field>
          <ControlToggle label="Thai locale" checked={cfg.thai} onChange={(v) => set("thai", v)} hint="weekday names only — not the week start" />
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
          <ControlToggle label="Bounded (5th – 20th)" checked={cfg.bounded} onChange={(v) => set("bounded", v)} hint="min/max: dead days AND stopped nav" />
          <ControlToggle label="No weekends" checked={cfg.noWeekends} onChange={(v) => set("noWeekends", v)} hint="disabledDates as a predicate" />
          {cfg.which === "range" ? <ControlToggle label="One month" checked={cfg.oneMonth} onChange={(v) => set("oneMonth", v)} /> : null}
        </ControlPanel>
      }
      footer={<CodeBlock code={buildGridCode(cfg)} />}
    />
  );
}

/* ============================================================================ */
/*  STORIES                                                                     */
/* ============================================================================ */

const CARD_CODE = `{/* The grid draws no box, so the surface is the Card's and the actions
    are the Card's footer. */}
<Card
  title="Pick a delivery day"
  description="Weekends are unavailable."
  footer={<Button size="sm" onClick={confirm}>Confirm</Button>}
>
  <DateCalendar
    value={day}
    onValueChange={setDay}
    disabledDates={(d) => d.getDay() === 0 || d.getDay() === 6}
  />
</Card>`;

function CalendarCardStory() {
  const [picked, setPicked] = React.useState<Date | null>(null);
  return (
    <ExampleBlock
      title="A calendar card"
      description={
        <>
          The composition this component exists for, and the one <code>date-picker.md</code> already recommends. The grid has no <code>footer</code>, no{" "}
          <code>commit</code> and no box of its own — whoever places it owns the surface, which is what lets one grid serve both a <code>&lt;Card&gt;</code> in
          flow and a <code>&lt;Popover&gt;</code> inside a picker.
        </>
      }
      code={CARD_CODE}
      hero
    >
      <Card
        title="Pick a delivery day"
        description="Weekends are unavailable."
        footer={
          <Button size="sm" disabled={picked == null}>
            Confirm
          </Button>
        }
      >
        <DateCalendar value={picked} onValueChange={setPicked} disabledDates={(d) => d.getDay() === 0 || d.getDay() === 6} defaultMonth={MONTH_START} />
      </Card>
    </ExampleBlock>
  );
}

function nightsBetween(range: DateRangeValue): number | null {
  if (range.start == null || range.end == null) return null;
  return Math.round((range.end.getTime() - range.start.getTime()) / 86_400_000);
}

function buildStayCode(minNights: number | undefined, months: 1 | 2): string {
  return [
    "{/* The range grid's actual job — in flow, not behind a trigger, so the",
    "    half-open state after the first click is visible. */}",
    "<DateRangeCalendar",
    "  value={stay}",
    "  onValueChange={setStay}",
    ...(months === 1 ? ["  months={1}"] : []),
    ...(minNights == null ? [] : [`  minNights={${minNights}}`]),
    `  min={${dateLiteral(MONTH_START)}}`,
    "/>",
  ].join("\n");
}

function StayStory() {
  const [stay, setStay] = React.useState<DateRangeValue>({ start: null, end: null });
  const [twoNightMinimum, setTwoNightMinimum] = React.useState(true);
  const [oneMonth, setOneMonth] = React.useState(false);

  const minNights = twoNightMinimum ? 2 : undefined;
  const months = (oneMonth ? 1 : 2) as 1 | 2;
  const nights = nightsBetween(stay);

  return (
    <StoryPlayground
      title="Picking a stay, in place"
      description={
        <>
          Every range story on the picker page is portaled behind a trigger, so the two-click gesture is invisible at rest. Here it is on the page: the first
          click leaves the range <strong>half-open</strong> and paints only the start, the second extends it, a click before the start swaps the ends, and a
          third starts over.
        </>
      }
      stageClassName="min-h-[400px] items-start"
      preview={
        <Card
          title="When are you staying?"
          description={twoNightMinimum ? "Two nights minimum." : "Any length of stay."}
          footer={
            <span className="text-sm text-tertiary">
              {nights == null ? "Pick a check-in and a check-out day." : `${nights} night${nights === 1 ? "" : "s"} selected.`}
            </span>
          }
        >
          <DateRangeCalendar value={stay} onValueChange={setStay} months={months} minNights={minNights} min={MONTH_START} defaultMonth={MONTH_START} />
        </Card>
      }
      controls={
        <ControlPanel>
          <ControlToggle label="Two-night minimum" checked={twoNightMinimum} onChange={setTwoNightMinimum} hint="minNights — a NIGHT count, not days" />
          <ControlToggle label="One month" checked={oneMonth} onChange={setOneMonth} hint="months={1}" />
        </ControlPanel>
      }
      footer={<CodeBlock code={buildStayCode(minNights, months)} />}
    />
  );
}

const BLACKOUT_CODE = `{/* A rule, not a list: disabledDates takes a predicate too. */}
<DateCalendar
  disabledDates={(d) => d.getDay() === 0 || d.getDay() === 6}
  defaultMonth={${dateLiteral(MONTH_START)}}
/>

{/* …or specific days. */}
<DateCalendar
  disabledDates={[${dateLiteral(day(10))}, ${dateLiteral(day(11))}]}
  defaultMonth={${dateLiteral(MONTH_START)}}
/>`;

const BOUNDED_CODE = `{/* min/max do TWO things: dead days, AND navigation that stops at the
    boundary month. One without the other lets a user reach a month where
    every day is dead. Try the arrows. */}
<DateCalendar
  min={${dateLiteral(DAY5)}}
  max={${dateLiteral(DAY20)}}
  defaultMonth={${dateLiteral(MONTH_START)}}
/>`;

const DISABLED_FOCUS_CODE = `{/* Tab into the grid, then arrow across the 12th and 13th: focus SKIPS them.
    Deliberately unlike Tabs, whose roving focus is ours. */}
<DateCalendar
  disabledDates={[${dateLiteral(DAY12)}, ${dateLiteral(day(13))}]}
  defaultMonth={${dateLiteral(MONTH_START)}}
/>`;

/* ============================================================================ */
/*  THE TWO GRIDS                                                               */
/* ============================================================================ */

const CALENDAR_CODE = `{/* Always instant. Clicking the selected day clears it to null. */}
<DateCalendar value={date} onValueChange={setDate} />`;

const RANGE_CALENDAR_CODE = `{/* Two months by default — that is what a range is for. One pair of
    arrows spans both; the second wraps below in a narrow container. */}
<DateRangeCalendar value={range} onValueChange={setRange} />`;

const NO_SURFACE_CODE = `{/* Bare in flow: no border, no radius, no shadow, no padding of its own. */}
<DateCalendar defaultMonth={${dateLiteral(MONTH_START)}} />

{/* The same grid, given a box by whoever placed it. */}
<Card variant="outlined" padding="md">
  <DateCalendar defaultMonth={${dateLiteral(MONTH_START)}} />
</Card>`;

function TwoGrids() {
  const [a, setA] = React.useState<Date | null>(DAY5);
  const [b, setB] = React.useState<DateRangeValue>({ start: DAY5, end: DAY9 });

  return (
    <>
      <ExampleBlock
        title="DateCalendar — the single grid"
        description={
          <>
            Content, not a control. <code>value</code> / <code>onValueChange</code>, always instant, and clicking the selected day clears it to{" "}
            <code>null</code>.
          </>
        }
        code={CALENDAR_CODE}
      >
        <DateCalendar value={a} onValueChange={setA} defaultMonth={MONTH_START} />
      </ExampleBlock>

      <ExampleBlock
        title="DateRangeCalendar — two months, one nav"
        description={
          <>
            Two months and a single pair of arrows spanning both. <code>onValueChange</code> is <strong>total</strong> — it hands back a{" "}
            <code>DateRangeValue</code> and never <code>null</code>, because a half-open range is a real state.
          </>
        }
        code={RANGE_CALENDAR_CODE}
      >
        <DateRangeCalendar value={b} onValueChange={setB} defaultMonth={MONTH_START} />
      </ExampleBlock>

      <ExampleBlock
        title="The grid draws no surface"
        description={
          <>
            Left: bare in flow, inheriting whatever is behind it. Right: the same grid inside a <code>&lt;Card&gt;</code>. There is no <code>variant</code>, no{" "}
            <code>bordered</code> and no <code>elevated</code> prop, and that is why one grid can sit in a card, a popover, or nothing at all.
          </>
        }
        code={NO_SURFACE_CODE}
      >
        <div className="flex flex-wrap items-start gap-6">
          <DateCalendar defaultMonth={MONTH_START} />
          <Card variant="outlined" padding="md">
            <DateCalendar defaultMonth={MONTH_START} />
          </Card>
        </div>
      </ExampleBlock>
    </>
  );
}

/* ============================================================================ */
/*  REFERENCE                                                                   */
/* ============================================================================ */

const SIZES_CODE = `<DateCalendar size="sm" value={date} onValueChange={setDate} />

<DateCalendar size="md" value={date} onValueChange={setDate} />

<DateCalendar size="lg" value={date} onValueChange={setDate} />`;

const DAY_STATES_CODE = `{/* Every day state on one grid: selected (the 5th), today's dot,
    outside-month days, and a disabled window. */}
<DateCalendar
  defaultValue={${dateLiteral(DAY5)}}
  min={${dateLiteral(day(3))}}
  max={${dateLiteral(day(26))}}
  disabledDates={[${dateLiteral(DAY12)}, ${dateLiteral(day(13))}]}
  defaultMonth={${dateLiteral(MONTH_START)}}
/>

{/* And the range band: brand ends, neutral middle. */}
<DateRangeCalendar
  months={1}
  defaultValue={{ start: ${dateLiteral(DAY5)}, end: ${dateLiteral(DAY12)} }}
  defaultMonth={${dateLiteral(MONTH_START)}}
/>`;

const ERA_MATRIX_CODE = `<DateCalendar era="ce" defaultMonth={${dateLiteral(MONTH_START)}} />

<DateCalendar era="be" defaultMonth={${dateLiteral(MONTH_START)}} />

<DateCalendar locale={th} era="be" defaultMonth={${dateLiteral(MONTH_START)}} />`;

const WEEK_START_CODE = `{/* The default is Monday in EVERY locale — a house decision, not a
    locale one. */}
<DateCalendar defaultMonth={${dateLiteral(MONTH_START)}} />

<DateCalendar weekStartsOn="sunday" defaultMonth={${dateLiteral(MONTH_START)}} />

<DateCalendar weekStartsOn="saturday" defaultMonth={${dateLiteral(MONTH_START)}} />

{/* "locale" is how you hand the decision BACK to date-fns — th is Sunday. */}
<DateCalendar weekStartsOn="locale" locale={th} defaultMonth={${dateLiteral(MONTH_START)}} />`;

const BOUNDS_MATRIX_CODE = `<DateCalendar min={${dateLiteral(DAY5)}} defaultMonth={${dateLiteral(MONTH_START)}} />

<DateCalendar max={${dateLiteral(DAY20)}} defaultMonth={${dateLiteral(MONTH_START)}} />

<DateCalendar min={${dateLiteral(DAY5)}} max={${dateLiteral(DAY20)}} defaultMonth={${dateLiteral(MONTH_START)}} />

<DateCalendar
  min={${dateLiteral(DAY5)}}
  max={${dateLiteral(DAY20)}}
  disabledDates={[${dateLiteral(DAY12)}, ${dateLiteral(day(13))}]}
  defaultMonth={${dateLiteral(MONTH_START)}}
/>`;

/* ============================================================================ */
/*  COPY                                                                        */
/* ============================================================================ */

const LABELS_NOTE =
  "Each grid names itself for a screen reader and nothing else — `calendarName` (“Calendar”) and `rangeCalendarName` (“Date range calendar”). Both are `aria-label` defaults, so they are invisible on this page and are the reason the scope looks empty from the outside. They share the `datePicker` scope with the two pickers: one family, one table.";

const LABELS_CODE = `import { DateCalendar, DateRangeCalendar, JenosizeUIProvider } from "jenosize-ui";

{/* ONE scope for all four — the two grids and the two pickers. */}
<JenosizeUIProvider
  labels={{
    datePicker: {
      calendarName: "ปฏิทิน",
      rangeCalendarName: "ปฏิทินช่วงวันที่",
    },
  }}
>
  {children}
</JenosizeUIProvider>

{/* Set the DATE defaults on the same provider — an app that is Thai is Thai in
    all four, and \`era\` forgotten on the seventh call site prints a Gregorian
    year to a Thai user. */}
<JenosizeUIProvider locale={th} era="be">
  <DateCalendar />
  <DateRangeCalendar />
</JenosizeUIProvider>`;

/* ============================================================================ */
/*  PAGE                                                                        */
/* ============================================================================ */

export function DateCalendarPage() {
  return (
    <div className="flex flex-col gap-16">
      <PageHeader
        title="Date calendar"
        description={
          <>
            Two bare month grids — one date, one range. <strong>Content, not a control:</strong> no box, no label, no footer, no <code>commit</code>. Whoever
            places the grid owns the surface, which is what lets one grid serve a <code>&lt;Card&gt;</code> in flow and the <code>&lt;Popover&gt;</code> inside{" "}
            <code>DatePicker</code>. Values are local-midnight <code>Date</code>s — never <code>toISOString()</code> one of them.
          </>
        }
        importLine={'import { DateCalendar, DateRangeCalendar } from "jenosize-ui"'}
      />

      <GridPlayground />

      <section className="flex flex-col gap-10">
        <Category
          title="Stories"
          description="The grid doing its actual job, on the page rather than behind a trigger — which is the whole reason this page exists. Every one of these behaviours was unreachable by a screenshot and untabbable by a reader while the grid lived inside a popover."
        />
        <CalendarCardStory />
        <StayStory />

        <ExampleBlock
          title="Blackout days"
          description={
            <>
              <code>disabledDates</code> takes a predicate for a rule, or an array for specific days. Note the name: <code>disabled</code> is already the
              control-is-inert boolean, and two meanings on one prop is how it becomes unreadable.
            </>
          }
          code={BLACKOUT_CODE}
        >
          <div className="flex flex-wrap items-start gap-6">
            <DateCalendar disabledDates={(d) => d.getDay() === 0 || d.getDay() === 6} defaultMonth={MONTH_START} />
            <DateCalendar disabledDates={[day(10), day(11)]} defaultMonth={MONTH_START} />
          </div>
        </ExampleBlock>

        <ExampleBlock
          title="Bounded navigation"
          description={
            <>
              <code>min</code>/<code>max</code> disable out-of-range days <strong>and</strong> stop navigation at the boundary month — press the arrows and they
              go inert. They use <code>aria-disabled</code> rather than the attribute, so a keyboard user can still hear where the range ends instead of landing
              on a button that announces nothing.
            </>
          }
          code={BOUNDED_CODE}
        >
          <DateCalendar min={DAY5} max={DAY20} defaultMonth={MONTH_START} />
        </ExampleBlock>

        <ExampleBlock
          title="A disabled day is not focusable — deliberately unlike Tabs"
          description={
            <>
              <code>Tabs</code> lands arrow keys on a disabled tab, because its roving focus is ours. Here it is the engine's: react-day-picker puts the real{" "}
              <code>disabled</code> attribute on the button and skips it in navigation. Matching Tabs would mean re-implementing the focus model — fighting the
              engine rather than configuring it.
            </>
          }
          code={DISABLED_FOCUS_CODE}
        >
          <DateCalendar disabledDates={[DAY12, day(13)]} defaultMonth={MONTH_START} />
        </ExampleBlock>
      </section>

      <section className="flex flex-col gap-10">
        <Category title="The two grids" description="Each on its own, doing the one thing it is for — and the surface rule they both hold." />
        <TwoGrids />
      </section>

      <section className="flex flex-col gap-10">
        <Category
          divider="bottom"
          title="Reference"
          description="Every size, every day state, every era, every week start and every bound. Toggle the theme on each block — all of it is owed in light AND dark."
        />

        <ExampleBlock title="Sizes" description={<>32 · 40 · 44px cells. The default is named md, as everywhere in this library.</>} code={SIZES_CODE}>
          <div className="flex flex-wrap items-start gap-6">
            {SIZE_OPTIONS.map((size) => (
              <Row key={size} label={`${size} · ${CELL_META[size]}`}>
                <DateCalendar size={size} defaultValue={DAY5} defaultMonth={MONTH_START} />
              </Row>
            ))}
          </div>
        </ExampleBlock>

        <ExampleBlock
          title="Every day state"
          description={<>Selected, today, outside-month, disabled, and the range band's three parts — all on two grids.</>}
          code={DAY_STATES_CODE}
        >
          <div className="flex flex-wrap items-start gap-6">
            <DateCalendar defaultValue={DAY5} min={day(3)} max={day(26)} disabledDates={[DAY12, day(13)]} defaultMonth={MONTH_START} />
            <DateRangeCalendar months={1} defaultValue={{ start: DAY5, end: DAY12 }} defaultMonth={MONTH_START} />
          </div>
        </ExampleBlock>

        <ExampleBlock
          title="Era and locale"
          description={<>ค.ศ. · พ.ศ. · พ.ศ. with the Thai locale. The era shifts the printed year and nothing else — every emitted value stays CE.</>}
          code={ERA_MATRIX_CODE}
        >
          <div className="flex flex-wrap items-start gap-6">
            <Row label='era="ce"'>
              <DateCalendar era="ce" defaultMonth={MONTH_START} />
            </Row>
            <Row label='era="be"'>
              <DateCalendar era="be" defaultMonth={MONTH_START} />
            </Row>
            <Row label='locale={th} era="be"'>
              <DateCalendar locale={th} era="be" defaultMonth={MONTH_START} />
            </Row>
          </div>
        </ExampleBlock>

        <ExampleBlock
          title="Where the week starts"
          description={
            <>
              Monday by default <strong>in every locale</strong> — a house decision, not a locale one, because a team reading one calendar should not see the
              columns move with the language. <code>weekStartsOn="locale"</code> is how you hand the decision back to date-fns.
            </>
          }
          code={WEEK_START_CODE}
        >
          <div className="flex flex-wrap items-start gap-6">
            <Row label="default · monday">
              <DateCalendar defaultMonth={MONTH_START} />
            </Row>
            <Row label='"sunday"'>
              <DateCalendar weekStartsOn="sunday" defaultMonth={MONTH_START} />
            </Row>
            <Row label='"saturday"'>
              <DateCalendar weekStartsOn="saturday" defaultMonth={MONTH_START} />
            </Row>
            <Row label='"locale" + th → sunday'>
              <DateCalendar weekStartsOn="locale" locale={th} defaultMonth={MONTH_START} />
            </Row>
          </div>
        </ExampleBlock>

        <ExampleBlock
          title="Bounded grids"
          description={<>One bound, the other, both, and both plus a blackout list — the four shapes a bounded grid renders at rest.</>}
          code={BOUNDS_MATRIX_CODE}
        >
          <div className="flex flex-wrap items-start gap-6">
            <Row label="min only">
              <DateCalendar min={DAY5} defaultMonth={MONTH_START} />
            </Row>
            <Row label="max only">
              <DateCalendar max={DAY20} defaultMonth={MONTH_START} />
            </Row>
            <Row label="min + max">
              <DateCalendar min={DAY5} max={DAY20} defaultMonth={MONTH_START} />
            </Row>
            <Row label="+ disabledDates">
              <DateCalendar min={DAY5} max={DAY20} disabledDates={[DAY12, day(13)]} defaultMonth={MONTH_START} />
            </Row>
          </div>
        </ExampleBlock>
      </section>

      <LabelsBlock note={LABELS_NOTE} code={LABELS_CODE} />
    </div>
  );
}
