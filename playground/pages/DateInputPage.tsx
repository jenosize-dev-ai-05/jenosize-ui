import { Calendar } from "lucide-react";
import * as React from "react";

import { Button, DateInput, type DateInputSize, type Era, type HourCycle, type SegmentOrder, type TimePrecision } from "../../src";
import { CodeBlock } from "../ui/CodeBlock";
import { ControlPanel } from "../ui/controls/ControlPanel";
import { ControlTextInput } from "../ui/controls/ControlTextInput";
import { ControlToggle } from "../ui/controls/ControlToggle";
import { Field } from "../ui/controls/Field";
import { SegmentedControl } from "../ui/controls/SegmentedControl";
import { ExampleBlock } from "../ui/ExampleBlock";
import { PageHeader } from "../ui/PageHeader";

const SIZE_OPTIONS = [
  { value: "sm", label: "sm" },
  { value: "md", label: "md" },
  { value: "lg", label: "lg" },
] as const;

const ERA_OPTIONS = [
  { value: "ce", label: "ค.ศ." },
  { value: "be", label: "พ.ศ." },
] as const;

const ORDER_OPTIONS = [
  { value: "mdy", label: "MM/DD/YYYY" },
  { value: "dmy", label: "DD/MM/YYYY" },
] as const;

const HOURCYCLE_OPTIONS = [
  { value: "24", label: "24h" },
  { value: "12", label: "12h" },
] as const;

const PRECISION_OPTIONS = [
  { value: "minute", label: "HH:mm" },
  { value: "second", label: "HH:mm:ss" },
] as const;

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
  disabled: boolean;
  fullWidth: boolean;
  showTime: boolean;
  hourCycle: HourCycle;
  timePrecision: TimePrecision;
  era: Era;
  segmentOrder: SegmentOrder;
};

function buildCode(c: Cfg): string {
  const p = ['label="Date"'];
  if (c.size !== "md") p.push(`size="${c.size}"`);
  if (c.leading) p.push("leading={<Calendar />}");
  if (c.trailing) p.push("trailing={<Calendar />}");
  if (c.min.trim() !== "") p.push(`min="${c.min}"`);
  if (c.max.trim() !== "") p.push(`max="${c.max}"`);
  if (c.showTime) p.push("showTime");
  if (c.showTime && c.hourCycle !== 24) p.push(`hourCycle={${c.hourCycle}}`);
  if (c.showTime && c.timePrecision !== "minute") p.push(`timePrecision="${c.timePrecision}"`);
  if (c.era !== "ce") p.push(`era="${c.era}"`);
  if (c.segmentOrder !== "mdy") p.push(`segmentOrder="${c.segmentOrder}"`);
  if (c.tooltip) {
    p.push('tooltip="Why we ask"', 'tooltipDescription="Used to schedule your appointment."');
  }
  if (c.hint) p.push('hint="We\'ll never share your date."');
  if (c.required) p.push("required");
  if (c.required && c.hideRequiredIndicator) p.push("hideRequiredIndicator");
  if (c.invalid) p.push('error="Enter a valid date"');
  if (c.disabled) p.push("disabled");
  if (c.fullWidth) p.push("fullWidth");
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
    disabled: false,
    fullWidth: true,
    showTime: false,
    hourCycle: 24,
    timePrecision: "minute",
    era: "ce",
    segmentOrder: "mdy",
  });
  function set<K extends keyof Cfg>(key: K, value: Cfg[K]) {
    setCfg((c) => ({ ...c, [key]: value }));
  }

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h3 className="text-lg font-semibold text-fg">Date input playground</h3>
        <p className="text-sm text-fg-muted">Type digits (auto-advance) or use ↑/↓ to step each segment.</p>
      </div>

      <div className="grid gap-6 rounded-xl border border-border bg-bg-subtle p-6 sm:grid-cols-[minmax(0,1fr)_280px]">
        <div className="flex min-h-[160px] items-center justify-center rounded-lg border border-border bg-bg p-6">
          <DateInput
            size={cfg.size}
            label="Date"
            leading={cfg.leading ? <Calendar /> : undefined}
            trailing={cfg.trailing ? <Calendar /> : undefined}
            min={cfg.min.trim() || undefined}
            max={cfg.max.trim() || undefined}
            showTime={cfg.showTime}
            hourCycle={cfg.hourCycle}
            timePrecision={cfg.timePrecision}
            era={cfg.era}
            segmentOrder={cfg.segmentOrder}
            tooltip={cfg.tooltip ? "Why we ask" : undefined}
            tooltipDescription={cfg.tooltip ? "Used to schedule your appointment." : undefined}
            hint={cfg.hint ? "We'll never share your date." : undefined}
            required={cfg.required}
            hideRequiredIndicator={cfg.hideRequiredIndicator}
            error={cfg.invalid ? "Enter a valid date" : undefined}
            disabled={cfg.disabled}
            fullWidth={cfg.fullWidth}
          />
        </div>

        <ControlPanel>
          <Field label="Size">
            <SegmentedControl aria-label="Size" value={cfg.size} options={SIZE_OPTIONS} onChange={(v) => set("size", v)} />
          </Field>
          <Field label="Year era">
            <SegmentedControl aria-label="Year era" value={cfg.era} options={ERA_OPTIONS} onChange={(v) => set("era", v)} />
          </Field>
          <Field label="Segment order">
            <SegmentedControl aria-label="Segment order" value={cfg.segmentOrder} options={ORDER_OPTIONS} onChange={(v) => set("segmentOrder", v)} />
          </Field>
          <ControlToggle label="Leading icon" checked={cfg.leading} onChange={(v) => set("leading", v)} />
          <ControlToggle label="Trailing icon" checked={cfg.trailing} onChange={(v) => set("trailing", v)} />
          <ControlTextInput label="Min (ISO)" value={cfg.min} onChange={(v) => set("min", v)} placeholder="2020-01-01" />
          <ControlTextInput label="Max (ISO)" value={cfg.max} onChange={(v) => set("max", v)} placeholder="2030-12-31" />
          <ControlToggle label="Show time" checked={cfg.showTime} onChange={(v) => set("showTime", v)} />
          <Field label="Hour cycle">
            <SegmentedControl
              aria-label="Hour cycle"
              value={String(cfg.hourCycle)}
              options={HOURCYCLE_OPTIONS}
              onChange={(v) => set("hourCycle", Number(v) as HourCycle)}
            />
          </Field>
          <Field label="Time precision">
            <SegmentedControl aria-label="Time precision" value={cfg.timePrecision} options={PRECISION_OPTIONS} onChange={(v) => set("timePrecision", v)} />
          </Field>
          <ControlToggle label="Tooltip" checked={cfg.tooltip} onChange={(v) => set("tooltip", v)} />
          <ControlToggle label="Hint" checked={cfg.hint} onChange={(v) => set("hint", v)} />
          <ControlToggle label="Required" checked={cfg.required} onChange={(v) => set("required", v)} />
          <ControlToggle label="Hide required *" checked={cfg.hideRequiredIndicator} onChange={(v) => set("hideRequiredIndicator", v)} />
          <ControlToggle label="Error" checked={cfg.invalid} onChange={(v) => set("invalid", v)} />
          <ControlToggle label="Disabled" checked={cfg.disabled} onChange={(v) => set("disabled", v)} />
          <ControlToggle label="Full width" checked={cfg.fullWidth} onChange={(v) => set("fullWidth", v)} />
        </ControlPanel>
      </div>

      <CodeBlock code={buildCode(cfg)} />
    </section>
  );
}

/** Local YYYY-MM-DD (not UTC-shifted). */
function todayISO(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Killer demo — a realistic Thai booking pair: DD/MM/YYYY order, Buddhist-era
 *  year, 12-hour time, min clamping, controlled cross-field composition, and a
 *  real <form> submit reading FormData. The readout proves the emitted values
 *  stay canonical Gregorian ISO no matter what the display shows. */
function ThaiBookingDemo() {
  const today = React.useMemo(() => todayISO(), []);
  const [checkIn, setCheckIn] = React.useState<string | null>(null);
  const [checkOut, setCheckOut] = React.useState<string | null>(null);
  const [submitted, setSubmitted] = React.useState<string | null>(null);

  return (
    <form
      className="flex w-full max-w-md flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        setSubmitted(`checkIn=${String(data.get("checkIn") || "—")} · checkOut=${String(data.get("checkOut") || "—")}`);
      }}
    >
      <DateInput
        label="วันเริ่ม (Check-in)"
        name="checkIn"
        leading={<Calendar />}
        era="be"
        segmentOrder="dmy"
        showTime
        hourCycle={12}
        min={today}
        value={checkIn}
        onValueChange={setCheckIn}
        hint="ปีขั้นต่ำ = ปีนี้ (min clamps the year segment)."
        required
        fullWidth
      />
      <DateInput
        label="วันสิ้นสุด (Check-out)"
        name="checkOut"
        leading={<Calendar />}
        era="be"
        segmentOrder="dmy"
        showTime
        hourCycle={12}
        min={(checkIn ?? today).slice(0, 10)}
        value={checkOut}
        onValueChange={setCheckOut}
        hint="min follows the chosen check-in (controlled composition)."
        required
        fullWidth
      />

      <div className="rounded-lg border border-border bg-bg-subtle px-3 py-2 font-mono text-xs text-fg-muted">
        <div>
          checkIn&nbsp;= <span className="text-fg">{checkIn ?? "null (incomplete)"}</span>
        </div>
        <div>
          checkOut = <span className="text-fg">{checkOut ?? "null (incomplete)"}</span>
        </div>
        {submitted ? (
          <div>
            FormData → <span className="text-fg-success">{submitted}</span>
          </div>
        ) : null}
      </div>

      <div>
        <Button type="submit" size="sm">
          จองเลย (Book)
        </Button>
      </div>
    </form>
  );
}

/** Controlled field: emits `null` while incomplete, always Gregorian ISO once
 *  complete — clear a segment (Backspace) to watch the value flip back to null. */
function ControlledDateInput() {
  const [value, setValue] = React.useState<string | null>(null);
  return (
    <div className="flex w-full max-w-xs flex-col gap-2">
      <DateInput label="Controlled" leading={<Calendar />} value={value} onValueChange={setValue} fullWidth />
      <p className="font-sans text-sm text-fg-muted">
        value: <code className="text-fg">{value ?? "null (incomplete)"}</code>
      </p>
      <div>
        <Button size="sm" variant="secondary" onClick={() => setValue(todayISO())}>
          Reset to today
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
      <DateInput id="start-date" name="startDate" label="Start date" leading={<Calendar />} defaultValue="2024-03-15" fullWidth />
      <Button type="submit" size="sm" variant="secondary">
        Submit
      </Button>
      <p className="font-sans text-sm text-fg-muted">
        FormData.get(&quot;startDate&quot;): <code className="text-fg">{submitted ?? "—"}</code>
      </p>
    </form>
  );
}

/* ---------------------------------------------------------------- authored snippets
 * The showcase ExampleBlocks below present several distinct DateInputs at once;
 * hand-authored `code` keeps each example separated + labelled (auto-serializing
 * the children would fuse them into one wall), and inlines the two opaque demo
 * components above so the shown source is faithful and copy-pasteable. */

const THAI_BOOKING_CODE = `function ThaiBooking() {
  const today = "2024-03-15"; // local YYYY-MM-DD (not UTC-shifted)
  const [checkIn, setCheckIn] = React.useState<string | null>(null);
  const [checkOut, setCheckOut] = React.useState<string | null>(null);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        // data.get("checkIn") / .get("checkOut") are canonical Gregorian ISO
      }}
    >
      {/* Buddhist-era, DD/MM/YYYY, 12-hour; min clamps the year to this year */}
      <DateInput
        label="วันเริ่ม (Check-in)"
        name="checkIn"
        leading={<Calendar />}
        era="be"
        segmentOrder="dmy"
        showTime
        hourCycle={12}
        min={today}
        value={checkIn}
        onValueChange={setCheckIn}
        hint="ปีขั้นต่ำ = ปีนี้ (min clamps the year segment)."
        required
        fullWidth
      />

      {/* check-out's min follows the chosen check-in (controlled composition) */}
      <DateInput
        label="วันสิ้นสุด (Check-out)"
        name="checkOut"
        leading={<Calendar />}
        era="be"
        segmentOrder="dmy"
        showTime
        hourCycle={12}
        min={(checkIn ?? today).slice(0, 10)}
        value={checkOut}
        onValueChange={setCheckOut}
        hint="min follows the chosen check-in (controlled composition)."
        required
        fullWidth
      />

      {/* …live ISO readout… */}
      <Button type="submit" size="sm">จองเลย (Book)</Button>
    </form>
  );
}`;

const SIZES_CODE = `<DateInput size="sm" label="Size sm" leading={<Calendar />} fullWidth />

<DateInput size="md" label="Size md" leading={<Calendar />} fullWidth />

<DateInput size="lg" label="Size lg" leading={<Calendar />} fullWidth />`;

const ICONS_CODE = `{/* leading calendar icon */}
<DateInput label="Leading icon" leading={<Calendar />} defaultValue="2024-03-15" fullWidth />

{/* trailing calendar icon */}
<DateInput label="Trailing icon" trailing={<Calendar />} defaultValue="2024-03-15" fullWidth />

{/* both ends */}
<DateInput label="Both" leading={<Calendar />} trailing={<Calendar />} defaultValue="2024-03-15" fullWidth />

{/* no icon — still a typed segmented input */}
<DateInput label="No icon" defaultValue="2024-03-15" fullWidth />`;

const LABEL_HINT_CODE = `{/* label + help tooltip + hint + required asterisk */}
<DateInput
  label="Appointment"
  leading={<Calendar />}
  tooltip="Why we ask"
  tooltipDescription="Used to schedule your appointment."
  hint="You can reschedule anytime."
  required
  fullWidth
/>

{/* required semantics kept, asterisk suppressed */}
<DateInput label="Required, asterisk hidden" leading={<Calendar />} required hideRequiredIndicator hint="Still required — no * noise." fullWidth />`;

const ERA_CODE = `{/* Christian era (ค.ศ.) — the default */}
<DateInput label="Christian era (ค.ศ.)" leading={<Calendar />} defaultValue="2024-03-15" hint="value = 2024-03-15" fullWidth />

{/* Buddhist era (พ.ศ.) — displays 2567, value stays Gregorian */}
<DateInput label="Buddhist era (พ.ศ.)" leading={<Calendar />} defaultValue="2024-03-15" era="be" hint="แสดง 2567 · value = 2024-03-15" fullWidth />

{/* Thai convention — DD/MM/YYYY + พ.ศ. */}
<DateInput
  label="Thai format — DD/MM/YYYY พ.ศ."
  leading={<Calendar />}
  defaultValue="2024-03-15"
  era="be"
  segmentOrder="dmy"
  hint="แสดง 15/03/2567 · value = 2024-03-15"
  fullWidth
/>`;

const TIME_CODE = `{/* 24-hour (default) */}
<DateInput label="24-hour (default)" leading={<Calendar />} showTime defaultValue="2024-03-15T13:30" hint="value = 2024-03-15T13:30" fullWidth />

{/* 12-hour AM/PM */}
<DateInput
  label="12-hour (AM/PM)"
  leading={<Calendar />}
  showTime
  hourCycle={12}
  defaultValue="2024-03-15T13:30"
  hint="แสดง 01:30 PM · value = 2024-03-15T13:30"
  fullWidth
/>

{/* second precision */}
<DateInput
  label="With seconds"
  leading={<Calendar />}
  showTime
  timePrecision="second"
  defaultValue="2024-03-15T13:30:45"
  hint="value = 2024-03-15T13:30:45"
  fullWidth
/>`;

const MINMAX_CODE = `{/* max — year clamps to ≤ 2020 */}
<DateInput label="Birthday (max 2020)" leading={<Calendar />} max="2020-12-31" hint="Year clamps to ≤ 2020." fullWidth />

{/* min — year clamps to ≥ 2020 */}
<DateInput label="Since launch (min 2020)" leading={<Calendar />} min="2020-01-01" hint="Year clamps to ≥ 2020." fullWidth />

{/* both — clamps to the range */}
<DateInput label="Within range (2020–2030)" leading={<Calendar />} min="2020-01-01" max="2030-12-31" hint="Year clamps to 2020–2030." fullWidth />`;

const STATES_CODE = `{/* default — empty MM/DD/YYYY */}
<DateInput label="Default" leading={<Calendar />} fullWidth />

{/* focus — click or Tab into a segment */}
<DateInput label="Focus (click or Tab into a segment)" leading={<Calendar />} defaultValue="2024-03-15" fullWidth />

{/* prefilled */}
<DateInput label="Prefilled" leading={<Calendar />} defaultValue="2024-03-15" fullWidth />

{/* disabled */}
<DateInput label="Disabled" leading={<Calendar />} defaultValue="2024-03-15" disabled fullWidth />

{/* invalid — ring only, no message */}
<DateInput label="Invalid (no message)" leading={<Calendar />} defaultValue="2024-03-15" invalid fullWidth />

{/* error — red border/ring + red asterisk + message */}
<DateInput label="Required" leading={<Calendar />} required error="Enter a valid date." fullWidth />`;

const CONTROLLED_FORM_CODE = `{/* Controlled — value + onValueChange; null while any segment is empty */}
function Controlled() {
  const [value, setValue] = React.useState<string | null>(null);
  return (
    <>
      <DateInput label="Controlled" leading={<Calendar />} value={value} onValueChange={setValue} fullWidth />
      {/* value is null (incomplete) or a Gregorian ISO string */}
      <Button size="sm" variant="secondary" onClick={() => setValue(new Date().toLocaleDateString("en-CA"))}>
        Reset to today
      </Button>
    </>
  );
}

{/* In a form — the hidden ISO Field.Control carries \`name\` */}
function DateForm() {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        new FormData(e.currentTarget).get("startDate"); // canonical ISO
      }}
    >
      <DateInput id="start-date" name="startDate" label="Start date" leading={<Calendar />} defaultValue="2024-03-15" fullWidth />
      <Button type="submit" size="sm" variant="secondary">Submit</Button>
    </form>
  );
}`;

const EDGE_CODE = `{/* long label wraps, control + hint stay aligned */}
<DateInput
  label="A deliberately long field label that wraps onto a second line to prove the control and hint stay aligned"
  leading={<Calendar />}
  hint="The label above wraps; the field below stays put."
  fullWidth
/>

{/* no fullWidth — field hugs its content box */}
<DateInput label="Auto width (no fullWidth)" leading={<Calendar />} defaultValue="2024-03-15" />

{/* day clamp — stepping the month re-clamps an out-of-range day */}
<DateInput
  label="Day clamp (Jan 31 → Feb)"
  leading={<Calendar />}
  defaultValue="2024-01-31"
  hint="Focus the month and press ↑ — Jan 31 becomes Feb 29 (day clamps to the new month's length)."
  fullWidth
/>`;

export function DateInputPage() {
  return (
    <div className="flex flex-col gap-12">
      <PageHeader
        title="Date input"
        description="A segmented date field (MM/DD/YYYY or DD/MM/YYYY): type digits with auto-advance, or step each segment with ↑/↓ (clamp + rollover). Optional time segments (showTime, 12/24-hour, minute/second) and a Buddhist/Christian year era (ค.ศ. / พ.ศ.) — the emitted value stays Gregorian ISO. Own-built on Base UI Field — no calendar popover, no second a11y library."
        importLine={'import { DateInput } from "jenosizeui"'}
      />

      <DateInputPlayground />

      <ExampleBlock
        title="Book a Thai appointment — นัดหมาย (พ.ศ., 12-hour, range, live ISO)"
        description="A realistic booking pair: DD/MM/YYYY order, Buddhist-era year, 12-hour time, min clamped to this year, and a controlled check-out whose min follows the check-in. The monospace readout shows the emitted values — e.g. displayed 15/03/2567, 01:30 PM → value 2024-03-15T13:30 — proving segmented keyboard-first entry over a canonical Gregorian ISO model. The submit reads FormData from the hidden ISO inputs."
        code={THAI_BOOKING_CODE}
      >
        <ThaiBookingDemo />
      </ExampleBlock>

      <ExampleBlock title="Sizes" description="sm (h-9) · md (h-10, default) · lg (h-11). All corners rounded-md." code={SIZES_CODE}>
        <div className="flex w-full max-w-md flex-col gap-4">
          {(["sm", "md", "lg"] as const).map((s) => (
            <DateInput key={s} size={s} label={`Size ${s}`} leading={<Calendar />} fullWidth data-fidelity={s === "md" ? "default" : undefined} />
          ))}
        </div>
      </ExampleBlock>

      <ExampleBlock
        hero
        title="Icons — leading & trailing"
        description="Optional decorative calendar icons on either end (or both); the field is a typed segmented input either way."
        code={ICONS_CODE}
      >
        <div className="flex w-full max-w-md flex-col gap-4">
          <DateInput label="Leading icon" leading={<Calendar />} defaultValue="2024-03-15" fullWidth />
          <DateInput label="Trailing icon" trailing={<Calendar />} defaultValue="2024-03-15" fullWidth />
          <DateInput label="Both" leading={<Calendar />} trailing={<Calendar />} defaultValue="2024-03-15" fullWidth />
          <DateInput label="No icon" defaultValue="2024-03-15" fullWidth />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Label, hint, tooltip & required"
        description="Label, helper hint, an optional help-circle tooltip after the label (title + description lines), and the required asterisk — all via the shared Field scaffold. hideRequiredIndicator keeps required semantics but drops the * for all-required forms."
        code={LABEL_HINT_CODE}
      >
        <div className="flex w-full max-w-md flex-col gap-4">
          <DateInput
            label="Appointment"
            leading={<Calendar />}
            tooltip="Why we ask"
            tooltipDescription="Used to schedule your appointment."
            hint="You can reschedule anytime."
            required
            fullWidth
          />
          <DateInput label="Required, asterisk hidden" leading={<Calendar />} required hideRequiredIndicator hint="Still required — no * noise." fullWidth />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Year era — ค.ศ. / พ.ศ."
        description="The year segment displays and accepts the chosen era; the emitted value stays Gregorian (พ.ศ. = ค.ศ. + 543). segmentOrder='dmy' pairs with era='be' for the conventional Thai DD/MM/YYYY format."
        code={ERA_CODE}
      >
        <div className="flex w-full max-w-md flex-col gap-4">
          <DateInput label="Christian era (ค.ศ.)" leading={<Calendar />} defaultValue="2024-03-15" hint="value = 2024-03-15" fullWidth />
          <DateInput label="Buddhist era (พ.ศ.)" leading={<Calendar />} defaultValue="2024-03-15" era="be" hint="แสดง 2567 · value = 2024-03-15" fullWidth />
          <DateInput
            label="Thai format — DD/MM/YYYY พ.ศ."
            leading={<Calendar />}
            defaultValue="2024-03-15"
            era="be"
            segmentOrder="dmy"
            hint="แสดง 15/03/2567 · value = 2024-03-15"
            fullWidth
          />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="With time"
        description="Opt in with showTime; hourCycle 24 (13:30) or 12 (01:30 PM), timePrecision minute or second. Value becomes an ISO datetime."
        code={TIME_CODE}
      >
        <div className="flex w-full max-w-md flex-col gap-4">
          <DateInput label="24-hour (default)" leading={<Calendar />} showTime defaultValue="2024-03-15T13:30" hint="value = 2024-03-15T13:30" fullWidth />
          <DateInput
            label="12-hour (AM/PM)"
            leading={<Calendar />}
            showTime
            hourCycle={12}
            defaultValue="2024-03-15T13:30"
            hint="แสดง 01:30 PM · value = 2024-03-15T13:30"
            fullWidth
          />
          <DateInput
            label="With seconds"
            leading={<Calendar />}
            showTime
            timePrecision="second"
            defaultValue="2024-03-15T13:30:45"
            hint="value = 2024-03-15T13:30:45"
            fullWidth
          />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Min / max"
        description="The year segment clamps to the min/max years; day rolls within the month length, month wraps 1↔12."
        code={MINMAX_CODE}
      >
        <div className="flex w-full max-w-md flex-col gap-4">
          <DateInput label="Birthday (max 2020)" leading={<Calendar />} max="2020-12-31" hint="Year clamps to ≤ 2020." fullWidth />
          <DateInput label="Since launch (min 2020)" leading={<Calendar />} min="2020-01-01" hint="Year clamps to ≥ 2020." fullWidth />
          <DateInput label="Within range (2020–2030)" leading={<Calendar />} min="2020-01-01" max="2030-12-31" hint="Year clamps to 2020–2030." fullWidth />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="States"
        description="Default (empty MM/DD/YYYY), focus (click or Tab into a segment — the segment gets a brand box + font-medium and the shell ring widens to 2px), prefilled, disabled, invalid (ring only, no message), and error (red border/ring + red required asterisk + message)."
        code={STATES_CODE}
      >
        <div className="flex w-full max-w-md flex-col gap-4">
          <DateInput label="Default" leading={<Calendar />} fullWidth />
          <div data-fidelity="focus">
            <DateInput label="Focus (click or Tab into a segment)" leading={<Calendar />} defaultValue="2024-03-15" fullWidth />
          </div>
          <DateInput label="Prefilled" leading={<Calendar />} defaultValue="2024-03-15" fullWidth />
          <DateInput label="Disabled" leading={<Calendar />} defaultValue="2024-03-15" disabled fullWidth />
          <DateInput label="Invalid (no message)" leading={<Calendar />} defaultValue="2024-03-15" invalid fullWidth />
          <DateInput label="Required" leading={<Calendar />} required error="Enter a valid date." fullWidth />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Controlled & form integration"
        description="Left: controlled — value + onValueChange, emitting null while any segment is empty (Backspace a segment to see it) and a plain Gregorian ISO once complete. Right: a real <form> — the hidden Field.Control carries name, so submit reads the ISO from FormData."
        code={CONTROLLED_FORM_CODE}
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
        <div className="flex w-full max-w-[220px] flex-col gap-4" data-fidelity="scroll-fade">
          <DateInput
            label="Date + time + seconds"
            leading={<Calendar />}
            showTime
            hourCycle={12}
            timePrecision="second"
            defaultValue="2024-03-15T13:30:45"
            fullWidth
          />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Edge cases"
        description="A long label wraps and keeps the field aligned; without fullWidth the field hugs its content box; stepping the month re-clamps an out-of-range day."
        code={EDGE_CODE}
      >
        <div className="flex w-full max-w-md flex-col gap-4">
          <DateInput
            label="A deliberately long field label that wraps onto a second line to prove the control and hint stay aligned"
            leading={<Calendar />}
            hint="The label above wraps; the field below stays put."
            fullWidth
          />
          <DateInput label="Auto width (no fullWidth)" leading={<Calendar />} defaultValue="2024-03-15" />
          <DateInput
            label="Day clamp (Jan 31 → Feb)"
            leading={<Calendar />}
            defaultValue="2024-01-31"
            hint="Focus the month and press ↑ — Jan 31 becomes Feb 29 (day clamps to the new month's length)."
            fullWidth
          />
        </div>
      </ExampleBlock>
    </div>
  );
}
