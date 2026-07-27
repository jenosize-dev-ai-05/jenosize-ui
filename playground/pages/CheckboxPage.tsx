import * as React from "react";

import { Button, Checkbox, CheckboxGroup, cn, type CheckboxSize } from "../../src";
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
] as const;

/* ---------------------------------------------------------------- playground */

type CheckboxCfg = {
  size: CheckboxSize;
  label: string;
  hint: string;
  checked: boolean;
  indeterminate: boolean;
  required: boolean;
  invalid: boolean;
  error: boolean;
  bordered: boolean;
  disabled: boolean;
};

function buildCheckboxCode(c: CheckboxCfg): string {
  const p: string[] = [];
  if (c.label) p.push(`label="${c.label}"`);
  if (c.hint) p.push(`hint="${c.hint}"`);
  if (!c.label && !c.hint) p.push(`aria-label="Subscribe"`);
  if (c.size !== "md") p.push(`size="${c.size}"`);
  if (c.indeterminate) p.push("indeterminate");
  if (c.checked && !c.indeterminate) p.push("defaultChecked");
  if (c.bordered) p.push("bordered");
  if (c.required) p.push("required");
  if (c.invalid && !c.error) p.push("invalid");
  if (c.error) p.push(`error="Please accept to continue"`);
  if (c.disabled) p.push("disabled");
  if (p.length === 0) return "<Checkbox />";
  return `<Checkbox\n${p.map((s) => `  ${s}`).join("\n")}\n/>`;
}

function CheckboxPlayground() {
  const [cfg, setCfg] = React.useState<CheckboxCfg>({
    size: "md",
    label: "Email notifications",
    hint: "Get notified when someone mentions you.",
    checked: true,
    indeterminate: false,
    required: false,
    invalid: false,
    error: false,
    bordered: false,
    disabled: false,
  });

  function set<K extends keyof CheckboxCfg>(key: K, value: CheckboxCfg[K]) {
    setCfg((c) => ({ ...c, [key]: value }));
  }

  // Controlled preview: clicking the box drives `checked` and clears the
  // tri-state dash. A boolean checkbox is invalid ONLY when it is required but
  // still unticked (invalid ⟺ required && !checked) — a ticked box has already
  // satisfied the requirement — so ticking it clears invalid/error, keeping the
  // preview in a state that can actually occur.
  const preview = (
    <Checkbox
      size={cfg.size}
      label={cfg.label || undefined}
      hint={cfg.hint || undefined}
      aria-label={!cfg.label && !cfg.hint ? "Subscribe" : undefined}
      checked={cfg.checked}
      onCheckedChange={(next) =>
        setCfg((s) => ({ ...s, checked: next, indeterminate: false, invalid: next ? false : s.invalid, error: next ? false : s.error }))
      }
      indeterminate={cfg.indeterminate}
      required={cfg.required}
      invalid={cfg.invalid}
      error={cfg.error ? "Please accept to continue" : undefined}
      bordered={cfg.bordered}
      disabled={cfg.disabled}
    />
  );

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h3 className="text-lg font-semibold text-fg">Checkbox playground</h3>
        <p className="text-sm text-fg-muted">Configure one checkbox and copy the code. Click the box in the preview to toggle it.</p>
      </div>

      <div className="grid gap-6 rounded-xl border border-border bg-bg-subtle p-6 sm:grid-cols-[minmax(0,1fr)_280px]">
        <div className="flex min-h-[160px] items-center justify-center rounded-lg border border-border bg-bg p-6">{preview}</div>

        <ControlPanel>
          <Field label="Size">
            <SegmentedControl aria-label="Size" value={cfg.size} options={SIZE_OPTIONS} onChange={(v) => set("size", v)} />
          </Field>
          <ControlTextInput label="Label" value={cfg.label} onChange={(v) => set("label", v)} />
          <ControlTextInput label="Hint" value={cfg.hint} onChange={(v) => set("hint", v)} />
          <ControlToggle
            label="Checked"
            checked={cfg.checked}
            onChange={(v) => setCfg((s) => ({ ...s, checked: v, invalid: v ? false : s.invalid, error: v ? false : s.error }))}
          />
          <ControlToggle label="Indeterminate" checked={cfg.indeterminate} onChange={(v) => set("indeterminate", v)} />
          <ControlToggle label="Bordered (card)" checked={cfg.bordered} onChange={(v) => set("bordered", v)} />
          <ControlToggle label="Required" checked={cfg.required} onChange={(v) => set("required", v)} />
          <ControlToggle label="Invalid" checked={cfg.invalid} onChange={(v) => setCfg((s) => ({ ...s, invalid: v, checked: v ? false : s.checked }))} />
          <ControlToggle label="Error" checked={cfg.error} onChange={(v) => setCfg((s) => ({ ...s, error: v, checked: v ? false : s.checked }))} />
          <ControlToggle label="Disabled" checked={cfg.disabled} onChange={(v) => set("disabled", v)} />
        </ControlPanel>
      </div>

      <CodeBlock code={buildCheckboxCode(cfg)} />
    </section>
  );
}

/* ---------------------------------------------------------------- group demos */

const TOPIC_OPTIONS = [
  { value: "marketing", label: "Marketing emails", hint: "Product news and the occasional offer." },
  { value: "product", label: "Product updates" },
  { value: "security", label: "Security alerts", hint: "Important account activity." },
];

const GROUP_CODE = `const TOPICS = [
  { value: "marketing", label: "Marketing emails", hint: "Product news and the occasional offer." },
  { value: "product", label: "Product updates" },
  { value: "security", label: "Security alerts", hint: "Important account activity." },
];

{/* data-first + group field chrome (label + hint, associated via aria-labelledby) —
    shared with RadioGroup and the input family via the internal FieldGroupFrame */}
<CheckboxGroup
  label="Email notifications"
  hint="Choose what lands in your inbox."
  options={TOPICS}
  defaultValue={["product"]}
/>

{/* tri-state “select all” parent + a help tooltip — both one-liners */}
<CheckboxGroup
  label="Notification topics"
  tooltip="How often you hear from us"
  tooltipDescription="You can fine-tune this later in settings."
  selectAllLabel="Select all"
  options={TOPICS.map(({ value, label }) => ({ value, label }))}
  defaultValue={["marketing"]}
/>

{/* required asterisk + group-level error (implies invalid on every child) */}
<CheckboxGroup
  label="Legal"
  required
  size="sm"
  error="Pick at least one topic"
  options={[
    { value: "tos", label: "Terms of service" },
    { value: "privacy", label: "Privacy policy" },
  ]}
/>`;

/* ---------------------------------------------------------------- killer demo */

type Member = { id: string; name: string; handle: string; role: string; disabled?: boolean };

const MEMBERS: Member[] = [
  { id: "olivia", name: "Olivia Rhye", handle: "@olivia", role: "Product Designer" },
  { id: "phoenix", name: "Phoenix Baker", handle: "@phoenix", role: "Product Manager" },
  { id: "lana", name: "Lana Steiner", handle: "@lana", role: "Frontend Developer" },
  { id: "demi", name: "Demi Wilkinson", handle: "@demi", role: "Backend Developer" },
  { id: "candice", name: "Candice Wu", handle: "@candice", role: "Pending invite", disabled: true },
];

/** The composition every product actually builds: a table with an sm tri-state
 *  select-all header + aria-labeled sm row checkboxes, one disabled row, and a
 *  live footer. All the parent/child state is one `CheckboxGroup` value array. */
function BulkSelectionTable() {
  const [selected, setSelected] = React.useState<string[]>(["olivia", "lana"]);
  // The disabled "pending invite" row is excluded from select-all's roster, so
  // the header reaches the full check without ever ticking an untickable row.
  const selectable = MEMBERS.filter((m) => !m.disabled).map((m) => m.id);

  return (
    <CheckboxGroup aria-label="Team members" value={selected} onValueChange={setSelected} allValues={selectable} className="w-full max-w-xl">
      <div className="w-full overflow-x-auto rounded-xl border border-border bg-bg">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-b border-border bg-bg-subtle">
              <th scope="col" className="w-11 px-4 py-3">
                <Checkbox parent size="sm" aria-label="Select all members" />
              </th>
              <th scope="col" className="py-3 pr-4 text-left font-medium text-fg-muted">
                Name
              </th>
              <th scope="col" className="px-4 py-3 text-left font-medium text-fg-muted">
                Role
              </th>
            </tr>
          </thead>
          <tbody>
            {MEMBERS.map((m) => (
              <tr key={m.id} className={cn("border-b border-border transition-colors last:border-b-0", selected.includes(m.id) && "bg-bg-subtle")}>
                <td className="px-4 py-3">
                  <Checkbox size="sm" value={m.id} disabled={m.disabled ?? false} aria-label={`Select ${m.name}`} />
                </td>
                <td className="py-3 pr-4">
                  <div className="flex flex-col">
                    <span className="font-medium text-fg-secondary">{m.name}</span>
                    <span className="text-fg-muted">{m.handle}</span>
                  </div>
                </td>
                <td className={cn("px-4 py-3", m.disabled ? "text-fg-subtle" : "text-fg-muted")}>{m.role}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between">
        <span className="text-sm text-fg-muted">
          {selected.length} of {MEMBERS.length} selected
        </span>
        <Button size="sm" variant="secondary" disabled={selected.length === 0}>
          Notify selected
        </Button>
      </div>
    </CheckboxGroup>
  );
}

const BULK_TABLE_CODE = `const MEMBERS = [
  { id: "olivia", name: "Olivia Rhye", handle: "@olivia", role: "Product Designer" },
  { id: "phoenix", name: "Phoenix Baker", handle: "@phoenix", role: "Product Manager" },
  { id: "lana", name: "Lana Steiner", handle: "@lana", role: "Frontend Developer" },
  { id: "demi", name: "Demi Wilkinson", handle: "@demi", role: "Backend Developer" },
  { id: "candice", name: "Candice Wu", handle: "@candice", role: "Pending invite", disabled: true },
];

const [selected, setSelected] = React.useState<string[]>(["olivia", "lana"]);
// Exclude the disabled "pending invite" row from select-all's roster.
const selectable = MEMBERS.filter((m) => !m.disabled).map((m) => m.id);

<CheckboxGroup aria-label="Team members" value={selected} onValueChange={setSelected} allValues={selectable}>
  <table>
    <thead>
      <tr>
        <th><Checkbox parent size="sm" aria-label="Select all members" /></th>
        <th>Name</th>
        <th>Role</th>
      </tr>
    </thead>
    <tbody>
      {MEMBERS.map((m) => (
        <tr key={m.id}>
          <td><Checkbox size="sm" value={m.id} disabled={m.disabled} aria-label={\`Select \${m.name}\`} /></td>
          <td>{m.name}</td>
          <td>{m.role}</td>
        </tr>
      ))}
    </tbody>
  </table>

  <footer>
    <span>{selected.length} of {MEMBERS.length} selected</span>
    <Button size="sm" variant="secondary" disabled={selected.length === 0}>Notify selected</Button>
  </footer>
</CheckboxGroup>`;

/* ---------------------------------------------------------------- in-a-form demo */

/** Native `<form>` composition: `name` puts the hidden input in FormData, `value`
 *  customizes what submits (default `"on"`), `inputRef` focuses the hidden input
 *  on a failed submit, and `id` pins the input id. */
function InFormDemo() {
  const termsRef = React.useRef<HTMLInputElement>(null);
  const [termsError, setTermsError] = React.useState(false);
  const [submitted, setSubmitted] = React.useState<string | null>(null);

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    if (!data.has("terms")) {
      setTermsError(true);
      setSubmitted(null);
      termsRef.current?.focus(); // inputRef → the hidden native input
      return;
    }
    setTermsError(false);
    const entries = [...data].map(([k, v]) => `${k}=${String(v)}`);
    setSubmitted(entries.length > 0 ? entries.join("\n") : "(no entries)");
  }

  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
        <Checkbox name="newsletter" defaultChecked label="Subscribe to the newsletter" hint={'Submits the default value="on".'} />
        <Checkbox name="digest" value="weekly" label="Weekly digest" hint={'Submits a custom value="weekly".'} />
        <Checkbox
          id="terms"
          name="terms"
          required
          inputRef={termsRef}
          label="I agree to the terms"
          error={termsError ? "You must accept the terms to continue" : undefined}
          onCheckedChange={() => setTermsError(false)}
        />
        <div>
          <Button type="submit" size="sm">
            Submit
          </Button>
        </div>
      </form>
      <div className="rounded-lg border border-border bg-bg-subtle p-3 font-mono text-xs text-fg-muted">
        <span className="mb-1 block font-sans font-medium text-fg-secondary">FormData</span>
        <pre className="whitespace-pre-wrap">{submitted ?? "— submit the form to see the entries —"}</pre>
      </div>
    </div>
  );
}

const IN_FORM_CODE = `const termsRef = React.useRef<HTMLInputElement>(null);
const [termsError, setTermsError] = React.useState(false);

function onSubmit(event: React.FormEvent<HTMLFormElement>) {
  event.preventDefault();
  const data = new FormData(event.currentTarget);
  if (!data.has("terms")) {
    setTermsError(true);
    termsRef.current?.focus(); // inputRef → the hidden native input
    return;
  }
  // data: newsletter=on, digest=weekly, terms=on
}

<form noValidate onSubmit={onSubmit}>
  <Checkbox name="newsletter" defaultChecked label="Subscribe to the newsletter" hint={'Submits the default value="on".'} />
  <Checkbox name="digest" value="weekly" label="Weekly digest" hint={'Submits a custom value="weekly".'} />
  <Checkbox
    id="terms"
    name="terms"
    required
    inputRef={termsRef}
    label="I agree to the terms"
    error={termsError ? "You must accept the terms to continue" : undefined}
    onCheckedChange={() => setTermsError(false)}
  />
  <Button type="submit">Submit</Button>
</form>`;

/* ---------------------------------------------------------------- page */

const REQUIRED_LABEL = (
  <>
    I agree to the terms <span className="text-fg-error">*</span>
  </>
);

export function CheckboxPage() {
  return (
    <div className="flex flex-col gap-12">
      <PageHeader
        title="Checkbox"
        description="A single boolean / tri-state checkbox on Base UI — two sizes, an always-brand fill, optional label + supporting hint, disabled / required / invalid states — plus CheckboxGroup for value-array state and one-liner select-all. Light and dark."
        importLine={'import { Checkbox, CheckboxGroup } from "jenosizeui"'}
      />

      <CheckboxPlayground />

      <ExampleBlock
        hero
        title="Sizes & box states"
        description="Two sizes — sm (16px box, gap-2, text-sm) and md (20px box, gap-3, text-md, default) — across the three box states: unchecked, checked, and the indeterminate tri-state dash. The fill is always brand; the glyph crossfades in and out on the same 100ms linear curve as the fill. The bottom row shows the bare md boxes."
        code={`{/* sm — unchecked · checked · indeterminate */}
<Checkbox size="sm" label="Unchecked (sm)" />
<Checkbox size="sm" defaultChecked label="Checked (sm)" />
<Checkbox size="sm" indeterminate label="Indeterminate (sm)" />

{/* md (default) — unchecked · checked · indeterminate */}
<Checkbox label="Unchecked (md)" />
<Checkbox defaultChecked label="Checked (md)" />
<Checkbox indeterminate label="Indeterminate (md)" />

{/* bare md boxes — aria-label only */}
<Checkbox aria-label="Unchecked md" />
<Checkbox defaultChecked aria-label="Checked md" />
<Checkbox indeterminate aria-label="Indeterminate md" />`}
      >
        <div className="flex flex-col gap-5">
          {(["sm", "md"] as const).map((s) => (
            <div key={s} className="flex flex-wrap items-center gap-8">
              <Checkbox size={s} label={`Unchecked (${s})`} />
              <Checkbox size={s} defaultChecked label={`Checked (${s})`} />
              <Checkbox size={s} indeterminate label={`Indeterminate (${s})`} />
            </div>
          ))}
          <div className="flex items-center gap-8">
            <span className="w-8 text-sm text-fg-muted">md</span>
            <Checkbox aria-label="Unchecked md" data-fidelity="unchecked" />
            <Checkbox defaultChecked aria-label="Checked md" data-fidelity="checked" />
            <Checkbox indeterminate aria-label="Indeterminate md" data-fidelity="indeterminate" />
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Label & hint"
        description="A label makes the whole row clickable (including the hint — a deliberate house behavior; see the spec). Add a hint for supporting text under the label — it is wired to the input via aria-describedby and aligns with the box at the top (items-start)."
        code={`{/* label only — whole row clickable */}
<Checkbox label="Remember me on this device" />

{/* label + hint — hint wired via aria-describedby, box aligned to the top */}
<Checkbox defaultChecked label="Email notifications" hint="Get notified when someone mentions you in a comment." />

{/* sm size + hint */}
<Checkbox size="sm" defaultChecked label="Subscribe to the newsletter" hint="Product news and the occasional offer. Unsubscribe at any time." />`}
      >
        <div className="flex flex-col gap-5">
          <Checkbox label="Remember me on this device" />
          <Checkbox defaultChecked label="Email notifications" hint="Get notified when someone mentions you in a comment." />
          <Checkbox size="sm" defaultChecked label="Subscribe to the newsletter" hint="Product news and the occasional offer. Unsubscribe at any time." />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Bordered (card)"
        description="With `bordered`, the box + text sit in a full-width card whose border turns brand when checked. The whole card is clickable. Shown stacked (unchecked, checked, disabled, both sizes) and as a 2-column add-on picker grid."
        code={`{/* bordered cards — border turns brand when checked; the whole card is clickable */}
<Checkbox bordered defaultChecked label="Email notifications" hint="Get notified when someone mentions you." />
<Checkbox bordered label="Product updates" hint="Occasional news about new features." />
<Checkbox bordered size="sm" defaultChecked label="Security alerts" hint="Important account activity." />

{/* disabled + checked — brand fill dims, the card border stays */}
<Checkbox bordered disabled defaultChecked label="Locked preference" hint="You don't have permission to change this." />

{/* 2-column add-on picker grid */}
<div className="grid grid-cols-2 gap-3">
  <Checkbox bordered size="sm" defaultChecked label="Extra seats" hint="$8 per seat/month." />
  <Checkbox bordered size="sm" label="Priority support" hint="$29 per month." />
  <Checkbox bordered size="sm" label="Audit logs" hint="$19 per month." />
  <Checkbox bordered size="sm" defaultChecked label="SSO / SAML" hint="$49 per month." />
</div>`}
      >
        <div className="flex w-full max-w-md flex-col gap-4">
          <Checkbox bordered label="Email notifications" hint="Get notified when someone mentions you." defaultChecked data-fidelity="checked" />
          <Checkbox bordered label="Product updates" hint="Occasional news about new features." />
          <Checkbox bordered size="sm" label="Security alerts" hint="Important account activity." defaultChecked />
          <Checkbox bordered label="Locked preference" hint="You don't have permission to change this." disabled defaultChecked data-fidelity="disabled" />
          <div className="grid grid-cols-2 gap-3">
            <Checkbox bordered size="sm" label="Extra seats" hint="$8 per seat/month." defaultChecked />
            <Checkbox bordered size="sm" label="Priority support" hint="$29 per month." />
            <Checkbox bordered size="sm" label="Audit logs" hint="$19 per month." />
            <Checkbox bordered size="sm" label="SSO / SAML" hint="$49 per month." defaultChecked />
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Disabled"
        description="Non-interactive: only the box fades to opacity-50. A disabled + checked box keeps its brand fill (simply dimmed) — it does NOT swap to gray — and the label and hint keep their full resting color (matching Untitled UI)."
        code={`<Checkbox disabled label="Disabled · unchecked" />

<Checkbox disabled defaultChecked label="Disabled · checked" hint="Only the box dims — this text stays full color." />

<Checkbox disabled indeterminate label="Disabled · indeterminate" />

<Checkbox size="sm" disabled defaultChecked label="Disabled · checked (sm)" />`}
      >
        <div className="flex flex-col gap-5">
          <Checkbox disabled label="Disabled · unchecked" />
          <Checkbox disabled defaultChecked label="Disabled · checked" hint="Only the box dims — this text stays full color." data-fidelity="disabled" />
          <Checkbox disabled indeterminate label="Disabled · indeterminate" />
          <Checkbox size="sm" disabled defaultChecked label="Disabled · checked (sm)" />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Error & invalid"
        description="invalid paints a red ring and switches the focus outline to the error ring; error adds a message below (and implies invalid). Both set aria-invalid on the input. For a boolean checkbox the invalid state only occurs while it is required but still unticked (invalid ⟺ required && !checked) — ticking it satisfies the requirement — so the red ring shows on the unticked box, not a ticked one."
        code={`{/* invalid — red ring, no message */}
<Checkbox invalid label="Invalid (no message)" />

{/* required + invalid — the state that actually occurs: required but unticked */}
<Checkbox required invalid label="Required — not yet accepted" />

{/* error — renders a message below and implies invalid */}
<Checkbox error="You must accept the terms to continue" label="I agree to the terms" />`}
      >
        <div className="flex flex-col gap-5">
          <Checkbox invalid label="Invalid (no message)" />
          <Checkbox required invalid label="Required — not yet accepted" />
          <Checkbox error="You must accept the terms to continue" label="I agree to the terms" data-fidelity="error" />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Focus"
        description="Keyboard focus paints a 2px brand outline offset 2px outside the box — a true CSS outline (outset), so it is never clipped by the box. Tab through these to see it; an invalid box focuses with the error ring."
        code={`<Checkbox label="Tab to focus" />

<Checkbox defaultChecked label="Focus · checked" />

<Checkbox invalid label="Focus · invalid" />`}
      >
        <div className="flex flex-wrap items-center gap-8">
          <Checkbox label="Tab to focus" />
          <Checkbox defaultChecked label="Focus · checked" />
          <Checkbox invalid label="Focus · invalid" />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Required"
        description="required sets aria-required on the hidden input — it does not add its own asterisk. Compose a marker into the label node when you want a visible indicator, and pair with error for validation feedback."
        code={`{/* required is aria-only — no visible asterisk of its own */}
<Checkbox required label="I accept the privacy policy" />

{/* compose your own * marker into the label node */}
<Checkbox
  required
  label={
    <>
      I agree to the terms <span className="text-fg-error">*</span>
    </>
  }
/>

{/* pair with error for validation feedback */}
<Checkbox
  required
  error="You must accept the terms to continue"
  label={
    <>
      I agree to the terms <span className="text-fg-error">*</span>
    </>
  }
/>`}
      >
        <div className="flex flex-col gap-5">
          <Checkbox required label="I accept the privacy policy" />
          <Checkbox required label={REQUIRED_LABEL} />
          <Checkbox required error="You must accept the terms to continue" label={REQUIRED_LABEL} />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Standalone & hint-only"
        description="A bare box (no label) needs an aria-label for assistive tech — see the bulk-selection table below for the real table-row composition. A checkbox with a hint but no label renders the supporting text inline."
        code={`{/* bare boxes — aria-label only (no visible label) */}
<Checkbox aria-label="Select row 1" />
<Checkbox aria-label="Select row 2" defaultChecked />
<Checkbox aria-label="Select row 3" indeterminate />
<Checkbox size="sm" aria-label="Select row 4 (sm)" defaultChecked />

{/* hint but no label — the supporting text renders inline */}
<Checkbox aria-label="Acknowledge" hint="I understand this action cannot be undone." />`}
      >
        <div className="flex flex-col gap-5">
          <div className="flex items-center gap-6">
            <Checkbox aria-label="Select row 1" />
            <Checkbox aria-label="Select row 2" defaultChecked />
            <Checkbox aria-label="Select row 3" indeterminate />
            <Checkbox size="sm" aria-label="Select row 4 (sm)" defaultChecked />
          </div>
          <Checkbox aria-label="Acknowledge" hint="I understand this action cannot be undone." />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Checkbox group"
        code={GROUP_CODE}
        description="CheckboxGroup holds one value string array instead of N booleans. It owns the same field chrome as RadioGroup and the inputs (shared via the internal FieldGroupFrame): a visible label (associated via aria-labelledby), a required asterisk, a help tooltip, a hint below, and the hint→error swap. Lead with the data-first options prop; selectAllLabel adds a tri-state “select all” parent as a one-liner. size / disabled / invalid / bordered cascade to every child; raw <Checkbox value=…> children remain the escape hatch."
      >
        <div className="flex flex-wrap items-start gap-12">
          <CheckboxGroup label="Email notifications" hint="Choose what lands in your inbox." options={TOPIC_OPTIONS} defaultValue={["product"]} />
          <CheckboxGroup
            label="Notification topics"
            tooltip="How often you hear from us"
            tooltipDescription="You can fine-tune this later in settings."
            selectAllLabel="Select all"
            options={TOPIC_OPTIONS.map(({ value, label }) => ({ value, label }))}
            defaultValue={["marketing"]}
          />
          <CheckboxGroup
            label="Legal"
            required
            size="sm"
            options={[
              { value: "tos", label: "Terms of service" },
              { value: "privacy", label: "Privacy policy" },
            ]}
            error="Pick at least one topic"
          />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Bulk selection (select all / indeterminate)"
        code={BULK_TABLE_CODE}
        description="The killer composition: a team-members table whose header checkbox is the group's tri-state parent — dash while the selection is partial, check when every selectable row is on, empty when none. The “pending invite” row is disabled and excluded from allValues; the footer count and the Notify button react live to the value array."
      >
        <BulkSelectionTable />
      </ExampleBlock>

      <ExampleBlock
        title="In a form"
        code={IN_FORM_CODE}
        description="Checkbox participates in native forms through its hidden input: name puts it in FormData when checked, value customizes what submits (default “on” — see the newsletter vs digest entries), id pins the input id (auto-generated when omitted), and inputRef exposes the hidden input — used here to focus the required terms box on a failed submit."
      >
        <InFormDemo />
      </ExampleBlock>

      <ExampleBlock
        title="Edge cases"
        description="Long label text wraps to multiple lines while the box stays pinned to the first line (items-start); a long hint wraps beneath the label; a width-constrained bordered card grows with its wrapping text, box pinned top. className stays layout-only (width/margin/grid placement — e.g. the max-w wrappers here)."
        code={`{/* long label wraps; the box stays pinned to the first line (items-start) */}
<div className="max-w-xs rounded-lg border border-border bg-bg p-4">
  <Checkbox
    defaultChecked
    label="I agree to receive marketing communications, product announcements, and occasional survey invitations from the team"
  />
</div>

{/* long hint wraps beneath the label */}
<div className="max-w-xs rounded-lg border border-border bg-bg p-4">
  <Checkbox
    label="Background sync"
    hint="Keep your data up to date by allowing the app to refresh content in the background even when it is not actively open on your screen."
  />
</div>

{/* width-constrained bordered card grows with its wrapping text */}
<div className="max-w-xs">
  <Checkbox
    bordered
    defaultChecked
    label="Automatically archive conversations that have been resolved for more than thirty days"
    hint="Archived conversations stay searchable and can be restored at any time from the archive tab — nothing is deleted, and participants are not notified."
  />
</div>`}
      >
        <div className="flex flex-wrap items-start gap-6">
          <div className="max-w-xs rounded-lg border border-border bg-bg p-4">
            <Checkbox
              defaultChecked
              label="I agree to receive marketing communications, product announcements, and occasional survey invitations from the team"
            />
          </div>
          <div className="max-w-xs rounded-lg border border-border bg-bg p-4">
            <Checkbox
              label="Background sync"
              hint="Keep your data up to date by allowing the app to refresh content in the background even when it is not actively open on your screen."
            />
          </div>
          <div className="max-w-xs">
            <Checkbox
              bordered
              defaultChecked
              label="Automatically archive conversations that have been resolved for more than thirty days"
              hint="Archived conversations stay searchable and can be restored at any time from the archive tab — nothing is deleted, and participants are not notified."
            />
          </div>
        </div>
      </ExampleBlock>
    </div>
  );
}
