import { enUS, th } from "date-fns/locale";
import * as React from "react";

import {
  Badge,
  Button,
  Callout,
  Card,
  DATE_PRESETS,
  DateCalendar,
  DatePicker,
  DateRangeCalendar,
  DateRangePicker,
  Select,
  cn,
  type DateCalendarSize,
  type DateCommit,
  type DateRangeValue,
  type Era,
  type SelectOption,
  type WeekStart,
} from "../../src";
import { Category } from "../ui/Category";
import { CodeBlock } from "../ui/CodeBlock";
import { ControlPanel } from "../ui/controls/ControlPanel";
import { ControlToggle } from "../ui/controls/ControlToggle";
import { Field } from "../ui/controls/Field";
import { SegmentedControl } from "../ui/controls/SegmentedControl";
import { ExampleBlock } from "../ui/ExampleBlock";
import { LabelsBlock } from "../ui/LabelsBlock";
import { PageHeader } from "../ui/PageHeader";
import { SectionNav } from "../ui/SectionNav";
import { StoryPlayground } from "../ui/StoryPlayground";

/* ============================================================================ */
/*  THIS MONTH — every date on this page is relative to the real clock          */
/* ============================================================================ */

/**
 * Every calendar opens on the CURRENT month, and every seeded value is a day inside it.
 *
 * These were `new Date(2026, 7, …)` literals so that a screenshot taken in November matched one taken
 * in August. The cost was worse than the problem: a grid marks today with a brand dot and brand text,
 * so a fixed `defaultMonth` put that dot on a real cell for one month a year and on NO cell for the
 * other eleven — the demo's most obvious affordance, missing, in a page about picking dates.
 *
 * Determinism now comes from the TEST: `tests/visual/pages.spec.ts` pins this slug's clock with
 * `page.clock.setFixedTime` before navigating, which the module-scope `new Date()` below reads.
 */
const LOADED_AT = new Date();

/** `day(5)` = the 5th of this month · `day(5, 9, 30)` = 09:30 that day. Overflow rolls the month. */
const day = (date: number, h = 0, m = 0) => new Date(LOADED_AT.getFullYear(), LOADED_AT.getMonth(), date, h, m);

/** `day(5)` — a shown snippet's dates come from the SAME values the preview renders. */
const dateLiteral = (d: Date) =>
  d.getHours() === 0 && d.getMinutes() === 0
    ? `new Date(${d.getFullYear()}, ${d.getMonth()}, ${d.getDate()})`
    : `new Date(${d.getFullYear()}, ${d.getMonth()}, ${d.getDate()}, ${d.getHours()}, ${d.getMinutes()})`;

/** The month every `defaultMonth` opens on, and the three days the stories seed. */
const MONTH_START = day(1);
const DAY5 = day(5);
const DAY9 = day(9);
const DAY20 = day(20);

const SECTIONS = [
  { id: "playground", label: "Playground" },
  { id: "stories", label: "Real screens" },
  { id: "behaviour", label: "Behaviour" },
  { id: "family", label: "The family" },
  { id: "why", label: "Why" },
  { id: "reference", label: "Reference" },
] as const;

const SIZE_OPTIONS = ["sm", "md", "lg"] as const satisfies readonly DateCalendarSize[];
const COMMIT_OPTIONS = ["instant", "confirm"] as const satisfies readonly DateCommit[];
const ERA_OPTIONS = ["ce", "be"] as const satisfies readonly Era[];

const CELL_META: Record<DateCalendarSize, string> = { sm: "32px cells", md: "40px cells", lg: "44px cells" };

const ROOM_OPTIONS: SelectOption[] = [
  { value: "std", label: "Standard king" },
  { value: "dlx", label: "Deluxe twin" },
  { value: "ste", label: "Suite" },
];

/* ============================================================================ */
/*  KITCHEN-SINK PLAYGROUND                                                     */
/* ============================================================================ */

type Which = "picker" | "range-picker" | "calendar" | "range-calendar";

interface Cfg {
  which: Which;
  size: DateCalendarSize;
  commit: DateCommit;
  era: Era;
  thai: boolean;
  weekStartsOn: WeekStart;
  withTime: boolean;
  longFormat: boolean;
  bounded: boolean;
  noWeekends: boolean;
  presets: boolean;
  oneMonth: boolean;
  label: boolean;
  hint: boolean;
  required: boolean;
  invalid: boolean;
  disabled: boolean;
  fullWidth: boolean;
}

const WHICH_OPTIONS = ["picker", "range-picker", "calendar", "range-calendar"] as const satisfies readonly Which[];
const WHICH_LABEL: Record<Which, string> = {
  picker: "DatePicker",
  "range-picker": "DateRangePicker",
  calendar: "DateCalendar",
  "range-calendar": "DateRangeCalendar",
};

const isPicker = (which: Which) => which === "picker" || which === "range-picker";
const isRange = (which: Which) => which === "range-picker" || which === "range-calendar";

/** The ONE config the preview and the code both read, so the two cannot drift. */
function resolveCfg(cfg: Cfg) {
  return {
    size: cfg.size,
    era: cfg.era,
    locale: cfg.thai ? th : enUS,
    weekStartsOn: cfg.weekStartsOn,
    dateInputFormat: cfg.withTime ? "dd/MM/yyyy HH:mm" : "MM/dd/yyyy",
    format: cfg.longFormat ? "EEEE, MMMM do, yyyy" : undefined,
    min: cfg.bounded ? DAY5 : undefined,
    max: cfg.bounded ? DAY20 : undefined,
    disabledDates: cfg.noWeekends ? (d: Date) => d.getDay() === 0 || d.getDay() === 6 : undefined,
    months: (cfg.oneMonth ? 1 : 2) as 1 | 2,
    label: cfg.label ? "Check in" : undefined,
    hint: cfg.hint ? "Any weekday this month" : undefined,
  };
}

function buildDatePickerCode(cfg: Cfg): string {
  const r = resolveCfg(cfg);
  const lines: string[] = [];
  const common = [
    ...(cfg.size === "md" ? [] : [`  size="${cfg.size}"`]),
    ...(cfg.era === "ce" ? [] : ['  era="be"']),
    ...(cfg.thai ? ["  locale={th}"] : []),
    ...(cfg.weekStartsOn === "monday" ? [] : [`  weekStartsOn="${cfg.weekStartsOn}"`]),
    ...(cfg.bounded ? [`  min={${dateLiteral(DAY5)}}`, `  max={${dateLiteral(DAY20)}}`] : []),
    ...(cfg.noWeekends ? ["  disabledDates={(d) => d.getDay() === 0 || d.getDay() === 6}"] : []),
  ];
  const fieldProps = [
    ...(cfg.label ? ['  label="Check in"'] : []),
    ...(cfg.hint ? ['  hint="Any weekday this month"'] : []),
    ...(cfg.required ? ["  required"] : []),
    ...(cfg.invalid ? ['  error="Pick a date"'] : []),
    ...(cfg.disabled ? ["  disabled"] : []),
    ...(cfg.fullWidth ? [] : ["  fullWidth={false}"]),
    ...(cfg.commit === "confirm" ? ['  commit="confirm"'] : []),
    ...(cfg.withTime ? ['  dateInputFormat="dd/MM/yyyy HH:mm"'] : []),
    ...(r.format ? [`  format="${r.format}"`] : []),
  ];

  switch (cfg.which) {
    case "picker": {
      lines.push("<DatePicker", "  value={date}", "  onValueChange={setDate}", ...fieldProps, ...common, "/>");
      break;
    }
    case "range-picker": {
      lines.push(
        "<DateRangePicker",
        "  value={range}",
        "  onValueChange={setRange}",
        ...fieldProps,
        ...(cfg.presets ? ["  presets={DATE_PRESETS}"] : []),
        ...(cfg.oneMonth ? ["  months={1}"] : []),
        ...common,
        "/>"
      );
      break;
    }
    case "calendar": {
      lines.push("<DateCalendar", "  value={date}", "  onValueChange={setDate}", ...common, "/>");
      break;
    }
    case "range-calendar": {
      lines.push("<DateRangeCalendar", "  value={range}", "  onValueChange={setRange}", ...(cfg.oneMonth ? ["  months={1}"] : []), ...common, "/>");
      break;
    }
  }
  return lines.join("\n");
}

function DatePickerPlayground() {
  const [cfg, setCfg] = React.useState<Cfg>({
    which: "picker",
    size: "md",
    commit: "instant",
    era: "ce",
    thai: false,
    weekStartsOn: "monday",
    withTime: false,
    longFormat: false,
    bounded: false,
    noWeekends: false,
    presets: true,
    oneMonth: false,
    label: true,
    hint: true,
    required: false,
    invalid: false,
    disabled: false,
    fullWidth: true,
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
  const field = {
    label: r.label,
    hint: r.hint,
    required: cfg.required,
    error: cfg.invalid ? "Pick a date" : undefined,
    disabled: cfg.disabled,
    fullWidth: cfg.fullWidth,
    commit: cfg.commit,
    dateInputFormat: r.dateInputFormat,
    format: r.format,
  };

  return (
    <StoryPlayground
      title="Date playground"
      description="Four components, one mental model. Switch between them, then open the real popover — a picker's grid is portaled, so the only way to see it is to open it."
      stageClassName="min-h-[380px] items-start"
      preview={
        /* flex-col + items-start, not a plain block: a block wrapper makes the `fullWidth` control
           DEAD, because a `w-auto` field column fills a block parent exactly like `w-full` does.
           Here the opt-out actually shrinks. */
        <div className="flex w-full max-w-md flex-col items-start">
          {cfg.which === "picker" ? <DatePicker {...shared} {...field} value={date} onValueChange={setDate} /> : null}
          {cfg.which === "range-picker" ? (
            <DateRangePicker {...shared} {...field} value={range} onValueChange={setRange} presets={cfg.presets ? DATE_PRESETS : undefined} months={r.months} />
          ) : null}
          {cfg.which === "calendar" ? <DateCalendar {...shared} value={date} onValueChange={setDate} /> : null}
          {cfg.which === "range-calendar" ? <DateRangeCalendar {...shared} value={range} onValueChange={setRange} months={r.months} /> : null}
        </div>
      }
      controls={
        <ControlPanel>
          <Field label="Component">
            <SegmentedControl
              aria-label="Component"
              value={cfg.which}
              options={WHICH_OPTIONS.map((w) => ({ value: w, label: WHICH_LABEL[w] }))}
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

          {isRange(cfg.which) ? <ControlToggle label="One month" checked={cfg.oneMonth} onChange={(v) => set("oneMonth", v)} /> : null}
          {cfg.which === "range-picker" ? (
            <ControlToggle label="Preset rail" checked={cfg.presets} onChange={(v) => set("presets", v)} hint="DATE_PRESETS" />
          ) : null}

          {isPicker(cfg.which) ? (
            <>
              {/* First of the picker-only controls, deliberately: "how do I pick a TIME?" is the question
                  this page gets asked, and the answer is a format string rather than a prop anyone would
                  guess. Buried ninth in the panel, a skim reads the family as date-only. */}
              <ControlToggle
                label="Pick a time too"
                checked={cfg.withTime}
                onChange={(v) => set("withTime", v)}
                hint='dateInputFormat="dd/MM/yyyy HH:mm" — there is no showTime prop'
              />
              <Field label="Commit" hint={cfg.commit === "confirm" ? "staged behind Apply" : "on every click"}>
                <SegmentedControl aria-label="Commit" value={cfg.commit} options={COMMIT_OPTIONS} onChange={(v) => set("commit", v)} />
              </Field>
              <ControlToggle label="Long format" checked={cfg.longFormat} onChange={(v) => set("longFormat", v)} hint='format="EEEE, MMMM do, yyyy"' />
              <ControlToggle label="Label" checked={cfg.label} onChange={(v) => set("label", v)} />
              <ControlToggle label="Hint" checked={cfg.hint} onChange={(v) => set("hint", v)} />
              <ControlToggle label="Required" checked={cfg.required} onChange={(v) => set("required", v)} />
              <ControlToggle label="Error" checked={cfg.invalid} onChange={(v) => set("invalid", v)} hint="a non-empty error implies invalid" />
              <ControlToggle label="Disabled" checked={cfg.disabled} onChange={(v) => set("disabled", v)} />
              <ControlToggle label="Full width" checked={cfg.fullWidth} onChange={(v) => set("fullWidth", v)} />
            </>
          ) : null}
        </ControlPanel>
      }
      footer={<CodeBlock code={buildDatePickerCode(cfg)} />}
    />
  );
}

/* ============================================================================ */
/*  REAL SCREENS                                                                */
/* ============================================================================ */

const BOOKING_CODE = `const [stay, setStay] = useState<DateRangeValue>({ start: null, end: null });

<div className="grid gap-4 sm:grid-cols-2">
  {/* the range — minNights={1} rejects a same-day "stay" */}
  <DateRangePicker
    label="Dates"
    value={stay}
    onValueChange={setStay}
    minNights={1}
    min={new Date()}
    hint="One night minimum"
  />

  {/* a Select beside it, so the bar geometry is visibly identical */}
  <Select
    label="Room"
    options={[
      { value: "std", label: "Standard king" },
      { value: "dlx", label: "Deluxe twin" },
      { value: "ste", label: "Suite" },
    ]}
    defaultValue="std"
  />
</div>`;

function BookingStory() {
  const [stay, setStay] = React.useState<DateRangeValue>({ start: DAY5, end: DAY9 });
  return (
    <ExampleBlock
      title="A booking form"
      description={
        <>
          The picker's trigger is a <code>&lt;button&gt;</code> wearing the shared bar box, so it is pixel-identical to the <code>&lt;Select&gt;</code> beside
          it — the only bar it has to clear. <code>minNights={1}</code> makes a same-day stay restart the range instead of being quietly accepted.
        </>
      }
      code={BOOKING_CODE}
      hero
    >
      <div className="grid w-full gap-4 sm:grid-cols-2">
        <DateRangePicker label="Dates" value={stay} onValueChange={setStay} minNights={1} defaultMonth={MONTH_START} hint="One night minimum" />
        <Select label="Room" options={ROOM_OPTIONS} defaultValue="std" />
      </div>
    </ExampleBlock>
  );
}

const TOOLBAR_CODE = `const [period, setPeriod] = useState<DateRangeValue>({ start: null, end: null });

<DateRangePicker
  value={period}
  onValueChange={setPeriod}
  presets={DATE_PRESETS}
  commit="confirm"
  placeholder="All time"
/>`;

function ToolbarStory() {
  const [period, setPeriod] = React.useState<DateRangeValue>({ start: DAY5, end: DAY20 });
  return (
    <ExampleBlock
      title="An analytics toolbar"
      description={
        <>
          The canonical use: <code>presets</code> for the ranges everyone actually wants, and <code>commit=&quot;confirm&quot;</code> because re-querying a
          report on every click is expensive. Cancel is not a callback — it discards the draft and closes.
        </>
      }
      code={TOOLBAR_CODE}
    >
      <Card variant="outlined" padding="md" className="flex w-full flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-primary">Revenue</span>
          <Badge color="success" variant="subtle" size="sm">
            +12%
          </Badge>
        </div>
        <DateRangePicker value={period} onValueChange={setPeriod} presets={DATE_PRESETS} commit="confirm" placeholder="All time" defaultMonth={MONTH_START} />
      </Card>
    </ExampleBlock>
  );
}

const THAI_CODE = `import { th } from "date-fns/locale";

<DatePicker
  label="วันเกิด"
  locale={th}
  era="be"
  format="d MMMM yyyy"
  dateInputFormat="dd/MM/yyyy"
  value={dob}
  onValueChange={setDob}
/>`;

function ThaiStory() {
  const [dob, setDob] = React.useState<Date | null>(DAY5);
  return (
    <ExampleBlock
      title="A Thai form"
      description={
        <>
          The reason both props exist. <code>locale</code> supplies the month and weekday names; <code>era</code> shifts only the printed year.{" "}
          <code>onValueChange</code> still emits {dob ? dob.getFullYear() : "a CE year"} — พ.ศ. never reaches the value. The grid still opens on Monday: CLDR
          puts Thai on Sunday, but the week start is <code>weekStartsOn</code>&apos;s job, not the locale&apos;s.
        </>
      }
      code={THAI_CODE}
    >
      <DatePicker label="วันเกิด" locale={th} era="be" format="d MMMM yyyy" value={dob} onValueChange={setDob} defaultMonth={MONTH_START} />
    </ExampleBlock>
  );
}

const DATETIME_CODE = `{/* Time appears because the SEGMENT format has it. No showTime, no timeStep. */}
<DatePicker
  label="Publish at"
  dateInputFormat="dd/MM/yyyy HH:mm"
  value={at}
  onValueChange={setAt}
/>`;

function DatetimeStory() {
  const [at, setAt] = React.useState<Date | null>(day(5, 9, 30));
  return (
    <ExampleBlock
      title="Picking a TIME — add HH:mm to the format"
      description={
        <>
          This is the whole answer to "how do I pick a time?". Time presence is derived from <code>dateInputFormat</code> — the one prop with real typed
          segments — so the hour and minute appear as two more spinbuttons in the same row, and the trigger's derived <code>format</code> prints them. There is
          no <code>showTime</code>, no <code>timeStep</code>, and no separate clock control. The same line works on <code>DateRangePicker</code>, where it gives
          both ends a clock.
        </>
      }
      code={DATETIME_CODE}
    >
      <DatePicker label="Publish at" dateInputFormat="dd/MM/yyyy HH:mm" value={at} onValueChange={setAt} defaultMonth={MONTH_START} />
    </ExampleBlock>
  );
}

const CARD_CODE = `{/* "Calendar only" — the grid draws no box, so the surface is the Card's
    and the actions are the Card's footer. */}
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
  const [day, setDay] = React.useState<Date | null>(null);
  return (
    <ExampleBlock
      title="A calendar card"
      description={
        <>
          The composition the &quot;grid only&quot; rule exists for. The grid has no <code>footer</code>, no <code>commit</code> and no box of its own — whoever
          places it owns the surface, so one grid serves both a <code>&lt;Card&gt;</code> in flow and a <code>&lt;Popover&gt;</code> in a picker.
        </>
      }
      code={CARD_CODE}
    >
      <Card
        title="Pick a delivery day"
        description="Weekends are unavailable."
        footer={
          <Button size="sm" disabled={day == null}>
            Confirm
          </Button>
        }
      >
        <DateCalendar value={day} onValueChange={setDay} disabledDates={(d) => d.getDay() === 0 || d.getDay() === 6} defaultMonth={MONTH_START} />
      </Card>
    </ExampleBlock>
  );
}

/* ============================================================================ */
/*  BEHAVIOUR                                                                   */
/* ============================================================================ */

const EMPTY_CODE = `{/* No value → the placeholder, in fg-subtle */}
<DatePicker label="Check in" placeholder="Any day" />

<DateRangePicker label="Stay" placeholder="Choose your dates" />`;

const BOUNDED_CODE = `{/* min/max do TWO things: dead days, and navigation that stops at the
    boundary month. One without the other lets a user reach a month where
    every day is dead. */}
<DatePicker
  label="Promo window"
  min={${dateLiteral(day(5))}}
  max={${dateLiteral(day(20))}}
  defaultMonth={${dateLiteral(day(1))}}
  hint="The 5th to the 20th only"
/>`;

const BLACKOUT_CODE = `{/* A rule, not a list: disabledDates takes a predicate too. */}
<DateCalendar
  disabledDates={(d) => d.getDay() === 0 || d.getDay() === 6}
  defaultMonth={${dateLiteral(day(1))}}
/>

{/* …or specific days. */}
<DateCalendar
  disabledDates={[${dateLiteral(day(10))}, ${dateLiteral(day(11))}]}
  defaultMonth={${dateLiteral(day(1))}}
/>`;

const OVERFLOW_CODE = `{/* A long format in a narrow field TRUNCATES — it never overflows the box. */}
<div className="w-52">
  <DatePicker
    label="Ships on"
    format="EEEE, MMMM do, yyyy"
    defaultValue={${dateLiteral(day(5))}}
  />
</div>`;

const ERROR_CODE = `{/* A non-empty error implies invalid, hides the hint, and is announced
    on the TRIGGER — not on the hidden input Field registered. */}
<DatePicker
  label="Check in"
  required
  hint="Any weekday"
  error="Check in is required"
/>`;

function CommitCounterStory() {
  const [instantCount, setInstantCount] = React.useState(0);
  const [confirmCount, setConfirmCount] = React.useState(0);
  const [a, setA] = React.useState<Date | null>(null);
  const [b, setB] = React.useState<Date | null>(null);

  return (
    <ExampleBlock
      title="Staged vs instant, with the commit count visible"
      description={
        <>
          Click around inside both. <code>instant</code> reports every click and closes; <code>confirm</code> stages a draft and reports <strong>once</strong>,
          on Apply. Esc and an outside press behave as Cancel — a dismissal that silently committed would be a data-loss bug.
        </>
      }
      code={COMMIT_CODE}
    >
      <div className="grid w-full gap-4 sm:grid-cols-2">
        <Card variant="outlined" padding="md" className="flex flex-col gap-3">
          <DatePicker
            label="instant"
            value={a}
            onValueChange={(v) => {
              setA(v);
              setInstantCount((n) => n + 1);
            }}
            defaultMonth={MONTH_START}
          />
          <p className="text-sm text-tertiary">
            onValueChange fired <strong className="text-primary">{instantCount}×</strong>
          </p>
        </Card>

        <Card variant="outlined" padding="md" className="flex flex-col gap-3">
          <DatePicker
            label="confirm"
            commit="confirm"
            value={b}
            onValueChange={(v) => {
              setB(v);
              setConfirmCount((n) => n + 1);
            }}
            defaultMonth={MONTH_START}
          />
          <p className="text-sm text-tertiary">
            onValueChange fired <strong className="text-primary">{confirmCount}×</strong>
          </p>
        </Card>
      </div>
    </ExampleBlock>
  );
}

const COMMIT_CODE = `const [count, setCount] = useState(0);

{/* instant — reports on every grid click, then closes */}
<DatePicker
  label="instant"
  value={a}
  onValueChange={(v) => { setA(v); setCount((n) => n + 1); }}
/>

{/* confirm — stages a draft, reports ONCE on Apply; Esc / outside press cancel */}
<DatePicker
  label="confirm"
  commit="confirm"
  value={b}
  onValueChange={(v) => { setB(v); setCount((n) => n + 1); }}
/>`;

/* ============================================================================ */
/*  THE FAMILY                                                                  */
/* ============================================================================ */

const CALENDAR_CODE = `{/* Always instant. Clicking the selected day clears it to null. */}
<DateCalendar value={date} onValueChange={setDate} />`;

const RANGE_CALENDAR_CODE = `{/* Two months by default — that is what a range is for. One pair of
    arrows spans both; the second wraps below in a narrow container. */}
<DateRangeCalendar value={range} onValueChange={setRange} />`;

const PICKER_CODE = `{/* A field. The trigger is read-only; typing lives inside the popover. */}
<DatePicker label="Check in" value={date} onValueChange={setDate} />`;

const RANGE_PICKER_CODE = `{/* Two typed rows, named "Start date" / "End date", plus an optional rail. */}
<DateRangePicker label="Stay" value={range} onValueChange={setRange} presets={DATE_PRESETS} />`;

function FamilyStories() {
  const [a, setA] = React.useState<Date | null>(DAY5);
  const [b, setB] = React.useState<DateRangeValue>({ start: DAY5, end: DAY9 });
  const [c, setC] = React.useState<Date | null>(DAY5);
  const [d, setD] = React.useState<DateRangeValue>({ start: DAY5, end: DAY9 });

  return (
    <>
      <ExampleBlock
        title="DateCalendar — the single grid"
        description={
          <>
            Content, not a control: no box, no footer, no <code>commit</code>. Clicking the selected day clears it.
          </>
        }
        code={CALENDAR_CODE}
      >
        <DateCalendar value={a} onValueChange={setA} defaultMonth={MONTH_START} />
      </ExampleBlock>

      <ExampleBlock
        title="DateRangeCalendar — two months, one nav"
        description={<>The first click leaves the range half-open, the second extends it, a click before the start swaps the ends, and a third starts over.</>}
        code={RANGE_CALENDAR_CODE}
      >
        <DateRangeCalendar value={b} onValueChange={setB} defaultMonth={MONTH_START} />
      </ExampleBlock>

      <ExampleBlock
        title="DatePicker — the field"
        description={
          <>
            <code>FieldFrame</code> chrome, the shared bar box, and a popover holding a real <code>&lt;DateInput&gt;</code> above the same grid.
          </>
        }
        code={PICKER_CODE}
      >
        <DatePicker label="Check in" value={c} onValueChange={setC} defaultMonth={MONTH_START} />
      </ExampleBlock>

      <ExampleBlock
        title="DateRangePicker — the field, twice over"
        description={
          <>
            Two named typed rows and an optional preset rail. <code>presets</code> lives here and nowhere else: a single date has no &quot;last 7 days&quot;.
          </>
        }
        code={RANGE_PICKER_CODE}
      >
        <DateRangePicker label="Stay" value={d} onValueChange={setD} presets={DATE_PRESETS} defaultMonth={MONTH_START} />
      </ExampleBlock>
    </>
  );
}

/* ============================================================================ */
/*  WHY                                                                         */
/* ============================================================================ */

const WIRE_CODE = `// At Bangkok's +07 — a fixed date here, unlike the rest of this page, so the
// shifted output can be printed exactly rather than described.
new Date(2026, 7, 5).toISOString();          // "2026-08-04T17:00:00.000Z"  🔴 Aug 4
format(new Date(2026, 7, 5), "yyyy-MM-dd");  // "2026-08-05"                ✅

// So the hidden form input and onValueChange both read LOCAL calendar fields.
// If you serialize the value yourself, do the same.`;

const FORMATS_CODE = `{/* format — date-fns DISPLAY tokens. The full vocabulary. */}
<DatePicker format="EEEE, MMMM do, yyyy" />

{/* dateInputFormat — the closed SEGMENT table. MMM is a parse error here,
    because a month NAME would be a listbox, not a spinbutton. */}
<DatePicker dateInputFormat="dd/MM/yyyy HH:mm" />

{/* Leave format off and it is DERIVED from the segments, so the two cannot
    silently disagree. Set both to disagree about TIME and it warns in dev. */}
<DatePicker dateInputFormat="dd/MM/yyyy HH:mm" />  // → "MMM d, yyyy HH:mm"`;

/* ============================================================================ */
/*  REFERENCE                                                                   */
/* ============================================================================ */

const SIZES_CODE = `<DateCalendar size="sm" value={date} onValueChange={setDate} />

<DateCalendar size="md" value={date} onValueChange={setDate} />

<DateCalendar size="lg" value={date} onValueChange={setDate} />`;

const TRIGGER_STATES_CODE = `<DatePicker label="Rest" defaultValue={${dateLiteral(day(5))}} />

<DatePicker label="Empty" placeholder="Select date" />

<DatePicker label="Required" required defaultValue={${dateLiteral(day(5))}} />

<DatePicker label="Invalid" error="Pick a date" />

<DatePicker label="Disabled" disabled defaultValue={${dateLiteral(day(5))}} />`;

const DAY_STATES_CODE = `{/* Every day state on one grid: selected (the 5th), today's dot,
    outside-month days, and a disabled window. */}
<DateCalendar
  defaultValue={${dateLiteral(day(5))}}
  min={${dateLiteral(day(3))}}
  max={${dateLiteral(day(26))}}
  disabledDates={[${dateLiteral(day(12))}, ${dateLiteral(day(13))}]}
  defaultMonth={${dateLiteral(day(1))}}
/>

{/* And the range band: brand ends, soft middle. */}
<DateRangeCalendar
  months={1}
  defaultValue={{ start: ${dateLiteral(day(5))}, end: ${dateLiteral(day(12))} }}
  defaultMonth={${dateLiteral(day(1))}}
/>`;

const ERA_MATRIX_CODE = `<DateCalendar era="ce" defaultMonth={${dateLiteral(day(1))}} />

<DateCalendar era="be" defaultMonth={${dateLiteral(day(1))}} />

<DateCalendar locale={th} era="be" defaultMonth={${dateLiteral(day(1))}} />`;

function SizeRow() {
  return (
    <div className="flex flex-wrap items-start gap-6">
      {SIZE_OPTIONS.map((size) => (
        <div key={size} className="flex flex-col gap-2">
          <span className="text-xs font-medium text-quaternary">
            {size} · {CELL_META[size]}
          </span>
          <DateCalendar size={size} defaultValue={DAY5} defaultMonth={MONTH_START} />
        </div>
      ))}
    </div>
  );
}

/* ============================================================================ */
/*  PAGE                                                                        */
/* ============================================================================ */

const DATE_PICKER_LABELS_NOTE =
  "The trigger that opens the calendar, the two range-end labels, the footer's Cancel/Apply pair, and the popover grid's own accessible name — ten strings across four components that share this one scope.";

const DATE_PICKER_LABELS_CODE = `import { DatePicker, DateRangePicker, JenosizeUIProvider } from "jenosize-ui";

{/* One scope for all four: DatePicker, DateRangePicker and the two standalone calendars. */}
<JenosizeUIProvider
  labels={{
    datePicker: {
      openCalendar: "เปิดปฏิทิน",
      startDate: "วันเริ่มต้น",
      endDate: "วันสิ้นสุด",
      cancel: "ยกเลิก",
      apply: "ตกลง",
      calendarName: "ปฏิทิน",
    },
  }}
>
  {children}
</JenosizeUIProvider>

{/* Set the DATE defaults on the same provider — an app that is Thai is Thai in all four,
    and \`era\` forgotten on the seventh call site prints a Gregorian year to a Thai user. */}
<JenosizeUIProvider locale={th} era="be">
  <DatePicker label="วันเกิด" />
  <DateRangePicker label="ช่วงวันที่" />
</JenosizeUIProvider>`;

export function DatePickerPage() {
  return (
    <div className="flex flex-col gap-10">
      <PageHeader
        title="Date picker"
        description={
          <>
            Four flat components on one model — two bare grids and two field-plus-popover pickers. Values are local-midnight <code>Date</code>s and
            react-day-picker is a hidden engine. <strong>To pick a time, put one in the segment format</strong> —{" "}
            <code>dateInputFormat="dd/MM/yyyy HH:mm"</code> turns either picker into a datetime picker. There is no <code>showTime</code> prop to find.
          </>
        }
        importLine={'import { DatePicker, DateRangePicker, DateCalendar, DateRangeCalendar, DATE_PRESETS } from "jenosize-ui"'}
      />

      <SectionNav sections={SECTIONS} />

      <section id="playground" className="flex scroll-mt-28 flex-col gap-10">
        <DatePickerPlayground />
      </section>

      <section id="stories" className="flex scroll-mt-28 flex-col gap-10">
        <Category title="Real screens" description="The five jobs this family actually does." />
        <BookingStory />
        <ToolbarStory />
        <ThaiStory />
        <DatetimeStory />
        <CalendarCardStory />
      </section>

      <section id="behaviour" className="flex scroll-mt-28 flex-col gap-10">
        <Category title="Behaviour" description="What it does under real conditions — empty, bounded, blacked out, overflowing, wrong." />

        <ExampleBlock
          title="Empty"
          description={
            <>
              No value renders the <code>placeholder</code> in <code>fg-subtle</code>, and the range's placeholder is its own — a range is not &quot;a
              date&quot;.
            </>
          }
          code={EMPTY_CODE}
        >
          <div className="flex flex-wrap gap-4">
            <DatePicker label="Check in" placeholder="Any day" defaultMonth={MONTH_START} />
            <DateRangePicker label="Stay" placeholder="Choose your dates" defaultMonth={MONTH_START} />
          </div>
        </ExampleBlock>

        <ExampleBlock
          title="Bounded"
          description={
            <>
              <code>min</code>/<code>max</code> disable out-of-range days <strong>and</strong> stop navigation at the boundary month. Open it: the arrows go
              inert, and the nav arrows use <code>aria-disabled</code> rather than the attribute, so a keyboard user can still hear where the range ends.
            </>
          }
          code={BOUNDED_CODE}
        >
          <DatePicker label="Promo window" min={DAY5} max={DAY20} defaultMonth={MONTH_START} hint="The 5th to the 20th only" />
        </ExampleBlock>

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
          title="Overflow"
          description={<>A long display format in a narrow field truncates. The trigger's label is a single clipped line — it never grows the bar.</>}
          code={OVERFLOW_CODE}
        >
          <div className="w-52">
            <DatePicker label="Ships on" format="EEEE, MMMM do, yyyy" defaultValue={DAY5} defaultMonth={MONTH_START} />
          </div>
        </ExampleBlock>

        <ExampleBlock
          title="Error in context"
          description={
            <>
              A non-empty <code>error</code> implies <code>invalid</code>, hides the hint, and is wired to the <strong>trigger</strong> — Base UI's automatic{" "}
              <code>aria-describedby</code> would otherwise land on the hidden input, so the field turned red and said why to sighted users only.
            </>
          }
          code={ERROR_CODE}
        >
          <DatePicker label="Check in" required hint="Any weekday" error="Check in is required" defaultMonth={MONTH_START} />
        </ExampleBlock>

        <CommitCounterStory />
      </section>

      <section id="family" className="flex scroll-mt-28 flex-col gap-10">
        <Category title="The family" description="Each component on its own, doing the one thing it is for." />
        <FamilyStories />
      </section>

      <section id="why" className="flex scroll-mt-28 flex-col gap-10">
        <Category title="Why it works like this" description="The three decisions a reader will question." />

        <Callout
          color="warning"
          title="Never toISOString() on one of these values"
          description="A calendar date is local midnight, so the UTC form is the previous day in every zone east of UTC. It is the single most likely bug in anything built on this family — and the mirror rule holds for a calendar EVENT, whose start/end are instants and REQUIRE toISOString()."
        />

        <ExampleBlock title="Values are local-midnight Dates" description={<>The one line to copy, and the one to never copy.</>} code={WIRE_CODE}>
          <CodeBlock code={WIRE_CODE} />
        </ExampleBlock>

        <ExampleBlock
          title="Two format props, because one string cannot be both"
          description={
            <>
              <code>MMM</code> is a legal display token and an <em>illegal</em> segment — a month name would be a listbox, not a spinbutton. So the prop names
              the component it feeds, and <code>format</code>'s default is derived from <code>dateInputFormat</code>.
            </>
          }
          code={FORMATS_CODE}
        >
          <div className="flex flex-wrap items-end gap-4">
            <DatePicker label="Long display" format="EEEE, MMMM do, yyyy" defaultValue={DAY5} defaultMonth={MONTH_START} />
            <DatePicker label="Typed with time" dateInputFormat="dd/MM/yyyy HH:mm" defaultValue={day(5, 9, 30)} defaultMonth={MONTH_START} />
          </div>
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
          code={BLACKOUT_CODE}
        >
          <DateCalendar disabledDates={[day(12), day(13)]} defaultMonth={MONTH_START} />
        </ExampleBlock>
      </section>

      <section id="reference" className="flex scroll-mt-28 flex-col gap-10">
        <Category title="Reference" description="The exhaustive matrix — every size, every day state, every era. Flip each block to dark." />

        <ExampleBlock title="Sizes" description={<>32 · 40 · 44px cells. The default is named md, as everywhere in this library.</>} code={SIZES_CODE}>
          <SizeRow />
        </ExampleBlock>

        <ExampleBlock
          title="Every day state"
          description={<>Selected, today, outside-month, disabled, and the range band's three parts — all on two grids.</>}
          code={DAY_STATES_CODE}
        >
          <div className="flex flex-wrap items-start gap-6">
            <DateCalendar defaultValue={DAY5} min={day(3)} max={day(26)} disabledDates={[day(12), day(13)]} defaultMonth={MONTH_START} />
            <DateRangeCalendar months={1} defaultValue={{ start: DAY5, end: day(12) }} defaultMonth={MONTH_START} />
          </div>
        </ExampleBlock>

        <ExampleBlock
          title="Trigger states"
          description={<>Rest, empty, required, invalid, disabled — the five a form actually renders.</>}
          code={TRIGGER_STATES_CODE}
        >
          <div className="flex flex-wrap items-start gap-4">
            <DatePicker label="Rest" defaultValue={DAY5} defaultMonth={MONTH_START} />
            <DatePicker label="Empty" placeholder="Select date" defaultMonth={MONTH_START} />
            <DatePicker label="Required" required defaultValue={DAY5} defaultMonth={MONTH_START} />
            <DatePicker label="Invalid" error="Pick a date" defaultMonth={MONTH_START} />
            <DatePicker label="Disabled" disabled defaultValue={DAY5} defaultMonth={MONTH_START} />
          </div>
        </ExampleBlock>

        <ExampleBlock
          title="Era and locale"
          description={<>ค.ศ. · พ.ศ. · พ.ศ. with the Thai locale. The era shifts the printed year and nothing else.</>}
          code={ERA_MATRIX_CODE}
        >
          <div className="flex flex-wrap items-start gap-6">
            <DateCalendar era="ce" defaultMonth={MONTH_START} />
            <DateCalendar era="be" defaultMonth={MONTH_START} />
            <DateCalendar locale={th} era="be" defaultMonth={MONTH_START} />
          </div>
        </ExampleBlock>

        <ExampleBlock
          title="The preset rail"
          description={
            <>
              <code>DATE_PRESETS</code> is exported data a caller extends, not a concept they re-invent. Every member is a thunk, so &quot;Today&quot; is never
              frozen at the moment the bundle loaded. The active row is the outlined <code>secondary</code> button — derived at render, never stored.
            </>
          }
          code={RANGE_PICKER_CODE}
        >
          <div className={cn("flex flex-wrap items-start gap-4")}>
            <DateRangePicker label="With the house list" presets={DATE_PRESETS} defaultMonth={MONTH_START} />
            <DateRangePicker
              label="Extended"
              presets={[...DATE_PRESETS, { label: "Next 30 days", range: () => ({ start: DAY5, end: day(35) }) }]}
              defaultMonth={MONTH_START}
            />
          </div>
        </ExampleBlock>
      </section>
      <LabelsBlock note={DATE_PICKER_LABELS_NOTE} code={DATE_PICKER_LABELS_CODE} />
    </div>
  );
}
