import * as React from "react";

import { Button, NumberInput, type NumberInputSize, type NumberInputVariant } from "../../src";
import { CodeBlock } from "../ui/CodeBlock";
import { ControlPanel } from "../ui/controls/ControlPanel";
import { ControlSelect } from "../ui/controls/ControlSelect";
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

const VARIANT_OPTIONS = [
  { value: "vertical", label: "vertical" },
  { value: "horizontal", label: "horizontal" },
] as const;

type FormatPreset = "none" | "currency" | "percent" | "unit";

const FORMAT_PRESETS: Record<FormatPreset, { options?: Intl.NumberFormatOptions; code?: string }> = {
  none: {},
  currency: { options: { style: "currency", currency: "USD" }, code: 'format={{ style: "currency", currency: "USD" }}' },
  percent: { options: { style: "percent" }, code: 'format={{ style: "percent" }}' },
  unit: { options: { style: "unit", unit: "kilogram" }, code: 'format={{ style: "unit", unit: "kilogram" }}' },
};

type Cfg = {
  label: string;
  placeholder: string;
  size: NumberInputSize;
  variant: NumberInputVariant;
  min: string;
  max: string;
  step: string;
  format: FormatPreset;
  hint: boolean;
  tooltip: boolean;
  scrollFade: boolean;
  fullWidth: boolean;
  required: boolean;
  invalid: boolean;
  error: boolean;
  disabled: boolean;
  readOnly: boolean;
};

/** Parse an optional numeric control field ("" → undefined). */
function num(s: string): number | undefined {
  const t = s.trim();
  if (t === "") return undefined;
  const n = Number(t);
  return Number.isFinite(n) ? n : undefined;
}

function buildCode(c: Cfg): string {
  const p = [`label="${c.label || "Quantity"}"`];
  if (c.placeholder.trim() !== "") p.push(`placeholder="${c.placeholder}"`);
  else p.push("defaultValue={1}");
  if (c.variant !== "vertical") p.push(`variant="${c.variant}"`);
  if (c.size !== "md") p.push(`size="${c.size}"`);
  if (num(c.min) !== undefined) p.push(`min={${num(c.min)}}`);
  if (num(c.max) !== undefined) p.push(`max={${num(c.max)}}`);
  if (num(c.step) !== undefined && c.step.trim() !== "1") p.push(`step={${num(c.step)}}`);
  const fmt = FORMAT_PRESETS[c.format].code;
  if (fmt) p.push(fmt);
  if (c.hint) p.push('hint="Between min and max."');
  if (c.tooltip) p.push('tooltip="Quantity" tooltipDescription="How many units to order."');
  if (c.scrollFade) p.push("scrollFade");
  if (c.fullWidth) p.push("fullWidth");
  if (c.required) p.push("required");
  if (c.invalid) p.push("invalid");
  if (c.error) p.push('error="Enter a valid amount"');
  if (c.disabled) p.push("disabled");
  if (c.readOnly) p.push("readOnly");
  return `<NumberInput\n${p.map((s) => `  ${s}`).join("\n")}\n/>`;
}

function NumberInputPlayground() {
  const [cfg, setCfg] = React.useState<Cfg>({
    label: "Quantity",
    placeholder: "",
    size: "md",
    variant: "vertical",
    min: "0",
    max: "99",
    step: "1",
    format: "none",
    hint: false,
    tooltip: false,
    scrollFade: false,
    fullWidth: true,
    required: false,
    invalid: false,
    error: false,
    disabled: false,
    readOnly: false,
  });
  function set<K extends keyof Cfg>(key: K, value: Cfg[K]) {
    setCfg((c) => ({ ...c, [key]: value }));
  }

  const hasPlaceholder = cfg.placeholder.trim() !== "";

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h3 className="text-lg font-semibold text-fg">Number input playground</h3>
        <p className="text-sm text-fg-muted">Configure one number input and copy the code.</p>
      </div>

      <div className="grid gap-6 rounded-xl border border-border bg-bg-subtle p-6 sm:grid-cols-[minmax(0,1fr)_280px]">
        <div className="flex min-h-[160px] items-center justify-center rounded-lg border border-border bg-bg p-6">
          <NumberInput
            key={`${cfg.format}-${hasPlaceholder}`}
            size={cfg.size}
            variant={cfg.variant}
            label={cfg.label || "Quantity"}
            placeholder={hasPlaceholder ? cfg.placeholder : undefined}
            defaultValue={hasPlaceholder ? undefined : 1}
            min={num(cfg.min)}
            max={num(cfg.max)}
            step={num(cfg.step)}
            format={FORMAT_PRESETS[cfg.format].options}
            hint={cfg.hint ? "Between min and max." : undefined}
            tooltip={cfg.tooltip ? "Quantity" : undefined}
            tooltipDescription={cfg.tooltip ? "How many units to order." : undefined}
            scrollFade={cfg.scrollFade}
            required={cfg.required}
            invalid={cfg.invalid}
            error={cfg.error ? "Enter a valid amount" : undefined}
            disabled={cfg.disabled}
            readOnly={cfg.readOnly}
            fullWidth={cfg.fullWidth}
          />
        </div>

        <ControlPanel>
          <ControlTextInput label="Label" value={cfg.label} onChange={(v) => set("label", v)} placeholder="Quantity" />
          <ControlTextInput label="Placeholder" value={cfg.placeholder} onChange={(v) => set("placeholder", v)} placeholder="(shows empty state)" />
          <Field label="Size">
            <SegmentedControl aria-label="Size" value={cfg.size} options={SIZE_OPTIONS} onChange={(v) => set("size", v)} />
          </Field>
          <Field label="Variant">
            <SegmentedControl aria-label="Variant" value={cfg.variant} options={VARIANT_OPTIONS} onChange={(v) => set("variant", v)} />
          </Field>
          <ControlTextInput label="Min" value={cfg.min} onChange={(v) => set("min", v)} placeholder="none" />
          <ControlTextInput label="Max" value={cfg.max} onChange={(v) => set("max", v)} placeholder="none" />
          <ControlTextInput label="Step" value={cfg.step} onChange={(v) => set("step", v)} placeholder="1" />
          <ControlSelect label="Format" value={cfg.format} options={["none", "currency", "percent", "unit"] as const} onChange={(v) => set("format", v)} />
          <ControlToggle label="Hint" checked={cfg.hint} onChange={(v) => set("hint", v)} />
          <ControlToggle label="Tooltip" checked={cfg.tooltip} onChange={(v) => set("tooltip", v)} />
          <ControlToggle label="Scroll fade" checked={cfg.scrollFade} onChange={(v) => set("scrollFade", v)} />
          <ControlToggle label="Full width" checked={cfg.fullWidth} onChange={(v) => set("fullWidth", v)} />
          <ControlToggle label="Required" checked={cfg.required} onChange={(v) => set("required", v)} />
          <ControlToggle label="Invalid" checked={cfg.invalid} onChange={(v) => set("invalid", v)} />
          <ControlToggle label="Error" checked={cfg.error} onChange={(v) => set("error", v)} />
          <ControlToggle label="Disabled" checked={cfg.disabled} onChange={(v) => set("disabled", v)} />
          <ControlToggle label="Read-only" checked={cfg.readOnly} onChange={(v) => set("readOnly", v)} />
        </ControlPanel>
      </div>

      <CodeBlock code={buildCode(cfg)} />
    </section>
  );
}

/** Controlled demo — external buttons + a readout driving `value` / `onValueChange`. */
function ControlledDemo() {
  const [seats, setSeats] = React.useState<number | null>(4);
  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <NumberInput label="Seats (controlled)" value={seats} onValueChange={(v) => setSeats(v)} min={0} max={16} fullWidth />
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="secondary" size="sm" onClick={() => setSeats((s) => Math.max(0, (s ?? 0) - 1))}>
          −1 seat
        </Button>
        <Button variant="secondary" size="sm" onClick={() => setSeats((s) => Math.min(16, (s ?? 0) + 1))}>
          +1 seat
        </Button>
        <Button variant="tertiary" size="sm" onClick={() => setSeats(null)}>
          Clear
        </Button>
        <span className="font-sans text-sm text-fg-muted">value: {seats === null ? "null" : seats}</span>
      </div>
    </div>
  );
}

/** Form demo — `name` + `required` prove the hidden input submits the numeric value. */
function InAFormDemo() {
  const [submitted, setSubmitted] = React.useState<string | null>(null);
  return (
    <form
      className="flex w-full max-w-sm flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        const data = Object.fromEntries(new FormData(e.currentTarget));
        setSubmitted(JSON.stringify(data));
      }}
    >
      <NumberInput label="Tickets" name="tickets" required defaultValue={2} min={1} max={8} hint="Submitted via a hidden native input." fullWidth />
      <Button type="submit" variant="secondary" size="sm" className="self-start">
        Submit
      </Button>
      {submitted ? <pre className="overflow-x-auto rounded-lg border border-border bg-bg-subtle p-3 font-mono text-xs text-fg">{submitted}</pre> : null}
    </form>
  );
}

/** Power showcase — both variants, Intl formatting, clamping, controlled state, and
 *  form integration composed into one realistic checkout line item. */
function OrderBuilderDemo() {
  const [qty, setQty] = React.useState<number | null>(3);
  const [price, setPrice] = React.useState<number | null>(149.99);
  const [discount, setDiscount] = React.useState<number | null>(0.05);
  const [submitted, setSubmitted] = React.useState<string | null>(null);
  const total = qty != null && price != null ? qty * price * (1 - (discount ?? 0)) : null;
  const usd = React.useMemo(() => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }), []);

  return (
    <form
      className="flex w-full max-w-md flex-col gap-4 rounded-xl border border-border bg-bg p-6 shadow-xs"
      onSubmit={(e) => {
        e.preventDefault();
        const data = Object.fromEntries(new FormData(e.currentTarget));
        setSubmitted(JSON.stringify(data));
      }}
    >
      <div className="flex flex-col">
        <span className="font-sans text-sm font-semibold text-fg">Ergonomic desk chair</span>
        <span className="font-sans text-sm text-fg-muted">SKU CH-1044 · ships in 2 days</span>
      </div>
      <NumberInput
        label="Quantity"
        name="qty"
        variant="horizontal"
        required
        min={1}
        max={10}
        value={qty}
        onValueChange={(v) => setQty(v)}
        hint="1–10 per order — the steppers disable at the bounds."
        fullWidth
      />
      <NumberInput
        label="Unit price"
        name="price"
        required
        min={0}
        step={0.01}
        value={price}
        onValueChange={(v) => setPrice(v)}
        format={{ style: "currency", currency: "USD" }}
        fullWidth
      />
      <NumberInput
        label="Discount"
        name="discount"
        min={0}
        max={0.5}
        step={0.05}
        value={discount}
        onValueChange={(v) => setDiscount(v)}
        format={{ style: "percent" }}
        fullWidth
      />
      <div className="flex items-center justify-between border-t border-border pt-4">
        <span className="font-sans text-sm font-medium text-fg-secondary">Order total</span>
        <span className="font-sans text-lg font-semibold text-fg">{total != null ? usd.format(total) : "—"}</span>
      </div>
      <Button type="submit">Add to order</Button>
      {submitted ? <pre className="overflow-x-auto rounded-lg border border-border bg-bg-subtle p-3 font-mono text-xs text-fg">{submitted}</pre> : null}
    </form>
  );
}

export function NumberInputPage() {
  return (
    <div className="flex flex-col gap-12">
      <PageHeader
        title="Number input"
        description="A numeric field with custom stepper buttons — vertical (a stacked chevron column, the default) or horizontal (Minus/Plus flanking). Built on Base UI NumberField for parsing, clamping, Intl formatting, and press-and-hold stepping; no native browser spinners."
        importLine={'import { NumberInput } from "jenosizeui"'}
      />

      <NumberInputPlayground />

      <ExampleBlock
        hero
        title="Variants"
        description="vertical (default) = a stacked chevron column at the trailing edge; horizontal = Minus/Plus buttons flanking the field. The value is left-aligned in both. Both stepper styles are custom — never native browser spinners."
        code={`{/* vertical (default) — stacked chevron column at the trailing edge */}
<NumberInput variant="vertical" label="Vertical (default)" defaultValue={8} min={0} fullWidth />

{/* horizontal — Minus/Plus buttons flanking the field */}
<NumberInput variant="horizontal" label="Horizontal" defaultValue={8} min={0} fullWidth />`}
      >
        <div className="flex w-full max-w-sm flex-col gap-4">
          <NumberInput variant="vertical" label="Vertical (default)" defaultValue={8} min={0} fullWidth data-fidelity="default" />
          <NumberInput variant="horizontal" label="Horizontal" defaultValue={8} min={0} fullWidth />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Sizes"
        description="sm (h-9) · md (h-10, default) · lg (h-11), in both variants. Chevron column icons bump from size-3 to size-3.5 at lg (with a thinner stroke); horizontal stepper padding scales px-2 / px-2.5 / px-3."
        code={`{/* vertical — chevron column, sizes sm · md · lg */}
<NumberInput size="sm" variant="vertical" label="Vertical sm" defaultValue={4} fullWidth />
<NumberInput size="md" variant="vertical" label="Vertical md" defaultValue={4} fullWidth />
<NumberInput size="lg" variant="vertical" label="Vertical lg" defaultValue={4} fullWidth />

{/* horizontal — Minus/Plus, sizes sm · md · lg */}
<NumberInput size="sm" variant="horizontal" label="Horizontal sm" defaultValue={4} fullWidth />
<NumberInput size="md" variant="horizontal" label="Horizontal md" defaultValue={4} fullWidth />
<NumberInput size="lg" variant="horizontal" label="Horizontal lg" defaultValue={4} fullWidth />`}
      >
        <div className="flex w-full flex-wrap gap-8">
          <div className="flex w-full max-w-xs flex-col gap-4">
            {(["sm", "md", "lg"] as const).map((s) => (
              <NumberInput
                key={s}
                size={s}
                variant="vertical"
                label={`Vertical ${s}`}
                defaultValue={4}
                fullWidth
                data-fidelity={s === "md" ? "default" : undefined}
              />
            ))}
          </div>
          <div className="flex w-full max-w-xs flex-col gap-4">
            {(["sm", "md", "lg"] as const).map((s) => (
              <NumberInput key={s} size={s} variant="horizontal" label={`Horizontal ${s}`} defaultValue={4} fullWidth />
            ))}
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="States"
        description="Default, empty (placeholder shows until a value is typed or stepped), focus (Tab into the field — a 2px brand inset outline; ring-error when invalid), disabled (whole control fades), read-only (locked but readable), invalid (no message), and error (red border/ring + message + red required asterisk)."
        code={`{/* default */}
<NumberInput label="Default" defaultValue={3} fullWidth />

{/* empty — placeholder shows until a value is typed or stepped */}
<NumberInput label="Empty (placeholder)" placeholder="Enter amount" fullWidth />

{/* focus — Tab in for the 2px brand inset outline */}
<NumberInput label="Focus me (Tab into the field)" defaultValue={3} fullWidth />

{/* disabled — whole control fades */}
<NumberInput label="Disabled" defaultValue={3} disabled fullWidth />

{/* read-only — locked but readable */}
<NumberInput label="Read-only" defaultValue={3} readOnly fullWidth />

{/* invalid — red ring, no message */}
<NumberInput label="Invalid (no message)" defaultValue={0} invalid fullWidth />

{/* error — red border/ring + message + red required asterisk */}
<NumberInput label="Error (with message)" required error="Enter a value greater than 0." defaultValue={0} fullWidth />`}
      >
        <div className="flex w-full max-w-sm flex-col gap-4">
          <NumberInput label="Default" defaultValue={3} fullWidth />
          <NumberInput label="Empty (placeholder)" placeholder="Enter amount" fullWidth />
          <NumberInput label="Focus me (Tab into the field)" defaultValue={3} fullWidth />
          <NumberInput label="Disabled" defaultValue={3} disabled fullWidth />
          <NumberInput label="Read-only" defaultValue={3} readOnly fullWidth />
          <NumberInput label="Invalid (no message)" defaultValue={0} invalid fullWidth />
          <NumberInput label="Error (with message)" required error="Enter a value greater than 0." defaultValue={0} fullWidth />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Label, hint & tooltip"
        description="label renders a Field.Label; tooltip adds a help-circle trigger after it (tooltipDescription is the secondary line); hint sits under the field and hides while an error shows. required appends a brand asterisk — hideRequiredIndicator suppresses it while keeping required semantics."
        code={`{/* label + help tooltip + hint under the field */}
<NumberInput
  label="Budget"
  tooltip="Monthly budget"
  tooltipDescription="The cap applied to this campaign each month."
  hint="You can change this later."
  defaultValue={500}
  fullWidth
/>

{/* required — appends a brand asterisk */}
<NumberInput label="Required" required defaultValue={1} fullWidth />

{/* required, asterisk suppressed — required semantics kept */}
<NumberInput
  label="Required, indicator hidden"
  required
  hideRequiredIndicator
  defaultValue={1}
  hint="Still required on submit — no asterisk."
  fullWidth
/>`}
      >
        <div className="flex w-full max-w-sm flex-col gap-4">
          <NumberInput
            label="Budget"
            tooltip="Monthly budget"
            tooltipDescription="The cap applied to this campaign each month."
            hint="You can change this later."
            defaultValue={500}
            fullWidth
          />
          <NumberInput label="Required" required defaultValue={1} fullWidth />
          <NumberInput
            label="Required, indicator hidden"
            required
            hideRequiredIndicator
            defaultValue={1}
            hint="Still required on submit — no asterisk."
            fullWidth
          />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Min / max clamp"
        description="Stepping (arrows, buttons, wheel) clamps to the bounds; the relevant stepper button disables at the limit (not-allowed cursor). Ranges may cross zero — the minus sign parses fine."
        code={`{/* clamp 0–10 — increment button disables at 10 */}
<NumberInput label="0 – 10" defaultValue={10} min={0} max={10} hint="Try incrementing past 10." fullWidth />

{/* horizontal, clamp 1–5 — decrement button disables at 1 */}
<NumberInput label="Horizontal, 1 – 5" variant="horizontal" defaultValue={1} min={1} max={5} hint="Try decrementing past 1." fullWidth />

{/* range crossing zero — the minus sign parses fine */}
<NumberInput label="Temperature (−20 – 40 °C)" defaultValue={-5} min={-20} max={40} hint="Decrement into negatives." fullWidth />`}
      >
        <div className="flex w-full max-w-sm flex-col gap-4">
          <NumberInput label="0 – 10" defaultValue={10} min={0} max={10} hint="Try incrementing past 10." fullWidth />
          <NumberInput label="Horizontal, 1 – 5" variant="horizontal" defaultValue={1} min={1} max={5} hint="Try decrementing past 1." fullWidth />
          <NumberInput label="Temperature (−20 – 40 °C)" defaultValue={-5} min={-20} max={40} hint="Decrement into negatives." fullWidth />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Step & keyboard modifiers"
        description='step controls the increment. Hold Alt for smallStep and Shift for largeStep — the second field overrides both (Shift = 25, Alt = 0.25). step="any" disables step validation for free decimals.'
        code={`{/* step 5 — each increment adds 5 */}
<NumberInput label="Step 5" defaultValue={0} step={5} fullWidth />

{/* modifier overrides — Shift = largeStep 25, Alt = smallStep 0.25 */}
<NumberInput
  label="Step 1 · Shift 25 · Alt 0.25"
  defaultValue={50}
  step={1}
  largeStep={25}
  smallStep={0.25}
  hint="Click a stepper while holding Shift or Alt."
  fullWidth
/>

{/* step="any" — free decimals, no step validation */}
<NumberInput label="Weight (kg)" defaultValue={1.234} step="any" hint='step="any" — accepts free decimals like 1.234.' fullWidth />`}
      >
        <div className="flex w-full max-w-sm flex-col gap-4">
          <NumberInput label="Step 5" defaultValue={0} step={5} fullWidth />
          <NumberInput
            label="Step 1 · Shift 25 · Alt 0.25"
            defaultValue={50}
            step={1}
            largeStep={25}
            smallStep={0.25}
            hint="Click a stepper while holding Shift or Alt."
            fullWidth
          />
          <NumberInput label="Weight (kg)" defaultValue={1.234} step="any" hint='step="any" — accepts free decimals like 1.234.' fullWidth />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Formatting"
        description="format passes Intl.NumberFormat options — currency, percent, unit, grouping. Parsing accepts the formatted text back."
        code={`{/* currency — USD */}
<NumberInput label="Price (USD)" defaultValue={19.99} step={0.01} format={{ style: "currency", currency: "USD" }} fullWidth />

{/* percent */}
<NumberInput label="Rate" defaultValue={0.25} step={0.05} format={{ style: "percent" }} fullWidth />

{/* unit — kilogram */}
<NumberInput label="Weight" defaultValue={2.5} step={0.5} format={{ style: "unit", unit: "kilogram" }} fullWidth />`}
      >
        <div className="flex w-full max-w-sm flex-col gap-4">
          <NumberInput label="Price (USD)" defaultValue={19.99} step={0.01} format={{ style: "currency", currency: "USD" }} fullWidth />
          <NumberInput label="Rate" defaultValue={0.25} step={0.05} format={{ style: "percent" }} fullWidth />
          <NumberInput label="Weight" defaultValue={2.5} step={0.5} format={{ style: "unit", unit: "kilogram" }} fullWidth />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Controlled & in a form"
        description="Left: value + onValueChange with external buttons and a readout (null = empty). Right: name + required — a hidden native input carries the numeric value through normal form submission."
        code={`// controlled — value + onValueChange, external buttons drive it (null = empty)
function ControlledDemo() {
  const [seats, setSeats] = React.useState<number | null>(4);
  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <NumberInput label="Seats (controlled)" value={seats} onValueChange={(v) => setSeats(v)} min={0} max={16} fullWidth />
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="secondary" size="sm" onClick={() => setSeats((s) => Math.max(0, (s ?? 0) - 1))}>−1 seat</Button>
        <Button variant="secondary" size="sm" onClick={() => setSeats((s) => Math.min(16, (s ?? 0) + 1))}>+1 seat</Button>
        <Button variant="tertiary" size="sm" onClick={() => setSeats(null)}>Clear</Button>
        <span>value: {seats === null ? "null" : seats}</span>
      </div>
    </div>
  );
}

// in a form — name + required; a hidden native input submits the numeric value
function InAFormDemo() {
  return (
    <form className="flex w-full max-w-sm flex-col gap-4" onSubmit={(e) => e.preventDefault()}>
      <NumberInput label="Tickets" name="tickets" required defaultValue={2} min={1} max={8} hint="Submitted via a hidden native input." fullWidth />
      <Button type="submit" variant="secondary" size="sm">Submit</Button>
    </form>
  );
}`}
      >
        <div className="flex w-full flex-wrap gap-10">
          <ControlledDemo />
          <InAFormDemo />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Scroll fade"
        description="scrollFade fades the overflowing trailing edge of a long value as a scroll hint instead of a hard clip (the border stays on the shell); focus and move the caret to see it follow. Top is the default hard clip for comparison."
        code={`{/* default — hard clip of the overflowing value */}
<NumberInput aria-label="Without scroll fade" defaultValue={123_456_789_012_345} fullWidth />

{/* scrollFade — the trailing edge fades as a scroll hint */}
<NumberInput aria-label="With scroll fade" scrollFade defaultValue={123_456_789_012_345} fullWidth />`}
      >
        <div className="flex w-full max-w-[220px] flex-col gap-4">
          <NumberInput aria-label="Without scroll fade" defaultValue={123_456_789_012_345} fullWidth />
          <div data-fidelity="scroll-fade">
            <NumberInput aria-label="With scroll fade" scrollFade defaultValue={123_456_789_012_345} fullWidth />
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Edge cases"
        description="Without fullWidth the field is auto-width (w-auto); long labels wrap above the control; a label-less field works with an aria-label."
        code={`{/* no fullWidth — auto-width (w-auto) */}
<NumberInput label="Auto width" defaultValue={2} />

{/* long label — wraps above the control without breaking alignment */}
<NumberInput
  label="A very long label that wraps onto multiple lines without breaking the control alignment underneath it"
  defaultValue={7}
  fullWidth
/>

{/* label-less — named via aria-label */}
<NumberInput aria-label="Label-less quantity" defaultValue={2} fullWidth />`}
      >
        <div className="flex w-full max-w-sm flex-col gap-4">
          <NumberInput label="Auto width" defaultValue={2} />
          <NumberInput
            label="A very long label that wraps onto multiple lines without breaking the control alignment underneath it"
            defaultValue={7}
            fullWidth
          />
          <NumberInput aria-label="Label-less quantity" defaultValue={2} fullWidth />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Order builder"
        description="Power showcase: one checkout line item composing both variants, Intl currency/percent formatting, min/max clamping with steppers that disable at the bounds, controlled values feeding a live total, and form submission via the hidden inputs."
        align="center"
        code={`// power showcase — controlled values feed a live total, form submits via hidden inputs
function OrderBuilderDemo() {
  const [qty, setQty] = React.useState<number | null>(3);
  const [price, setPrice] = React.useState<number | null>(149.99);
  const [discount, setDiscount] = React.useState<number | null>(0.05);
  const total = qty != null && price != null ? qty * price * (1 - (discount ?? 0)) : null;
  const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

  return (
    <form className="flex w-full max-w-md flex-col gap-4" onSubmit={(e) => e.preventDefault()}>
      {/* horizontal, clamp 1–10 — steppers disable at the bounds */}
      <NumberInput label="Quantity" name="qty" variant="horizontal" required min={1} max={10} value={qty} onValueChange={(v) => setQty(v)} hint="1–10 per order — the steppers disable at the bounds." fullWidth />

      {/* currency-formatted unit price */}
      <NumberInput label="Unit price" name="price" required min={0} step={0.01} value={price} onValueChange={(v) => setPrice(v)} format={{ style: "currency", currency: "USD" }} fullWidth />

      {/* percent-formatted discount */}
      <NumberInput label="Discount" name="discount" min={0} max={0.5} step={0.05} value={discount} onValueChange={(v) => setDiscount(v)} format={{ style: "percent" }} fullWidth />

      {/* live total driven by the controlled values above */}
      <div className="flex items-center justify-between border-t border-border pt-4">
        <span>Order total</span>
        <span>{total != null ? usd.format(total) : "—"}</span>
      </div>
      <Button type="submit">Add to order</Button>
    </form>
  );
}`}
      >
        <OrderBuilderDemo />
      </ExampleBlock>
    </div>
  );
}
