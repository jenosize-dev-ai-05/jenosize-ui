import { Mail, Search } from "lucide-react";
import * as React from "react";

import { Input, type InputSize } from "../../src";
import { CodeBlock } from "../ui/CodeBlock";
import { ControlPanel } from "../ui/controls/ControlPanel";
import { ControlSelect } from "../ui/controls/ControlSelect";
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

const TYPE_OPTIONS = [
  { value: "text", label: "text" },
  { value: "email", label: "email" },
  { value: "password", label: "password" },
  { value: "number", label: "number" },
] as const;

type InputType = (typeof TYPE_OPTIONS)[number]["value"];

type Cfg = {
  size: InputSize;
  type: InputType;
  leadingIcon: boolean;
  required: boolean;
  invalid: boolean;
  disabled: boolean;
  readOnly: boolean;
};

const PLACEHOLDER: Record<InputType, string> = {
  text: "Olivia Rhye",
  email: "jane@acme.com",
  password: "••••••••",
  number: "0",
};

function buildCode(c: Cfg): string {
  const p = ['label="Email"', `type="${c.type}"`, `placeholder="${PLACEHOLDER[c.type]}"`];
  if (c.size !== "md") p.push(`size="${c.size}"`);
  if (c.leadingIcon) p.push("leadingIcon={<Mail />}");
  if (c.required) p.push("required");
  if (c.invalid) p.push('error="Enter a valid email"');
  if (c.disabled) p.push("disabled");
  if (c.readOnly) p.push("readOnly");
  return `<Input\n${p.map((s) => `  ${s}`).join("\n")}\n/>`;
}

function InputPlayground() {
  const [cfg, setCfg] = React.useState<Cfg>({
    size: "md",
    type: "text",
    leadingIcon: false,
    required: false,
    invalid: false,
    disabled: false,
    readOnly: false,
  });
  function set<K extends keyof Cfg>(key: K, value: Cfg[K]) {
    setCfg((c) => ({ ...c, [key]: value }));
  }

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h3 className="text-lg font-semibold text-fg">Input playground</h3>
        <p className="text-sm text-fg-muted">Configure one input and copy the code.</p>
      </div>

      <div className="grid gap-6 rounded-xl border border-border bg-bg-subtle p-6 sm:grid-cols-[minmax(0,1fr)_280px]">
        <div className="flex min-h-[160px] items-center justify-center rounded-lg border border-border bg-bg p-6">
          <Input
            size={cfg.size}
            type={cfg.type}
            label="Email"
            placeholder={PLACEHOLDER[cfg.type]}
            leadingIcon={cfg.leadingIcon ? <Mail /> : undefined}
            required={cfg.required}
            error={cfg.invalid ? "Enter a valid email" : undefined}
            disabled={cfg.disabled}
            readOnly={cfg.readOnly}
            fullWidth
          />
        </div>

        <ControlPanel>
          <Field label="Size">
            <SegmentedControl aria-label="Size" value={cfg.size} options={SIZE_OPTIONS} onChange={(v) => set("size", v)} />
          </Field>
          <ControlSelect label="Type" value={cfg.type} options={TYPE_OPTIONS} onChange={(v) => set("type", v)} />
          <ControlToggle label="Leading icon" checked={cfg.leadingIcon} onChange={(v) => set("leadingIcon", v)} />
          <ControlToggle label="Required" checked={cfg.required} onChange={(v) => set("required", v)} />
          <ControlToggle label="Error" checked={cfg.invalid} onChange={(v) => set("invalid", v)} />
          <ControlToggle label="Disabled" checked={cfg.disabled} onChange={(v) => set("disabled", v)} />
          <ControlToggle label="Read-only" checked={cfg.readOnly} onChange={(v) => set("readOnly", v)} />
        </ControlPanel>
      </div>

      <CodeBlock code={buildCode(cfg)} />
    </section>
  );
}

export function InputPage() {
  return (
    <div className="flex flex-col gap-12">
      <PageHeader
        title="Input"
        description="A Field-based text input: three sizes, label + hint + error wiring, required indicator, password reveal, icon/text affixes, and disabled/read-only states."
        importLine={'import { Input } from "jenosizeui"'}
      />

      <InputPlayground />

      <ExampleBlock title="Sizes" description="sm (h-9) · md (h-10, default) · lg (h-11). Text steps sm → md/lg; radius steps to lg at the lg size.">
        <div className="flex w-full max-w-sm flex-col gap-4">
          {(["sm", "md", "lg"] as const).map((s) => (
            <Input key={s} size={s} label={`Size ${s}`} placeholder="Placeholder" fullWidth data-fidelity={s === "md" ? "default" : undefined} />
          ))}
        </div>
      </ExampleBlock>

      <ExampleBlock title="Types" description="The fixed allow-list: text · email · password (reveal toggle) · number (native stepper).">
        <div className="flex w-full max-w-sm flex-col gap-4">
          <Input type="text" label="Text" placeholder="Olivia Rhye" fullWidth />
          <Input type="email" label="Email" placeholder="jane@acme.com" fullWidth />
          <Input type="password" label="Password" placeholder="••••••••" fullWidth />
          <Input type="number" label="Quantity" placeholder="0" fullWidth />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Label, hint & required"
        description="Field.Label + Field.Description, auto-associated. required adds a brand asterisk; omit the label only with an aria-label."
      >
        <div className="flex w-full max-w-sm flex-col gap-4">
          <Input label="Email" hint="We'll never share it." placeholder="jane@acme.com" fullWidth />
          <Input label="Workspace name" required placeholder="acme" fullWidth />
          <Input aria-label="Search" leadingIcon={<Search />} placeholder="Label-less (aria-label)" fullWidth />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Affixes"
        description="One slot per side: leading/trailing icons or static text prefix/suffix. Icons scale with size and are decorative."
      >
        <div className="flex w-full max-w-sm flex-col gap-4">
          <Input label="Search" leadingIcon={<Search />} placeholder="Search…" fullWidth />
          <Input label="Email" trailingIcon={<Mail />} placeholder="jane@acme.com" fullWidth />
          <Input label="Price" prefix="$" suffix="USD" placeholder="0.00" fullWidth />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="States"
        description="Click any field to see the 2px brand focus ring (red in the error state). Disabled fades the whole control; read-only stays readable but locked."
      >
        <div className="flex w-full max-w-sm flex-col gap-4">
          <Input label="Default" placeholder="Click to focus" fullWidth />
          <Input label="Disabled" placeholder="jane@acme.com" disabled fullWidth />
          <Input label="Read-only" defaultValue="read-only-value" readOnly fullWidth />
          <Input label="Invalid (no message)" defaultValue="bad value" invalid fullWidth />
          <Input label="Error (with message)" error="Enter a valid email" defaultValue="not-an-email" fullWidth />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Edge cases"
        description="Overflowing value/placeholder clip to the control width; long labels wrap; fullWidth stretches while the default hugs its container."
      >
        <div className="flex w-full max-w-sm flex-col gap-4">
          <Input label="Very long value" defaultValue="supercalifragilisticexpialidocious-no-spaces-at-all-keeps-going-and-going" fullWidth />
          <Input label="Long placeholder" placeholder="A very long placeholder that runs past the visible width of the control" fullWidth />
          <Input label="A deliberately long label that wraps onto a second line to prove the layout holds" placeholder="…" fullWidth />
          <Input label="Auto width (no fullWidth)" placeholder="hugs its content box" />
        </div>
      </ExampleBlock>
    </div>
  );
}
