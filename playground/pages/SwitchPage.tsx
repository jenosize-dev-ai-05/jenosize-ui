import { Check, LoaderCircle, TriangleAlert } from "lucide-react";
import * as React from "react";

import { Button, cn, Switch, type SwitchSize } from "../../src";
import { CodeBlock } from "../ui/CodeBlock";
import { ControlPanel } from "../ui/controls/ControlPanel";
import { ControlSelect } from "../ui/controls/ControlSelect";
import { ControlTextInput } from "../ui/controls/ControlTextInput";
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

/** Shared shell so every story/behavioral playground reads as ONE thing: a live preview + the
 *  controls that drive it (+ a note/code footer). Takes `controls` as a prop, so `pnpm play:check`
 *  treats it as a scaffold — the concrete playground that USES it supplies its own code footer.
 *  Same shape as the Field-family pattern-setter (`InputPage`). */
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
        <div className="flex min-h-[180px] items-center justify-center rounded-lg border border-border bg-bg p-6">{preview}</div>
        <ControlPanel>{controls}</ControlPanel>
      </div>
      {footer}
    </section>
  );
}

/* ============================================================ 1 · KITCHEN-SINK */

type Cfg = {
  size: SwitchSize;
  label: string;
  hint: string;
  checked: boolean;
  bordered: boolean;
  required: boolean;
  disabled: boolean;
  formField: boolean;
};

function buildSwitchCode(c: Cfg): string {
  const p: string[] = [];
  if (c.size !== "md") p.push(`size="${c.size}"`);
  if (c.label) p.push(`label="${c.label}"`);
  else p.push(`aria-label="Toggle setting"`);
  if (c.hint) p.push(`hint="${c.hint}"`);
  if (c.formField) p.push(`name="notifications"`, `value="on"`);
  p.push("checked={checked}", "onCheckedChange={setChecked}");
  if (c.bordered) p.push("bordered");
  if (c.required) p.push("required");
  if (c.disabled) p.push("disabled");
  return `const [checked, setChecked] = React.useState(${c.checked});\n\n<Switch\n${p.map((s) => `  ${s}`).join("\n")}\n/>`;
}

function SwitchPlayground() {
  const [cfg, setCfg] = React.useState<Cfg>({
    size: "md",
    label: "Enable notifications",
    hint: "You'll get a nudge when someone replies.",
    checked: true,
    bordered: false,
    required: false,
    disabled: false,
    formField: false,
  });

  function set<K extends keyof Cfg>(key: K, value: Cfg[K]) {
    setCfg((c) => ({ ...c, [key]: value }));
  }

  return (
    <StoryPlayground
      title="Switch playground"
      description="Every prop on one switch. The preview is controlled — click the row itself or drive it from the panel."
      preview={
        <div className="w-full max-w-sm">
          <Switch
            size={cfg.size}
            label={cfg.label || undefined}
            hint={cfg.hint || undefined}
            aria-label={cfg.label ? undefined : "Toggle setting"}
            name={cfg.formField ? "notifications" : undefined}
            value={cfg.formField ? "on" : undefined}
            checked={cfg.checked}
            onCheckedChange={(checked) => set("checked", checked)}
            bordered={cfg.bordered}
            required={cfg.required}
            disabled={cfg.disabled}
          />
        </div>
      }
      controls={
        <>
          <Field label="Size">
            <SegmentedControl aria-label="Size" value={cfg.size} options={SIZE_OPTIONS} onChange={(v) => set("size", v)} />
          </Field>
          <ControlTextInput label="Label" value={cfg.label} onChange={(v) => set("label", v)} placeholder="Leave blank for a standalone switch" />
          <ControlTextInput label="Hint (supporting text)" value={cfg.hint} onChange={(v) => set("hint", v)} placeholder="Optional second line" />
          <ControlToggle label="Checked" checked={cfg.checked} onChange={(v) => set("checked", v)} />
          <ControlToggle label="Bordered (card)" checked={cfg.bordered} onChange={(v) => set("bordered", v)} />
          <ControlToggle label="Required" checked={cfg.required} onChange={(v) => set("required", v)} />
          <ControlToggle label="Disabled" checked={cfg.disabled} onChange={(v) => set("disabled", v)} />
          <ControlToggle label="Form field (name + value)" checked={cfg.formField} onChange={(v) => set("formField", v)} />
        </>
      }
      footer={<CodeBlock code={buildSwitchCode(cfg)} />}
    />
  );
}

/* ================================================================= 2 · STORIES */

/* ---- Notification settings — the settings toggle list (the hero) ---- */

type PrefKey = "email" | "push" | "digest";

/** A settings-list row: a title + description on the left, a standalone switch on the right
 *  wired to the visible title via `aria-labelledby`. */
function SettingRow({
  title,
  description,
  checked,
  onCheckedChange,
  disabled = false,
}: {
  title: string;
  description: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
}) {
  const titleId = React.useId();
  return (
    <div className="flex items-start justify-between gap-6 py-4">
      <div className="flex flex-col gap-0.5">
        <span id={titleId} className="text-sm font-medium text-fg">
          {title}
        </span>
        <span className="text-sm text-fg-muted">{description}</span>
      </div>
      <Switch checked={checked} onCheckedChange={onCheckedChange} disabled={disabled} aria-labelledby={titleId} className="mt-0.5" />
    </div>
  );
}

function NotificationSettings() {
  const [enabled, setEnabled] = React.useState(true);
  const [prefs, setPrefs] = React.useState<Record<PrefKey, boolean>>({ email: true, push: false, digest: true });
  const setPref = (key: PrefKey) => (checked: boolean) => setPrefs((p) => ({ ...p, [key]: checked }));

  return (
    <div className="flex w-full max-w-lg flex-col gap-4">
      <div className="rounded-xl border border-border bg-bg px-4">
        {/* Master switch — one step up (lg) from the default-md rows, and it disables them all when off. */}
        <div className="flex items-start justify-between gap-6 border-b border-border py-4">
          <div className="flex flex-col gap-0.5">
            <span className="text-md font-semibold text-fg">Notifications</span>
            <span className="text-sm text-fg-muted">Turn the master switch off to pause everything below.</span>
          </div>
          <Switch size="lg" checked={enabled} onCheckedChange={setEnabled} aria-label="Enable notifications" className="mt-0.5" />
        </div>

        <div className="divide-y divide-border">
          <SettingRow
            title="Email replies"
            description="Get an email when someone replies to you."
            checked={prefs.email}
            onCheckedChange={setPref("email")}
            disabled={!enabled}
          />
          <SettingRow
            title="Push alerts"
            description="Receive push alerts on your devices."
            checked={prefs.push}
            onCheckedChange={setPref("push")}
            disabled={!enabled}
          />
          <SettingRow
            title="Weekly digest"
            description="A Monday summary of activity from the past week."
            checked={prefs.digest}
            onCheckedChange={setPref("digest")}
            disabled={!enabled}
          />
          <SettingRow title="Security alerts" description="Required by your organization — always on." checked onCheckedChange={() => {}} disabled />
        </div>
      </div>

      {/* A bordered switch reads as an opt-in card, not a list row — its border turns brand when checked. */}
      <Switch bordered label="Early access features" hint="Try new features before everyone else. Opt out anytime." />
    </div>
  );
}

const SETTINGS_CODE = `function SettingRow({ title, description, checked, onCheckedChange, disabled }) {
  const titleId = React.useId();
  return (
    <div className="flex items-start justify-between gap-6 py-4">
      <div className="flex flex-col gap-0.5">
        <span id={titleId} className="text-sm font-medium text-fg">{title}</span>
        <span className="text-sm text-fg-muted">{description}</span>
      </div>
      {/* standalone switch — the visible title is its accessible name */}
      <Switch checked={checked} onCheckedChange={onCheckedChange} disabled={disabled} aria-labelledby={titleId} className="mt-0.5" />
    </div>
  );
}

const [enabled, setEnabled] = React.useState(true);
const [prefs, setPrefs] = React.useState({ email: true, push: false, digest: true });
const setPref = (key) => (checked) => setPrefs((p) => ({ ...p, [key]: checked }));

{/* master row — lg, one step up from the rows; turning it off disables every child row */}
<Switch size="lg" checked={enabled} onCheckedChange={setEnabled} aria-label="Enable notifications" />

{/* the list — default-md switches, one row per preference */}
<SettingRow title="Email replies" description="Get an email when someone replies to you." checked={prefs.email} onCheckedChange={setPref("email")} disabled={!enabled} />
<SettingRow title="Push alerts" description="Receive push alerts on your devices." checked={prefs.push} onCheckedChange={setPref("push")} disabled={!enabled} />
<SettingRow title="Weekly digest" description="A Monday summary of activity from the past week." checked={prefs.digest} onCheckedChange={setPref("digest")} disabled={!enabled} />

{/* policy-locked row — checked + disabled: only the pill fades, the text stays full contrast */}
<SettingRow title="Security alerts" description="Required by your organization — always on." checked onCheckedChange={() => {}} disabled />

{/* an opt-in card, not a list row — bordered puts the label + hint inside a brand-on-checked card */}
<Switch bordered label="Early access features" hint="Try new features before everyone else. Opt out anytime." />`;

/* ---- Billing period — one switch carrying label + supporting text (OptionRow) ---- */

const MONTHLY_PRICE = 30;
const ANNUAL_PRICE = 24;

function buildBillingCode(c: { annual: boolean; size: SwitchSize; bordered: boolean; hint: boolean }): string {
  const p: string[] = [];
  if (c.bordered) p.push("bordered");
  if (c.size !== "md") p.push(`size="${c.size}"`);
  p.push(`label="Annual billing"`);
  if (c.hint) p.push(`hint="Save 20% — billed once a year."`);
  p.push("checked={annual}", "onCheckedChange={setAnnual}");
  return `const [annual, setAnnual] = React.useState(${c.annual});
const price = annual ? ${ANNUAL_PRICE} : ${MONTHLY_PRICE};

<Switch
${p.map((s) => `  ${s}`).join("\n")}
/>
<p>\${price} per user / month</p>`;
}

function BillingPlayground() {
  const [annual, setAnnual] = React.useState(true);
  const [size, setSize] = React.useState<SwitchSize>("md");
  const [bordered, setBordered] = React.useState(true);
  const [hint, setHint] = React.useState(true);

  const price = annual ? ANNUAL_PRICE : MONTHLY_PRICE;

  return (
    <StoryPlayground
      title="Billing period"
      description="The other real shape a Switch takes: a single decision that changes what the reader sees. `label` + `hint` are one clickable target (the OptionRow), so the supporting text toggles the switch too — try clicking “Save 20%”."
      preview={
        <div className="flex w-full max-w-sm flex-col gap-4 rounded-xl border border-border bg-bg p-5">
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-md font-semibold text-fg">Pro plan</span>
            <span className="text-sm text-fg-muted">
              <span className="text-lg font-semibold text-fg">${price}</span> per user / month
            </span>
          </div>
          <Switch
            bordered={bordered}
            size={size}
            label="Annual billing"
            hint={hint ? "Save 20% — billed once a year." : undefined}
            checked={annual}
            onCheckedChange={setAnnual}
          />
        </div>
      }
      controls={
        <>
          <Field label="Size">
            <SegmentedControl aria-label="Size" value={size} options={SIZE_OPTIONS} onChange={setSize} />
          </Field>
          <ControlToggle label="Bordered (card)" checked={bordered} onChange={setBordered} />
          <ControlToggle label="Supporting text (hint)" checked={hint} onChange={setHint} />
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-fg-muted">
            {bordered
              ? "Bordered wraps the row in a card whose border + ring turn brand while checked — the opt-in look."
              : "Without `bordered` the row is bare: control + text column only, so it drops straight into a list."}{" "}
            {hint ? "The hint sits under the label at the size’s own scale (md: tight, lg: 2px gap)." : "With no hint the row is a single line of label text."}
          </p>
          <CodeBlock code={buildBillingCode({ annual, size, bordered, hint })} />
        </div>
      }
    />
  );
}

/* =================================================== 3 · BEHAVIOUR (the rubric) */

/* ---- Toggling: controlled vs uncontrolled + the interaction states ---- */

type Mode = "uncontrolled" | "controlled";

const MODE_OPTIONS = [
  { value: "uncontrolled", label: "Uncontrolled" },
  { value: "controlled", label: "Controlled" },
] as const;

const MODE_NOTE: Record<Mode, string> = {
  uncontrolled:
    "`defaultChecked` — the switch owns its state. `onCheckedChange` still fires (so you can react to it), but nothing outside can force the value: the “Toggle from code” button is inert here.",
  controlled:
    "`checked` + `onCheckedChange` — you own the state, so the switch only moves when you move it. That’s what makes the optimistic/revert pattern below possible.",
};

function buildTogglingCode(mode: Mode): string {
  if (mode === "uncontrolled") {
    return `{/* uncontrolled — the switch owns its state; the handler is just a notification */}
<Switch
  label="Airplane mode"
  hint="Turns off Wi-Fi and Bluetooth."
  defaultChecked
  onCheckedChange={(next, event) => {
    console.log(next, event.type); // "click" / "keydown" …
  }}
/>`;
  }
  return `{/* controlled — you own the state, so anything can drive it */}
const [on, setOn] = React.useState(true);

<Switch
  label="Airplane mode"
  hint="Turns off Wi-Fi and Bluetooth."
  checked={on}
  onCheckedChange={(next, event) => {
    setOn(next);
    console.log(event.type); // "click" / "keydown" …
  }}
/>
<Button variant="secondary" size="sm" onClick={() => setOn((v) => !v)}>
  Toggle from code
</Button>`;
}

function TogglingPlayground() {
  const [mode, setMode] = React.useState<Mode>("controlled");
  const [on, setOn] = React.useState(true);
  const [lastEvent, setLastEvent] = React.useState("—");

  return (
    <StoryPlayground
      title="Toggling — controlled vs uncontrolled"
      description="How the value moves. Click the row (label and hint included), or focus it and press Space — the 2px brand focus-visible ring only appears for the keyboard, never on a mouse press."
      preview={
        <div className="flex w-full max-w-sm flex-col gap-4">
          {mode === "controlled" ? (
            <Switch
              label="Airplane mode"
              hint="Turns off Wi-Fi and Bluetooth."
              checked={on}
              onCheckedChange={(next, event) => {
                setOn(next);
                setLastEvent(event.type);
              }}
            />
          ) : (
            <Switch label="Airplane mode" hint="Turns off Wi-Fi and Bluetooth." defaultChecked onCheckedChange={(_next, event) => setLastEvent(event.type)} />
          )}
          <p className="font-mono text-xs text-fg-muted">
            {mode === "controlled" ? `checked = ${String(on)}` : "checked = (owned by the switch)"} · last native event = {lastEvent}
          </p>
        </div>
      }
      controls={
        <>
          <Field label="State mode">
            <SegmentedControl aria-label="State mode" value={mode} options={MODE_OPTIONS} onChange={setMode} />
          </Field>
          <Button variant="secondary" size="sm" disabled={mode !== "controlled"} onClick={() => setOn((v) => !v)}>
            Toggle from code
          </Button>
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-fg-muted">{MODE_NOTE[mode]}</p>
          <CodeBlock code={buildTogglingCode(mode)} />
        </div>
      }
    />
  );
}

/* ---- Optimistic save — the async window a settings toggle really lives in ---- */

type Outcome = "success" | "failure";
type SaveStatus = "idle" | "saving" | "saved" | "error";

const OUTCOME_OPTIONS = [
  { value: "success", label: "Server accepts" },
  { value: "failure", label: "Server rejects → revert" },
] as const;

const LATENCY_OPTIONS = [
  { value: "fast", label: "400 ms" },
  { value: "slow", label: "1500 ms" },
] as const;

const LATENCY_MS = { fast: 400, slow: 1500 } as const;

function buildOptimisticCode(lockWhileSaving: boolean, delay: number): string {
  return `const [on, setOn] = React.useState(false);
const [status, setStatus] = React.useState("idle"); // "idle" | "saving" | "saved" | "error"

async function save(next) {
  const previous = on;
  setOn(next); // optimistic — the switch moves immediately
  setStatus("saving");
  const ok = await putSetting({ twoFactor: next }); // ${delay} ms round-trip
  if (!ok) {
    setOn(previous); // the server said no — put it back
    setStatus("error");
    return;
  }
  setStatus("saved");
}

<Switch
  bordered
  label="Two-factor authentication"
  hint="Ask for a code from your authenticator app on every sign-in."
  checked={on}
  onCheckedChange={save}${lockWhileSaving ? '\n  disabled={status === "saving"}' : ""}
/>
${
  lockWhileSaving
    ? "{/* locked while in flight — no second toggle can race the first */}"
    : "{/* not locked — a fast second toggle is allowed; the latest request wins */}"
}`;
}

function OptimisticPlayground() {
  const [outcome, setOutcome] = React.useState<Outcome>("success");
  const [latency, setLatency] = React.useState<keyof typeof LATENCY_MS>("slow");
  const [lockWhileSaving, setLockWhileSaving] = React.useState(true);

  const [on, setOn] = React.useState(false);
  const [status, setStatus] = React.useState<SaveStatus>("idle");
  const timer = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  React.useEffect(() => () => (timer.current ? globalThis.clearTimeout(timer.current) : undefined), []);

  function save(next: boolean) {
    const previous = on;
    setOn(next); // optimistic — the switch moves before the server answers
    setStatus("saving");
    if (timer.current) globalThis.clearTimeout(timer.current);
    timer.current = globalThis.setTimeout(() => {
      if (outcome === "failure") {
        setOn(previous); // rejected — put it back
        setStatus("error");
      } else {
        setStatus("saved");
      }
    }, LATENCY_MS[latency]);
  }

  return (
    <StoryPlayground
      title="Optimistic save (async)"
      description="A settings toggle almost always talks to a server. Switch has no `loading` prop — and doesn't need one: because it's controlled, you move it optimistically and put it back if the request fails. Flip it and watch the round-trip."
      preview={
        <div className="flex w-full max-w-sm flex-col gap-3">
          <Switch
            bordered
            label="Two-factor authentication"
            hint="Ask for a code from your authenticator app on every sign-in."
            checked={on}
            onCheckedChange={save}
            disabled={lockWhileSaving && status === "saving"}
          />
          <p className="flex items-center gap-2 text-sm">
            {status === "saving" ? (
              <>
                <LoaderCircle className="size-4 shrink-0 animate-spin text-fg-muted" />
                <span className="text-fg-muted">Saving…</span>
              </>
            ) : null}
            {status === "saved" ? (
              <>
                <Check className="size-4 shrink-0 text-fg-success" />
                <span className="text-fg-muted">Saved.</span>
              </>
            ) : null}
            {status === "error" ? (
              <>
                <TriangleAlert className="size-4 shrink-0 text-fg-error" />
                <span className="text-fg-error">Couldn’t save — reverted.</span>
              </>
            ) : null}
            {status === "idle" ? <span className="text-fg-subtle">No changes yet.</span> : null}
          </p>
        </div>
      }
      controls={
        <>
          <ControlSelect label="Server outcome" value={outcome} options={OUTCOME_OPTIONS} onChange={setOutcome} />
          <Field label="Round-trip">
            <SegmentedControl aria-label="Round-trip" value={latency} options={LATENCY_OPTIONS} onChange={setLatency} />
          </Field>
          <ControlToggle label="Lock while saving" checked={lockWhileSaving} onChange={setLockWhileSaving} />
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-fg-muted">
            {outcome === "failure"
              ? "The switch flips at once, then snaps back when the request fails — the revert is yours to write, which is exactly why the control stays dumb."
              : "The switch flips at once and the confirmation lands later; the reader never waits on the network to see their intent registered."}{" "}
            {lockWhileSaving
              ? "`disabled` while the request is in flight blocks a second toggle from racing the first (only the pill fades — the text stays readable)."
              : "Unlocked: a second toggle during the window is allowed, so your handler must make the last request win."}
          </p>
          <CodeBlock code={buildOptimisticCode(lockWhileSaving, LATENCY_MS[latency])} />
        </div>
      }
    />
  );
}

/* ---- Disabled & locked ---- */

type LockScenario = "editable" | "disabledOff" | "disabledOn" | "policy";

const LOCK_OPTIONS = [
  { value: "editable", label: "Editable" },
  { value: "disabledOff", label: "Disabled — off" },
  { value: "disabledOn", label: "Disabled — on" },
  { value: "policy", label: "Locked by policy" },
] as const;

const LOCK_NOTE: Record<LockScenario, string> = {
  editable: "The resting state — focusable, clickable anywhere on the row, and submitted with the form.",
  disabledOff:
    "Only the pill fades (opacity-50 + not-allowed cursor); the label and hint keep full contrast, matching Untitled UI. It is unfocusable and its name/value is NOT submitted.",
  disabledOn: "Disabled preserves the position it was locked in — the brand fill stays, just faded. Nothing about “disabled” implies “off”.",
  policy: "The real reason a settings row is locked: someone else owns the decision. Say so in the hint — a faded pill alone never explains itself.",
};

function buildLockCode(scenario: LockScenario): string {
  if (scenario === "editable")
    return `<Switch label="Two-factor authentication" hint="Ask for a code on every sign-in." checked={on} onCheckedChange={setOn} />`;
  if (scenario === "disabledOff") return `<Switch label="Two-factor authentication" hint="Ask for a code on every sign-in." disabled />`;
  if (scenario === "disabledOn") return `<Switch label="Two-factor authentication" hint="Ask for a code on every sign-in." defaultChecked disabled />`;
  return `{/* locked by an administrator — the hint carries the reason */}
<Switch
  bordered
  label="Two-factor authentication"
  hint="Enforced by your organization — contact an admin to change it."
  defaultChecked
  disabled
/>`;
}

function LockPlayground() {
  const [scenario, setScenario] = React.useState<LockScenario>("policy");
  const [on, setOn] = React.useState(true);

  const disabled = scenario !== "editable";
  const checked = scenario === "editable" ? on : scenario !== "disabledOff";
  const hint =
    scenario === "policy" ? "Enforced by your organization — contact an admin to change it." : "Ask for a code from your authenticator app on every sign-in.";

  return (
    <StoryPlayground
      title="Disabled & locked"
      description="`disabled` is the only lock a Switch has — there is no read-only mode. Compare how it renders off, on, and as a real policy lock."
      preview={
        <div className="w-full max-w-sm" key={scenario}>
          <Switch
            bordered={scenario === "policy"}
            label="Two-factor authentication"
            hint={hint}
            checked={checked}
            onCheckedChange={setOn}
            disabled={disabled}
          />
        </div>
      }
      controls={<ControlSelect label="Scenario" value={scenario} options={LOCK_OPTIONS} onChange={setScenario} />}
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-fg-muted">{LOCK_NOTE[scenario]}</p>
          <CodeBlock code={buildLockCode(scenario)} />
        </div>
      }
    />
  );
}

/* ---- In a form — native submission + `required` (Switch has NO validity contract) ---- */

function buildFormCode(required: boolean, marketingOn: boolean): string {
  const terms = ['name="terms"', 'value="accepted"', 'label="Accept the terms"', 'hint="Toggle it on to submit."'];
  if (required) terms.push("required");
  return `<form onSubmit={handleSubmit}>
  {/* on ⇒ marketing=yes is submitted; off ⇒ the key is absent entirely */}
  <Switch name="marketing" value="yes" label="Marketing emails" hint="Product news, roughly monthly."${marketingOn ? " defaultChecked" : ""} />

  {/* ${required ? "required — aria-required + a required hidden checkbox; no visible asterisk on a toggle row" : "optional — submits weekly while on"} */}
  <Switch name="digest" value="weekly" label="Weekly digest" hint="A Monday summary of last week." />

  <Switch
${terms.map((s) => `    ${s}`).join("\n")}
  />

  <Button type="submit" size="sm">Save preferences</Button>
</form>`;
}

function FormPlayground() {
  const [required, setRequired] = React.useState(true);
  const [marketingOn, setMarketingOn] = React.useState(true);
  const [entries, setEntries] = React.useState<string | null>(null);

  return (
    <StoryPlayground
      title="In a form"
      description="Base UI renders a hidden checkbox, so a Switch takes part in native submission: name + value go out while on and vanish while off. Note what is NOT here — a Switch is the one form control with no validity contract; it is a setting, never “invalid”."
      preview={
        <form
          key={`${required}-${marketingOn}`}
          className="flex w-full max-w-sm flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            const pairs = [...data].map(([k, v]) => `${k}=${String(v)}`);
            setEntries(pairs.length > 0 ? pairs.join("  ") : "(empty — every switch is off)");
          }}
        >
          <Switch name="marketing" value="yes" label="Marketing emails" hint="Product news, roughly monthly." defaultChecked={marketingOn} />
          <Switch name="digest" value="weekly" label="Weekly digest" hint="A Monday summary of last week." />
          <Switch name="terms" value="accepted" label="Accept the terms" hint="Toggle it on to submit." required={required} />
          <div>
            <Button type="submit" size="sm">
              Save preferences
            </Button>
          </div>
          <output className="rounded-lg border border-border bg-bg-subtle px-3 py-2 font-mono text-xs text-fg-secondary">
            FormData: {entries ?? "— submit to inspect —"}
          </output>
        </form>
      }
      controls={
        <>
          <ControlToggle label="Terms switch required" checked={required} onChange={setRequired} />
          <ControlToggle label="Marketing on by default" checked={marketingOn} onChange={setMarketingOn} />
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-fg-muted">
            {required
              ? "`required` sets aria-required and marks the hidden checkbox required, so submitting with the terms switch off is blocked. It is aria-only visually — a toggle row never shows the field-label asterisk."
              : "Nothing is required: submit with everything off and the FormData comes back empty — an off switch submits no key at all, not `false`."}
          </p>
          <CodeBlock code={buildFormCode(required, marketingOn)} />
        </div>
      }
    />
  );
}

/* ---- Overflow — long label in a narrow column ---- */

type Width = "narrow" | "column" | "wide";

const WIDTH_OPTIONS = [
  { value: "narrow", label: "Narrow (240px)" },
  { value: "column", label: "Column (360px)" },
  { value: "wide", label: "Wide (560px)" },
] as const;

const WIDTH_CLASS: Record<Width, string> = { narrow: "w-60", column: "w-90", wide: "w-140" };

const LONG_LABEL = "Send me product update emails, security alerts, and occasional tips about getting the most out of the platform";
const LONG_HINT = "You can unsubscribe at any time from the footer of any email we send you.";

function buildOverflowCode(width: Width, bordered: boolean, hint: boolean): string {
  const p: string[] = [];
  if (bordered) p.push("bordered");
  p.push(`label="${LONG_LABEL}"`);
  if (hint) p.push(`hint="${LONG_HINT}"`);
  p.push("defaultChecked");
  return `<div className="${WIDTH_CLASS[width]}">
  <Switch
${p.map((s) => `    ${s}`).join("\n")}
  />
</div>`;
}

function OverflowPlayground() {
  const [width, setWidth] = React.useState<Width>("narrow");
  const [bordered, setBordered] = React.useState(false);
  const [hint, setHint] = React.useState(true);

  return (
    <StoryPlayground
      title="Long text & narrow columns"
      description="Settings copy is rarely short. The track is `shrink-0` and the row is top-aligned, so the text wraps beside a pill that never squashes — narrow the column and watch."
      preview={
        <div className={cn("flex justify-center", WIDTH_CLASS[width], "max-w-full")}>
          <Switch bordered={bordered} label={LONG_LABEL} hint={hint ? LONG_HINT : undefined} defaultChecked />
        </div>
      }
      controls={
        <>
          <ControlSelect label="Container width" value={width} options={WIDTH_OPTIONS} onChange={setWidth} />
          <ControlToggle label="Bordered (card)" checked={bordered} onChange={setBordered} />
          <ControlToggle label="Supporting text (hint)" checked={hint} onChange={setHint} />
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-fg-muted">
            The label wraps onto as many lines as it needs; nothing truncates, because a setting the reader can’t finish reading is a setting they can’t decide
            on. {bordered ? "The card grows with the text while the pill stays pinned to the top-right." : "The pill stays pinned to the first line of text."}
          </p>
          <CodeBlock code={buildOverflowCode(width, bordered, hint)} />
        </div>
      }
    />
  );
}

/* =============================================================== 4 · REFERENCE */

const REF_STATES_CODE = `{/* off — thumb parked left, no fill */}
<Switch label="Off" />

{/* on — brand fill, thumb slid right */}
<Switch label="On" defaultChecked />

{/* disabled off — pill fades to 50%, label keeps its color */}
<Switch label="Disabled off" disabled />

{/* disabled on — faded brand fill */}
<Switch label="Disabled on" defaultChecked disabled />`;

const REF_SIZES_CODE = `<Switch label="Medium — the default" defaultChecked />

<Switch size="lg" label="Large" defaultChecked />`;

const REF_LABEL_CODE = `{/* label only — the row is one click target */}
<Switch label="Enable notifications" defaultChecked />

{/* no label — pass aria-label for a standalone switch */}
<Switch aria-label="Standalone toggle" defaultChecked />

{/* label + hint, sm — text-sm, hint tight under the label */}
<Switch label="Email notifications" hint="Get a nudge when someone replies." defaultChecked />

{/* label + hint at lg — text-md with a 2px gap */}
<Switch size="lg" label="Email notifications" hint="Get a nudge when someone replies." defaultChecked />

{/* hint only — aria-label names the control; the hint text still toggles it */}
<Switch aria-label="Data sharing" hint="Anonymous usage statistics only." />`;

const REF_CHECKED_CODE = `{/* md (default) — off (thumb left) then on (thumb right over the brand fill) */}
<Switch label="Off" />
<Switch label="On" defaultChecked />

{/* lg — same */}
<Switch size="lg" label="Off" />
<Switch size="lg" label="On" defaultChecked />`;

const REF_HOVER_CODE = `{/* off — Tab shows the 2px brand focus-visible ring at a 2px offset */}
<Switch label="Hover / focus me" />

{/* on — hover darkens the brand fill (the only hover UUI defines) */}
<Switch label="Hover / focus me (on)" defaultChecked />`;

const REF_DISABLED_CODE = `{/* disabled off — pill at 50%, not-allowed cursor, label keeps its color */}
<Switch label="Disabled off" disabled />

{/* disabled on — faded brand track preserved */}
<Switch label="Disabled on" disabled defaultChecked />`;

const REF_BORDERED_CODE = `{/* on — the card border + ring turn brand when checked */}
<Switch bordered label="Email notifications" hint="Get a nudge when someone replies." defaultChecked />

{/* off — neutral border */}
<Switch bordered label="Push notifications" hint="Receive push alerts on your devices." />

{/* default md bordered card — tighter padding (p-3 vs the lg p-4) */}
<Switch bordered label="Weekly digest" hint="A Monday summary of last week." defaultChecked />

{/* disabled on — only the pill fades; the card keeps its brand border */}
<Switch bordered label="Locked setting" hint="You don't have permission to change this." disabled defaultChecked />`;

const REF_FORM_CODE = `{/* name + value — submitted while on, absent while off */}
<Switch name="marketing" value="yes" label="Marketing emails" defaultChecked />

{/* required — aria-required + a required hidden checkbox; NO visible asterisk (toggle-row convention) */}
<Switch name="terms" value="accepted" required label="Accept the terms" />

{/* className is layout only — here it just adds a top margin */}
<Switch aria-label="Nudged switch" className="mt-2" />`;

/* ================================================================= page */

export function SwitchPage() {
  return (
    <div className="flex flex-col gap-12">
      <PageHeader
        title="Switch"
        description="A binary on/off setting: a sliding thumb, a fixed brand fill, two sizes, and an optional clickable label + supporting text row. Behavior and a11y come from Base UI; the visuals are ours."
        importLine={'import { Switch } from "jenosizeui"'}
      />

      {/* ============================ KITCHEN-SINK PLAYGROUND ============================ */}
      <SwitchPlayground />

      {/* ================================= STORIES ====================================== */}
      <Category title="Stories" description="Switch doing its actual job: the settings surfaces it ships in, and the one decision it usually carries." />

      <ExampleBlock
        hero
        title="Notification settings"
        description="The canonical Switch surface — a settings list. An lg master switch disables the default-md rows beneath it, each row is named by its own visible title via aria-labelledby, one row is policy-locked (checked + disabled), and a bordered switch below the panel reads as an opt-in card instead of a list row."
        code={SETTINGS_CODE}
        align="center"
      >
        <NotificationSettings />
      </ExampleBlock>

      <BillingPlayground />

      {/* ============================ BEHAVIORAL (the rubric) =========================== */}
      <Category
        title="Under real-world conditions"
        description="The behaviours a variant grid never shows — each one its own playground. (Empty/fallback and media resilience are N/A: a switch is always exactly on or off and renders no media. Error/invalid is N/A by design — Switch is the one form control with no validity contract.)"
      />

      <TogglingPlayground />
      <OptimisticPlayground />
      <LockPlayground />
      <FormPlayground />
      <OverflowPlayground />

      {/* =============================== REFERENCE ====================================== */}
      <Category
        title="Reference"
        description="The exhaustive matrix — every size, state, and public prop, in light AND dark. Coverage lives here so the stories above can stay focused."
      />

      <ExampleBlock
        title="States at a glance"
        description="The distinct looks in one row: off, on (brand fill, thumb right), and disabled in both positions."
        code={REF_STATES_CODE}
      >
        <div className="flex flex-wrap items-center gap-8">
          <Switch label="Off" />
          <Switch label="On" defaultChecked />
          <Switch label="Disabled off" disabled />
          <Switch label="Disabled on" defaultChecked disabled />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Sizes"
        description="Two sizes only: md (20×36px track / 16px thumb — the default) and lg (24×44px track / 20px thumb)."
        code={REF_SIZES_CODE}
      >
        <div className="flex flex-wrap items-center gap-8">
          <Switch label="Medium — the default" defaultChecked />
          <Switch size="lg" label="Large" defaultChecked />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Label & supporting text"
        description="A label renders to the right of the track; a hint renders as a second line under it. The whole row is one label, so clicking any of the text (hint included) toggles. Text and gaps scale with size: md uses text-sm with the hint tight under the label; lg uses text-md with a 2px gap. Omit both and pass an aria-label for a standalone switch."
        code={REF_LABEL_CODE}
      >
        <div className="flex flex-col gap-8">
          <div className="flex flex-wrap items-center gap-8">
            <Switch label="Enable notifications" defaultChecked />
            <Switch aria-label="Standalone toggle" defaultChecked />
          </div>
          <div className="flex flex-wrap items-start gap-12">
            <Switch label="Email notifications" hint="Get a nudge when someone replies." defaultChecked />
            <Switch size="lg" label="Email notifications" hint="Get a nudge when someone replies." defaultChecked />
          </div>
          <Switch aria-label="Data sharing" hint="Anonymous usage statistics only." />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Checked & unchecked"
        description="Off (data-unchecked) parks the thumb left; on (data-checked) slides it right over the brand fill. Both sizes."
        code={REF_CHECKED_CODE}
      >
        <div className="flex flex-col gap-6">
          <div className="flex flex-wrap items-center gap-8">
            <Switch label="Off" />
            <Switch label="On" defaultChecked />
          </div>
          <div className="flex flex-wrap items-center gap-8">
            <Switch size="lg" label="Off" />
            <Switch size="lg" label="On" defaultChecked />
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Hover & focus"
        description="Hover darkens the checked track; Tab to a switch to see the 2px brand focus-visible ring at a 2px offset. No ring on mouse press."
        code={REF_HOVER_CODE}
      >
        <div className="flex flex-wrap items-center gap-8">
          <Switch label="Hover / focus me" />
          <Switch label="Hover / focus me (on)" defaultChecked />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Disabled"
        description="Only the pill fades to 50% with a not-allowed cursor; the label keeps its full color (matching Untitled UI) and the off/on track colors are preserved."
        code={REF_DISABLED_CODE}
      >
        <div className="flex flex-wrap items-center gap-8">
          <Switch label="Disabled off" disabled />
          <Switch label="Disabled on" disabled defaultChecked />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Bordered (card)"
        description="With `bordered`, the switch + text sit in a full-width card whose border and ring turn brand when checked. Shown off, on, and disabled, in both sizes."
        code={REF_BORDERED_CODE}
      >
        <div className="flex w-full max-w-lg flex-col gap-4">
          <Switch bordered label="Email notifications" hint="Get a nudge when someone replies." defaultChecked />
          <Switch bordered label="Push notifications" hint="Receive push alerts on your devices." />
          <Switch bordered label="Weekly digest" hint="A Monday summary of last week." defaultChecked />
          <Switch bordered label="Locked setting" hint="You don't have permission to change this." disabled defaultChecked />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Form props (name · value · required · className)"
        description="The remaining public surface: name/value drive native submission, required is aria-only on a toggle row (no visible asterisk — that is a field-label convention), and className is layout/spacing only."
        code={REF_FORM_CODE}
      >
        <div className="flex flex-col gap-6">
          <Switch name="marketing" value="yes" label="Marketing emails" defaultChecked />
          <Switch name="terms" value="accepted" required label="Accept the terms" />
          <Switch aria-label="Nudged switch" className="mt-2" />
        </div>
      </ExampleBlock>
    </div>
  );
}
