import * as React from "react";

import { Button, Switch, type SwitchSize } from "../../src";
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
  hint: string;
  checked: boolean;
  disabled: boolean;
  bordered: boolean;
  required: boolean;
};

function buildSwitchCode(c: Cfg): string {
  const p: string[] = [];
  if (c.size !== "md") p.push(`size="${c.size}"`);
  if (c.label) p.push(`label="${c.label}"`);
  else p.push(`aria-label="Toggle setting"`);
  if (c.hint) p.push(`hint="${c.hint}"`);
  p.push("checked={checked}", "onCheckedChange={setChecked}");
  if (c.bordered) p.push("bordered");
  if (c.required) p.push("required");
  if (c.disabled) p.push("disabled");
  return `<Switch\n${p.map((s) => `  ${s}`).join("\n")}\n/>`;
}

function SwitchPlayground() {
  const [cfg, setCfg] = React.useState<Cfg>({
    size: "md",
    label: "Enable notifications",
    hint: "You'll get a nudge when someone replies.",
    checked: true,
    disabled: false,
    bordered: false,
    required: false,
  });

  function set<K extends keyof Cfg>(key: K, value: Cfg[K]) {
    setCfg((c) => ({ ...c, [key]: value }));
  }

  const preview = (
    <Switch
      size={cfg.size}
      label={cfg.label || undefined}
      hint={cfg.hint || undefined}
      aria-label={cfg.label ? undefined : "Toggle setting"}
      checked={cfg.checked}
      onCheckedChange={(checked) => set("checked", checked)}
      bordered={cfg.bordered}
      required={cfg.required}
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
          <ControlTextInput label="Hint" value={cfg.hint} onChange={(v) => set("hint", v)} placeholder="Optional supporting text under the label" />
          <ControlToggle label="Checked" checked={cfg.checked} onChange={(v) => set("checked", v)} />
          <ControlToggle label="Bordered (card)" checked={cfg.bordered} onChange={(v) => set("bordered", v)} />
          <ControlToggle label="Required (form)" checked={cfg.required} onChange={(v) => set("required", v)} />
          <ControlToggle label="Disabled" checked={cfg.disabled} onChange={(v) => set("disabled", v)} />
        </ControlPanel>
      </div>

      <CodeBlock code={buildSwitchCode(cfg)} />
    </section>
  );
}

/* ---------------------------------------------------------------- in a form */

function FormDemo() {
  const [entries, setEntries] = React.useState<string | null>(null);

  return (
    <form
      className="flex w-full max-w-md flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const pairs = [...data].map(([k, v]) => `${k}=${String(v)}`);
        setEntries(pairs.length > 0 ? pairs.join("  ") : "(no entries — every switch is off)");
      }}
    >
      <Switch name="marketing" value="yes" label="Marketing emails" hint="Submits marketing=yes while on; omitted while off." defaultChecked />
      <Switch name="digest" value="weekly" label="Weekly digest" hint="Off by default — toggle it on and re-submit." />
      <Switch name="terms" value="accepted" required label="Accept the terms" hint="Required — the browser blocks submit while this is off." />
      <div>
        <Button type="submit" size="sm">
          Submit
        </Button>
      </div>
      <output className="rounded-lg border border-border bg-bg-subtle px-3 py-2 font-mono text-xs text-fg-secondary">
        FormData: {entries ?? "— submit to inspect —"}
      </output>
    </form>
  );
}

function ControlledPair() {
  const [checked, setChecked] = React.useState(false);
  const [lastEvent, setLastEvent] = React.useState("—");

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start gap-12">
        <Switch label="Uncontrolled" hint="defaultChecked — the switch owns its state." defaultChecked />
        <Switch
          label="Controlled"
          hint="checked + onCheckedChange — you own the state."
          checked={checked}
          onCheckedChange={(next, event) => {
            setChecked(next);
            setLastEvent(event.type);
          }}
        />
      </div>
      <p className="font-mono text-xs text-fg-muted">
        controlled checked = {String(checked)} · last native event = {lastEvent}
      </p>
    </div>
  );
}

/* -------------------------------------------------- notification preferences */

/** A settings-style row: a title + description on the left, a standalone switch on
 *  the right wired to the visible title via `aria-labelledby`. */
function PrefRow({
  title,
  description,
  size = "sm",
  disabled = false,
  locked = false,
  defaultChecked = false,
}: {
  title: string;
  description: string;
  size?: SwitchSize;
  disabled?: boolean;
  /** Permanently on + disabled (e.g. mandated by the org). */
  locked?: boolean;
  defaultChecked?: boolean;
}) {
  const titleId = React.useId();
  const [on, setOn] = React.useState(defaultChecked || locked);

  return (
    <div className="flex items-start justify-between gap-6 py-4">
      <div className="flex flex-col gap-0.5">
        <span id={titleId} className="text-sm font-medium text-fg">
          {title}
        </span>
        <span className="text-sm text-fg-muted">{description}</span>
      </div>
      <Switch size={size} checked={on} onCheckedChange={setOn} aria-labelledby={titleId} disabled={disabled || locked} className="mt-0.5" />
    </div>
  );
}

function NotificationPreferences() {
  const [enabled, setEnabled] = React.useState(true);

  return (
    <div className="flex w-full max-w-lg flex-col gap-4">
      <div className="rounded-xl border border-border bg-bg px-4">
        {/* Master switch — controls (disables) the child rows below. */}
        <div className="flex items-start justify-between gap-6 border-b border-border py-4">
          <div className="flex flex-col gap-0.5">
            <span className="text-md font-semibold text-fg">Notifications</span>
            <span className="text-sm text-fg-muted">Turn the master switch off to pause everything below.</span>
          </div>
          <Switch size="md" checked={enabled} onCheckedChange={setEnabled} aria-label="Enable notifications" className="mt-0.5" />
        </div>

        <div className="divide-y divide-border">
          <PrefRow title="Email replies" description="Get an email when someone replies to you." disabled={!enabled} defaultChecked />
          <PrefRow title="Push alerts" description="Receive push alerts on your devices." disabled={!enabled} />
          <PrefRow title="Weekly digest" description="A Monday summary of activity from the past week." disabled={!enabled} defaultChecked />
          <PrefRow title="Security alerts — always on" description="Required by your organization." locked />
        </div>
      </div>

      {/* Bordered upsell option beneath the panel — brand-border card when checked. */}
      <Switch bordered label="Early access features" hint="Try new features before everyone else. Opt out anytime." />
    </div>
  );
}

/* ---------------------------------------------------------------- shown source */

const GLANCE_CODE = `{/* off — thumb parked left, no fill */}
<Switch label="Off" />

{/* on — brand fill, thumb slid right */}
<Switch label="On" defaultChecked />

{/* disabled off — pill fades to 50%, label keeps its color */}
<Switch label="Disabled off" disabled />

{/* disabled on — faded brand fill */}
<Switch label="Disabled on" defaultChecked disabled />`;

const SIZES_CODE = `<Switch size="sm" label="Small" defaultChecked />

<Switch size="md" label="Medium (default)" defaultChecked />`;

const LABEL_HINT_CODE = `{/* label to the right of the track — the whole row toggles */}
<Switch label="Enable notifications" defaultChecked />

{/* no label — pass aria-label for a standalone switch */}
<Switch aria-label="Standalone toggle" defaultChecked />

{/* label + hint, sm — text-sm, hint tight under the label */}
<Switch size="sm" label="Email notifications" hint="Get a nudge when someone replies." defaultChecked />

{/* label + hint, md — text-md with a 2px gap */}
<Switch size="md" label="Email notifications" hint="Get a nudge when someone replies." defaultChecked />

{/* off, with a hint */}
<Switch size="md" label="Push notifications" hint="Currently off — turn it on to receive push alerts on your devices." />`;

const CHECKED_CODE = `{/* sm — off (thumb left) then on (thumb right over the brand fill) */}
<Switch size="sm" label="Off" />
<Switch size="sm" label="On" defaultChecked />

{/* md — same */}
<Switch size="md" label="Off" />
<Switch size="md" label="On" defaultChecked />`;

const HOVER_FOCUS_CODE = `{/* off — hover darkens the track; Tab shows the 2px brand focus-visible ring */}
<Switch label="Hover / focus me" />

{/* on — same states over the brand fill */}
<Switch label="Hover / focus me (on)" defaultChecked />`;

const DISABLED_CODE = `{/* disabled off — pill at 50%, not-allowed cursor, label keeps its color */}
<Switch label="Disabled off" disabled />

{/* disabled on — faded brand track preserved */}
<Switch label="Disabled on" disabled defaultChecked />`;

const BORDERED_CODE = `{/* on — the card border turns brand when checked */}
<Switch bordered size="md" label="Email notifications" hint="Get a nudge when someone replies." defaultChecked />

{/* off — neutral border */}
<Switch bordered size="md" label="Push notifications" hint="Receive push alerts on your devices." />

{/* sm bordered card */}
<Switch bordered size="sm" label="Weekly digest" hint="A Monday summary of last week." defaultChecked />

{/* disabled on — only the pill fades */}
<Switch bordered size="md" label="Locked setting" hint="You don't have permission to change this." disabled defaultChecked />`;

const FORM_CODE = `{/* Native form submission — name+value submitted while on, omitted while off; \`required\` blocks submit until on */}
<form onSubmit={handleSubmit}>
  <Switch name="marketing" value="yes" label="Marketing emails" hint="Submits marketing=yes while on; omitted while off." defaultChecked />
  <Switch name="digest" value="weekly" label="Weekly digest" hint="Off by default — toggle it on and re-submit." />
  <Switch name="terms" value="accepted" required label="Accept the terms" hint="Required — the browser blocks submit while this is off." />
  <Button type="submit" size="sm">Submit</Button>
</form>

{/* Uncontrolled — the switch owns its state */}
<Switch label="Uncontrolled" hint="defaultChecked — the switch owns its state." defaultChecked />

{/* Controlled — you own the state; onCheckedChange forwards the native event as its 2nd arg */}
const [checked, setChecked] = React.useState(false);
<Switch
  label="Controlled"
  hint="checked + onCheckedChange — you own the state."
  checked={checked}
  onCheckedChange={(next, event) => {
    setChecked(next);
    console.log(event.type); // "click" / "keydown" …
  }}
/>`;

const EDGE_CODE = `{/* long label wraps within a width-constrained row; the track stays fixed + top-aligned */}
<div className="w-full max-w-xs rounded-lg border border-border bg-bg p-4">
  <Switch
    label="Send me product update emails, security alerts, and occasional tips about getting the most out of the platform"
    hint="You can unsubscribe at any time from the footer of any email."
    defaultChecked
  />
</div>

{/* same, bordered — the card grows with the text while the track stays pinned top-right */}
<div className="w-full max-w-xs">
  <Switch
    bordered
    label="Automatically archive conversations that have been inactive for more than thirty days across every workspace"
    hint="The card grows with the text while the track stays pinned top-right; the border still turns brand when checked."
    defaultChecked
  />
</div>

{/* hint-only — aria-label names the control; the whole row still toggles */}
<Switch aria-label="Data sharing" hint="Anonymous usage statistics only." />`;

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

      <ExampleBlock
        hero
        title="States at a glance"
        description="The distinct looks in one row: off, on (brand fill, thumb right), and disabled in both positions."
        code={GLANCE_CODE}
      >
        <div className="flex flex-wrap items-center gap-8">
          <Switch label="Off" />
          <Switch label="On" defaultChecked />
          <Switch label="Disabled off" disabled />
          <Switch label="Disabled on" defaultChecked disabled />
        </div>
      </ExampleBlock>

      <ExampleBlock title="Sizes" description="Two sizes only: sm (20×36px track / 16px thumb) and md (24×44px track / 20px thumb, default)." code={SIZES_CODE}>
        <div className="flex flex-wrap items-center gap-8">
          <Switch size="sm" label="Small" defaultChecked />
          <Switch size="md" label="Medium (default)" defaultChecked data-fidelity="default" />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Label & hint"
        description="A label renders to the right of the track; a hint renders as a second line under it. The whole row is one label, so clicking any of the text (hint included) toggles. Text and gaps scale with size: sm uses text-sm with the hint tight under the label; md uses text-md with a 2px gap. Omit both and pass an aria-label for a standalone switch."
        code={LABEL_HINT_CODE}
      >
        <div className="flex flex-col gap-8">
          <div className="flex flex-wrap items-center gap-8">
            <Switch label="Enable notifications" defaultChecked />
            <Switch aria-label="Standalone toggle" defaultChecked />
          </div>
          <div className="flex flex-wrap items-start gap-12">
            <Switch size="sm" label="Email notifications" hint="Get a nudge when someone replies." defaultChecked />
            <Switch size="md" label="Email notifications" hint="Get a nudge when someone replies." defaultChecked />
          </div>
          <Switch size="md" label="Push notifications" hint="Currently off — turn it on to receive push alerts on your devices." />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Checked & unchecked"
        description="Off (data-unchecked) parks the thumb left; on (data-checked) slides it right over the brand fill. Both sizes."
        code={CHECKED_CODE}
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
        code={HOVER_FOCUS_CODE}
      >
        <div className="flex flex-wrap items-center gap-8">
          <Switch label="Hover / focus me" />
          <Switch label="Hover / focus me (on)" defaultChecked />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Disabled"
        description="Only the pill fades to 50% with a not-allowed cursor; the label keeps its full color (matching Untitled UI) and the off/on track colors are preserved. Disabled in both states."
        code={DISABLED_CODE}
      >
        <div className="flex flex-wrap items-center gap-8">
          <Switch label="Disabled off" disabled data-fidelity="disabled" />
          <Switch label="Disabled on" disabled defaultChecked data-fidelity="disabled" />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Bordered (card)"
        description="With `bordered`, the switch + text sit in a full-width card whose border turns brand when checked. Pair with a label/hint. Shown off, on, and disabled, in both sizes."
        code={BORDERED_CODE}
      >
        <div className="flex w-full max-w-lg flex-col gap-4">
          <Switch bordered size="md" label="Email notifications" hint="Get a nudge when someone replies." defaultChecked data-fidelity="on" />
          <Switch bordered size="md" label="Push notifications" hint="Receive push alerts on your devices." />
          <Switch bordered size="sm" label="Weekly digest" hint="A Monday summary of last week." defaultChecked />
          <Switch bordered size="md" label="Locked setting" hint="You don't have permission to change this." disabled defaultChecked data-fidelity="disabled" />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="In a form"
        description="Base UI renders a hidden input, so a Switch participates in native form submission: name + value are submitted while on and omitted while off, and `required` blocks submit until the switch is on. Below the form: the controlled vs uncontrolled call shapes — onCheckedChange also forwards the native event as its second argument."
        code={FORM_CODE}
      >
        <div className="flex flex-col gap-10">
          <FormDemo />
          <ControlledPair />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Notification preferences panel"
        description="A realistic settings composition: a master md switch that disables the sm child rows when off (controlled composition), title + description rows wired via aria-labelledby, one permanently locked row (disabled + on — only the pill fades), and a bordered upsell card beneath the panel."
      >
        <NotificationPreferences />
      </ExampleBlock>

      <ExampleBlock
        title="Edge cases"
        description="A long label wraps within a width-constrained row while the track stays fixed and top-aligned — plain and bordered; a hint-only switch (aria-label for the name) still renders the text column and the whole row still toggles."
        code={EDGE_CODE}
      >
        <div className="flex flex-col gap-6">
          <div className="w-full max-w-xs rounded-lg border border-border bg-bg p-4">
            <Switch
              label="Send me product update emails, security alerts, and occasional tips about getting the most out of the platform"
              hint="You can unsubscribe at any time from the footer of any email."
              defaultChecked
            />
          </div>
          <div className="w-full max-w-xs">
            <Switch
              bordered
              label="Automatically archive conversations that have been inactive for more than thirty days across every workspace"
              hint="The card grows with the text while the track stays pinned top-right; the border still turns brand when checked."
              defaultChecked
            />
          </div>
          <Switch aria-label="Data sharing" hint="Anonymous usage statistics only." />
        </div>
      </ExampleBlock>
    </div>
  );
}
