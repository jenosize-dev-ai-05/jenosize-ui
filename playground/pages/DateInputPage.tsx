import * as React from "react";

import { Card, Button, DateInput, NativeSelect, type DateInputSize, type Era } from "../../src";
import { CalendarIcon, CheckIcon, ClockIcon, CopyIcon } from "../../src/entries/icons";
import { Category } from "../ui/Category";
import { CodeBlock } from "../ui/CodeBlock";
import { ControlPanel } from "../ui/controls/ControlPanel";
import { ControlSelect } from "../ui/controls/ControlSelect";
import { ControlTextInput } from "../ui/controls/ControlTextInput";
import { ControlToggle } from "../ui/controls/ControlToggle";
import { Field } from "../ui/controls/Field";
import { SegmentedControl } from "../ui/controls/SegmentedControl";
import { ExampleBlock } from "../ui/ExampleBlock";
import { LabelsBlock } from "../ui/LabelsBlock";
import { PageHeader } from "../ui/PageHeader";
import { StoryPlayground } from "../ui/StoryPlayground";

/* ================================================================= shared data */

const SIZE_OPTIONS = [
  { value: "sm", label: "sm" },
  { value: "md", label: "md" },
  { value: "lg", label: "lg" },
] as const;

const ERA_OPTIONS = [
  { value: "ce", label: "ค.ศ." },
  { value: "be", label: "พ.ศ." },
] as const;

const FORMAT_PRESETS = ["MM/dd/yyyy", "dd/MM/yyyy", "yyyy-MM-dd", "MM/dd/yyyy, HH:mm", "dd/MM/yyyy hh:mm a", "yyyy-MM-dd HH:mm:ss", "HH:mm", "hh:mm a"];

/** The default `format` — mirrored here so the code-gen can omit it. */
const DEFAULT_FORMAT = "MM/dd/yyyy";

/** Does this format carry time segments? — what the demos used to read off `showTime`. */
const hasTime = (format: string) => /[Hh]{2}/.test(format);

/* ================================================================= date helpers */

/**
 * Local `YYYY-MM-DD`, `days` from today — read at module load, so a story's seed is stable per session.
 *
 * **Local fields, never `toISOString()`.** A local midnight serialized as UTC is the PREVIOUS day
 * everywhere east of UTC, which is the exact bug this page's "the display is localised, the value never
 * is" story exists to warn about — it would be embarrassing for the demo data to ship it.
 */
function isoDay(days = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** The current year, for the stories whose window is "this year" rather than a span of days. */
const YEAR = new Date().getFullYear();

/**
 * The booking story's "today" — the REAL today.
 *
 * It was a `2024-03-15` literal, which made a form whose whole point is *"`min` = today, so the past is
 * unreachable"* advertise a past year as bookable. The visual baseline gets its determinism from
 * `page.clock.setFixedTime` in `tests/visual/pages.spec.ts` instead, so the data does not have to lie.
 * Every shown snippet interpolates these same two constants, so preview and code cannot diverge.
 */
const BOOKING_TODAY = isoDay(0);
const BOOKING_CHECKOUT = `${isoDay(3)}T12:00`;

/** Whole days from `a` to `b` (date parts only, so a time component can't skew it). */
function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(`${b.slice(0, 10)}T00:00:00Z`) - Date.parse(`${a.slice(0, 10)}T00:00:00Z`)) / 86_400_000);
}

/* ================================================================= page scaffolds */

/** Shared shell so every story/behavioral playground reads as ONE thing: a live preview + the
 *  controls that drive it (+ a note/code footer). Takes `controls` as a prop, so `pnpm play:check`
 *  treats it as a scaffold — the concrete playground that USES it supplies its own code footer.
 *  Same shape as the Input/Field-family pages. */
/** Monospace readout of what the field currently EMITS — the point every story makes:
 *  the display is localised, the value never is. Labels render `whitespace-pre` so a
 *  hand-padded label column actually lines up instead of collapsing. */
function ValueReadout({ rows }: { rows: ReadonlyArray<{ label: string; value: string | null; empty?: string; tone?: "default" | "success" }> }) {
  return (
    <Card variant="outlined" padding="none" className="flex w-full flex-col gap-0.5 px-3 py-2 font-mono text-xs text-tertiary">
      {rows.map((r) => (
        <div key={r.label}>
          <span className="whitespace-pre">{r.label} = </span>
          <span className={r.tone === "success" ? "text-success-primary" : "text-primary"}>{r.value ?? r.empty ?? "null (incomplete)"}</span>
        </div>
      ))}
    </Card>
  );
}

/* ============================================================ 1 · KITCHEN-SINK */

type Cfg = {
  size: DateInputSize;
  leading: boolean;
  trailing: boolean;
  min: string;
  max: string;
  tooltip: boolean;
  hint: boolean;
  required: boolean;
  hideRequiredIndicator: boolean;
  invalid: boolean;
  error: boolean;
  disabled: boolean;
  fullWidth: boolean;
  format: string;
  era: Era;
};

function buildCode(c: Cfg): string {
  const p = ['label="Date"'];
  if (c.size !== "md") p.push(`size="${c.size}"`);
  if (c.leading) p.push("leading={<CalendarIcon />}");
  if (c.trailing) p.push("trailing={<CalendarIcon />}");
  if (c.min.trim() !== "") p.push(`min="${c.min}"`);
  if (c.max.trim() !== "") p.push(`max="${c.max}"`);
  if (c.format !== DEFAULT_FORMAT) p.push(`format="${c.format}"`);
  if (c.era !== "ce") p.push(`era="${c.era}"`);
  if (c.tooltip) {
    p.push('tooltip="Why we ask"', 'tooltipDescription="Used to schedule your appointment."');
  }
  if (c.hint) p.push('hint="We\'ll never share your date."');
  if (c.required) p.push("required");
  if (c.required && c.hideRequiredIndicator) p.push("hideRequiredIndicator");
  if (c.invalid && !c.error) p.push("invalid");
  if (c.error) p.push('error="Enter a valid date"');
  if (c.disabled) p.push("disabled");
  if (!c.fullWidth) p.push("fullWidth={false}");
  return `<DateInput\n${p.map((s) => `  ${s}`).join("\n")}\n/>`;
}

function DateInputPlayground() {
  const [cfg, setCfg] = React.useState<Cfg>({
    size: "md",
    leading: true,
    trailing: false,
    min: "",
    max: "",
    tooltip: false,
    hint: false,
    required: false,
    hideRequiredIndicator: false,
    invalid: false,
    error: false,
    disabled: false,
    fullWidth: true,
    format: DEFAULT_FORMAT,
    era: "ce",
  });
  function set<K extends keyof Cfg>(key: K, value: Cfg[K]) {
    setCfg((c) => ({ ...c, [key]: value }));
  }

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h3 className="text-lg font-semibold text-primary">Date input playground</h3>
        <p className="text-sm text-tertiary">
          Configure one field and copy the code — every prop is a control. Type digits (auto-advance) or step a segment with ↑/↓.
        </p>
      </div>

      <Card variant="outlined" padding="lg" className="grid gap-6 sm:grid-cols-[minmax(0,1fr)_280px]">
        <Card variant="outlined" padding="lg" className="flex min-h-[160px] items-center justify-center">
          <DateInput
            size={cfg.size}
            label="Date"
            leading={cfg.leading ? <CalendarIcon /> : undefined}
            trailing={cfg.trailing ? <CalendarIcon /> : undefined}
            min={cfg.min.trim() || undefined}
            max={cfg.max.trim() || undefined}
            format={cfg.format}
            era={cfg.era}
            tooltip={cfg.tooltip ? "Why we ask" : undefined}
            tooltipDescription={cfg.tooltip ? "Used to schedule your appointment." : undefined}
            hint={cfg.hint ? "We'll never share your date." : undefined}
            required={cfg.required}
            hideRequiredIndicator={cfg.hideRequiredIndicator}
            invalid={cfg.invalid}
            error={cfg.error ? "Enter a valid date" : undefined}
            disabled={cfg.disabled}
            fullWidth={cfg.fullWidth}
          />
        </Card>

        <ControlPanel>
          <Field label="Size">
            <SegmentedControl aria-label="Size" value={cfg.size} options={SIZE_OPTIONS} onChange={(v) => set("size", v)} />
          </Field>
          <Field label="Year era">
            <SegmentedControl aria-label="Year era" value={cfg.era} options={ERA_OPTIONS} onChange={(v) => set("era", v)} />
          </Field>
          <ControlSelect label="format" value={cfg.format} options={FORMAT_PRESETS} onChange={(v) => set("format", v)} />
          <ControlToggle label="Leading icon" checked={cfg.leading} onChange={(v) => set("leading", v)} />
          <ControlToggle label="Trailing icon" checked={cfg.trailing} onChange={(v) => set("trailing", v)} />
          <ControlTextInput label="Min (ISO)" value={cfg.min} onChange={(v) => set("min", v)} placeholder="2020-01-01" />
          <ControlTextInput label="Max (ISO)" value={cfg.max} onChange={(v) => set("max", v)} placeholder="2030-12-31" />
          <ControlToggle label="Tooltip" checked={cfg.tooltip} onChange={(v) => set("tooltip", v)} />
          <ControlToggle label="Hint" checked={cfg.hint} onChange={(v) => set("hint", v)} />
          <ControlToggle label="Required" checked={cfg.required} onChange={(v) => set("required", v)} />
          {cfg.required ? (
            <ControlToggle label="Hide required *" checked={cfg.hideRequiredIndicator} onChange={(v) => set("hideRequiredIndicator", v)} />
          ) : null}
          <ControlToggle label="Invalid (ring only)" checked={cfg.invalid} onChange={(v) => set("invalid", v)} />
          <ControlToggle label="Error message" checked={cfg.error} onChange={(v) => set("error", v)} />
          <ControlToggle label="Disabled" checked={cfg.disabled} onChange={(v) => set("disabled", v)} />
          <ControlToggle label="Full width" checked={cfg.fullWidth} onChange={(v) => set("fullWidth", v)} />
        </ControlPanel>
      </Card>

      <CodeBlock code={buildCode(cfg)} />
    </section>
  );
}

/* ============================================================ 2 · STORIES — real context */

/* ---- Booking form (the hero) — the clearest picture of what DateInput is for ---- */

const BOOKING_CODE = `function BookingForm() {
  // Today's LOCAL YYYY-MM-DD — never toISOString(), which is yesterday east of UTC.
  const today = "${BOOKING_TODAY}";
  const [checkIn, setCheckIn] = React.useState<string | null>(today + "T15:00");
  const [checkOut, setCheckOut] = React.useState<string | null>("${BOOKING_CHECKOUT}");
  const [submitted, setSubmitted] = React.useState(false);

  // DateInput emits null until EVERY segment is filled, so "incomplete" is just a null check.
  const errors = !submitted
    ? {}
    : {
        checkIn: checkIn ? undefined : "เลือกวันเช็คอินให้ครบทุกช่อง",
        checkOut: !checkOut
          ? "เลือกวันเช็คเอาต์ให้ครบทุกช่อง"
          : checkIn && checkOut.slice(0, 10) <= checkIn.slice(0, 10)
            ? "วันเช็คเอาต์ต้องอยู่หลังวันเช็คอินอย่างน้อย 1 คืน"
            : undefined,
      };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        setSubmitted(true);
        // The hidden Field.Control carries \`name\`, so FormData reads canonical Gregorian ISO
        // no matter which era / order the segments display.
        new FormData(e.currentTarget).get("checkIn");
      }}
      noValidate
      className="…card…"
    >
      <div>
        <h4>Riverside Suite · Bangkok</h4>
        <p>฿4,200 / คืน · ยกเลิกฟรีภายใน 24 ชม.</p>
      </div>

      {/* Thai convention: DD/MM/YYYY + พ.ศ. + 12-hour. min = today, so the past is unreachable. */}
      <DateInput
        label="เช็คอิน (Check-in)"
        name="checkIn"
        leading={<CalendarIcon />}
        era="be"
        format="dd/MM/yyyy hh:mm a"
        min={today}
        value={checkIn}
        onValueChange={setCheckIn}
        hint="เข้าพักได้ตั้งแต่ 14:00 น."
        error={errors.checkIn}
        required
      />

      {/* min follows the chosen check-in — controlled cross-field composition */}
      <DateInput
        label="เช็คเอาต์ (Check-out)"
        name="checkOut"
        leading={<CalendarIcon />}
        era="be"
        format="dd/MM/yyyy hh:mm a"
        min={(checkIn ?? today).slice(0, 10)}
        value={checkOut}
        onValueChange={setCheckOut}
        hint="ต้องคืนห้องก่อน 12:00 น."
        error={errors.checkOut}
        required
      />

      {/* …nights summary + the emitted ISO readout… */}
      <Button type="submit" fullWidth>จองเลย</Button>
    </form>
  );
}`;

function BookingForm() {
  const today = BOOKING_TODAY;
  const [checkIn, setCheckIn] = React.useState<string | null>(`${today}T15:00`);
  const [checkOut, setCheckOut] = React.useState<string | null>(BOOKING_CHECKOUT);
  const [submitted, setSubmitted] = React.useState(false);
  const [booked, setBooked] = React.useState<string | null>(null);

  const checkInError = submitted && !checkIn ? "เลือกวันเช็คอินให้ครบทุกช่อง" : undefined;
  const checkOutError = !submitted
    ? undefined
    : !checkOut
      ? "เลือกวันเช็คเอาต์ให้ครบทุกช่อง"
      : checkIn && daysBetween(checkIn, checkOut) < 1
        ? "วันเช็คเอาต์ต้องอยู่หลังวันเช็คอินอย่างน้อย 1 คืน"
        : undefined;

  const nights = checkIn && checkOut ? daysBetween(checkIn, checkOut) : 0;

  return (
    <Card padding="lg" className="w-full max-w-md">
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          setSubmitted(true);
          const data = new FormData(e.currentTarget);
          const ok = checkIn && checkOut && daysBetween(checkIn, checkOut) >= 1;
          setBooked(ok ? `${String(data.get("checkIn"))} → ${String(data.get("checkOut"))}` : null);
        }}
        className="flex flex-col gap-5"
      >
        <div className="flex flex-col gap-1">
          <h4 className="text-lg font-semibold text-primary">Riverside Suite · Bangkok</h4>
          <p className="text-sm text-tertiary">฿4,200 / คืน · ยกเลิกฟรีภายใน 24 ชม.</p>
        </div>

        <DateInput
          label="เช็คอิน (Check-in)"
          name="checkIn"
          leading={<CalendarIcon />}
          era="be"
          format="dd/MM/yyyy hh:mm a"
          min={today}
          value={checkIn}
          onValueChange={setCheckIn}
          hint="เข้าพักได้ตั้งแต่ 14:00 น."
          error={checkInError}
          required
        />

        <DateInput
          label="เช็คเอาต์ (Check-out)"
          name="checkOut"
          leading={<CalendarIcon />}
          era="be"
          format="dd/MM/yyyy hh:mm a"
          min={(checkIn ?? today).slice(0, 10)}
          value={checkOut}
          onValueChange={setCheckOut}
          hint="ต้องคืนห้องก่อน 12:00 น."
          error={checkOutError}
          required
        />

        <div className="flex items-baseline justify-between text-sm">
          <span className="text-tertiary">รวม</span>
          <span className="font-semibold text-primary">{nights >= 1 ? `${nights} คืน · ฿${(nights * 4200).toLocaleString("en-US")}` : "—"}</span>
        </div>

        <ValueReadout
          rows={[
            { label: "checkIn ", value: checkIn },
            { label: "checkOut", value: checkOut },
            ...(booked ? [{ label: "FormData", value: booked, tone: "success" as const }] : []),
          ]}
        />

        <Button type="submit" fullWidth>
          จองเลย
        </Button>
      </form>
    </Card>
  );
}

/* ---- Report range toolbar (mini-playground) — the compact, inline shape ---- */

type RangeCfg = { size: DateInputSize; era: Era; format: string };

/** The window the report data covers: THIS year, so the story is never querying a closed one. */
const WINDOW_MIN = `${YEAR}-01-01`;
const WINDOW_MAX = `${YEAR}-12-31`;

function buildRangeCode(c: RangeCfg, from: string | null, to: string | null): string {
  const shared = [
    ...(c.size === "md" ? [] : [`size="${c.size}"`]),
    "leading={<CalendarIcon />}",
    `min="${WINDOW_MIN}"`,
    `max="${WINDOW_MAX}"`,
    ...(c.era === "ce" ? [] : [`era="${c.era}"`]),
    ...(c.format === DEFAULT_FORMAT ? [] : [`format="${c.format}"`]),
  ];
  const field = (label: string, state: string, setter: string, value: string | null) =>
    `  <DateInput\n    label="${label}"\n${shared.map((s) => `    ${s}`).join("\n")}\n    value={${state}} // ${value ?? "null"}\n    onValueChange={${setter}}\n    fullWidth={false}\n  />`;
  return [
    "// fullWidth={false} — the opt-out. Each field hugs its own segments, so the row stays a",
    "// toolbar instead of three stacked full-width rows.",
    '<div className="flex flex-wrap items-end gap-3">',
    field("From", "from", "setFrom", from),
    field("To", "to", "setTo", to),
    `  <Button${c.size === "md" ? "" : ` size="${c.size}"`}>Apply</Button>`,
    "</div>",
  ].join("\n");
}

function ReportRangePlayground() {
  const [cfg, setCfg] = React.useState<RangeCfg>({ size: "sm", era: "ce", format: DEFAULT_FORMAT });
  // Q2 of the window — a range inside it, not the whole of it, so `span` reads as a real query.
  const [from, setFrom] = React.useState<string | null>(`${YEAR}-04-01`);
  const [to, setTo] = React.useState<string | null>(`${YEAR}-06-30`);
  function set<K extends keyof RangeCfg>(key: K, value: RangeCfg[K]) {
    setCfg((c) => ({ ...c, [key]: value }));
  }

  const span = from && to ? daysBetween(from, to) + 1 : null;

  return (
    <StoryPlayground
      title="Report range toolbar"
      description="The other shape DateInput ships in, and the one case that needs fullWidth={false}: in a flex row the opt-out lets each field hug its segments so a From/To pair sits inline beside its action, instead of three stacked full-width rows. min/max pin the row to the window the data actually covers, which is what stops a report query from asking for months that do not exist."
      preview={
        <div className="flex w-full flex-col gap-4">
          <div className="flex flex-wrap items-end gap-3">
            <DateInput
              label="From"
              size={cfg.size}
              leading={<CalendarIcon />}
              min={WINDOW_MIN}
              max={WINDOW_MAX}
              era={cfg.era}
              format={cfg.format}
              value={from}
              onValueChange={setFrom}
              fullWidth={false}
            />
            <DateInput
              label="To"
              size={cfg.size}
              leading={<CalendarIcon />}
              min={WINDOW_MIN}
              max={WINDOW_MAX}
              era={cfg.era}
              format={cfg.format}
              value={to}
              onValueChange={setTo}
              fullWidth={false}
            />
            <Button size={cfg.size}>Apply</Button>
          </div>
          <ValueReadout
            rows={[
              { label: "from", value: from },
              { label: "to  ", value: to },
            ]}
          />
        </div>
      }
      controls={
        <>
          <Field label="Size">
            <SegmentedControl aria-label="Size" value={cfg.size} options={SIZE_OPTIONS} onChange={(v) => set("size", v)} />
          </Field>
          <Field label="Year era">
            <SegmentedControl aria-label="Year era" value={cfg.era} options={ERA_OPTIONS} onChange={(v) => set("era", v)} />
          </Field>
          <ControlSelect label="format" value={cfg.format} options={FORMAT_PRESETS} onChange={(v) => set("format", v)} />
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-tertiary">
            {span == null
              ? "One end of the range is incomplete, so there is nothing to query yet — an unfinished date emits null rather than a half-formed string."
              : `Reporting on ${span} day${span === 1 ? "" : "s"}. The display follows the era/order controls; the two emitted values below never change shape — always Gregorian ISO.`}
          </p>
          <CodeBlock code={buildRangeCode(cfg, from, to)} />
        </div>
      }
    />
  );
}

/* ============================================================ 3 · BEHAVIORAL (the rubric) */

/* ---- Invalid date / error in a real form — the Field validity contract ---- */

/** Bookings open this year and run five more. Relative, so the window always CONTAINS today —
 *  a fixed `2024-01-01 – 2030-12-31` would eventually advertise a window that had closed. */
const BOOK_MIN = `${YEAR}-01-01`;
const BOOK_MAX = `${YEAR + 5}-12-31`;

/** Two presets outside the window and one inside — derived from the same year, so they stay that way. */
const PRESET_VALUE = {
  empty: null,
  early: `${YEAR - 5}-05-01`,
  late: `${YEAR + 7}-02-10`,
  valid: `${YEAR + 1}-09-01`,
} as const satisfies Record<string, string | null>;

const VALIDATION_PRESETS = [
  { value: "empty", label: "Empty (nothing typed)" },
  { value: "early", label: `Before the window (${YEAR - 5})` },
  { value: "late", label: `After the window (${YEAR + 7})` },
  { value: "valid", label: `Inside the window (${YEAR + 1})` },
] as const;

type ValidationPreset = (typeof VALIDATION_PRESETS)[number]["value"];

function validateBooking(date: string | null): string | undefined {
  // The field already reports what it can see (an impossible day, a date outside min/max) and emits
  // null for it; the form owns what only it knows — here, that a date is required at all.
  if (!date) return "Pick an appointment date in the booking window.";
  return undefined;
}

function buildValidationCode(required: boolean, showHint: boolean): string {
  const p = ['label="Appointment date"', 'name="appointment"'];
  if (required) p.push("required");
  p.push("leading={<CalendarIcon />}", `min="${BOOK_MIN}"`, `max="${BOOK_MAX}"`, "value={date}", "onValueChange={setDate}");
  if (showHint) p.push(`hint="Bookings open ${BOOK_MIN} – ${BOOK_MAX}."`);
  p.push("error={error} // non-empty ⇒ invalid; the hint is replaced by the message");
  return `function AppointmentForm() {
  const [date, setDate] = React.useState<string | null>("${PRESET_VALUE.early}");
  const [error, setError] = React.useState<string>();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    // An incomplete date is null — that IS the "empty" check. Complete dates are
    // canonical ISO, so a lexicographic compare against the window is enough.
    setError(
      !date
        ? "Enter a complete date — every segment is required."
        : date < "${BOOK_MIN}"
          ? "Pick a date on or after ${BOOK_MIN}."
          : date > "${BOOK_MAX}"
            ? "Pick a date on or before ${BOOK_MAX}."
            : undefined
    );
  }

  return (
    <form onSubmit={submit} noValidate>
      <DateInput
${p.map((s) => `        ${s}`).join("\n")}
      />
      <Button type="submit" fullWidth>Book appointment</Button>
    </form>
  );
}`;
}

function ValidationPlayground() {
  const [preset, setPreset] = React.useState<ValidationPreset>("early");
  const [date, setDate] = React.useState<string | null>(PRESET_VALUE.early);
  const [submitted, setSubmitted] = React.useState(true);
  const [required, setRequired] = React.useState(true);
  const [showHint, setShowHint] = React.useState(true);

  const error = submitted ? validateBooking(date) : undefined;

  return (
    <StoryPlayground
      title="Invalid date & the Field contract"
      description="The field reports what it can see for itself — a day the month lacks, month 13, hour 25, a date outside min/max — keeps the digits as typed, says why, and emits null. Your form owns the rest (required, business rules) — but while the field is reporting, ITS message wins, because your form only saw null (reword it with labels). Either way the one rule the whole Field family shares kicks in: a non-empty error implies invalid (red ring + aria-invalid + a red required asterisk) and the message replaces the hint."
      preview={
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            setSubmitted(true);
          }}
          className="flex w-full max-w-sm flex-col gap-4"
        >
          <DateInput
            label="Appointment date"
            name="appointment"
            required={required}
            leading={<CalendarIcon />}
            min={BOOK_MIN}
            max={BOOK_MAX}
            value={date}
            onValueChange={(v) => {
              setDate(v);
              setSubmitted(false);
            }}
            hint={showHint ? `Bookings open ${BOOK_MIN} – ${BOOK_MAX}.` : undefined}
            error={error}
          />
          <Button type="submit" fullWidth>
            Book appointment
          </Button>
        </form>
      }
      controls={
        <>
          <ControlSelect
            label="Preset"
            value={preset}
            options={VALIDATION_PRESETS}
            onChange={(v) => {
              setPreset(v);
              setDate(PRESET_VALUE[v]);
              setSubmitted(true);
            }}
          />
          <ControlToggle label="Required (show *)" checked={required} onChange={setRequired} />
          <ControlToggle label="Hint" checked={showHint} onChange={setShowHint} />
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-tertiary">
            {error
              ? "error is non-empty → the field is invalid: red ring, red asterisk, and the hint gives way to the message."
              : submitted
                ? "Valid — no error, so the hint returns and the ring/asterisk go back to their resting colour."
                : "Edited since the last submit, so the error was released. Submit again to re-run validation."}
          </p>
          <CodeBlock code={buildValidationCode(required, showHint)} />
        </div>
      }
    />
  );
}

/* ---- Empty & partial — what an unfinished date renders and emits ---- */

type EmptyCfg = { era: Era; format: string };

function buildEmptyCode(c: EmptyCfg, value: string | null): string {
  const p = ['label="Departure"', "leading={<CalendarIcon />}"];
  if (c.era !== "ce") p.push(`era="${c.era}"`);
  if (c.format !== DEFAULT_FORMAT) p.push(`format="${c.format}"`);
  p.push("value={value}", "onValueChange={setValue}");
  return `// value is null until EVERY segment is filled — never a half-formed string.
const [value, setValue] = React.useState<string | null>(null); // now: ${value ?? "null"}

<DateInput
${p.map((s) => `  ${s}`).join("\n")}
/>

{/* clearing back to empty is just setValue(null) */}
<Button size="sm" variant="secondary" onClick={() => setValue(null)}>Clear</Button>`;
}

function EmptyPlayground() {
  const [cfg, setCfg] = React.useState<EmptyCfg>({ era: "ce", format: DEFAULT_FORMAT });
  const [value, setValue] = React.useState<string | null>(null);
  function set<K extends keyof EmptyCfg>(key: K, v: EmptyCfg[K]) {
    setCfg((c) => ({ ...c, [key]: v }));
  }

  return (
    <StoryPlayground
      title="Empty & partial entry"
      description="There is no placeholder prop: an empty field renders its own uppercase format hint (MM/DD/YYYY) in fg-subtle, one placeholder per segment, and it follows the era/order/time controls. Type ONE segment and watch the readout — a partially-filled date still emits null, so a half-typed value can never reach your form."
      preview={
        <div className="flex w-full max-w-xs flex-col gap-3">
          <DateInput label="Departure" leading={<CalendarIcon />} era={cfg.era} format={cfg.format} value={value} onValueChange={setValue} />
          <ValueReadout rows={[{ label: "value", value }]} />
          <div className="flex gap-2">
            <Button size="sm" variant="secondary" onClick={() => setValue(null)}>
              Clear
            </Button>
            <Button size="sm" variant="secondary" onClick={() => setValue(hasTime(cfg.format) ? "2024-03-15T13:30" : "2024-03-15")}>
              Fill
            </Button>
          </div>
        </div>
      }
      controls={
        <>
          <Field label="Year era">
            <SegmentedControl aria-label="Year era" value={cfg.era} options={ERA_OPTIONS} onChange={(v) => set("era", v)} />
          </Field>
          <ControlSelect label="format" value={cfg.format} options={FORMAT_PRESETS} onChange={(v) => set("format", v)} />
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-tertiary">
            {value == null
              ? "Empty (or partial) → the placeholders show and value is null. Backspace on a filled segment empties it again and flips the value straight back to null."
              : "Every segment is filled, so the field emits a canonical Gregorian ISO string — whatever the segments happen to display."}
          </p>
          <CodeBlock code={buildEmptyCode(cfg, value)} />
        </div>
      }
    />
  );
}

/* ---- Segment keyboard navigation — the whole reason this is not a text input ---- */

type KeyCfg = { era: Era; format: string; clamp: boolean };

/** The keyboard demo gets its OWN min/max window — wide enough that stepping the year with ↑/↓
 *  actually travels before it hits an end (the report toolbar's single-year window would not). */
const KEY_MIN = "2020-01-01";
const KEY_MAX = "2030-12-31";

/** Arrow keys only — the mono stack has no ⌫/⇥ glyph, so every other key reports its own name. */
const KEY_GLYPH: Record<string, string> = {
  ArrowUp: "↑ ArrowUp",
  ArrowDown: "↓ ArrowDown",
  ArrowLeft: "← ArrowLeft",
  ArrowRight: "→ ArrowRight",
  " ": "Space",
};

const KEY_MAP: ReadonlyArray<{ keys: string; what: string }> = [
  { keys: "0–9", what: "type digits; the segment auto-advances as soon as it can't take another digit" },
  { keys: "← →", what: "move between segments (separators are skipped)" },
  { keys: "↑ ↓", what: "step the focused segment — month/day/hour wrap around, the year stops at min/max (typing past them is reported, not clamped)" },
  { keys: "Backspace", what: "clear the segment (Delete too); press again on an empty segment to step back to the previous one" },
  { keys: "A / P", what: "set AM/PM directly when the day-period segment has focus" },
  { keys: "Tab", what: "moves segment by segment, so the field is fully reachable without a pointer" },
  { keys: "⌘V / ⌘C", what: "paste and copy — the clipboard gets its own story below" },
];

function buildKeyboardCode(c: KeyCfg): string {
  const p = ['label="Departure"', "leading={<CalendarIcon />}"];
  if (c.format !== DEFAULT_FORMAT) p.push(`format="${c.format}"`);
  if (c.era !== "ce") p.push(`era="${c.era}"`);
  if (c.clamp) p.push(`min="${KEY_MIN}"`, `max="${KEY_MAX}"`);
  p.push("value={value}", "onValueChange={setValue}");
  return `{/* Each segment is a role="spinbutton" with its own aria-label + aria-valuenow, so a
    screen reader announces "Month, 3" — and the capture-phase listeners below are pure doc
    instrumentation reading that same aria-label. They are NOT part of DateInput. */}
<div
  onFocusCapture={(e) => setFocused(e.target.getAttribute("aria-label"))}
  onKeyDownCapture={(e) => setLastKey(e.key)}
>
  <DateInput
${p.map((s) => `    ${s}`).join("\n")}
  />
</div>`;
}

function KeyboardPlayground() {
  const [cfg, setCfg] = React.useState<KeyCfg>({ era: "ce", format: "MM/dd/yyyy, hh:mm a", clamp: true });
  const [value, setValue] = React.useState<string | null>("2024-03-15T13:30");
  const [focused, setFocused] = React.useState<string | null>(null);
  const [lastKey, setLastKey] = React.useState<string | null>(null);
  function set<K extends keyof KeyCfg>(key: K, v: KeyCfg[K]) {
    setCfg((c) => ({ ...c, [key]: v }));
  }

  return (
    <StoryPlayground
      title="Segment keyboard navigation"
      description="Click into the field below and drive it entirely from the keyboard — the panel reports which segment holds focus and the last key it saw. Each segment is a role='spinbutton' with its own aria-label and aria-valuenow, which is what makes typed entry, stepping and screen-reader announcement work without a calendar popover."
      preview={
        <div className="flex w-full max-w-xs flex-col gap-3">
          <div
            onFocusCapture={(e) => setFocused(e.target.getAttribute("aria-label"))}
            onKeyDownCapture={(e) => setLastKey(e.key)}
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget)) setFocused(null);
            }}
          >
            <DateInput
              label="Departure"
              leading={<CalendarIcon />}
              era={cfg.era}
              format={cfg.format}
              min={cfg.clamp ? KEY_MIN : undefined}
              max={cfg.clamp ? KEY_MAX : undefined}
              value={value}
              onValueChange={setValue}
            />
          </div>
          <ValueReadout
            rows={[
              { label: "focused ", value: focused, empty: "— (click a segment)" },
              { label: "last key", value: lastKey == null ? null : (KEY_GLYPH[lastKey] ?? lastKey), empty: "— (no key yet)" },
              { label: "value   ", value },
            ]}
          />
        </div>
      }
      controls={
        <>
          <ControlSelect label="format" value={cfg.format} options={FORMAT_PRESETS} onChange={(v) => set("format", v)} />
          <Field label="Year era">
            <SegmentedControl aria-label="Year era" value={cfg.era} options={ERA_OPTIONS} onChange={(v) => set("era", v)} />
          </Field>
          <ControlToggle label={`Bound to ${KEY_MIN.slice(0, 4)}–${KEY_MAX.slice(0, 4)}`} checked={cfg.clamp} onChange={(v) => set("clamp", v)} />
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <dl className="grid gap-x-4 gap-y-1.5 text-sm sm:grid-cols-[auto_minmax(0,1fr)]">
            {KEY_MAP.map((k) => (
              <React.Fragment key={k.keys}>
                <dt className="font-mono whitespace-nowrap text-primary">{k.keys}</dt>
                <dd className="text-tertiary">{k.what}</dd>
              </React.Fragment>
            ))}
          </dl>
          <CodeBlock code={buildKeyboardCode(cfg)} />
        </div>
      }
    />
  );
}

/* ---- Paste — a segmented field you can still paste a date into ---- */

type PasteCfg = { era: Era; format: string; clamp: boolean };

/** Real clipboard strings, each teaching ONE resolution rule. Copy a chip, click a segment,
 *  press ⌘V — then flip the era/order controls and paste the SAME string again: the field
 *  resolves it against its own config, which is what makes an ambiguous string predictable. */
const PASTE_SAMPLES: ReadonlyArray<{ clip: string; note: string }> = [
  { clip: "2024-03-15", note: "strict ISO ⇒ always Gregorian ค.ศ. — it is the value the field itself emits, so it round-trips whatever the era shows" },
  {
    clip: "15/03/2567",
    note: "display format ⇒ the pair reads in segmentOrder and the year reads in the era SHOWN — under พ.ศ. that is 15 Mar 2024, under ค.ศ. it is the year 2567 itself",
  },
  { clip: "03/15/2024", note: "the same digits the other way round: under mdy it is 15 Mar; under dmy month 15 is impossible, so the pair swaps" },
  { clip: "15.03.2567", note: "dots and dashes work like slashes — one separator kind per string" },
  { clip: "2024-03-15T13:30", note: "the time is absorbed only when showTime; a date-only field takes the date and drops the rest rather than rejecting it" },
  { clip: "01:30 PM", note: "a time alone fills just the time segments; AM/PM maps onto the canonical 0–23 hour" },
  {
    clip: "2027",
    note: "one number is not a date ⇒ it lands in the FOCUSED segment only, in display space, exactly as if you had typed it there (so under พ.ศ. you would paste 2570, not 2027)",
  },
  { clip: "1999-01-01", note: "outside min/max ⇒ kept as pasted and REPORTED, exactly as typing it would be — a paste reaches no state the keyboard can't" },
  { clip: "03/15/24", note: "rejected — a 2-digit year is never guessed into a century" },
  { clip: "next tuesday", note: "rejected — no natural-language parsing; the field is left untouched rather than half-filled" },
];

/** One copyable sample. The button writes the string to the real clipboard so the reader can
 *  ⌘V it straight into the field beside it — the story only works if the text is actually copyable. */
function ClipboardSample({ clip, note }: { clip: string; note: string }) {
  const [copied, setCopied] = React.useState(false);
  return (
    <li className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:gap-3">
      <button
        type="button"
        aria-label={`Copy ${clip}`}
        onClick={() => {
          void navigator.clipboard?.writeText(clip).then(() => {
            setCopied(true);
            globalThis.setTimeout(() => setCopied(false), 1600);
          });
        }}
        className="inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-lg border border-secondary bg-primary px-2.5 py-1.5 font-mono text-xs text-primary transition-colors outline-none hover:bg-tertiary focus-visible:ring-2 focus-visible:ring-focus-ring sm:w-[190px]"
      >
        {copied ? <CheckIcon className="size-3.5 shrink-0 text-success-primary" /> : <CopyIcon className="size-3.5 shrink-0 text-fg-quaternary" />}
        <span className="truncate">{clip}</span>
      </button>
      <span className="text-sm text-tertiary">{note}</span>
    </li>
  );
}

function buildPasteCode(c: PasteCfg): string {
  const p = ['label="Departure"', "leading={<CalendarIcon />}"];
  if (c.format !== DEFAULT_FORMAT) p.push(`format="${c.format}"`);
  if (c.era !== "ce") p.push(`era="${c.era}"`);
  if (c.clamp) p.push(`min="${KEY_MIN}"`, `max="${KEY_MAX}"`);
  p.push("value={value}", "onValueChange={setValue}");
  return `{/* Paste and copy are built in — there is no prop to enable them. These props are
    what the field resolves a pasted string AGAINST: the order it reads a numeric
    triple in, the era it reads the year in, and whether a time can land at all. */}
<DateInput
${p.map((s) => `  ${s}`).join("\n")}
/>

{/* ⌘C hands back the canonical ISO — never the localised segment text — so the value
    survives a round-trip through the clipboard into a field configured differently. */}`;
}

function PastePlayground() {
  // Opens on the component's OWN defaults (ค.ศ. + MM/DD) so each sample reads at face
  // value first; flipping era/order is then the lesson, not a confusing starting point.
  const [cfg, setCfg] = React.useState<PasteCfg>({ era: "ce", format: "MM/dd/yyyy, hh:mm a", clamp: true });
  const [value, setValue] = React.useState<string | null>("2024-03-15T13:30");
  // Count every emit so the note below can tell "the paste was applied" from "it was
  // ignored" WITHOUT re-implementing the parser: a resolved paste always emits, a
  // rejected one never does — even when the pasted date matches what was already there.
  const [emits, setEmits] = React.useState(0);
  const [lastPaste, setLastPaste] = React.useState<{ clip: string; emitsBefore: number } | null>(null);
  function set<K extends keyof PasteCfg>(key: K, v: PasteCfg[K]) {
    setCfg((c) => ({ ...c, [key]: v }));
  }

  const applied = lastPaste != null && emits > lastPaste.emitsBefore;

  return (
    <StoryPlayground
      title="Paste"
      description="Segments are spinbuttons, not a text input, so pasting is handled explicitly — and it is the behaviour people reach for first when they have a date sitting in an email or a spreadsheet. Copy any sample below, click a segment, and press ⌘V. Then flip the era/order controls and paste the same string again: the field resolves the clipboard against its OWN config, which is the only way an ambiguous string like 03/04/2024 can be read predictably."
      preview={
        <div className="flex w-full max-w-xs flex-col gap-3">
          <div onPasteCapture={(e) => setLastPaste({ clip: e.clipboardData.getData("text"), emitsBefore: emits })}>
            <DateInput
              label="Departure"
              leading={<CalendarIcon />}
              era={cfg.era}
              format={cfg.format}
              min={cfg.clamp ? KEY_MIN : undefined}
              max={cfg.clamp ? KEY_MAX : undefined}
              value={value}
              onValueChange={(v) => {
                setValue(v);
                setEmits((n) => n + 1);
              }}
            />
          </div>
          <ValueReadout
            rows={[
              { label: "pasted", value: lastPaste?.clip ?? null, empty: "— (nothing yet)" },
              { label: "value ", value },
            ]}
          />
        </div>
      }
      controls={
        <>
          <ControlSelect label="format" value={cfg.format} options={FORMAT_PRESETS} onChange={(v) => set("format", v)} />
          <Field label="Year era">
            <SegmentedControl aria-label="Year era" value={cfg.era} options={ERA_OPTIONS} onChange={(v) => set("era", v)} />
          </Field>
          <ControlToggle label={`Bound to ${KEY_MIN.slice(0, 4)}–${KEY_MAX.slice(0, 4)}`} checked={cfg.clamp} onChange={(v) => set("clamp", v)} />
        </>
      }
      footer={
        <div className="flex flex-col gap-4">
          <p className="text-sm text-tertiary">
            {lastPaste == null
              ? "Nothing pasted yet — copy a sample below, click a segment in the field, and press ⌘V."
              : applied
                ? `“${lastPaste.clip}” resolved, so the field took every segment it named and left the rest alone. Paste a bare date into a field showing a time to watch the time survive.`
                : `“${lastPaste.clip}” resolved to nothing this field could use, so the paste was ignored outright — no preventDefault, no half-filled segments, no guess.`}
          </p>

          <div className="flex flex-col gap-2">
            <p className="text-sm font-medium text-primary">Copy one, then ⌘V into the field</p>
            <ul className="flex flex-col gap-2">
              {PASTE_SAMPLES.map((s) => (
                <ClipboardSample key={s.clip} clip={s.clip} note={s.note} />
              ))}
            </ul>
          </div>

          <CodeBlock code={buildPasteCode(cfg)} />
        </div>
      }
    />
  );
}

/* ---- Disabled ---- */

type DisabledCfg = { disabled: boolean; hasValue: boolean; size: DateInputSize; tooltip: boolean };

function buildDisabledCode(c: DisabledCfg): string {
  const p = ['label="Contract start"'];
  if (c.size !== "md") p.push(`size="${c.size}"`);
  p.push("leading={<CalendarIcon />}");
  if (c.hasValue) p.push('defaultValue="2024-03-15"');
  if (c.tooltip) p.push('tooltip="Set by your plan"', 'tooltipDescription="Contact support to move the start date."');
  p.push('hint="Locked while the contract is active."');
  if (c.disabled) p.push("disabled");
  return `<DateInput\n${p.map((s) => `  ${s}`).join("\n")}\n/>`;
}

function DisabledPlayground() {
  const [cfg, setCfg] = React.useState<DisabledCfg>({ disabled: true, hasValue: true, size: "md", tooltip: true });
  function set<K extends keyof DisabledCfg>(key: K, v: DisabledCfg[K]) {
    setCfg((c) => ({ ...c, [key]: v }));
  }

  return (
    <StoryPlayground
      title="Disabled"
      description="A locked field fades to opacity-50 with a not-allowed cursor, and every segment drops to tabIndex -1 — so Tab skips the whole control and the key handler short-circuits, empty or filled. The label tooltip is the one deliberate exception: it stays focusable so the reason for the lock is still readable (matching Untitled UI)."
      preview={
        <div className="w-full max-w-sm" key={String(cfg.hasValue)}>
          <DateInput
            label="Contract start"
            size={cfg.size}
            leading={<CalendarIcon />}
            defaultValue={cfg.hasValue ? "2024-03-15" : undefined}
            tooltip={cfg.tooltip ? "Set by your plan" : undefined}
            tooltipDescription={cfg.tooltip ? "Contact support to move the start date." : undefined}
            hint="Locked while the contract is active."
            disabled={cfg.disabled}
          />
        </div>
      }
      controls={
        <>
          <ControlToggle label="Disabled" checked={cfg.disabled} onChange={(v) => set("disabled", v)} />
          <ControlToggle label="Has value" checked={cfg.hasValue} onChange={(v) => set("hasValue", v)} />
          <ControlToggle label="Label tooltip" checked={cfg.tooltip} onChange={(v) => set("tooltip", v)} />
          <Field label="Size">
            <SegmentedControl aria-label="Size" value={cfg.size} options={SIZE_OPTIONS} onChange={(v) => set("size", v)} />
          </Field>
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-tertiary">
            {cfg.disabled
              ? cfg.hasValue
                ? "Disabled with a value: the date stays readable but the whole control is faded and unreachable — try tabbing into it."
                : "Disabled and empty: the format placeholders fade with everything else, so the field reads as “not yours to fill” rather than “nothing here”."
              : "Enabled — click or Tab into a segment and it takes the brand focus box."}
            {cfg.tooltip ? " The help-circle after the label is still focusable either way." : ""}
          </p>
          <CodeBlock code={buildDisabledCode(cfg)} />
        </div>
      }
    />
  );
}

/* ============================================================ 4 · REFERENCE (appendix) */

/* Hand-authored source for the Reference blocks. Each block wraps its examples in ONE layout
 * `<div>`, and the fallback serializer only blank-line-separates TOP-LEVEL siblings — so an
 * auto-serialized Code tab would be a single wall that also leaks the page's own wrapper
 * (AGENTS §9). These strings show the examples themselves, blank-line separated, each named by
 * a short JSX comment (a uniform one-prop grid gets the blank line only, no per-item comment). */

const REF_SIZES_CODE = `<DateInput size="sm" label="Size sm" leading={<CalendarIcon />} />

<DateInput label="Size md" leading={<CalendarIcon />} />

<DateInput size="lg" label="Size lg" leading={<CalendarIcon />} />`;

const REF_SEGMENTS_CODE = `{/* date only — "MM/dd/yyyy", the default */}
<DateInput label="Date (mdy)" leading={<CalendarIcon />} defaultValue="2024-03-15" hint="value = 2024-03-15" />

{/* swap the pair — the separator is written, not chosen */}
<DateInput label="Date (dmy)" leading={<CalendarIcon />} format="dd/MM/yyyy" defaultValue="2024-03-15" hint="แสดง 15/03/2024 · value = 2024-03-15" />

{/* add HH:mm — two more segments, 24-hour */}
<DateInput label="+ time (24h)" leading={<CalendarIcon />} format="MM/dd/yyyy, HH:mm" defaultValue="2024-03-15T13:30" hint="value = 2024-03-15T13:30" />

{/* hh + a — a 12-hour clock with the AM/PM segment */}
<DateInput
  label="+ time (12h + AM/PM)"
  leading={<CalendarIcon />}
  format="MM/dd/yyyy, hh:mm a"
  defaultValue="2024-03-15T13:30"
  hint="แสดง 01:30 PM"
/>

{/* ss — a seconds segment */}
<DateInput
  label="+ seconds"
  leading={<CalendarIcon />}
  format="MM/dd/yyyy, HH:mm:ss"
  defaultValue="2024-03-15T13:30:45"
  hint="value = 2024-03-15T13:30:45"
/>

{/* no date tokens at all — a TIME-ONLY field, value = "09:30" */}
<DateInput label="Start time" leading={<ClockIcon />} format="HH:mm" defaultValue="09:30" hint="value = 09:30" />`;

const REF_ERA_CODE = `{/* Christian era (ค.ศ.) — the default */}
<DateInput label="Christian era (ค.ศ.)" leading={<CalendarIcon />} defaultValue="2024-03-15" hint="value = 2024-03-15" />

{/* Buddhist era (พ.ศ.) — displays 2567, the value stays Gregorian */}
<DateInput label="Buddhist era (พ.ศ.)" leading={<CalendarIcon />} era="be" defaultValue="2024-03-15" hint="แสดง 2567 · value = 2024-03-15" />

{/* the conventional Thai pairing — DD/MM/YYYY + พ.ศ. */}
<DateInput
  label="Thai format — DD/MM/YYYY พ.ศ."
  leading={<CalendarIcon />}
  era="be"
  format="dd/MM/yyyy"
  defaultValue="2024-03-15"
  hint="แสดง 15/03/2567 · value = 2024-03-15"
/>`;

const REF_SLOTS_CODE = `{/* leading calendar icon */}
<DateInput label="Leading icon" leading={<CalendarIcon />} defaultValue="2024-03-15" />

{/* trailing calendar icon */}
<DateInput label="Trailing icon" trailing={<CalendarIcon />} defaultValue="2024-03-15" />

{/* both ends */}
<DateInput label="Both" leading={<CalendarIcon />} trailing={<CalendarIcon />} defaultValue="2024-03-15" />

{/* no slot at all — still a typed segmented field */}
<DateInput label="No icon" defaultValue="2024-03-15" />`;

const REF_LABEL_CODE = `{/* label + hint */}
<DateInput label="Start date" leading={<CalendarIcon />} hint="You can reschedule anytime." />

{/* required — a brand-tertiary asterisk after the label */}
<DateInput label="Appointment" leading={<CalendarIcon />} required />

{/* required + error — the asterisk turns red with the ring */}
<DateInput label="Appointment" leading={<CalendarIcon />} required error="Enter a valid date." />

{/* hideRequiredIndicator — required semantics, no visible * */}
<DateInput label="Required, asterisk hidden" leading={<CalendarIcon />} required hideRequiredIndicator hint="Still required — no * noise." />

{/* tooltip + tooltipDescription — a help-circle after the label */}
<DateInput
  label="Appointment"
  leading={<CalendarIcon />}
  tooltip="Why we ask"
  tooltipDescription="Used to schedule your appointment."
/>`;

const REF_MINMAX_CODE = `{/* max — a date after it is reported, never pulled back */}
<DateInput label="Birthday (max 2020)" leading={<CalendarIcon />} max="2020-12-31" hint="Type 2021 to see it reported." />

{/* min — a date before it is reported */}
<DateInput label="Since launch (min 2020)" leading={<CalendarIcon />} min="2020-01-01" hint="Type 2019 to see it reported." />

{/* both — the message names the whole window */}
<DateInput label="Within range (2020–2030)" leading={<CalendarIcon />} min="2020-01-01" max="2030-12-31" hint="Outside 2020–2030 is reported." />`;

const REF_STATES_CODE = `{/* default — empty, showing the per-segment format placeholders */}
<DateInput label="Default" leading={<CalendarIcon />} />

{/* focus — click or Tab into a segment: brand box + font-medium, shell ring widens to 2px */}
<DateInput label="Focus — click a segment" leading={<CalendarIcon />} defaultValue="2024-03-15" />

{/* prefilled */}
<DateInput label="Prefilled" leading={<CalendarIcon />} defaultValue="2024-03-15" />

{/* disabled — opacity-50, not-allowed, segments unreachable */}
<DateInput label="Disabled" leading={<CalendarIcon />} defaultValue="2024-03-15" disabled />

{/* invalid — red ring + aria-invalid, no message */}
<DateInput label="Invalid (no message)" leading={<CalendarIcon />} defaultValue="2024-03-15" invalid />

{/* error — a non-empty error implies invalid AND renders the message */}
<DateInput label="Error (with message)" leading={<CalendarIcon />} required error="Enter a valid date." />`;

const REF_FORM_CODE = `{/* Controlled — value + onValueChange; null while any segment is empty */}
function Controlled() {
  const [value, setValue] = React.useState<string | null>(null);
  return (
    <>
      <DateInput label="Controlled" leading={<CalendarIcon />} value={value} onValueChange={setValue} />
      {/* value is null (incomplete) or a Gregorian ISO string */}
      <Button size="sm" variant="secondary" onClick={() => setValue("2024-03-15")}>
        Reset to 15 Mar 2024
      </Button>
    </>
  );
}

{/* In a form — the hidden ISO Field.Control carries \`name\`, so FormData reads the canonical value */}
function DateForm() {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        new FormData(e.currentTarget).get("startDate"); // "2024-03-15"
      }}
    >
      <DateInput id="start-date" name="startDate" label="Start date" leading={<CalendarIcon />} defaultValue="2024-03-15" />
      <Button type="submit" size="sm" variant="secondary">Submit</Button>
    </form>
  );
}`;

const REF_EDGE_CODE = `{/* long label wraps; the control and hint stay aligned */}
<DateInput
  label="A deliberately long field label that wraps onto a second line to prove the control and hint stay aligned"
  leading={<CalendarIcon />}
  hint="The label above wraps; the field below stays put."
/>

{/* fullWidth={false} — the opt-out, and it only shows where a parent lets a column shrink */}
<div className="flex items-end gap-3">
  <DateInput label="Hugs its segments" leading={<CalendarIcon />} defaultValue="2024-03-15" fullWidth={false} />
  <DateInput label="Takes the rest" leading={<CalendarIcon />} defaultValue="2024-03-15" />
</div>

{/* className is the way to BOUND a field — layout only, never a restyle */}
<DateInput label="className = layout only" leading={<CalendarIcon />} defaultValue="2024-03-15" className="max-w-[200px]" />

{/* impossible day — stepping the month never moves the day */}
<DateInput
  label="Impossible day (Jan 31 → Feb)"
  leading={<CalendarIcon />}
  defaultValue="2024-01-31"
  hint="Focus the month and press ↑ — Feb has no 31st, so the field says so instead of moving your day."
/>`;

/** Controlled field: emits `null` while incomplete, always Gregorian ISO once
 *  complete — clear a segment (Backspace) to watch the value flip back to null. */
function ControlledDateInput() {
  const [value, setValue] = React.useState<string | null>(null);
  return (
    <div className="flex w-full max-w-xs flex-col gap-2">
      <DateInput label="Controlled" leading={<CalendarIcon />} value={value} onValueChange={setValue} />
      <p className="font-sans text-sm text-tertiary">
        value: <code className="text-primary">{value ?? "null (incomplete)"}</code>
      </p>
      <div>
        <Button size="sm" variant="secondary" onClick={() => setValue("2024-03-15")}>
          Reset to 15 Mar 2024
        </Button>
      </div>
    </div>
  );
}

/** In-a-form composition: the hidden ISO Field.Control carries `name`, so a
 *  plain FormData read gets the canonical value. */
function DateFormDemo() {
  const [submitted, setSubmitted] = React.useState<string | null>(null);
  return (
    <form
      className="flex w-full max-w-xs flex-col items-start gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        setSubmitted(String(new FormData(e.currentTarget).get("startDate") || "(empty)"));
      }}
    >
      <DateInput id="start-date" name="startDate" label="Start date" leading={<CalendarIcon />} defaultValue="2024-03-15" />
      <Button type="submit" size="sm" variant="secondary">
        Submit
      </Button>
      <p className="font-sans text-sm text-tertiary">
        FormData.get(&quot;startDate&quot;): <code className="text-primary">{submitted ?? "—"}</code>
      </p>
    </form>
  );
}

/* ---------------------------------------------------------------- slots reference */

const DI_SLOTS_CODE = `{/* leading — the usual calendar glyph */}
<DateInput label="Starts" leading={<CalendarIcon />} />

{/* trailing text affix — the timezone the value is read in */}
<DateInput label="Published" trailing="UTC" />

{/* trailingAddon — a bordered timezone picker flush to the edge */}
<DateInput
  label="Meeting"
  trailingAddon={<NativeSelect seamless aria-label="Timezone" options={[{ value: "ict", label: "ICT" }, { value: "utc", label: "UTC" }]} />}
/>`;

function DateInputSlotsStory() {
  return (
    <ExampleBlock
      title="Slots"
      description="DateInput always had leading/trailing; it now has the bordered add-on pair too, so a timezone picker can butt against the segments instead of floating beside the field."
      code={DI_SLOTS_CODE}
    >
      <div className="flex w-full max-w-md flex-col gap-4">
        <DateInput label="Starts" leading={<CalendarIcon />} />
        <DateInput label="Published" trailing="UTC" />
        <DateInput
          label="Meeting"
          trailingAddon={
            <NativeSelect
              seamless
              aria-label="Timezone"
              options={[
                { value: "ict", label: "ICT" },
                { value: "utc", label: "UTC" },
              ]}
            />
          }
        />
      </div>
    </ExampleBlock>
  );
}
const DATE_INPUT_LABELS_NOTE =
  "Each segment announces its own name — “month”, “day”, “year”, and four more once a time format is typed. Arrowing through a date field is spoken entirely in strings the caller never passed in — and so are the three errors the field raises on its own: a bad date (29/02/2027, month 13), a bad time (hour 25), and a date outside min/max, which receives both bounds already printed in the field's format and era.";

const DATE_INPUT_LABELS_CODE = `import { DateInput, JenosizeUIProvider } from "jenosize-ui";

{/* Seven keys, one per segment — a segment's name is all a screen-reader user has to tell
    which of three numbers they are editing — plus the field's own three errors. */}
<JenosizeUIProvider
  labels={{
    dateInput: {
      month: "เดือน", day: "วัน", year: "ปี", hour: "ชั่วโมง", minute: "นาที", second: "วินาที", dayPeriod: "ช่วงเวลา",
      invalidDate: "ไม่มีวันที่นี้",
      invalidTime: "เวลาไม่ถูกต้อง",
      // min/max arrive already formatted ("31/12/2569"), or null for an open side.
      outOfRange: ({ min, max }) =>
        min && max ? \`เลือกวันที่ \${min} – \${max}\` : min ? \`ไม่ก่อน \${min}\` : \`ไม่เกิน \${max}\`,
    },
  }}
>
  {children}
</JenosizeUIProvider>

<DateInput label="วันเกิด" labels={{ month: "เดือน", day: "วัน", year: "ปี" }} />`;

export function DateInputPage() {
  return (
    <div className="flex flex-col gap-12">
      <PageHeader
        title="Date input"
        description="A segmented date field (MM/DD/YYYY or DD/MM/YYYY): type digits with auto-advance, or step each segment with ↑/↓ (rollover; the year stops at min/max). What it cannot accept — 29/02/2027, month 13, hour 25, a date outside min/max — stays as typed and is reported, never rewritten. Optional time segments (showTime, 12/24-hour, minute/second) and a Buddhist/Christian year era (ค.ศ. / พ.ศ.) — the emitted value stays Gregorian ISO. Own-built on Base UI Field — no calendar popover, no second a11y library."
        importLine={'import { DateInput } from "jenosize-ui"'}
      />

      {/* ============================ KITCHEN-SINK PLAYGROUND ============================ */}
      <DateInputPlayground />

      {/* ================================= STORIES ====================================== */}
      <Category
        title="Stories"
        description="DateInput doing real work — the forms it actually ships in, and how it behaves when the entry is unfinished, out of range, or keyboard-only."
      />

      <ExampleBlock
        hero
        title="Book a stay — จองที่พัก"
        description="The clearest picture of what DateInput is for: a booking form. Thai convention throughout (DD/MM/YYYY, พ.ศ., 12-hour), min pinned to the day of booking so the past is unreachable, and a check-out whose min follows the chosen check-in. Clear a segment or set check-out before check-in, then submit, to watch the validity contract engage — the monospace readout proves the emitted values stay canonical Gregorian ISO no matter what the segments display."
        code={BOOKING_CODE}
        align="center"
      >
        <BookingForm />
      </ExampleBlock>

      <ReportRangePlayground />

      {/* ============================ BEHAVIORAL (the rubric) =========================== */}
      <Category
        title="Under real-world conditions"
        description="The behaviours a variant grid never shows: an out-of-range date in a live form, an unfinished entry, keyboard-only operation, pasting a date in from somewhere else, and a locked field — each its own playground."
      />

      <ValidationPlayground />
      <EmptyPlayground />
      <KeyboardPlayground />
      <PastePlayground />
      <DisabledPlayground />

      {/* =============================== REFERENCE ====================================== */}
      <Category
        title="Reference"
        description="The exhaustive matrix — every size, segment configuration, slot, and state, in light AND dark. Coverage lives here so the stories above can stay focused."
      />

      <ExampleBlock title="Sizes" description="sm (h-9) · md (h-10, default) · lg (h-11). All corners rounded-lg." code={REF_SIZES_CODE}>
        <div className="flex w-full max-w-md flex-col gap-4">
          {(["sm", "md", "lg"] as const).map((s) => (
            <DateInput key={s} size={s} label={`Size ${s}`} leading={<CalendarIcon />} />
          ))}
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Segments — the `format` string IS the field"
        description="One prop decides which segments exist, their order, and their separators: yyyy MM dd · HH (24h) or hh + a (12h) · mm ss, with every other character rendered as a literal. Drop the date tokens and it becomes a time-only field; the emitted value follows the shape (a date, an ISO datetime, or a bare clock time) and is always canonical."
        code={REF_SEGMENTS_CODE}
      >
        <div className="flex w-full max-w-md flex-col gap-4">
          <DateInput label="Date (mdy)" leading={<CalendarIcon />} defaultValue="2024-03-15" hint="value = 2024-03-15" />
          <DateInput label="Date (dmy)" leading={<CalendarIcon />} format="dd/MM/yyyy" defaultValue="2024-03-15" hint="แสดง 15/03/2024 · value = 2024-03-15" />
          <DateInput
            label="+ time (24h)"
            leading={<CalendarIcon />}
            format="MM/dd/yyyy, HH:mm"
            defaultValue="2024-03-15T13:30"
            hint="value = 2024-03-15T13:30"
          />
          <DateInput
            label="+ time (12h + AM/PM)"
            leading={<CalendarIcon />}
            format="MM/dd/yyyy, hh:mm a"
            defaultValue="2024-03-15T13:30"
            hint="แสดง 01:30 PM"
          />
          <DateInput
            label="+ seconds"
            leading={<CalendarIcon />}
            format="MM/dd/yyyy, HH:mm:ss"
            defaultValue="2024-03-15T13:30:45"
            hint="value = 2024-03-15T13:30:45"
          />
          <DateInput label="Start time" leading={<ClockIcon />} format="HH:mm" defaultValue="09:30" hint="time-only · value = 09:30" />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Year era — ค.ศ. / พ.ศ."
        description='The year segment displays and accepts the chosen era; the emitted value stays Gregorian (พ.ศ. = ค.ศ. + 543). The era is deliberately NOT a format token — it is a calendar, not a layout — so format="dd/MM/yyyy" pairs with era="be" for the conventional Thai field.'
        code={REF_ERA_CODE}
      >
        <div className="flex w-full max-w-md flex-col gap-4">
          <DateInput label="Christian era (ค.ศ.)" leading={<CalendarIcon />} defaultValue="2024-03-15" hint="value = 2024-03-15" />
          <DateInput label="Buddhist era (พ.ศ.)" leading={<CalendarIcon />} era="be" defaultValue="2024-03-15" hint="แสดง 2567 · value = 2024-03-15" />
          <DateInput
            label="Thai format — DD/MM/YYYY พ.ศ."
            leading={<CalendarIcon />}
            era="be"
            format="dd/MM/yyyy"
            defaultValue="2024-03-15"
            hint="แสดง 15/03/2567 · value = 2024-03-15"
          />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Slots — leading & trailing"
        description="The house slot pair, node-typed: a decorative calendar icon on either end (or both). The caller composes the node and the field just places it (aria-hidden, shrink-0, auto-sized)."
        code={REF_SLOTS_CODE}
      >
        <div className="flex w-full max-w-md flex-col gap-4">
          <DateInput label="Leading icon" leading={<CalendarIcon />} defaultValue="2024-03-15" />
          <DateInput label="Trailing icon" trailing={<CalendarIcon />} defaultValue="2024-03-15" />
          <DateInput label="Both" leading={<CalendarIcon />} trailing={<CalendarIcon />} defaultValue="2024-03-15" />
          <DateInput label="No icon" defaultValue="2024-03-15" />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Label, hint, tooltip & required"
        description="Label, helper hint, an optional help-circle tooltip after the label (title + description lines), and the required asterisk — all via the shared Field scaffold, identical to Input. hideRequiredIndicator keeps required semantics but drops the * for all-required forms."
        code={REF_LABEL_CODE}
      >
        <div className="flex w-full max-w-md flex-col gap-4">
          <DateInput label="Start date" leading={<CalendarIcon />} hint="You can reschedule anytime." />
          <DateInput label="Appointment" leading={<CalendarIcon />} required />
          <DateInput label="Appointment" leading={<CalendarIcon />} required error="Enter a valid date." />
          <DateInput label="Required, asterisk hidden" leading={<CalendarIcon />} required hideRequiredIndicator hint="Still required — no * noise." />
          <DateInput label="Appointment" leading={<CalendarIcon />} tooltip="Why we ask" tooltipDescription="Used to schedule your appointment." />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Min / max"
        description="The year segment clamps to the min/max years while you step or type; the day rolls within the month length and the month wraps 1↔12. Clamping is an entry aid, not validation — an out-of-range value passed in still renders (see the validation playground above)."
        code={REF_MINMAX_CODE}
      >
        <div className="flex w-full max-w-md flex-col gap-4">
          <DateInput label="Birthday (max 2020)" leading={<CalendarIcon />} max="2020-12-31" hint="Type 2021 to see it reported." />
          <DateInput label="Since launch (min 2020)" leading={<CalendarIcon />} min="2020-01-01" hint="Type 2019 to see it reported." />
          <DateInput label="Within range (2020–2030)" leading={<CalendarIcon />} min="2020-01-01" max="2030-12-31" hint="Outside 2020–2030 is reported." />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="States"
        description="Default (empty format placeholders), focus (click or Tab into a segment — it takes a brand box + font-medium and the shell ring widens to 2px), prefilled, disabled, invalid (ring + aria-invalid, no message), and error (red ring + red required asterisk + message). Focus is a live state: nothing here auto-focuses."
        code={REF_STATES_CODE}
      >
        <div className="flex w-full max-w-md flex-col gap-4">
          <DateInput label="Default" leading={<CalendarIcon />} />
          <div>
            <DateInput label="Focus — click a segment" leading={<CalendarIcon />} defaultValue="2024-03-15" />
          </div>
          <DateInput label="Prefilled" leading={<CalendarIcon />} defaultValue="2024-03-15" />
          <DateInput label="Disabled" leading={<CalendarIcon />} defaultValue="2024-03-15" disabled />
          <DateInput label="Invalid (no message)" leading={<CalendarIcon />} defaultValue="2024-03-15" invalid />
          <DateInput label="Error (with message)" leading={<CalendarIcon />} required error="Enter a valid date." />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Controlled & form integration"
        description="Left: controlled — value + onValueChange, emitting null while any segment is empty (Backspace a segment to see it) and a plain Gregorian ISO once complete. Right: a real <form> — the hidden Field.Control carries name, so submit reads the ISO from FormData."
        code={REF_FORM_CODE}
      >
        <div className="flex w-full max-w-3xl flex-wrap items-start gap-8">
          <ControlledDateInput />
          <DateFormDemo />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Overflow (scroll + fade)"
        description="A long format (date + time + seconds + AM/PM) can exceed the field width. The segment row always scrolls horizontally with an edge fade instead of spilling past the border — focus a segment and arrow left/right to scroll; the fade follows. Shown in a deliberately narrow field."
      >
        <div className="flex w-full max-w-[220px] flex-col gap-4">
          <DateInput label="Date + time + seconds" leading={<CalendarIcon />} format="MM/dd/yyyy, hh:mm:ss a" defaultValue="2024-03-15T13:30:45" />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Edge cases"
        description="A long label wraps and keeps the field aligned; fullWidth={false} lets a field hug its segments where the parent would otherwise let the column shrink (a flex row — in a plain column both look identical); className carries layout only, so it is what BOUNDS a field; and stepping the month re-clamps an out-of-range day."
        code={REF_EDGE_CODE}
      >
        <div className="flex w-full max-w-md flex-col gap-4">
          <DateInput
            label="A deliberately long field label that wraps onto a second line to prove the control and hint stay aligned"
            leading={<CalendarIcon />}
            hint="The label above wraps; the field below stays put."
          />
          <div className="flex items-end gap-3">
            <DateInput label="Hugs its segments" leading={<CalendarIcon />} defaultValue="2024-03-15" fullWidth={false} />
            <DateInput label="Takes the rest" leading={<CalendarIcon />} defaultValue="2024-03-15" />
          </div>
          <DateInput label="className = layout only" leading={<CalendarIcon />} defaultValue="2024-03-15" className="max-w-[200px]" />
          <DateInput
            label="Impossible day (Jan 31 → Feb)"
            leading={<CalendarIcon />}
            defaultValue="2024-01-31"
            hint="Focus the month and press ↑ — Feb has no 31st, so the field says so instead of moving your day."
          />
        </div>
      </ExampleBlock>
      <DateInputSlotsStory />
      <LabelsBlock note={DATE_INPUT_LABELS_NOTE} code={DATE_INPUT_LABELS_CODE} />
    </div>
  );
}
