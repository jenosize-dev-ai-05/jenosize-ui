import * as React from "react";

import { RadioGroup, type RadioGroupSize, type RadioGroupOrientation } from "../../src";
import { CodeBlock } from "../ui/CodeBlock";
import { ControlPanel } from "../ui/controls/ControlPanel";
import { ControlToggle } from "../ui/controls/ControlToggle";
import { Field } from "../ui/controls/Field";
import { SegmentedControl } from "../ui/controls/SegmentedControl";
import { ExampleBlock } from "../ui/ExampleBlock";
import { PageHeader } from "../ui/PageHeader";

/* ---------------------------------------------------------------- shared data */

/** The canonical option set: label + secondary description. */
const PLANS = [
  { value: "starter", label: "Starter", description: "For individuals getting started." },
  { value: "pro", label: "Pro", description: "For growing teams that need more room to scale." },
  { value: "enterprise", label: "Enterprise", description: "Advanced controls, SSO, and priority support." },
] as const;

/** Short, description-less options — good for a horizontal row. */
const SHIPPING = [
  { value: "standard", label: "Standard" },
  { value: "express", label: "Express" },
  { value: "overnight", label: "Overnight" },
] as const;

/** A longer list, used to prove many items and wrapping behave. */
const SWATCHES = [
  { value: "gray", label: "Gray" },
  { value: "brand", label: "Brand" },
  { value: "success", label: "Success" },
  { value: "warning", label: "Warning" },
  { value: "error", label: "Error" },
  { value: "blue", label: "Blue" },
  { value: "purple", label: "Purple" },
  { value: "pink", label: "Pink" },
] as const;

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
  required: boolean;
  error: boolean;
  value: string;
};

function buildRadioCode(c: Cfg): string {
  const p: string[] = ['aria-label="Subscription plan"', `defaultValue="${c.value}"`];
  if (c.size !== "md") p.push(`size="${c.size}"`);
  if (c.orientation !== "vertical") p.push(`orientation="${c.orientation}"`);
  if (c.disabled) p.push("disabled");
  if (c.required) p.push("required");
  if (c.error) p.push('error="Select a plan to continue"');
  const open = `<RadioGroup\n${p.map((s) => `  ${s}`).join("\n")}\n>`;
  const rows = PLANS.map((pl) => `  <RadioGroup.Item value="${pl.value}" label="${pl.label}" description="${pl.description}" />`).join("\n");
  return `${open}\n${rows}\n</RadioGroup>`;
}

function RadioPlayground() {
  const [cfg, setCfg] = React.useState<Cfg>({
    size: "md",
    orientation: "vertical",
    disabled: false,
    required: false,
    error: false,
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
            aria-label="Subscription plan"
            value={cfg.value}
            onValueChange={(v) => set("value", v)}
            size={cfg.size}
            orientation={cfg.orientation}
            disabled={cfg.disabled}
            required={cfg.required}
            error={cfg.error ? "Select a plan to continue" : undefined}
          >
            {PLANS.map((p) => (
              <RadioGroup.Item key={p.value} value={p.value} label={p.label} description={p.description} />
            ))}
          </RadioGroup>
        </div>

        <ControlPanel>
          <Field label="Size">
            <SegmentedControl aria-label="Size" value={cfg.size} options={SIZE_OPTIONS} onChange={(v) => set("size", v)} />
          </Field>
          <Field label="Orientation">
            <SegmentedControl aria-label="Orientation" value={cfg.orientation} options={ORIENTATION_OPTIONS} onChange={(v) => set("orientation", v)} />
          </Field>
          <ControlToggle label="Disabled (whole group)" checked={cfg.disabled} onChange={(v) => set("disabled", v)} />
          <ControlToggle label="Required" checked={cfg.required} onChange={(v) => set("required", v)} />
          <ControlToggle label="Error" checked={cfg.error} onChange={(v) => set("error", v)} />
        </ControlPanel>
      </div>

      <CodeBlock code={buildRadioCode(cfg)} />
    </section>
  );
}

/* ---------------------------------------------------------------- page */

export function RadioPage() {
  return (
    <div className="flex flex-col gap-12">
      <PageHeader
        title="Radio group"
        description="A single-select group built on Base UI Radio: two sizes, vertical or horizontal layout, optional per-item descriptions, group/per-item disabling, and Field-wired error state — selection is always brand."
        importLine={'import { RadioGroup } from "jenosizeui"'}
      />

      <RadioPlayground />

      <ExampleBlock
        title="Sizes"
        description="sm (16px control, xs description) · md (20px control, sm description — the default). Label text stays sm in both."
      >
        <div className="flex w-full flex-wrap items-start gap-16">
          <div className="flex flex-col gap-3">
            <ColLabel>sm</ColLabel>
            <RadioGroup size="sm" defaultValue="pro" aria-label="Plan, small">
              {PLANS.map((p) => (
                <RadioGroup.Item key={p.value} value={p.value} label={p.label} description={p.description} />
              ))}
            </RadioGroup>
          </div>
          <div className="flex flex-col gap-3">
            <ColLabel>md (default)</ColLabel>
            <RadioGroup size="md" defaultValue="pro" aria-label="Plan, medium" data-fidelity="default">
              {PLANS.map((p) => (
                <RadioGroup.Item key={p.value} value={p.value} label={p.label} description={p.description} />
              ))}
            </RadioGroup>
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Orientation"
        description="vertical stacks options in a column (gap-3, the default); horizontal lays short options in a wrapping row (gap-x-6)."
      >
        <div className="flex w-full flex-col gap-8">
          <div className="flex flex-col gap-3">
            <ColLabel>vertical (default)</ColLabel>
            <RadioGroup defaultValue="express" aria-label="Shipping speed, vertical">
              {SHIPPING.map((s) => (
                <RadioGroup.Item key={s.value} value={s.value} label={s.label} />
              ))}
            </RadioGroup>
          </div>
          <div className="flex flex-col gap-3">
            <ColLabel>horizontal</ColLabel>
            <RadioGroup orientation="horizontal" defaultValue="express" aria-label="Shipping speed, horizontal">
              {SHIPPING.map((s) => (
                <RadioGroup.Item key={s.value} value={s.value} label={s.label} />
              ))}
            </RadioGroup>
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="With descriptions"
        description="A description renders as muted secondary text under the label and is linked to the control via aria-describedby. The control top-aligns to the label."
      >
        <RadioGroup defaultValue="pro" aria-label="Subscription plan with descriptions" className="w-full max-w-sm">
          {PLANS.map((p) => (
            <RadioGroup.Item key={p.value} value={p.value} label={p.label} description={p.description} />
          ))}
        </RadioGroup>
      </ExampleBlock>

      <ExampleBlock
        title="Checked vs. unchecked"
        description="Selected fills brand with a white dot and a seamless brand rim; unselected is a bg circle with a strong border. Hover an unselected option to see the brand-soft fill."
      >
        <div className="flex w-full flex-wrap items-start gap-16">
          <div className="flex flex-col gap-3">
            <ColLabel>Pro selected</ColLabel>
            <RadioGroup defaultValue="pro" aria-label="Plan, pro selected" data-fidelity="checked">
              {PLANS.map((p) => (
                <RadioGroup.Item key={p.value} value={p.value} label={p.label} />
              ))}
            </RadioGroup>
          </div>
          <div className="flex flex-col gap-3">
            <ColLabel>Nothing selected</ColLabel>
            <RadioGroup aria-label="Plan, nothing selected">
              {PLANS.map((p) => (
                <RadioGroup.Item key={p.value} value={p.value} label={p.label} />
              ))}
            </RadioGroup>
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="States"
        description="Disabling the whole group fades every control to opacity-50 (the brand fill stays, just faded); a single item can be disabled inside an otherwise-active group; error draws a red border + error focus ring with a message below."
      >
        <div className="flex w-full flex-wrap items-start gap-16">
          <div className="flex flex-col gap-3">
            <ColLabel>Default</ColLabel>
            <RadioGroup defaultValue="pro" aria-label="Plan, default" data-fidelity="default">
              {PLANS.map((p) => (
                <RadioGroup.Item key={p.value} value={p.value} label={p.label} />
              ))}
            </RadioGroup>
          </div>

          <div className="flex flex-col gap-3">
            <ColLabel>Disabled (whole group)</ColLabel>
            <RadioGroup disabled defaultValue="pro" aria-label="Plan, disabled group" data-fidelity="disabled">
              {PLANS.map((p) => (
                <RadioGroup.Item key={p.value} value={p.value} label={p.label} />
              ))}
            </RadioGroup>
          </div>

          <div className="flex flex-col gap-3">
            <ColLabel>Per-item disabled</ColLabel>
            <RadioGroup defaultValue="starter" aria-label="Plan, one item disabled">
              <RadioGroup.Item value="starter" label="Starter" />
              <RadioGroup.Item value="pro" label="Pro" />
              <RadioGroup.Item value="enterprise" label="Enterprise" disabled />
            </RadioGroup>
          </div>

          <div className="flex flex-col gap-3">
            <ColLabel>Selected + disabled item</ColLabel>
            <RadioGroup defaultValue="enterprise" aria-label="Plan, disabled selected item">
              <RadioGroup.Item value="starter" label="Starter" />
              <RadioGroup.Item value="pro" label="Pro" />
              <RadioGroup.Item value="enterprise" label="Enterprise" disabled />
            </RadioGroup>
          </div>

          <div className="flex flex-col gap-3">
            <ColLabel>Error</ColLabel>
            <RadioGroup required error="Select a plan to continue" aria-label="Plan, error" data-fidelity="error">
              {PLANS.map((p) => (
                <RadioGroup.Item key={p.value} value={p.value} label={p.label} />
              ))}
            </RadioGroup>
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Invalid without a message"
        description="invalid alone draws the error border + error focus ring on the controls; pass error instead to also render a message below."
      >
        <RadioGroup invalid aria-label="Plan, invalid only" className="w-full max-w-sm">
          {PLANS.map((p) => (
            <RadioGroup.Item key={p.value} value={p.value} label={p.label} description={p.description} />
          ))}
        </RadioGroup>
      </ExampleBlock>

      <ExampleBlock
        title="Edge cases"
        description="Many options, a horizontal row that wraps when it runs out of width, and an option whose label + description are long enough to wrap onto multiple lines."
      >
        <div className="flex w-full flex-col gap-8">
          <div className="flex flex-col gap-3">
            <ColLabel>Many items</ColLabel>
            <RadioGroup defaultValue="brand" aria-label="Accent color">
              {SWATCHES.map((s) => (
                <RadioGroup.Item key={s.value} value={s.value} label={s.label} />
              ))}
            </RadioGroup>
          </div>

          <div className="flex flex-col gap-3">
            <ColLabel>Horizontal wrap (constrained width)</ColLabel>
            <RadioGroup orientation="horizontal" defaultValue="brand" aria-label="Accent color, wrapping" className="max-w-xs">
              {SWATCHES.map((s) => (
                <RadioGroup.Item key={s.value} value={s.value} label={s.label} />
              ))}
            </RadioGroup>
          </div>

          <div className="flex flex-col gap-3">
            <ColLabel>Long label + long description</ColLabel>
            <RadioGroup defaultValue="long" aria-label="Long content" className="max-w-sm">
              <RadioGroup.Item
                value="long"
                label="A deliberately long option label that keeps going to prove it wraps cleanly onto a second line within a constrained group width"
                description="And an equally long description underneath that also needs to wrap across several lines without breaking the control's top alignment."
              />
              <RadioGroup.Item value="short" label="Short option" description="Short description." />
            </RadioGroup>
          </div>
        </div>
      </ExampleBlock>
    </div>
  );
}
