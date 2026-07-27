import * as React from "react";

import { Button, RadioGroup, type RadioGroupSize, type RadioGroupOrientation, type RadioOption } from "../../src";
import { CodeBlock } from "../ui/CodeBlock";
import { ControlPanel } from "../ui/controls/ControlPanel";
import { ControlToggle } from "../ui/controls/ControlToggle";
import { Field } from "../ui/controls/Field";
import { SegmentedControl } from "../ui/controls/SegmentedControl";
import { ExampleBlock } from "../ui/ExampleBlock";
import { PageHeader } from "../ui/PageHeader";

/* ---------------------------------------------------------------- shared data */

/** The canonical option set: label + secondary hint. */
const PLANS: RadioOption[] = [
  { value: "starter", label: "Starter", hint: "For individuals getting started." },
  { value: "pro", label: "Pro", hint: "For growing teams that need more room to scale." },
  { value: "enterprise", label: "Enterprise", hint: "Advanced controls, SSO, and priority support." },
];

/** Same plans, with the last one disabled through the data-first prop. */
const PLANS_LAST_DISABLED: RadioOption[] = [
  { value: "starter", label: "Starter", hint: "For individuals getting started." },
  { value: "pro", label: "Pro", hint: "For growing teams that need more room to scale." },
  { value: "enterprise", label: "Enterprise", hint: "Advanced controls, SSO, and priority support.", disabled: true },
];

/** Short, hint-less options — good for a horizontal row. */
const SHIPPING: RadioOption[] = [
  { value: "standard", label: "Standard" },
  { value: "express", label: "Express" },
  { value: "overnight", label: "Overnight" },
];

/** A longer list, used to prove many items and wrapping behave. */
const SWATCHES: RadioOption[] = [
  { value: "gray", label: "Gray" },
  { value: "brand", label: "Brand" },
  { value: "success", label: "Success" },
  { value: "warning", label: "Warning" },
  { value: "error", label: "Error" },
  { value: "blue", label: "Blue" },
  { value: "purple", label: "Purple" },
  { value: "pink", label: "Pink" },
];

/** The killer-demo plan set — priced labels + a disabled enterprise tier. */
const CHECKOUT_PLANS: RadioOption[] = [
  { value: "starter", label: "Starter — $10/mo", hint: "For individuals. 10 projects, 2 GB storage." },
  { value: "pro", label: "Pro — $32/mo", hint: "For growing teams. Unlimited projects, SSO." },
  { value: "enterprise", label: "Enterprise — contact sales", hint: "Custom controls and priority support.", disabled: true },
];

const SIZE_OPTIONS = [
  { value: "sm", label: "sm" },
  { value: "md", label: "md" },
] as const;

const ORIENTATION_OPTIONS = [
  { value: "vertical", label: "Vertical" },
  { value: "horizontal", label: "Horizontal" },
] as const;

/** A small column label above an example group. */
function ColLabel({ children }: { children: React.ReactNode }) {
  return <span className="font-sans text-sm font-medium text-fg-muted">{children}</span>;
}

/* ---------------------------------------------------------------- playground */

type Cfg = {
  size: RadioGroupSize;
  orientation: RadioGroupOrientation;
  disabled: boolean;
  showLabel: boolean;
  required: boolean;
  hint: boolean;
  tooltip: boolean;
  invalid: boolean;
  error: boolean;
  bordered: boolean;
  value: string;
};

function buildRadioCode(c: Cfg): string {
  const p: string[] = [c.showLabel ? 'label="Subscription plan"' : 'aria-label="Subscription plan"', `defaultValue="${c.value}"`];
  if (c.size !== "md") p.push(`size="${c.size}"`);
  if (c.orientation !== "vertical") p.push(`orientation="${c.orientation}"`);
  if (c.showLabel && c.tooltip) {
    p.push('tooltip="Not sure which plan?"', 'tooltipDescription="You can change this anytime in billing."');
  }
  if (c.hint) p.push('hint="You can switch plans anytime."');
  if (c.bordered) p.push("bordered");
  if (c.disabled) p.push("disabled");
  if (c.required) p.push("required");
  if (c.invalid && !c.error) p.push("invalid");
  if (c.error) p.push('error="Select a plan to continue"');
  p.push("options={plans}");
  const optionsBlock = ["const plans = [", ...PLANS.map((pl) => `  { value: "${pl.value}", label: "${String(pl.label)}", hint: "${pl.hint}" },`), "];"].join(
    "\n"
  );
  return `${optionsBlock}\n\n<RadioGroup\n${p.map((s) => `  ${s}`).join("\n")}\n/>`;
}

function RadioPlayground() {
  const [cfg, setCfg] = React.useState<Cfg>({
    size: "md",
    orientation: "vertical",
    disabled: false,
    showLabel: true,
    required: false,
    hint: false,
    tooltip: false,
    invalid: false,
    error: false,
    bordered: false,
    value: "pro",
  });

  function set<K extends keyof Cfg>(key: K, value: Cfg[K]) {
    setCfg((c) => ({ ...c, [key]: value }));
  }

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h3 className="text-lg font-semibold text-fg">Radio group playground</h3>
        <p className="text-sm text-fg-muted">Configure one group, click an option to select it, and copy the code.</p>
      </div>

      <div className="grid gap-6 rounded-xl border border-border bg-bg-subtle p-6 sm:grid-cols-[minmax(0,1fr)_280px]">
        <div className="flex min-h-[200px] items-center justify-center rounded-lg border border-border bg-bg p-6">
          <RadioGroup
            label={cfg.showLabel ? "Subscription plan" : undefined}
            aria-label={cfg.showLabel ? undefined : "Subscription plan"}
            value={cfg.value}
            onValueChange={(v) => set("value", v)}
            size={cfg.size}
            orientation={cfg.orientation}
            tooltip={cfg.showLabel && cfg.tooltip ? "Not sure which plan?" : undefined}
            tooltipDescription={cfg.showLabel && cfg.tooltip ? "You can change this anytime in billing." : undefined}
            hint={cfg.hint ? "You can switch plans anytime." : undefined}
            bordered={cfg.bordered}
            disabled={cfg.disabled}
            required={cfg.required}
            invalid={cfg.invalid}
            error={cfg.error ? "Select a plan to continue" : undefined}
            options={PLANS}
          />
        </div>

        <ControlPanel>
          <Field label="Size">
            <SegmentedControl aria-label="Size" value={cfg.size} options={SIZE_OPTIONS} onChange={(v) => set("size", v)} />
          </Field>
          <Field label="Orientation">
            <SegmentedControl aria-label="Orientation" value={cfg.orientation} options={ORIENTATION_OPTIONS} onChange={(v) => set("orientation", v)} />
          </Field>
          <ControlToggle label="Visible label" checked={cfg.showLabel} onChange={(v) => set("showLabel", v)} />
          <ControlToggle label="Hint" checked={cfg.hint} onChange={(v) => set("hint", v)} />
          <ControlToggle label="Tooltip (needs label)" checked={cfg.tooltip} onChange={(v) => set("tooltip", v)} />
          <ControlToggle label="Bordered (cards)" checked={cfg.bordered} onChange={(v) => set("bordered", v)} />
          <ControlToggle label="Disabled (whole group)" checked={cfg.disabled} onChange={(v) => set("disabled", v)} />
          <ControlToggle label="Required" checked={cfg.required} onChange={(v) => set("required", v)} />
          <ControlToggle label="Invalid" checked={cfg.invalid} onChange={(v) => set("invalid", v)} />
          <ControlToggle label="Error" checked={cfg.error} onChange={(v) => set("error", v)} />
        </ControlPanel>
      </div>

      <CodeBlock code={buildRadioCode(cfg)} />
    </section>
  );
}

/* ------------------------------------------------------- controlled & forms */

/** Controlled contract: external state drives `value`, `onValueChange` reports back. */
function ControlledDemo() {
  const [value, setValue] = React.useState("express");
  return (
    <div className="flex flex-col gap-3">
      <ColLabel>Controlled (value + onValueChange)</ColLabel>
      <RadioGroup aria-label="Shipping speed, controlled" value={value} onValueChange={setValue} options={SHIPPING} />
      <p className="font-sans text-sm text-fg-muted">
        Current value: <code className="font-mono text-fg">{value}</code>
      </p>
    </div>
  );
}

/** `name` + `required` inside a native form — the hidden input submits with FormData. */
function InFormDemo() {
  const [submitted, setSubmitted] = React.useState<string | null>(null);
  return (
    <div className="flex flex-col gap-3">
      <ColLabel>In a form (name + required)</ColLabel>
      <form
        className="flex flex-col items-start gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          setSubmitted(String(data.get("shipping") ?? "—"));
        }}
      >
        <RadioGroup aria-label="Shipping speed" name="shipping" required defaultValue="express" options={SHIPPING} />
        <Button type="submit" variant="secondary" size="sm">
          Submit
        </Button>
      </form>
      <p className="font-sans text-sm text-fg-muted">
        {submitted ? (
          <>
            FormData <code className="font-mono text-fg">shipping</code> = <code className="font-mono text-fg">{submitted}</code>
          </>
        ) : (
          "Submit to read the hidden input via FormData."
        )}
      </p>
    </div>
  );
}

/* ------------------------------------------------------------- killer demo */

/** One realistic composition exercising the whole API in a single one-liner:
 *  data-first options, bordered cards, hints, per-option disabled, controlled
 *  value, required, name/form wiring, and the Field error contract. */
function PlanCheckoutDemo() {
  const [plan, setPlan] = React.useState("");
  const [submitted, setSubmitted] = React.useState(false);

  const selected = CHECKOUT_PLANS.find((p) => p.value === plan);

  return (
    <form
      // noValidate hands submit to onSubmit so the custom Field.Error renders — without it
      // the `required` RadioGroup triggers native constraint validation, which blocks submit
      // and the advertised "Select a plan to continue" message never appears.
      noValidate
      className="flex w-full max-w-md flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        setSubmitted(true);
      }}
    >
      <RadioGroup
        aria-label="Plan"
        bordered
        size="md"
        name="plan"
        required
        options={CHECKOUT_PLANS}
        value={plan}
        onValueChange={(v) => {
          setPlan(v);
          setSubmitted(false);
        }}
        error={submitted && !plan ? "Select a plan to continue" : undefined}
      />
      <div className="flex items-center justify-between gap-4">
        <p className="font-sans text-sm text-fg-muted">{selected ? `Selected: ${String(selected.label)} billed monthly` : "No plan selected yet"}</p>
        <Button type="submit" size="sm">
          Continue
        </Button>
      </div>
    </form>
  );
}

/* ------------------------------------------------------- authored snippets */
// Hand-written `code` for the multi-example blocks: dropping the layout wrappers +
// ColLabel and inlining concise, self-contained data so each shown snippet reads as
// distinct, copy-pasteable examples (not one auto-serialized resolved-object wall).

const OPTIONS_CODE = `const shipping = [
  { value: "standard", label: "Standard" },
  { value: "express", label: "Express" },
  { value: "overnight", label: "Overnight" },
];
const plans = [
  { value: "starter", label: "Starter", hint: "For individuals getting started." },
  { value: "pro", label: "Pro", hint: "For growing teams that need more room to scale." },
  { value: "enterprise", label: "Enterprise", hint: "Advanced controls, SSO, and priority support." },
];

{/* flat options — label only */}
<RadioGroup defaultValue="express" aria-label="Shipping speed" options={shipping} />

{/* with hints — muted secondary text under each label */}
<RadioGroup defaultValue="pro" aria-label="Subscription plan with hints" options={plans} className="max-w-sm" />

{/* per-option disabled — mark one entry disabled in the data */}
<RadioGroup
  defaultValue="pro"
  aria-label="Plan, enterprise disabled"
  className="max-w-sm"
  options={plans.map((p) => (p.value === "enterprise" ? { ...p, disabled: true } : p))}
/>`;

const FIELD_CODE = `const plans = [
  { value: "starter", label: "Starter", hint: "For individuals getting started." },
  { value: "pro", label: "Pro", hint: "For growing teams that need more room to scale." },
  { value: "enterprise", label: "Enterprise", hint: "Advanced controls, SSO, and priority support." },
];

{/* label + required asterisk + hint below */}
<RadioGroup label="Subscription plan" required hint="You can switch plans anytime." defaultValue="pro" options={plans} className="max-w-sm" />

{/* label + help-circle tooltip after the label */}
<RadioGroup
  label="Subscription plan"
  tooltip="Not sure which plan?"
  tooltipDescription="You can change this anytime in billing."
  defaultValue="pro"
  options={plans}
  className="max-w-sm"
/>

{/* error replaces the hint */}
<RadioGroup label="Subscription plan" required hint="You can switch plans anytime." error="Select a plan to continue" options={plans} className="max-w-sm" />`;

// Sizes is a uniform one-prop grid → blank-line separation only (no per-example comments).
const SIZES_CODE = `const plans = [
  { value: "starter", label: "Starter", hint: "For individuals getting started." },
  { value: "pro", label: "Pro", hint: "For growing teams that need more room to scale." },
  { value: "enterprise", label: "Enterprise", hint: "Advanced controls, SSO, and priority support." },
];

<RadioGroup size="sm" defaultValue="pro" aria-label="Plan, small" options={plans} />

<RadioGroup size="md" defaultValue="pro" aria-label="Plan, medium" options={plans} />`;

const ORIENTATION_CODE = `const shipping = [
  { value: "standard", label: "Standard" },
  { value: "express", label: "Express" },
  { value: "overnight", label: "Overnight" },
];

{/* vertical — stacked column (default) */}
<RadioGroup defaultValue="express" aria-label="Shipping speed, vertical" options={shipping} />

{/* horizontal — wrapping row */}
<RadioGroup orientation="horizontal" defaultValue="express" aria-label="Shipping speed, horizontal" options={shipping} />`;

const BORDERED_CODE = `const plans = [
  { value: "starter", label: "Starter", hint: "For individuals getting started." },
  { value: "pro", label: "Pro", hint: "For growing teams that need more room to scale." },
  { value: "enterprise", label: "Enterprise", hint: "Advanced controls, SSO, and priority support." },
];
const shipping = [
  { value: "standard", label: "Standard" },
  { value: "express", label: "Express" },
  { value: "overnight", label: "Overnight" },
];

{/* md · with hints — selected card turns brand */}
<RadioGroup bordered defaultValue="pro" aria-label="Plan, bordered" options={plans} className="w-full max-w-sm" />

{/* sm · labels only */}
<RadioGroup bordered size="sm" defaultValue="express" aria-label="Shipping, bordered" options={shipping} className="w-full max-w-xs" />

{/* disabled group */}
<RadioGroup bordered disabled defaultValue="pro" aria-label="Plan, bordered disabled" options={plans} className="w-full max-w-sm" />

{/* error ring on cards */}
<RadioGroup bordered required error="Select a plan to continue" aria-label="Plan, bordered error" options={plans} className="w-full max-w-sm" />`;

const STATES_CODE = `const shipping = [
  { value: "standard", label: "Standard" },
  { value: "express", label: "Express" },
  { value: "overnight", label: "Overnight" },
];

{/* default — selection is the only painted state (no hover/pressed) */}
<RadioGroup defaultValue="express" aria-label="Plan, default" options={shipping} />

{/* disabled whole group — every control fades to opacity-50 */}
<RadioGroup disabled defaultValue="express" aria-label="Plan, disabled group" options={shipping} />

{/* per-item disabled — one entry disabled inside an active group */}
<RadioGroup
  defaultValue="standard"
  aria-label="Plan, one item disabled"
  options={shipping.map((s) => (s.value === "overnight" ? { ...s, disabled: true } : s))}
/>

{/* selected + disabled item — the disabled entry is the current selection */}
<RadioGroup
  defaultValue="overnight"
  aria-label="Plan, disabled selected item"
  options={shipping.map((s) => (s.value === "overnight" ? { ...s, disabled: true } : s))}
/>

{/* invalid alone — error ring, no message */}
<RadioGroup invalid aria-label="Plan, invalid only" options={shipping} />

{/* error — ring + message below */}
<RadioGroup required error="Select a plan to continue" aria-label="Plan, error" options={shipping} />`;

const FOCUS_CODE = `const shipping = [
  { value: "standard", label: "Standard" },
  { value: "express", label: "Express" },
  { value: "overnight", label: "Overnight" },
];

{/* tab in, then arrow-key between options (roving focus) */}
<RadioGroup defaultValue="express" aria-label="Shipping, focus demo" options={shipping} />

{/* invalid group focuses with the error ring */}
<RadioGroup invalid defaultValue="express" aria-label="Shipping, invalid focus demo" options={shipping} />`;

const CONTROLLED_FORMS_CODE = `const shipping = [
  { value: "standard", label: "Standard" },
  { value: "express", label: "Express" },
  { value: "overnight", label: "Overnight" },
];

{/* controlled — value + onValueChange drive the selection */}
function ShippingPicker() {
  const [value, setValue] = React.useState("express");
  return <RadioGroup aria-label="Shipping speed, controlled" value={value} onValueChange={setValue} options={shipping} />;
}

{/* in a form — name emits a hidden input; required joins native validation */}
<form onSubmit={(e) => {
  e.preventDefault();
  const data = new FormData(e.currentTarget);
  console.log(data.get("shipping"));
}}>
  <RadioGroup aria-label="Shipping speed" name="shipping" required defaultValue="express" options={shipping} />
  <Button type="submit" variant="secondary" size="sm">Submit</Button>
</form>`;

const CHECKOUT_CODE = `const plans = [
  { value: "starter", label: "Starter — $10/mo", hint: "For individuals. 10 projects, 2 GB storage." },
  { value: "pro", label: "Pro — $32/mo", hint: "For growing teams. Unlimited projects, SSO." },
  { value: "enterprise", label: "Enterprise — contact sales", hint: "Custom controls and priority support.", disabled: true },
];

function PlanPicker() {
  const [plan, setPlan] = React.useState("");
  const [submitted, setSubmitted] = React.useState(false);
  return (
    // noValidate so the custom Field.Error renders instead of the native bubble
    <form noValidate onSubmit={(e) => { e.preventDefault(); setSubmitted(true); }}>
      <RadioGroup
        aria-label="Plan"
        bordered
        name="plan"
        required
        options={plans}
        value={plan}
        onValueChange={(v) => { setPlan(v); setSubmitted(false); }}
        error={submitted && !plan ? "Select a plan to continue" : undefined}
      />
      <Button type="submit" size="sm">Continue</Button>
    </form>
  );
}`;

const EDGE_CASES_CODE = `const shipping = [
  { value: "standard", label: "Standard" },
  { value: "express", label: "Express" },
  { value: "overnight", label: "Overnight" },
];
const swatches = [
  { value: "gray", label: "Gray" },
  { value: "brand", label: "Brand" },
  { value: "success", label: "Success" },
  { value: "warning", label: "Warning" },
  { value: "error", label: "Error" },
  { value: "blue", label: "Blue" },
  { value: "purple", label: "Purple" },
  { value: "pink", label: "Pink" },
];

{/* nothing selected — no defaultValue */}
<RadioGroup aria-label="Plan, nothing selected" options={shipping} />

{/* many items */}
<RadioGroup defaultValue="brand" aria-label="Accent color" options={swatches} />

{/* horizontal row wraps at a constrained width */}
<RadioGroup orientation="horizontal" defaultValue="brand" aria-label="Accent color, wrapping" options={swatches} className="max-w-xs" />

{/* long label + long hint wrap onto multiple lines */}
<RadioGroup
  defaultValue="long"
  aria-label="Long content"
  className="max-w-sm"
  options={[
    {
      value: "long",
      label: "A deliberately long option label that keeps going to prove it wraps cleanly onto a second line within a constrained group width",
      hint: "And an equally long hint underneath that also needs to wrap across several lines without breaking the control's top alignment.",
    },
    { value: "short", label: "Short option", hint: "Short hint." },
  ]}
/>`;

/* ---------------------------------------------------------------- page */

export function RadioPage() {
  return (
    <div className="flex flex-col gap-12">
      <PageHeader
        title="Radio group"
        description="A single-select group built on Base UI Radio: two sizes, vertical or horizontal layout, optional per-item hints, group/per-item disabling, bordered cards, and Field-wired error state — selection is always brand."
        importLine={'import { RadioGroup } from "jenosizeui"'}
      />

      <RadioPlayground />

      <ExampleBlock
        title="Options (data-first)"
        description="The canonical API: pass options and each entry renders one item — { value, label, hint?, disabled? }. A hint renders as muted secondary text under the label (linked via aria-describedby); a disabled entry dims and skips its control."
        code={OPTIONS_CODE}
      >
        <div className="flex w-full flex-wrap items-start gap-16">
          <div className="flex flex-col gap-3">
            <ColLabel>Flat options</ColLabel>
            <RadioGroup defaultValue="express" aria-label="Shipping speed" options={SHIPPING} />
          </div>
          <div className="flex flex-col gap-3">
            <ColLabel>With hints</ColLabel>
            <RadioGroup defaultValue="pro" aria-label="Subscription plan with hints" options={PLANS} className="max-w-sm" />
          </div>
          <div className="flex flex-col gap-3">
            <ColLabel>Per-option disabled</ColLabel>
            <RadioGroup defaultValue="pro" aria-label="Plan, enterprise disabled" options={PLANS_LAST_DISABLED} className="max-w-sm" />
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Group label, hint & required"
        description="A RadioGroup owns the same field chrome as inputs (shared via the internal FieldGroupFrame): a visible label associated to the group via aria-labelledby, a required asterisk, a help-circle tooltip after the label, a hint below, and the hint→error swap. Omit label and pass aria-label for a group with no visible heading."
        code={FIELD_CODE}
      >
        <div className="flex w-full flex-wrap items-start gap-16">
          <div className="flex flex-col gap-3">
            <ColLabel>Label + required + hint</ColLabel>
            <RadioGroup label="Subscription plan" required hint="You can switch plans anytime." defaultValue="pro" options={PLANS} className="max-w-sm" />
          </div>
          <div className="flex flex-col gap-3">
            <ColLabel>Label + help tooltip</ColLabel>
            <RadioGroup
              label="Subscription plan"
              tooltip="Not sure which plan?"
              tooltipDescription="You can change this anytime in billing."
              defaultValue="pro"
              options={PLANS}
              className="max-w-sm"
            />
          </div>
          <div className="flex flex-col gap-3">
            <ColLabel>Error replaces the hint</ColLabel>
            <RadioGroup
              label="Subscription plan"
              required
              hint="You can switch plans anytime."
              error="Select a plan to continue"
              options={PLANS}
              className="max-w-sm"
            />
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Sizes"
        description="sm (16px control · 14px text) · md (20px control · 16px text — the default). Both the label and its hint scale with the group size, and the row gap grows from 8px to 12px."
        code={SIZES_CODE}
      >
        <div className="flex w-full flex-wrap items-start gap-16">
          <div className="flex flex-col gap-3">
            <ColLabel>sm</ColLabel>
            <RadioGroup size="sm" defaultValue="pro" aria-label="Plan, small" options={PLANS} />
          </div>
          <div className="flex flex-col gap-3">
            <ColLabel>md (default)</ColLabel>
            <RadioGroup size="md" defaultValue="pro" aria-label="Plan, medium" options={PLANS} data-fidelity="default" />
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Orientation"
        description="vertical stacks options in a column (the default); horizontal lays short options in a wrapping row (gap-x-6)."
        code={ORIENTATION_CODE}
      >
        <div className="flex w-full flex-col gap-8">
          <div className="flex flex-col gap-3">
            <ColLabel>vertical (default)</ColLabel>
            <RadioGroup defaultValue="express" aria-label="Shipping speed, vertical" options={SHIPPING} />
          </div>
          <div className="flex flex-col gap-3">
            <ColLabel>horizontal</ColLabel>
            <RadioGroup orientation="horizontal" defaultValue="express" aria-label="Shipping speed, horizontal" options={SHIPPING} />
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Bordered (cards)"
        description="With `bordered`, each item becomes a full-width card; the selected card's border turns brand with a matching ring. Great with hints. Shown at both sizes, plus a disabled group and the error ring on cards."
        code={BORDERED_CODE}
      >
        <div className="flex w-full flex-wrap items-start gap-16">
          <div className="flex flex-col gap-3">
            <ColLabel>md · with hints</ColLabel>
            <RadioGroup bordered defaultValue="pro" aria-label="Plan, bordered" options={PLANS} className="w-full max-w-sm" data-fidelity="checked" />
          </div>
          <div className="flex flex-col gap-3">
            <ColLabel>sm · labels only</ColLabel>
            <RadioGroup bordered size="sm" defaultValue="express" aria-label="Shipping, bordered" options={SHIPPING} className="w-full max-w-xs" />
          </div>
          <div className="flex flex-col gap-3">
            <ColLabel>Disabled group</ColLabel>
            <RadioGroup
              bordered
              disabled
              defaultValue="pro"
              aria-label="Plan, bordered disabled"
              options={PLANS}
              className="w-full max-w-sm"
              data-fidelity="disabled"
            />
          </div>
          <div className="flex flex-col gap-3">
            <ColLabel>Error on cards</ColLabel>
            <RadioGroup bordered required error="Select a plan to continue" aria-label="Plan, bordered error" options={PLANS} className="w-full max-w-sm" />
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        hero
        title="States"
        description="The control changes only on selection — no hover or pressed styling, matching Checkbox and Switch. Disabling the whole group fades every control to opacity-50 (the brand fill stays, just faded — the label text keeps its full color); a single item can be disabled inside an otherwise-active group; invalid alone draws the error ring; error also renders a message below."
        code={STATES_CODE}
      >
        <div className="flex w-full flex-wrap items-start gap-16">
          <div className="flex flex-col gap-3">
            <ColLabel>Default (selected)</ColLabel>
            <RadioGroup defaultValue="express" aria-label="Plan, default" options={SHIPPING} data-fidelity="default" />
          </div>

          <div className="flex flex-col gap-3">
            <ColLabel>Disabled (whole group)</ColLabel>
            <RadioGroup disabled defaultValue="express" aria-label="Plan, disabled group" options={SHIPPING} data-fidelity="disabled" />
          </div>

          <div className="flex flex-col gap-3">
            <ColLabel>Per-item disabled</ColLabel>
            <RadioGroup defaultValue="standard" aria-label="Plan, one item disabled" options={SHIPPING.map((s, i) => ({ ...s, disabled: i === 2 }))} />
          </div>

          <div className="flex flex-col gap-3">
            <ColLabel>Selected + disabled item</ColLabel>
            <RadioGroup defaultValue="overnight" aria-label="Plan, disabled selected item" options={SHIPPING.map((s, i) => ({ ...s, disabled: i === 2 }))} />
          </div>

          <div className="flex flex-col gap-3">
            <ColLabel>Invalid (no message)</ColLabel>
            <RadioGroup invalid aria-label="Plan, invalid only" options={SHIPPING} />
          </div>

          <div className="flex flex-col gap-3">
            <ColLabel>Error</ColLabel>
            <RadioGroup required error="Select a plan to continue" aria-label="Plan, error" options={SHIPPING} data-fidelity="error" />
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Focus"
        description="Keyboard focus paints a 2px brand outline offset 2px outside the circle — a true CSS outline (outset), never clipped. Tab into a group, then use the arrow keys to move (roving focus). An invalid group focuses with the error ring."
        code={FOCUS_CODE}
      >
        <div className="flex w-full flex-wrap items-start gap-16">
          <div className="flex flex-col gap-3">
            <ColLabel>Tab to focus</ColLabel>
            <RadioGroup defaultValue="express" aria-label="Shipping, focus demo" options={SHIPPING} data-fidelity="focus" />
          </div>
          <div className="flex flex-col gap-3">
            <ColLabel>Focus · invalid</ColLabel>
            <RadioGroup invalid defaultValue="express" aria-label="Shipping, invalid focus demo" options={SHIPPING} />
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Controlled & forms"
        description="Pass value + onValueChange for the controlled contract (defaultValue is the uncontrolled counterpart). With name, Base UI emits a hidden input, so the selection submits with any native form; required participates in form validation."
        code={CONTROLLED_FORMS_CODE}
      >
        <div className="flex w-full flex-wrap items-start gap-16">
          <ControlledDemo />
          <InFormDemo />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Choose your plan — bordered checkout picker"
        description="The whole API in one one-liner: data-first options with hints and a disabled enterprise tier, bordered cards, controlled value, required + name form wiring, and the Field error contract — submit with nothing selected to flip the error on; picking a card turns its border brand."
        code={CHECKOUT_CODE}
      >
        <PlanCheckoutDemo />
      </ExampleBlock>

      <ExampleBlock
        title="Grouped options"
        description="Pass nested { label, options } entries to render titled clusters — each group gets a non-interactive heading, and every entry is the same { value, label, hint?, disabled? } shape. Selection is still single across the whole group."
      >
        <RadioGroup
          defaultValue="pro"
          aria-label="Subscription plan, grouped"
          className="w-full max-w-sm"
          options={[
            {
              label: "Individual",
              options: [
                { value: "starter", label: "Starter", hint: "For individuals getting started." },
                { value: "pro", label: "Pro", hint: "For growing teams that need more room to scale." },
              ],
            },
            {
              label: "Organization",
              options: [{ value: "enterprise", label: "Enterprise", hint: "Advanced controls, SSO, and priority support.", disabled: true }],
            },
          ]}
        />
      </ExampleBlock>

      <ExampleBlock
        title="Edge cases"
        description="Empty selection (nothing checked yet), many options, a horizontal row that wraps when it runs out of width, and an option whose label + hint are long enough to wrap onto multiple lines."
        code={EDGE_CASES_CODE}
      >
        <div className="flex w-full flex-col gap-8">
          <div className="flex flex-col gap-3">
            <ColLabel>Nothing selected</ColLabel>
            <RadioGroup aria-label="Plan, nothing selected" options={SHIPPING} />
          </div>

          <div className="flex flex-col gap-3">
            <ColLabel>Many items</ColLabel>
            <RadioGroup defaultValue="brand" aria-label="Accent color" options={SWATCHES} />
          </div>

          <div className="flex flex-col gap-3">
            <ColLabel>Horizontal wrap (constrained width)</ColLabel>
            <RadioGroup orientation="horizontal" defaultValue="brand" aria-label="Accent color, wrapping" options={SWATCHES} className="max-w-xs" />
          </div>

          <div className="flex flex-col gap-3">
            <ColLabel>Long label + long hint</ColLabel>
            <RadioGroup
              defaultValue="long"
              aria-label="Long content"
              className="max-w-sm"
              options={[
                {
                  value: "long",
                  label: "A deliberately long option label that keeps going to prove it wraps cleanly onto a second line within a constrained group width",
                  hint: "And an equally long hint underneath that also needs to wrap across several lines without breaking the control's top alignment.",
                },
                { value: "short", label: "Short option", hint: "Short hint." },
              ]}
            />
          </div>
        </div>
      </ExampleBlock>
    </div>
  );
}
