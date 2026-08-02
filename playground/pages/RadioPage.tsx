import * as React from "react";

import { Button, RadioGroup, type OptionGroup, type RadioGroupOrientation, type RadioGroupSize, type RadioOption } from "../../src";
import { CodeBlock } from "../ui/CodeBlock";
import { ControlPanel } from "../ui/controls/ControlPanel";
import { ControlSelect } from "../ui/controls/ControlSelect";
import { ControlToggle } from "../ui/controls/ControlToggle";
import { Field } from "../ui/controls/Field";
import { SegmentedControl } from "../ui/controls/SegmentedControl";
import { ExampleBlock } from "../ui/ExampleBlock";
import { PageHeader } from "../ui/PageHeader";

/* ================================================================= shared data */

const SIZE_OPTIONS = [
  { value: "md", label: "md" },
  { value: "lg", label: "lg" },
] as const;

const ORIENTATION_OPTIONS = [
  { value: "vertical", label: "Vertical" },
  { value: "horizontal", label: "Horizontal" },
] as const;

/** The canonical option set — `{ value, label, hint? }`, the whole public API. */
const PLANS: RadioOption[] = [
  { value: "starter", label: "Starter", hint: "For individuals getting started." },
  { value: "pro", label: "Pro", hint: "For growing teams that need more room to scale." },
  { value: "enterprise", label: "Enterprise", hint: "Advanced controls, SSO, and priority support." },
];

/** The same plans as titled clusters — the nested `{ label, options }` shape. */
const GROUPED_PLANS: OptionGroup<RadioOption>[] = [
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
];

/** The billing story: priced labels, feature hints, and a sales-only tier disabled in the DATA. */
const BILLING_PLANS: RadioOption[] = [
  { value: "starter", label: "Starter · $10/mo", hint: "10 projects, 2 GB storage, community support." },
  { value: "pro", label: "Pro · $32/mo", hint: "Unlimited projects, SSO, and priority email support." },
  { value: "enterprise", label: "Enterprise · contact sales", hint: "Custom limits, audit logs, and a dedicated CSM.", disabled: true },
];

/** The settings story: a mutually-exclusive preference with explanatory hints. */
const DIGEST: RadioOption[] = [
  { value: "realtime", label: "Real time", hint: "Email me the moment something happens." },
  { value: "daily", label: "Daily digest", hint: "One summary every morning at 9:00." },
  { value: "weekly", label: "Weekly digest", hint: "One summary every Monday." },
  { value: "off", label: "Off", hint: "Nothing by email — I'll check the in-app inbox." },
];

/** Same settings choice with the hints stripped — the `hint` control's OFF state. */
const DIGEST_PLAIN: RadioOption[] = DIGEST.map((o) => ({ value: o.value, label: o.label }));

/** Short, hint-less options — the shape a horizontal row is for. */
const SHIPPING: RadioOption[] = [
  { value: "standard", label: "Standard" },
  { value: "express", label: "Express" },
  { value: "overnight", label: "Overnight" },
];

/** A longer list, for the quantity / wrapping cases. */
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

/** One deliberately over-long option next to a short one — the wrap case. */
const LONG_CONTENT: RadioOption[] = [
  {
    value: "long",
    label: "A deliberately long option label that keeps going to prove it wraps cleanly onto a second line within a constrained group width",
    hint: "And an equally long hint underneath that also needs to wrap across several lines without breaking the control's top alignment.",
  },
  { value: "short", label: "Short option", hint: "Short hint." },
];

/* ============================================================ snippet serializers */
/* Every shown snippet INLINES its own data: a reader can copy it and run it, and no snippet
 * points at a page-local const (AGENTS §9, gated by `pnpm snippet:check`). These serializers
 * take the SAME array the preview renders from, so the code can never drift from the preview. */

function optionLine(o: RadioOption, indent: string): string {
  const parts = [`value: "${o.value}"`, `label: "${o.label}"`];
  if (o.hint) parts.push(`hint: "${o.hint}"`);
  if (o.disabled) parts.push("disabled: true");
  if (o.className) parts.push(`className: "${o.className}"`);
  return `${indent}{ ${parts.join(", ")} },`;
}

/** `const options = [ … ]` for a flat list. */
function optionsSource(options: RadioOption[]): string {
  return ["const options = [", ...options.map((o) => optionLine(o, "  ")), "];"].join("\n");
}

/** `const options = [ { label, options: [ … ] } ]` for titled clusters. */
function groupedOptionsSource(groups: OptionGroup<RadioOption>[]): string {
  const inner = " ".repeat(6);
  const blocks = groups.map((g) =>
    ["  {", `    label: "${g.label}",`, "    options: [", ...g.options.map((o) => optionLine(o, inner)), "    ],", "  },"].join("\n")
  );
  return ["const options = [", ...blocks, "];"].join("\n");
}

/** `<RadioGroup … />` from a prop list, one prop per line. */
function radioGroupSource(props: string[]): string {
  return `<RadioGroup\n${props.map((s) => `  ${s}`).join("\n")}\n/>`;
}

/* ================================================================= page scaffolds */

/** Section heading that opens each locked section (Stories · behavioral · reference). */
function Category({ title, description }: { title: string; description?: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1 border-t border-border pt-10">
      <h2 className="text-xl font-semibold text-fg">{title}</h2>
      {description ? <p className="text-sm text-fg-muted">{description}</p> : null}
    </div>
  );
}

/** Shared shell so every behavioral/story playground reads as ONE thing: a live preview + the
 *  controls that drive it (+ a note/code footer). Takes `controls` as a prop, so `pnpm play:check`
 *  treats it as a scaffold — the concrete playground supplies its own code footer. */
function StoryPlayground({
  title,
  description,
  preview,
  controls,
  footer,
}: {
  title: string;
  description: React.ReactNode;
  preview: React.ReactNode;
  controls: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h3 className="text-lg font-semibold text-fg">{title}</h3>
        <p className="text-sm text-fg-muted">{description}</p>
      </div>
      <div className="grid gap-6 rounded-xl border border-border bg-bg-subtle p-6 sm:grid-cols-[minmax(0,1fr)_280px]">
        <div className="flex min-h-[220px] items-center justify-center rounded-lg border border-border bg-bg p-6">{preview}</div>
        <ControlPanel>{controls}</ControlPanel>
      </div>
      {footer}
    </section>
  );
}

/** A small column label above a reference example group. */
function ColLabel({ children }: { children: React.ReactNode }) {
  return <span className="font-sans text-sm font-medium text-fg-muted">{children}</span>;
}

/** The reset button shape the behavioral playgrounds share (a plain control, not a library Button —
 *  it drives the demo, it is not part of what's being documented). */
const RESET_BUTTON_CLASS = "rounded-lg border border-border bg-bg px-3 py-2 text-sm font-semibold text-fg-secondary transition-colors hover:bg-bg-muted";

/* ============================================================ 1 · KITCHEN-SINK */

type Cfg = {
  size: RadioGroupSize;
  orientation: RadioGroupOrientation;
  grouped: boolean;
  bordered: boolean;
  showLabel: boolean;
  hint: boolean;
  tooltip: boolean;
  tooltipDescription: boolean;
  required: boolean;
  hideRequiredIndicator: boolean;
  invalid: boolean;
  error: boolean;
  disabled: boolean;
  value: string;
};

function buildRadioCode(c: Cfg): string {
  const p: string[] = [c.showLabel ? 'label="Subscription plan"' : 'aria-label="Subscription plan"', `defaultValue="${c.value}"`];
  if (c.size !== "md") p.push(`size="${c.size}"`);
  if (c.orientation !== "vertical") p.push(`orientation="${c.orientation}"`);
  if (c.showLabel && c.tooltip) {
    p.push('tooltip="Not sure which plan?"');
    if (c.tooltipDescription) p.push('tooltipDescription="You can change this anytime in billing."');
  }
  if (c.hint) p.push('hint="You can switch plans anytime."');
  if (c.bordered) p.push("bordered");
  if (c.disabled) p.push("disabled");
  if (c.required) p.push("required");
  if (c.required && c.hideRequiredIndicator) p.push("hideRequiredIndicator");
  if (c.invalid && !c.error) p.push("invalid");
  if (c.error) p.push('error="Select a plan to continue"');
  p.push("options={options}");
  const data = c.grouped ? groupedOptionsSource(GROUPED_PLANS) : optionsSource(PLANS);
  return `${data}\n\n${radioGroupSource(p)}`;
}

function RadioPlayground() {
  const [cfg, setCfg] = React.useState<Cfg>({
    size: "md",
    orientation: "vertical",
    grouped: false,
    bordered: false,
    showLabel: true,
    hint: false,
    tooltip: false,
    tooltipDescription: false,
    required: false,
    hideRequiredIndicator: false,
    invalid: false,
    error: false,
    disabled: false,
    value: "pro",
  });

  function set<K extends keyof Cfg>(key: K, value: Cfg[K]) {
    setCfg((c) => ({ ...c, [key]: value }));
  }

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h3 className="text-lg font-semibold text-fg">Radio group playground</h3>
        <p className="text-sm text-fg-muted">Configure one group, click an option to select it, and copy the code — every prop is a control.</p>
      </div>

      <div className="grid gap-6 rounded-xl border border-border bg-bg-subtle p-6 sm:grid-cols-[minmax(0,1fr)_280px]">
        <div className="flex min-h-[220px] items-center justify-center rounded-lg border border-border bg-bg p-6">
          <RadioGroup
            label={cfg.showLabel ? "Subscription plan" : undefined}
            aria-label={cfg.showLabel ? undefined : "Subscription plan"}
            value={cfg.value}
            onValueChange={(v) => set("value", v)}
            size={cfg.size}
            orientation={cfg.orientation}
            tooltip={cfg.showLabel && cfg.tooltip ? "Not sure which plan?" : undefined}
            tooltipDescription={cfg.showLabel && cfg.tooltip && cfg.tooltipDescription ? "You can change this anytime in billing." : undefined}
            hint={cfg.hint ? "You can switch plans anytime." : undefined}
            bordered={cfg.bordered}
            disabled={cfg.disabled}
            required={cfg.required}
            hideRequiredIndicator={cfg.required && cfg.hideRequiredIndicator}
            invalid={cfg.invalid}
            error={cfg.error ? "Select a plan to continue" : undefined}
            options={cfg.grouped ? GROUPED_PLANS : PLANS}
            className="w-full max-w-sm"
          />
        </div>

        <ControlPanel>
          <Field label="Size">
            <SegmentedControl aria-label="Size" value={cfg.size} options={SIZE_OPTIONS} onChange={(v) => set("size", v)} />
          </Field>
          <Field label="Orientation">
            <SegmentedControl aria-label="Orientation" value={cfg.orientation} options={ORIENTATION_OPTIONS} onChange={(v) => set("orientation", v)} />
          </Field>
          <ControlToggle label="Grouped options" checked={cfg.grouped} onChange={(v) => set("grouped", v)} />
          <ControlToggle label="Bordered (cards)" checked={cfg.bordered} onChange={(v) => set("bordered", v)} />
          <ControlToggle label="Visible label" checked={cfg.showLabel} onChange={(v) => set("showLabel", v)} />
          <ControlToggle label="Hint" checked={cfg.hint} onChange={(v) => set("hint", v)} />
          <ControlToggle label="Tooltip (needs label)" checked={cfg.tooltip} onChange={(v) => set("tooltip", v)} />
          {cfg.tooltip ? <ControlToggle label="Tooltip description" checked={cfg.tooltipDescription} onChange={(v) => set("tooltipDescription", v)} /> : null}
          <ControlToggle label="Required" checked={cfg.required} onChange={(v) => set("required", v)} />
          {cfg.required ? (
            <ControlToggle label="Hide required indicator" checked={cfg.hideRequiredIndicator} onChange={(v) => set("hideRequiredIndicator", v)} />
          ) : null}
          <ControlToggle label="Invalid" checked={cfg.invalid} onChange={(v) => set("invalid", v)} />
          <ControlToggle label="Error message" checked={cfg.error} onChange={(v) => set("error", v)} />
          <ControlToggle label="Disabled (whole group)" checked={cfg.disabled} onChange={(v) => set("disabled", v)} />
        </ControlPanel>
      </div>

      <CodeBlock code={buildRadioCode(cfg)} />
    </section>
  );
}

/* ============================================================ 2 · STORIES — real context */

/* ---- Plan picker (the hero) — bordered cards doing their actual job ---- */

const PLAN_PICKER_CODE = `${optionsSource(BILLING_PLANS)}

function UpgradePanel() {
  const [plan, setPlan] = React.useState("");
  const [submitted, setSubmitted] = React.useState(false);
  const selected = options.find((o) => o.value === plan);

  return (
    // noValidate hands submit to onSubmit so our Field.Error renders — without it the
    // required group fires the native bubble and blocks submit entirely.
    <form noValidate onSubmit={(e) => { e.preventDefault(); setSubmitted(true); }} className="…card…">
      <div>
        <h4>Upgrade your workspace</h4>
        <p>Pick the plan that fits your team. Change or cancel anytime.</p>
      </div>

      {/* one data-first call renders all three cards — hints, the disabled tier, and the error */}
      <RadioGroup
        label="Plan"
        required
        bordered
        name="plan"
        options={options}
        value={plan}
        onValueChange={(v) => { setPlan(v); setSubmitted(false); }}
        error={submitted && !plan ? "Select a plan to continue" : undefined}
      />

      <div>
        <p>{selected ? \`\${selected.label} · billed monthly\` : "No plan selected yet"}</p>
        <Button type="submit" size="sm">Continue</Button>
      </div>
    </form>
  );
}`;

function UpgradePanel() {
  const [plan, setPlan] = React.useState("");
  const [submitted, setSubmitted] = React.useState(false);
  const [confirmed, setConfirmed] = React.useState(false);

  const selected = BILLING_PLANS.find((o) => o.value === plan);

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        setSubmitted(true);
        setConfirmed(Boolean(plan));
      }}
      className="flex w-full max-w-md flex-col gap-5 rounded-xl border border-border bg-bg p-6 shadow-xs"
    >
      <div className="flex flex-col gap-1">
        <h4 className="text-lg font-semibold text-fg">Upgrade your workspace</h4>
        <p className="text-sm text-fg-muted">Pick the plan that fits your team. Change or cancel anytime.</p>
      </div>

      <RadioGroup
        label="Plan"
        required
        bordered
        name="plan"
        options={BILLING_PLANS}
        value={plan}
        onValueChange={(v) => {
          setPlan(v);
          setSubmitted(false);
          setConfirmed(false);
        }}
        error={submitted && !plan ? "Select a plan to continue" : undefined}
      />

      <div className="flex items-center justify-between gap-4">
        <p className="text-sm text-fg-muted">{selected ? `${selected.label} · billed monthly` : "No plan selected yet"}</p>
        <Button type="submit" size="sm">
          Continue
        </Button>
      </div>
      {confirmed && selected ? <p className="text-sm text-fg-success">Plan updated — you’re on {selected.label}.</p> : null}
    </form>
  );
}

/* ---- Settings choice (mini-playground) — the same data-first call inside a settings card ---- */

type SettingsCfg = { size: RadioGroupSize; bordered: boolean; hint: boolean };

function buildSettingsCode(c: SettingsCfg, options: RadioOption[]): string {
  const p = ['label="Email frequency"'];
  if (c.size !== "md") p.push(`size="${c.size}"`);
  if (c.bordered) p.push("bordered");
  p.push("options={options}", "value={value}", "onValueChange={setValue}");
  return `${optionsSource(options)}\n\n${radioGroupSource(p)}`;
}

function SettingsPlayground() {
  const [cfg, setCfg] = React.useState<SettingsCfg>({ size: "md", bordered: false, hint: true });
  const [value, setValue] = React.useState("daily");
  // ONE array drives both the preview and the shown code, so the two can never drift.
  const options = cfg.hint ? DIGEST : DIGEST_PLAIN;

  return (
    <StoryPlayground
      title="Settings choice"
      description="The other half of what a radio group is for: a mutually-exclusive setting. Same one-line data-first call — only the presentation changes. Per-option hints carry the explanation, so the setting needs no surrounding prose."
      preview={
        <div className="flex w-full max-w-md flex-col gap-5 rounded-xl border border-border bg-bg p-6 shadow-xs">
          <div className="flex flex-col gap-1">
            <h4 className="text-md font-semibold text-fg">Notifications</h4>
            <p className="text-sm text-fg-muted">Choose how often we email you about workspace activity.</p>
          </div>
          <RadioGroup label="Email frequency" size={cfg.size} bordered={cfg.bordered} options={options} value={value} onValueChange={setValue} />
        </div>
      }
      controls={
        <>
          <Field label="Size">
            <SegmentedControl aria-label="Size" value={cfg.size} options={SIZE_OPTIONS} onChange={(v) => setCfg((c) => ({ ...c, size: v }))} />
          </Field>
          <ControlToggle label="Bordered (cards)" checked={cfg.bordered} onChange={(v) => setCfg((c) => ({ ...c, bordered: v }))} />
          <ControlToggle label="Per-option hints" checked={cfg.hint} onChange={(v) => setCfg((c) => ({ ...c, hint: v }))} />
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-fg-muted">
            {cfg.bordered
              ? "Bordered turns each option into a card; the selected card's border goes brand with a matching ring — the right weight when the choice is the point of the screen."
              : "Plain rows keep the setting compact — the right weight inside a dense settings list. Selection is the only painted state (no hover, no pressed)."}{" "}
            Current value: <code className="font-mono text-fg">{value}</code>
          </p>
          <CodeBlock code={buildSettingsCode(cfg, options)} />
        </div>
      }
    />
  );
}

/* ============================================================ 3 · BEHAVIORAL (the rubric) */

/* ---- Error in a real form — the Field validity contract ---- */

type ValidationCfg = { required: boolean; hint: boolean; bordered: boolean };

function buildValidationCode(c: ValidationCfg, options: RadioOption[]): string {
  const p = ['label="Delivery speed"', 'name="shipping"'];
  if (c.required) p.push("required");
  if (c.bordered) p.push("bordered");
  if (c.hint) p.push('hint="Estimates exclude weekends and public holidays."');
  p.push(
    "options={options}",
    "value={value}",
    "onValueChange={(v) => { setValue(v); setSubmitted(false); }}",
    'error={submitted && !value ? "Choose a delivery speed to continue" : undefined}'
  );
  return `${optionsSource(options)}

{/* noValidate so our Field.Error renders instead of the native validation bubble */}
<form noValidate onSubmit={(e) => { e.preventDefault(); setSubmitted(true); }}>
${radioGroupSource(p)
  .split("\n")
  .map((l) => `  ${l}`)
  .join("\n")}
  <Button type="submit" fullWidth>Place order</Button>
</form>`;
}

function ValidationPlayground() {
  const [cfg, setCfg] = React.useState<ValidationCfg>({ required: true, hint: true, bordered: false });
  const [value, setValue] = React.useState("");
  const [submitted, setSubmitted] = React.useState(true);

  const error = submitted && !value ? "Choose a delivery speed to continue" : undefined;

  return (
    <StoryPlayground
      title="Error in a form"
      description="The rule the whole Field family shares, inside a live form: a non-empty error implies invalid — every control gets the red ring, the group's required * turns red, and the message replaces the hint. Pick an option to watch the contract release; submit with nothing selected to bring it back."
      preview={
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            setSubmitted(true);
          }}
          className="flex w-full max-w-sm flex-col gap-4"
        >
          <RadioGroup
            label="Delivery speed"
            name="shipping"
            required={cfg.required}
            bordered={cfg.bordered}
            hint={cfg.hint ? "Estimates exclude weekends and public holidays." : undefined}
            options={SHIPPING}
            value={value}
            onValueChange={(v) => {
              setValue(v);
              setSubmitted(false);
            }}
            error={error}
          />
          <Button type="submit" fullWidth>
            Place order
          </Button>
        </form>
      }
      controls={
        <>
          <ControlToggle label="Required (show *)" checked={cfg.required} onChange={(v) => setCfg((c) => ({ ...c, required: v }))} />
          <ControlToggle label="Hint" checked={cfg.hint} onChange={(v) => setCfg((c) => ({ ...c, hint: v }))} />
          <ControlToggle label="Bordered (cards)" checked={cfg.bordered} onChange={(v) => setCfg((c) => ({ ...c, bordered: v }))} />
          <button
            type="button"
            onClick={() => {
              setValue("");
              setSubmitted(true);
            }}
            className={RESET_BUTTON_CLASS}
          >
            Clear selection &amp; submit
          </button>
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-fg-muted">
            {error
              ? cfg.hint
                ? "error is non-empty → the group is invalid: red rings on every control, a red required *, and the message REPLACES the hint."
                : "error is non-empty → the group is invalid: red rings on every control and a red required *."
              : "A value is selected, so there is no error — the rings return to their resting colour and the hint comes back."}
          </p>
          <CodeBlock code={buildValidationCode(cfg, SHIPPING)} />
        </div>
      }
    />
  );
}

/* ---- Disabled — three different scopes, one prop channel each ---- */

type DisabledCase = "none" | "group" | "item" | "selected";

const DISABLED_OPTIONS = [
  { value: "none", label: "Nothing disabled" },
  { value: "group", label: "Whole group (disabled prop)" },
  { value: "item", label: "One option (data)" },
  { value: "selected", label: "The SELECTED option" },
] as const;

const DISABLED_NOTE: Record<DisabledCase, string> = {
  none: "The resting state — every control is interactive and the selection is the only painted state.",
  group:
    "The group-level `disabled` prop fades every control to opacity-50 with a not-allowed cursor. The LABEL and hint text keep their resting colours (Untitled UI fades only the control), and the whole group drops out of the tab order.",
  item: "A single entry carries `disabled: true` in the DATA — there is no per-item prop to reach for. The disabled control dims, is skipped by the arrow keys, and the rest of the group stays fully interactive.",
  selected:
    "A disabled option that IS the current selection still renders its brand fill — just faded. This is the state a server-side downgrade leaves behind, so it has to read as “chosen, but locked”, not as “empty”.",
};

/** The option list for each case — the SAME array the code-gen serializes. */
function disabledOptions(c: DisabledCase): RadioOption[] {
  if (c === "item" || c === "selected") return SHIPPING.map((o) => (o.value === "overnight" ? { ...o, disabled: true } : o));
  return SHIPPING;
}

function buildDisabledCode(c: DisabledCase, options: RadioOption[]): string {
  const p = ['label="Delivery speed"', `defaultValue="${c === "selected" ? "overnight" : "express"}"`];
  if (c === "group") p.push("disabled");
  p.push("options={options}");
  return `${optionsSource(options)}\n\n${radioGroupSource(p)}`;
}

function DisabledPlayground() {
  const [c, setCase] = React.useState<DisabledCase>("group");
  const options = disabledOptions(c);

  return (
    <StoryPlayground
      title="Disabled"
      description="Two channels, three scopes: the group-level `disabled` prop locks everything at once, while a single option is disabled through its DATA (`disabled: true`) — including the awkward case where the locked option is the one already selected."
      preview={
        <div className="w-full max-w-sm" key={c}>
          <RadioGroup label="Delivery speed" defaultValue={c === "selected" ? "overnight" : "express"} disabled={c === "group"} options={options} />
        </div>
      }
      controls={<ControlSelect label="Scope" value={c} options={DISABLED_OPTIONS} onChange={(v) => setCase(v)} />}
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-fg-muted">{DISABLED_NOTE[c]}</p>
          <CodeBlock code={buildDisabledCode(c, options)} />
        </div>
      }
    />
  );
}

/* ---- Keyboard — one tab stop, arrows move AND select ---- */

type KeyboardCfg = { orientation: RadioGroupOrientation; bordered: boolean };

function buildKeyboardCode(c: KeyboardCfg, options: RadioOption[]): string {
  const p = ['label="Accent colour"'];
  if (c.orientation !== "vertical") p.push(`orientation="${c.orientation}"`);
  if (c.bordered) p.push("bordered");
  p.push("options={options}", "value={value}", "onValueChange={setValue}");
  return `${optionsSource(options)}

{/* No keyboard props to wire — the roving-focus behaviour comes from Base UI's RadioGroup */}
${radioGroupSource(p)}`;
}

function KeyboardPlayground() {
  const [cfg, setCfg] = React.useState<KeyboardCfg>({ orientation: "vertical", bordered: false });
  const [value, setValue] = React.useState("brand");
  const options = SWATCHES.slice(0, 4);

  return (
    <StoryPlayground
      title="Keyboard & roving focus"
      description="A radio group is ONE tab stop, not N. Tab in and focus lands on the selected option (or the first one when nothing is selected); ↑ ↓ ← → move to the previous/next option AND select it as they go, wrapping at both ends. Tab again leaves the whole group. Try it below — the readout follows the focused option."
      preview={
        <div className="flex w-full max-w-sm flex-col gap-4">
          <RadioGroup label="Accent colour" orientation={cfg.orientation} bordered={cfg.bordered} options={options} value={value} onValueChange={setValue} />
          <p className="font-sans text-sm text-fg-muted">
            Selected: <code className="font-mono text-fg">{value || "—"}</code>
          </p>
        </div>
      }
      controls={
        <>
          <Field label="Orientation">
            <SegmentedControl
              aria-label="Orientation"
              value={cfg.orientation}
              options={ORIENTATION_OPTIONS}
              onChange={(v) => setCfg((c) => ({ ...c, orientation: v }))}
            />
          </Field>
          <ControlToggle label="Bordered (cards)" checked={cfg.bordered} onChange={(v) => setCfg((c) => ({ ...c, bordered: v }))} />
          <button type="button" onClick={() => setValue("")} className={RESET_BUTTON_CLASS}>
            Clear selection
          </button>
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-fg-muted">
            {value
              ? "Something is selected, so Tab enters the group directly on that option — the unselected siblings are not tab stops."
              : "Nothing is selected, so Tab enters on the FIRST option; the first arrow press then selects as it moves."}{" "}
            All four arrow keys work in both orientations (the group is arrow-navigable in 2D), and focus paints a 2px brand outline offset outside the circle.
          </p>
          <CodeBlock code={buildKeyboardCode(cfg, options)} />
        </div>
      }
    />
  );
}

/* ---- Overflow & quantity — long content, many options, a wrapping row ---- */

type OverflowCase = "many" | "wrap" | "long";

const OVERFLOW_OPTIONS = [
  { value: "many", label: "Many options" },
  { value: "wrap", label: "Horizontal row, constrained" },
  { value: "long", label: "Long label + long hint" },
] as const;

const OVERFLOW_NOTE: Record<OverflowCase, string> = {
  many: "A radio group has no scroller and no “+N” — every option is always rendered. Past roughly seven entries the vertical rhythm is the cost; that is the point at which a Select is the better control.",
  wrap: "A horizontal group is a wrapping row (gap-x-6 / gap-y-3), so it degrades to two lines rather than overflowing its container. Horizontal only pays off for short, hint-less labels.",
  long: "Label and hint both wrap freely and the control stays top-aligned to the label's cap height — the row never re-centres itself as the text grows.",
};

function overflowOptions(c: OverflowCase): RadioOption[] {
  if (c === "long") return LONG_CONTENT;
  return SWATCHES;
}

/** The `wrap` case needs a narrower box for the row to actually run out of width. */
const overflowWidth = (c: OverflowCase): string => (c === "wrap" ? "w-full max-w-xs" : "w-full max-w-sm");

function buildOverflowCode(c: OverflowCase, bordered: boolean, options: RadioOption[]): string {
  const p = c === "long" ? ['label="Release note"', 'defaultValue="long"'] : ['label="Accent colour"', 'defaultValue="brand"'];
  if (c === "wrap") p.push('orientation="horizontal"');
  if (bordered) p.push("bordered");
  p.push("options={options}", `className="${overflowWidth(c)}"`);
  return `${optionsSource(options)}\n\n${radioGroupSource(p)}`;
}

function OverflowPlayground() {
  const [c, setCase] = React.useState<OverflowCase>("many");
  const [bordered, setBordered] = React.useState(false);
  const options = overflowOptions(c);

  return (
    <StoryPlayground
      title="Overflow & quantity"
      description="Nothing here truncates: the group grows. Long labels wrap, a horizontal row wraps to a second line, and a long list just gets taller — so the failure mode is layout pressure, not clipped text."
      preview={
        <div key={`${c}-${String(bordered)}`} className="flex w-full justify-center">
          <RadioGroup
            label={c === "long" ? "Release note" : "Accent colour"}
            defaultValue={c === "long" ? "long" : "brand"}
            orientation={c === "wrap" ? "horizontal" : "vertical"}
            bordered={bordered}
            options={options}
            className={overflowWidth(c)}
          />
        </div>
      }
      controls={
        <>
          <ControlSelect label="Case" value={c} options={OVERFLOW_OPTIONS} onChange={(v) => setCase(v)} />
          <ControlToggle label="Bordered (cards)" checked={bordered} onChange={setBordered} />
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-fg-muted">
            {OVERFLOW_NOTE[c]}
            {bordered ? " As cards, each option also carries its own padding — the pressure compounds." : ""}
          </p>
          <CodeBlock code={buildOverflowCode(c, bordered, options)} />
        </div>
      }
    />
  );
}

/* ============================================================ 4 · REFERENCE (appendix) */

/* Hand-authored source for the reference blocks: each wraps its examples in ONE layout `<div>`,
 * and the fallback serializer only blank-line-separates TOP-LEVEL siblings — so an auto-serialized
 * Code tab would be a single wall that also leaks the page's own wrappers (AGENTS §9). These
 * strings show the examples themselves, blank-line separated, each named by a short JSX comment
 * (a uniform one-prop grid gets the blank line only, no per-item comment). */

const REF_OPTIONS_CODE = `const shipping = [
  { value: "standard", label: "Standard" },
  { value: "express", label: "Express" },
  { value: "overnight", label: "Overnight" },
];
const plans = [
  { value: "starter", label: "Starter", hint: "For individuals getting started." },
  { value: "pro", label: "Pro", hint: "For growing teams that need more room to scale." },
  { value: "enterprise", label: "Enterprise", hint: "Advanced controls, SSO, and priority support." },
];

{/* value + label — the minimum entry */}
<RadioGroup defaultValue="express" aria-label="Shipping speed" options={shipping} />

{/* hint — muted secondary text under the label, linked via aria-describedby */}
<RadioGroup defaultValue="pro" aria-label="Subscription plan with hints" options={plans} className="max-w-sm" />

{/* disabled — per-option, straight from the data */}
<RadioGroup
  defaultValue="pro"
  aria-label="Plan, enterprise disabled"
  className="max-w-sm"
  options={plans.map((p) => (p.value === "enterprise" ? { ...p, disabled: true } : p))}
/>

{/* className — layout only for one row (here: force a line break in a wrapping row) */}
<RadioGroup
  orientation="horizontal"
  defaultValue="express"
  aria-label="Shipping speed, forced break"
  className="max-w-xs"
  options={shipping.map((s) => (s.value === "overnight" ? { ...s, className: "basis-full" } : s))}
/>`;

const REF_GROUPED_CODE = `const options = [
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
];

{/* nested { label, options } → a non-interactive heading per cluster; selection stays single */}
<RadioGroup defaultValue="pro" aria-label="Subscription plan, grouped" options={options} className="max-w-sm" />

{/* the same clusters as bordered cards */}
<RadioGroup bordered defaultValue="pro" aria-label="Subscription plan, grouped cards" options={options} className="max-w-sm" />`;

const REF_FIELD_CODE = `const plans = [
  { value: "starter", label: "Starter", hint: "For individuals getting started." },
  { value: "pro", label: "Pro", hint: "For growing teams that need more room to scale." },
  { value: "enterprise", label: "Enterprise", hint: "Advanced controls, SSO, and priority support." },
];

{/* label + required asterisk + hint below */}
<RadioGroup label="Subscription plan" required hint="You can switch plans anytime." defaultValue="pro" options={plans} className="max-w-sm" />

{/* hideRequiredIndicator — required semantics, no visible * */}
<RadioGroup label="Subscription plan" required hideRequiredIndicator hint="Still required." defaultValue="pro" options={plans} className="max-w-sm" />

{/* label + help-circle tooltip after the label */}
<RadioGroup
  label="Subscription plan"
  tooltip="Not sure which plan?"
  tooltipDescription="You can change this anytime in billing."
  defaultValue="pro"
  options={plans}
  className="max-w-sm"
/>

{/* no visible label — name the group with aria-label instead */}
<RadioGroup aria-label="Subscription plan" defaultValue="pro" options={plans} className="max-w-sm" />

{/* error replaces the hint */}
<RadioGroup label="Subscription plan" required hint="You can switch plans anytime." error="Select a plan to continue" options={plans} className="max-w-sm" />`;

// Sizes is a uniform one-prop grid → blank-line separation only (no per-example comments).
const REF_SIZES_CODE = `const plans = [
  { value: "starter", label: "Starter", hint: "For individuals getting started." },
  { value: "pro", label: "Pro", hint: "For growing teams that need more room to scale." },
  { value: "enterprise", label: "Enterprise", hint: "Advanced controls, SSO, and priority support." },
];

<RadioGroup defaultValue="pro" aria-label="Plan, default (md)" options={plans} />

<RadioGroup size="lg" defaultValue="pro" aria-label="Plan, large" options={plans} />`;

const REF_ORIENTATION_CODE = `const shipping = [
  { value: "standard", label: "Standard" },
  { value: "express", label: "Express" },
  { value: "overnight", label: "Overnight" },
];

{/* vertical — stacked column (default), gap-4 */}
<RadioGroup defaultValue="express" aria-label="Shipping speed, vertical" options={shipping} />

{/* horizontal — wrapping row, gap-x-6 / gap-y-3 */}
<RadioGroup orientation="horizontal" defaultValue="express" aria-label="Shipping speed, horizontal" options={shipping} />`;

const REF_BORDERED_CODE = `const plans = [
  { value: "starter", label: "Starter", hint: "For individuals getting started." },
  { value: "pro", label: "Pro", hint: "For growing teams that need more room to scale." },
  { value: "enterprise", label: "Enterprise", hint: "Advanced controls, SSO, and priority support." },
];
const shipping = [
  { value: "standard", label: "Standard" },
  { value: "express", label: "Express" },
  { value: "overnight", label: "Overnight" },
];

{/* md (default) · with hints — the selected card's border turns brand with a matching ring */}
<RadioGroup bordered defaultValue="pro" aria-label="Plan, bordered" options={plans} className="w-full max-w-sm" />

{/* lg · labels only — p-4 instead of the default md p-3 */}
<RadioGroup bordered size="lg" defaultValue="express" aria-label="Shipping, bordered" options={shipping} className="w-full max-w-xs" />

{/* disabled group */}
<RadioGroup bordered disabled defaultValue="pro" aria-label="Plan, bordered disabled" options={plans} className="w-full max-w-sm" />

{/* error ring on cards */}
<RadioGroup bordered required error="Select a plan to continue" aria-label="Plan, bordered error" options={plans} className="w-full max-w-sm" />`;

const REF_STATES_CODE = `const shipping = [
  { value: "standard", label: "Standard" },
  { value: "express", label: "Express" },
  { value: "overnight", label: "Overnight" },
];

{/* nothing selected — no defaultValue */}
<RadioGroup aria-label="Plan, nothing selected" options={shipping} />

{/* selected — the only painted state (no hover, no pressed) */}
<RadioGroup defaultValue="express" aria-label="Plan, default" options={shipping} />

{/* disabled whole group — every control fades to opacity-50, label text keeps its colour */}
<RadioGroup disabled defaultValue="express" aria-label="Plan, disabled group" options={shipping} />

{/* per-item disabled — one entry disabled inside an active group */}
<RadioGroup
  defaultValue="standard"
  aria-label="Plan, one item disabled"
  options={shipping.map((s) => (s.value === "overnight" ? { ...s, disabled: true } : s))}
/>

{/* selected + disabled item — the faded brand fill stays */}
<RadioGroup
  defaultValue="overnight"
  aria-label="Plan, disabled selected item"
  options={shipping.map((s) => (s.value === "overnight" ? { ...s, disabled: true } : s))}
/>

{/* invalid alone — error ring, no message */}
<RadioGroup invalid aria-label="Plan, invalid only" options={shipping} />

{/* error — ring + message below (a non-empty error implies invalid) */}
<RadioGroup required error="Select a plan to continue" aria-label="Plan, error" options={shipping} />`;

const REF_FOCUS_CODE = `const shipping = [
  { value: "standard", label: "Standard" },
  { value: "express", label: "Express" },
  { value: "overnight", label: "Overnight" },
];

{/* tab in, then arrow between options (one tab stop, roving focus) */}
<RadioGroup defaultValue="express" aria-label="Shipping, focus demo" options={shipping} />

{/* an invalid group focuses with the error-coloured outline */}
<RadioGroup invalid defaultValue="express" aria-label="Shipping, invalid focus demo" options={shipping} />`;

const REF_CONTROLLED_CODE = `const shipping = [
  { value: "standard", label: "Standard" },
  { value: "express", label: "Express" },
  { value: "overnight", label: "Overnight" },
];

{/* controlled — value + onValueChange drive the selection */}
function ShippingPicker() {
  const [value, setValue] = React.useState("express");
  return <RadioGroup aria-label="Shipping speed, controlled" value={value} onValueChange={setValue} options={shipping} />;
}

{/* in a form — name emits a hidden input, so the selection submits with FormData */}
<form onSubmit={(e) => {
  e.preventDefault();
  const data = new FormData(e.currentTarget);
  console.log(data.get("shipping"));
}}>
  <RadioGroup aria-label="Shipping speed" name="shipping" required defaultValue="express" options={shipping} />
  <Button type="submit" variant="secondary" size="sm">Submit</Button>
</form>`;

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

/* ==================================================================== page */

export function RadioPage() {
  return (
    <div className="flex flex-col gap-12">
      <PageHeader
        title="Radio group"
        description="A single-select group built on Base UI Radio and driven entirely by data: pass options and the whole control renders. Two sizes, vertical or horizontal layout, per-item hints, group/per-item disabling, bordered cards, and Field-wired error state — selection is always brand."
        importLine={'import { RadioGroup } from "jenosizeui"'}
      />

      {/* ============================ KITCHEN-SINK PLAYGROUND ============================ */}
      <RadioPlayground />

      {/* ================================= STORIES ====================================== */}
      <Category
        title="Stories"
        description="RadioGroup doing its actual job — a decision the user has to make, rendered from one options array. Every example below is a single flat call; there are no compound parts to assemble."
      />

      <ExampleBlock
        hero
        title="Choose a plan"
        description="The clearest picture of what a radio group is FOR: an exclusive choice that matters, as bordered cards. One data-first call carries the priced labels, the feature hints, the sales-only tier disabled in the data, and the Field error contract — submit with nothing selected to see it engage."
        code={PLAN_PICKER_CODE}
        align="center"
      >
        <UpgradePanel />
      </ExampleBlock>

      <SettingsPlayground />

      {/* ============================ BEHAVIORAL (the rubric) =========================== */}
      <Category
        title="Under real-world conditions"
        description="The behaviours a variant grid never shows: the validity contract in a live form, the three scopes of disabling, the roving-focus keyboard model, and what happens when the content outgrows the layout. (Media resilience and async loading are N/A — a radio group renders no media and fetches nothing.)"
      />

      <ValidationPlayground />
      <DisabledPlayground />
      <KeyboardPlayground />
      <OverflowPlayground />

      {/* =============================== REFERENCE ====================================== */}
      <Category
        title="Reference"
        description="The exhaustive matrix — every option field, size, orientation, state, and public prop, in light AND dark. Coverage lives here so the stories above can stay focused."
      />

      <ExampleBlock
        title="Options (data-first)"
        description="The canonical — and only — API: each entry renders one item. `value` + `label` are the minimum; `hint` adds muted secondary text (linked via aria-describedby), `disabled` dims and skips the control, and `className` is layout-only for that single row."
        code={REF_OPTIONS_CODE}
      >
        <div className="flex w-full flex-wrap items-start gap-16">
          <div className="flex flex-col gap-3">
            <ColLabel>value + label</ColLabel>
            <RadioGroup defaultValue="express" aria-label="Shipping speed" options={SHIPPING} />
          </div>
          <div className="flex flex-col gap-3">
            <ColLabel>hint</ColLabel>
            <RadioGroup defaultValue="pro" aria-label="Subscription plan with hints" options={PLANS} className="max-w-sm" />
          </div>
          <div className="flex flex-col gap-3">
            <ColLabel>disabled (per option)</ColLabel>
            <RadioGroup
              defaultValue="pro"
              aria-label="Plan, enterprise disabled"
              className="max-w-sm"
              options={PLANS.map((p) => (p.value === "enterprise" ? { ...p, disabled: true } : p))}
            />
          </div>
          <div className="flex flex-col gap-3">
            <ColLabel>className (per option)</ColLabel>
            <RadioGroup
              orientation="horizontal"
              defaultValue="express"
              aria-label="Shipping speed, forced break"
              className="max-w-xs"
              options={SHIPPING.map((s) => (s.value === "overnight" ? { ...s, className: "basis-full" } : s))}
            />
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Grouped options"
        description="Nested `{ label, options }` entries render titled clusters — each group gets a non-interactive heading, every entry keeps the same shape, and selection stays single across the whole control."
        code={REF_GROUPED_CODE}
      >
        <div className="flex w-full flex-wrap items-start gap-16">
          <div className="flex flex-col gap-3">
            <ColLabel>Plain rows</ColLabel>
            <RadioGroup defaultValue="pro" aria-label="Subscription plan, grouped" options={GROUPED_PLANS} className="w-full max-w-sm" />
          </div>
          <div className="flex flex-col gap-3">
            <ColLabel>Bordered cards</ColLabel>
            <RadioGroup bordered defaultValue="pro" aria-label="Subscription plan, grouped cards" options={GROUPED_PLANS} className="w-full max-w-sm" />
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Group label, hint, required & tooltip"
        description="A RadioGroup owns the same field chrome as an Input (shared via the internal FieldGroupFrame): a visible label associated through aria-labelledby — never a <label>, since a group has many controls — plus the required asterisk (suppressible with hideRequiredIndicator), a help-circle tooltip, a hint below, and the hint→error swap. Omit label and pass aria-label for a group with no visible heading."
        code={REF_FIELD_CODE}
      >
        <div className="flex w-full flex-wrap items-start gap-16">
          <div className="flex flex-col gap-3">
            <ColLabel>Label + required + hint</ColLabel>
            <RadioGroup label="Subscription plan" required hint="You can switch plans anytime." defaultValue="pro" options={PLANS} className="max-w-sm" />
          </div>
          <div className="flex flex-col gap-3">
            <ColLabel>hideRequiredIndicator</ColLabel>
            <RadioGroup
              label="Subscription plan"
              required
              hideRequiredIndicator
              hint="Still required."
              defaultValue="pro"
              options={PLANS}
              className="max-w-sm"
            />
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
            <ColLabel>No visible label (aria-label)</ColLabel>
            <RadioGroup aria-label="Subscription plan" defaultValue="pro" options={PLANS} className="max-w-sm" />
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
        description="md (16px control · 14px text — the default) · lg (20px control · 16px text). Both the label and its hint scale with the group size, and the control↔text gap grows from 8px to 12px."
        code={REF_SIZES_CODE}
      >
        <div className="flex w-full flex-wrap items-start gap-16">
          <div className="flex flex-col gap-3">
            <ColLabel>md (default)</ColLabel>
            <RadioGroup defaultValue="pro" aria-label="Plan, default (md)" options={PLANS} />
          </div>
          <div className="flex flex-col gap-3">
            <ColLabel>lg</ColLabel>
            <RadioGroup size="lg" defaultValue="pro" aria-label="Plan, large" options={PLANS} />
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Orientation"
        description="vertical stacks options in a column (the default, gap-4); horizontal lays short options in a wrapping row (gap-x-6 / gap-y-3). Both stay a single tab stop with 2D arrow navigation."
        code={REF_ORIENTATION_CODE}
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
        description="With `bordered`, each item becomes a full-width card (p-3 at the default md, p-4 at lg); the selected card's border turns brand with a matching ring and no background fill. Shown at both sizes, plus a disabled group and the error ring on cards."
        code={REF_BORDERED_CODE}
      >
        <div className="flex w-full flex-wrap items-start gap-16">
          <div className="flex flex-col gap-3">
            <ColLabel>md · with hints</ColLabel>
            <RadioGroup bordered defaultValue="pro" aria-label="Plan, bordered" options={PLANS} className="w-full max-w-sm" />
          </div>
          <div className="flex flex-col gap-3">
            <ColLabel>lg · labels only</ColLabel>
            <RadioGroup bordered size="lg" defaultValue="express" aria-label="Shipping, bordered" options={SHIPPING} className="w-full max-w-xs" />
          </div>
          <div className="flex flex-col gap-3">
            <ColLabel>Disabled group</ColLabel>
            <RadioGroup bordered disabled defaultValue="pro" aria-label="Plan, bordered disabled" options={PLANS} className="w-full max-w-sm" />
          </div>
          <div className="flex flex-col gap-3">
            <ColLabel>Error on cards</ColLabel>
            <RadioGroup bordered required error="Select a plan to continue" aria-label="Plan, bordered error" options={PLANS} className="w-full max-w-sm" />
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="States"
        description="The control changes only on selection — no hover, no pressed styling (matching Checkbox and Switch). Disabling the whole group fades every control to opacity-50 while the label text keeps its colour; a single item can be disabled inside an otherwise-active group; invalid alone draws the error ring; error also renders the message below."
        code={REF_STATES_CODE}
      >
        <div className="flex w-full flex-wrap items-start gap-16">
          <div className="flex flex-col gap-3">
            <ColLabel>Nothing selected</ColLabel>
            <RadioGroup aria-label="Plan, nothing selected" options={SHIPPING} />
          </div>

          <div className="flex flex-col gap-3">
            <ColLabel>Selected</ColLabel>
            <RadioGroup defaultValue="express" aria-label="Plan, default" options={SHIPPING} />
          </div>

          <div className="flex flex-col gap-3">
            <ColLabel>Disabled (whole group)</ColLabel>
            <RadioGroup disabled defaultValue="express" aria-label="Plan, disabled group" options={SHIPPING} />
          </div>

          <div className="flex flex-col gap-3">
            <ColLabel>Per-item disabled</ColLabel>
            <RadioGroup
              defaultValue="standard"
              aria-label="Plan, one item disabled"
              options={SHIPPING.map((s) => (s.value === "overnight" ? { ...s, disabled: true } : s))}
            />
          </div>

          <div className="flex flex-col gap-3">
            <ColLabel>Selected + disabled item</ColLabel>
            <RadioGroup
              defaultValue="overnight"
              aria-label="Plan, disabled selected item"
              options={SHIPPING.map((s) => (s.value === "overnight" ? { ...s, disabled: true } : s))}
            />
          </div>

          <div className="flex flex-col gap-3">
            <ColLabel>Invalid (no message)</ColLabel>
            <RadioGroup invalid aria-label="Plan, invalid only" options={SHIPPING} />
          </div>

          <div className="flex flex-col gap-3">
            <ColLabel>Error</ColLabel>
            <RadioGroup required error="Select a plan to continue" aria-label="Plan, error" options={SHIPPING} />
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Focus"
        description="Keyboard focus paints a 2px brand outline offset 2px outside the circle — a true CSS outline (outset), never clipped. Tab into a group, then use the arrow keys to move (roving focus). An invalid group focuses with the error-coloured outline."
        code={REF_FOCUS_CODE}
      >
        <div className="flex w-full flex-wrap items-start gap-16">
          <div className="flex flex-col gap-3">
            <ColLabel>Tab to focus</ColLabel>
            <RadioGroup defaultValue="express" aria-label="Shipping, focus demo" options={SHIPPING} />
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
        code={REF_CONTROLLED_CODE}
      >
        <div className="flex w-full flex-wrap items-start gap-16">
          <ControlledDemo />
          <InFormDemo />
        </div>
      </ExampleBlock>
    </div>
  );
}
