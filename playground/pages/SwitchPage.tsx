import * as React from "react";

import { Switch, type SwitchSize } from "../../src";
import { CodeBlock } from "../ui/CodeBlock";
import { ControlPanel } from "../ui/controls/ControlPanel";
import { ControlTextInput } from "../ui/controls/ControlTextInput";
import { ControlToggle } from "../ui/controls/ControlToggle";
import { Field } from "../ui/controls/Field";
import { SegmentedControl } from "../ui/controls/SegmentedControl";
import { ExampleBlock } from "../ui/ExampleBlock";
import { PageHeader } from "../ui/PageHeader";

/* ---------------------------------------------------------------- shared data */

const SIZE_OPTIONS = [
  { value: "sm", label: "sm" },
  { value: "md", label: "md" },
] as const;

/* ---------------------------------------------------------------- playground */

type Cfg = {
  size: SwitchSize;
  label: string;
  checked: boolean;
  disabled: boolean;
};

function buildSwitchCode(c: Cfg): string {
  const p: string[] = [];
  if (c.size !== "md") p.push(`size="${c.size}"`);
  if (c.label) p.push(`label="${c.label}"`);
  else p.push(`aria-label="Toggle setting"`);
  p.push("checked={checked}", "onCheckedChange={setChecked}");
  if (c.disabled) p.push("disabled");
  return `<Switch\n${p.map((s) => `  ${s}`).join("\n")}\n/>`;
}

function SwitchPlayground() {
  const [cfg, setCfg] = React.useState<Cfg>({
    size: "md",
    label: "Enable notifications",
    checked: true,
    disabled: false,
  });

  function set<K extends keyof Cfg>(key: K, value: Cfg[K]) {
    setCfg((c) => ({ ...c, [key]: value }));
  }

  const preview = (
    <Switch
      size={cfg.size}
      label={cfg.label || undefined}
      aria-label={cfg.label ? undefined : "Toggle setting"}
      checked={cfg.checked}
      onCheckedChange={(checked) => set("checked", checked)}
      disabled={cfg.disabled}
    />
  );

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h3 className="text-lg font-semibold text-fg">Switch playground</h3>
        <p className="text-sm text-fg-muted">Configure one switch and copy the code. The preview is controlled — click it or use the panel.</p>
      </div>

      <div className="grid gap-6 rounded-xl border border-border bg-bg-subtle p-6 sm:grid-cols-[minmax(0,1fr)_280px]">
        <div className="flex min-h-[160px] items-center justify-center rounded-lg border border-border bg-bg p-6">{preview}</div>

        <ControlPanel>
          <Field label="Size">
            <SegmentedControl aria-label="Size" value={cfg.size} options={SIZE_OPTIONS} onChange={(v) => set("size", v)} />
          </Field>
          <ControlTextInput label="Label" value={cfg.label} onChange={(v) => set("label", v)} placeholder="Leave blank for a standalone switch" />
          <ControlToggle label="Checked" checked={cfg.checked} onChange={(v) => set("checked", v)} />
          <ControlToggle label="Disabled" checked={cfg.disabled} onChange={(v) => set("disabled", v)} />
        </ControlPanel>
      </div>

      <CodeBlock code={buildSwitchCode(cfg)} />
    </section>
  );
}

/* ---------------------------------------------------------------- settings row */

/** A settings-style row: a label + description on the left, a standalone switch on the
 *  right wired to the visible title via `aria-labelledby`. */
function SettingRow({ title, description, defaultChecked = false }: { title: string; description: string; defaultChecked?: boolean }) {
  const titleId = React.useId();
  const [on, setOn] = React.useState(defaultChecked);
  return (
    <div className="flex items-start justify-between gap-6 py-4">
      <div className="flex flex-col gap-0.5">
        <span id={titleId} className="text-sm font-medium text-fg">
          {title}
        </span>
        <span className="text-sm text-fg-muted">{description}</span>
      </div>
      <Switch checked={on} onCheckedChange={setOn} aria-labelledby={titleId} className="mt-0.5" />
    </div>
  );
}

/* ---------------------------------------------------------------- page */

export function SwitchPage() {
  return (
    <div className="flex flex-col gap-12">
      <PageHeader
        title="Switch"
        description="A binary on/off toggle with a sliding thumb, fixed brand fill, two sizes, and an optional clickable inline label. Behavior and a11y come from Base UI; the visuals are ours."
        importLine={'import { Switch } from "jenosizeui"'}
      />

      <SwitchPlayground />

      <ExampleBlock title="Sizes" description="Two sizes only: sm (20×36px track / 16px thumb) and md (24×44px track / 20px thumb, default).">
        <div className="flex flex-wrap items-center gap-8">
          <Switch size="sm" label="Small" defaultChecked />
          <Switch size="md" label="Medium (default)" defaultChecked data-fidelity="default" />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="With & without label"
        description="A label renders to the right of the track and is clickable to toggle. Omit it and pass an aria-label for a standalone switch."
      >
        <div className="flex flex-wrap items-center gap-8">
          <Switch label="Enable notifications" defaultChecked />
          <Switch aria-label="Standalone toggle" defaultChecked />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Checked states"
        description="Off (data-unchecked) parks the thumb left; on (data-checked) slides it right over the brand fill. Both sizes."
      >
        <div className="flex flex-col gap-6">
          <div className="flex flex-wrap items-center gap-8">
            <Switch size="sm" label="Off" data-fidelity="off" />
            <Switch size="sm" label="On" defaultChecked data-fidelity="on" />
          </div>
          <div className="flex flex-wrap items-center gap-8">
            <Switch size="md" label="Off" data-fidelity="off" />
            <Switch size="md" label="On" defaultChecked data-fidelity="on" />
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Hover & focus"
        description="Hover darkens the track; Tab to a switch to see the 2px brand focus-visible ring at a 2px offset. No ring on mouse press."
      >
        <div className="flex flex-wrap items-center gap-8">
          <Switch label="Hover / focus me" />
          <Switch label="Hover / focus me (on)" defaultChecked />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Disabled"
        description="The whole control fades to 50% with a not-allowed cursor and the label dims; the off/on track colors are preserved. Disabled in both states."
      >
        <div className="flex flex-wrap items-center gap-8">
          <Switch label="Disabled off" disabled data-fidelity="disabled" />
          <Switch label="Disabled on" disabled defaultChecked data-fidelity="disabled" />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Settings rows"
        description="The common pattern: a title + description on the left and a standalone switch on the right, wired via aria-labelledby. Each row toggles independently."
      >
        <div className="w-full max-w-lg divide-y divide-border rounded-lg border border-border bg-bg px-4">
          <SettingRow title="Email notifications" description="Get notified when someone mentions you or replies." defaultChecked />
          <SettingRow title="Push notifications" description="Receive push alerts on your devices." />
          <SettingRow title="Weekly digest" description="A Monday summary of activity from the past week." defaultChecked />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Edge cases"
        description="A long label wraps within a width-constrained row while the track stays fixed and top-aligned; the standalone switch needs no extra width."
      >
        <div className="flex flex-col gap-6">
          <div className="w-full max-w-xs rounded-lg border border-border bg-bg p-4">
            <Switch
              label="Send me product update emails, security alerts, and occasional tips about getting the most out of the platform"
              defaultChecked
              className="items-start"
            />
          </div>
          <Switch aria-label="Standalone, no label" />
        </div>
      </ExampleBlock>
    </div>
  );
}
