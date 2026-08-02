import * as React from "react";

import { Button, Checkbox, CheckboxGroup, type CheckboxGroupOption, type CheckboxSize, cn } from "../../src";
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

const ORIENTATION_OPTIONS = [
  { value: "vertical", label: "vertical" },
  { value: "horizontal", label: "horizontal" },
] as const;

type Orientation = (typeof ORIENTATION_OPTIONS)[number]["value"];

const TOPIC_OPTIONS: CheckboxGroupOption[] = [
  { value: "marketing", label: "Marketing emails", hint: "Product news and the occasional offer." },
  { value: "product", label: "Product updates" },
  { value: "security", label: "Security alerts", hint: "Important account activity." },
];

/* ================================================================= page scaffolds */

/** Section heading that opens each locked section (Stories · behavioral · family · reference). */
function Category({ title, description }: { title: string; description?: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1 border-t border-border pt-10">
      <h2 className="text-xl font-semibold text-fg">{title}</h2>
      {description ? <p className="text-sm text-fg-muted">{description}</p> : null}
    </div>
  );
}

/** Shared shell so every behavioral/story playground reads as ONE thing: a live preview + the
 *  controls that drive it (+ an optional note/code footer). Takes `controls` as a prop, so
 *  `pnpm play:check` treats it as a scaffold (the concrete playground that USES it supplies its
 *  own code footer) — the Field-family pattern set by `InputPage`. */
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

/** `{ value, label, hint? }[]` → the literal source of that array, for the code-gen builders
 *  (every snippet defines its own data inline, so it stays copy-pasteable). */
function serializeOptions(options: CheckboxGroupOption[], name: string): string {
  const rows = options.map((o) => {
    const parts = [`value: "${o.value}"`, `label: "${o.label}"`];
    if (o.hint) parts.push(`hint: "${o.hint}"`);
    if (o.disabled) parts.push("disabled: true");
    return `  { ${parts.join(", ")} },`;
  });
  return `const ${name} = [\n${rows.join("\n")}\n];`;
}

/** `["a", "b"]` — a value array as its literal source, for the same builders. */
function serializeValues(values: string[]): string {
  return `[${values.map((v) => `"${v}"`).join(", ")}]`;
}

/* ============================================================ 1 · KITCHEN-SINK */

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
        <p className="text-sm text-fg-muted">Configure one checkbox and copy the code — every prop is a control. Click the box in the preview to toggle it.</p>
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

/* ============================================================ 2 · STORIES — real context */

/* ---- At a glance — the distinct looks in one row ---- */

const GLANCE_CODE = `{/* the three box states — unchecked · checked · the indeterminate dash */}
<Checkbox aria-label="Unchecked" />
<Checkbox defaultChecked aria-label="Checked" />
<Checkbox indeterminate aria-label="Indeterminate" />

{/* label + supporting hint — the whole row (hint included) toggles the box */}
<Checkbox defaultChecked label="Email notifications" hint="Get notified when someone mentions you." />

{/* bordered — the same row in a card whose border turns brand when checked */}
<Checkbox bordered defaultChecked label="Extra seats" hint="$8 per seat / month." className="w-64" />

{/* CheckboxGroup — one value array, plus a one-liner tri-state “select all” parent */}
<CheckboxGroup
  label="Notify me about"
  selectAllLabel="Select all"
  defaultValue={["product"]}
  options={[
    { value: "product", label: "Product updates" },
    { value: "security", label: "Security alerts" },
  ]}
/>`;

/* ---- Terms accept (the hero) — the single most common checkbox in any product ---- */

const TERMS_CODE = `function CreateAccount() {
  const [accepted, setAccepted] = React.useState(false);
  const [error, setError] = React.useState<string | undefined>(undefined);
  const [done, setDone] = React.useState(false);

  function submit(event: React.FormEvent) {
    event.preventDefault();
    // A boolean checkbox is invalid ONLY while it is required and still unticked.
    if (!accepted) {
      setError("Accept the terms to create your account");
      setDone(false);
      return;
    }
    setError(undefined);
    setDone(true);
  }

  return (
    <form noValidate onSubmit={submit} className="…card…">
      <div>
        <h4>Create your account</h4>
        <p>One last thing before we set you up.</p>
      </div>

      {/* the terms row — a rich label node, so the links stay clickable inside it */}
      <Checkbox
        name="terms"
        required
        checked={accepted}
        onCheckedChange={(next) => {
          setAccepted(next);
          if (next) setError(undefined); // ticking satisfies the requirement → the error releases
        }}
        error={error}
        label={
          <>
            I agree to the <a href="/terms">Terms of Service</a> and <a href="/privacy">Privacy Policy</a>
          </>
        }
      />

      {/* an optional opt-in, ticked by default — never required, never invalid */}
      <Checkbox name="marketing" defaultChecked label="Send me product news" hint="Roughly one email a month. Unsubscribe any time." />

      <Button type="submit" fullWidth>Create account</Button>
      {done ? <p>Account created — welcome aboard.</p> : null}
    </form>
  );
}`;

function CreateAccountForm() {
  const [accepted, setAccepted] = React.useState(false);
  const [error, setError] = React.useState<string | undefined>(undefined);
  const [done, setDone] = React.useState(false);

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!accepted) {
      setError("Accept the terms to create your account");
      setDone(false);
      return;
    }
    setError(undefined);
    setDone(true);
  }

  return (
    <form noValidate onSubmit={submit} className="flex w-full max-w-sm flex-col gap-5 rounded-xl border border-border bg-bg p-6 shadow-xs">
      <div className="flex flex-col gap-1">
        <h4 className="text-lg font-semibold text-fg">Create your account</h4>
        <p className="text-sm text-fg-muted">One last thing before we set you up.</p>
      </div>

      <Checkbox
        name="terms"
        required
        checked={accepted}
        onCheckedChange={(next) => {
          setAccepted(next);
          if (next) setError(undefined);
        }}
        error={error}
        label={
          <>
            I agree to the{" "}
            <a href="#" onClick={(e) => e.preventDefault()} className="font-semibold text-fg-brand hover:underline">
              Terms of Service
            </a>{" "}
            and{" "}
            <a href="#" onClick={(e) => e.preventDefault()} className="font-semibold text-fg-brand hover:underline">
              Privacy Policy
            </a>
          </>
        }
      />

      <Checkbox name="marketing" defaultChecked label="Send me product news" hint="Roughly one email a month. Unsubscribe any time." />

      <Button type="submit" fullWidth>
        Create account
      </Button>
      {done ? <p className="text-center text-sm text-fg-success">Account created — welcome aboard.</p> : null}
    </form>
  );
}

/* ---- Settings list — the other everyday context: preference rows in a card ---- */

const EMAIL_TOPICS: CheckboxGroupOption[] = [
  { value: "mentions", label: "Mentions & replies", hint: "When someone @-mentions you or answers your comment." },
  { value: "digest", label: "Weekly digest", hint: "One summary of everything you missed." },
  { value: "security", label: "Security alerts", hint: "Always on — we can't turn these off.", disabled: true },
];

const PUSH_TOPICS: CheckboxGroupOption[] = [
  { value: "mentions", label: "Mentions & replies" },
  { value: "assigned", label: "Work assigned to me" },
  { value: "deploys", label: "Deploy results" },
];

const SETTINGS_CODE = `${serializeOptions(EMAIL_TOPICS, "emailTopics")}

${serializeOptions(PUSH_TOPICS, "pushTopics")}

<div className="…card…">
  <div>
    <h4>Notifications</h4>
    <p>Choose what we send you, and where.</p>
  </div>

  {/* the primary group at lg (roomier rows); the locked row is a per-option \`disabled\` */}
  <CheckboxGroup label="Email" size="lg" hint="Sent to olivia@acme.com." options={emailTopics} defaultValue={["mentions", "security"]} />

  {/* the secondary group at the default md — the group's size cascades to every child row */}
  <CheckboxGroup label="Push" options={pushTopics} defaultValue={["mentions", "assigned"]} />
</div>`;

function NotificationSettings() {
  return (
    <div className="flex w-full max-w-md flex-col gap-6 rounded-xl border border-border bg-bg p-6 shadow-xs">
      <div className="flex flex-col gap-1">
        <h4 className="text-md font-semibold text-fg">Notifications</h4>
        <p className="text-sm text-fg-muted">Choose what we send you, and where.</p>
      </div>
      <CheckboxGroup label="Email" size="lg" hint="Sent to olivia@acme.com." options={EMAIL_TOPICS} defaultValue={["mentions", "security"]} />
      <div className="h-px bg-border" />
      <CheckboxGroup label="Push" options={PUSH_TOPICS} defaultValue={["mentions", "assigned"]} />
    </div>
  );
}

/* ---- Bordered cards (OptionRow) — an add-on picker with a live total ---- */

type Addon = { value: string; label: string; hint: string; price: number };

const ADDONS: Addon[] = [
  { value: "seats", label: "Extra seats", hint: "$8 per seat / month.", price: 8 },
  { value: "support", label: "Priority support", hint: "$29 / month.", price: 29 },
  { value: "audit", label: "Audit logs", hint: "$19 / month.", price: 19 },
  { value: "sso", label: "SSO / SAML", hint: "$49 / month.", price: 49 },
];

type AddonCfg = { size: CheckboxSize; orientation: Orientation; bordered: boolean; hints: boolean };

function addonOptions(cfg: AddonCfg): CheckboxGroupOption[] {
  return ADDONS.map((a) => (cfg.hints ? { value: a.value, label: a.label, hint: a.hint } : { value: a.value, label: a.label }));
}

function buildAddonsCode(cfg: AddonCfg, selected: string[]): string {
  const p: string[] = [];
  if (cfg.bordered) p.push("bordered");
  p.push('label="Add-ons"', 'hint="Pick the extras you need — change them any time."');
  if (cfg.size !== "md") p.push(`size="${cfg.size}"`);
  if (cfg.orientation !== "vertical") p.push(`orientation="${cfg.orientation}"`);
  p.push("options={addons}", "value={selected}", "onValueChange={setSelected}");
  return `${serializeOptions(addonOptions(cfg), "addons")}

const [selected, setSelected] = React.useState<string[]>(${serializeValues(selected)});

{/* \`bordered\` wraps each row in a card whose border turns brand when checked — the whole card is clickable */}
<CheckboxGroup
${p.map((s) => `  ${s}`).join("\n")}
/>`;
}

function AddonPickerPlayground() {
  const [cfg, setCfg] = React.useState<AddonCfg>({ size: "md", orientation: "vertical", bordered: true, hints: true });
  const [selected, setSelected] = React.useState<string[]>(["seats", "audit"]);

  const total = ADDONS.filter((a) => selected.includes(a.value)).reduce((sum, a) => sum + a.price, 0);

  return (
    <StoryPlayground
      title="Add-on picker (bordered cards)"
      description="The shopping-list composition: bordered rows behave like selectable cards — border turns brand on check, and the whole card (label + hint) is the hit target. It is the same OptionRow that Radio and Switch use, so the three stay pixel-consistent."
      preview={
        <CheckboxGroup
          bordered={cfg.bordered}
          label="Add-ons"
          hint="Pick the extras you need — change them any time."
          size={cfg.size}
          orientation={cfg.orientation}
          options={addonOptions(cfg)}
          value={selected}
          onValueChange={setSelected}
          className="w-full max-w-md"
        />
      }
      controls={
        <>
          <Field label="Size">
            <SegmentedControl aria-label="Size" value={cfg.size} options={SIZE_OPTIONS} onChange={(v) => setCfg((c) => ({ ...c, size: v }))} />
          </Field>
          <Field label="Orientation">
            <SegmentedControl
              aria-label="Orientation"
              value={cfg.orientation}
              options={ORIENTATION_OPTIONS}
              onChange={(v) => setCfg((c) => ({ ...c, orientation: v }))}
            />
          </Field>
          <ControlToggle label="Bordered (cards)" checked={cfg.bordered} onChange={(v) => setCfg((c) => ({ ...c, bordered: v }))} />
          <ControlToggle label="Hints" checked={cfg.hints} onChange={(v) => setCfg((c) => ({ ...c, hints: v }))} />
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-fg-muted">
            {selected.length === 0
              ? "Nothing selected — the value array is empty, so every card sits at its resting border."
              : `${selected.length} add-on${selected.length === 1 ? "" : "s"} selected — $${total} / month. The group holds one value array, not ${ADDONS.length} booleans.`}
          </p>
          <CodeBlock code={buildAddonsCode(cfg, selected)} />
        </div>
      }
    />
  );
}

/* ---- Bulk selection table — `parent` + `allValues` in a real table ---- */

type Member = { id: string; name: string; handle: string; role: string; disabled?: boolean };

const MEMBERS: Member[] = [
  { id: "olivia", name: "Olivia Rhye", handle: "@olivia", role: "Product Designer" },
  { id: "phoenix", name: "Phoenix Baker", handle: "@phoenix", role: "Product Manager" },
  { id: "lana", name: "Lana Steiner", handle: "@lana", role: "Frontend Developer" },
  { id: "demi", name: "Demi Wilkinson", handle: "@demi", role: "Backend Developer" },
  { id: "candice", name: "Candice Wu", handle: "@candice", role: "Pending invite", disabled: true },
];

/** The composition every product actually builds: a table with a tri-state
 *  select-all header + aria-labeled row checkboxes (the default 16px box is
 *  exactly the dense-table size), one disabled row, and a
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
                <Checkbox parent aria-label="Select all members" />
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
                  <Checkbox value={m.id} disabled={m.disabled ?? false} aria-label={`Select ${m.name}`} />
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
        <th><Checkbox parent aria-label="Select all members" /></th>
        <th>Name</th>
        <th>Role</th>
      </tr>
    </thead>
    <tbody>
      {MEMBERS.map((m) => (
        <tr key={m.id}>
          <td><Checkbox value={m.id} disabled={m.disabled} aria-label={\`Select \${m.name}\`} /></td>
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

/* ============================================================ 3 · BEHAVIORAL (the rubric) */

/* ---- Indeterminate — the tri-state dash, derived and manual ---- */

const PERMISSIONS: CheckboxGroupOption[] = [
  { value: "read", label: "View files" },
  { value: "write", label: "Edit files" },
  { value: "share", label: "Share externally" },
];

type SelectionPreset = "none" | "partial" | "all";

const SELECTION_OPTIONS = [
  { value: "none", label: "None → empty box" },
  { value: "partial", label: "Some → the dash" },
  { value: "all", label: "All → the check" },
] as const;

const PRESET_VALUE: Record<SelectionPreset, string[]> = {
  none: [],
  partial: ["read"],
  all: PERMISSIONS.map((p) => p.value),
};

const PRESET_NOTE: Record<SelectionPreset, string> = {
  none: "Nothing ticked — the parent renders the empty box. Clicking it ticks every value at once.",
  partial: "A partial selection — the parent renders the indeterminate dash (aria-checked “mixed”). Clicking it completes the set.",
  all: "Every value ticked — the parent renders the check. Clicking it clears the whole group.",
};

function buildIndeterminateCode(size: CheckboxSize, value: string[]): string {
  const p = ['label="Permissions"', 'selectAllLabel="Select all"'];
  if (size !== "md") p.push(`size="${size}"`);
  p.push("options={permissions}", "value={value}", "onValueChange={setValue}");
  return `${serializeOptions(PERMISSIONS, "permissions")}

const [value, setValue] = React.useState<string[]>(${serializeValues(value)});

{/* the parent's glyph is DERIVED — dash while partial, check when every value is ticked */}
<CheckboxGroup
${p.map((s) => `  ${s}`).join("\n")}
/>

{/* the same dash, standalone: \`indeterminate\` is just a prop */}
<Checkbox indeterminate label="Partially selected" />`;
}

function IndeterminatePlayground() {
  const [size, setSize] = React.useState<CheckboxSize>("md");
  const [value, setValue] = React.useState<string[]>(PRESET_VALUE.partial);

  const preset: SelectionPreset = value.length === 0 ? "none" : value.length === PERMISSIONS.length ? "all" : "partial";

  return (
    <StoryPlayground
      title="Indeterminate (the tri-state dash)"
      description="The third box state. A “select all” parent DERIVES it — dash while the selection is partial — but it is also a plain prop you can drive yourself. Switch the selection (or tick rows in the preview) and watch the parent glyph crossfade."
      preview={
        <div className="flex w-full max-w-sm flex-col gap-6">
          <CheckboxGroup label="Permissions" selectAllLabel="Select all" size={size} options={PERMISSIONS} value={value} onValueChange={setValue} />
          <div className="border-t border-border pt-4">
            <Checkbox size={size} indeterminate label="Partially selected" hint="The same glyph, set directly with the indeterminate prop." />
          </div>
        </div>
      }
      controls={
        <>
          <ControlSelect label="Selection" value={preset} options={SELECTION_OPTIONS} onChange={(v) => setValue(PRESET_VALUE[v])} />
          <Field label="Size">
            <SegmentedControl aria-label="Size" value={size} options={SIZE_OPTIONS} onChange={setSize} />
          </Field>
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-fg-muted">{PRESET_NOTE[preset]}</p>
          <CodeBlock code={buildIndeterminateCode(size, value)} />
        </div>
      }
    />
  );
}

/* ---- Error in a form — the Field validity contract, and the state that can't exist ---- */

function buildFormErrorCode(required: boolean, message: boolean, hint: boolean): string {
  const p = ['name="terms"'];
  if (required) p.push("required");
  p.push('label="I agree to the terms of service"');
  if (hint) p.push('hint="You can read them in full at acme.com/terms."');
  p.push("checked={accepted}", "onCheckedChange={setAccepted}");
  if (message) p.push('error={invalid ? "You must accept the terms to continue" : undefined}  // a truthy error implies invalid');
  else p.push("invalid={invalid}");
  return `const [accepted, setAccepted] = React.useState(false);
const [attempted, setAttempted] = React.useState(false);

// invalid ⟺ required && !checked — a ticked box has already satisfied its
// requirement, so a checked checkbox can never be invalid.
const invalid = ${required ? "attempted && !accepted;" : "false; // nothing is required here, so nothing can be invalid"}

<form noValidate onSubmit={(e) => { e.preventDefault(); setAttempted(true); }}>
  <Checkbox
${p.map((s) => `    ${s}`).join("\n")}
  />
  <Button type="submit">Continue</Button>
</form>`;
}

function FormErrorPlayground() {
  const [required, setRequired] = React.useState(true);
  const [message, setMessage] = React.useState(true);
  const [hint, setHint] = React.useState(true);
  const [accepted, setAccepted] = React.useState(false);
  const [attempted, setAttempted] = React.useState(true);

  const invalid = required && attempted && !accepted;

  return (
    <StoryPlayground
      title="Error in a form"
      description="The Field contract on a boolean control: a non-empty error implies invalid (red ring + aria-invalid) and renders below the row. The hint stays put — it belongs to the row, not to a field frame, so a checkbox has no hint→error swap (CheckboxGroup, which does own the frame, swaps them). The catch only a checkbox has: invalid ⟺ required && !checked, so ticking the box is what releases the error and a checked box can never be invalid."
      preview={
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            setAttempted(true);
          }}
          className="flex w-full max-w-sm flex-col gap-5"
        >
          <Checkbox
            name="terms"
            required={required}
            label="I agree to the terms of service"
            hint={hint ? "You can read them in full at acme.com/terms." : undefined}
            checked={accepted}
            onCheckedChange={setAccepted}
            invalid={!message && invalid}
            error={message && invalid ? "You must accept the terms to continue" : undefined}
          />
          <Button type="submit">Continue</Button>
        </form>
      }
      controls={
        <>
          <ControlToggle label="Required" checked={required} onChange={setRequired} />
          <ControlToggle label="Error message (vs. invalid only)" checked={message} onChange={setMessage} />
          <ControlToggle label="Hint" checked={hint} onChange={setHint} />
          <button
            type="button"
            onClick={() => {
              setAccepted(false);
              setAttempted(true);
            }}
            className="rounded-lg border border-border bg-bg px-3 py-2 text-sm font-semibold text-fg-secondary transition-colors hover:bg-bg-muted"
          >
            Reset to invalid
          </button>
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-fg-muted">
            {!required
              ? "Not required — the box can sit unticked forever, so there is nothing to invalidate."
              : accepted
                ? "Ticked → the requirement is satisfied, so the error releases. Note the checked brand ring: it deliberately covers the error ring, because “checked + invalid” must never occur."
                : message
                  ? "Unticked after a submit → error is non-empty, which implies invalid: red ring, aria-invalid, and the message under the row (the hint stays — no swap on a checkbox)."
                  : "Unticked after a submit, with invalid but no error string → the red ring and aria-invalid only, and no message at all."}
          </p>
          <CodeBlock code={buildFormErrorCode(required, message, hint)} />
        </div>
      }
    />
  );
}

/* ---- Disabled — what fades, and what deliberately does not ---- */

type BoxState = "unchecked" | "checked" | "indeterminate";

const BOX_STATE_OPTIONS = [
  { value: "unchecked", label: "Unchecked" },
  { value: "checked", label: "Checked" },
  { value: "indeterminate", label: "Indeterminate" },
] as const;

function buildDisabledCode(state: BoxState, disabled: boolean, bordered: boolean, size: CheckboxSize): string {
  const p: string[] = [];
  if (bordered) p.push("bordered");
  if (size !== "md") p.push(`size="${size}"`);
  if (state === "checked") p.push("defaultChecked");
  else if (state === "indeterminate") p.push("indeterminate");
  if (disabled) p.push("disabled");
  p.push('label="Locked preference"', 'hint="Your workspace admin controls this setting."');
  return `<Checkbox\n${p.map((s) => `  ${s}`).join("\n")}\n/>`;
}

function DisabledPlayground() {
  const [state, setState] = React.useState<BoxState>("checked");
  const [disabled, setDisabled] = React.useState(true);
  const [bordered, setBordered] = React.useState(false);
  const [size, setSize] = React.useState<CheckboxSize>("md");

  return (
    <StoryPlayground
      title="Disabled"
      description="A locked setting, not a styling variant. Untitled UI fades ONLY the control (opacity-50) — the label and hint keep their resting colour, and a disabled+checked box keeps its brand fill rather than swapping to gray. Flip disabled off to compare."
      preview={
        <div className="w-full max-w-sm" key={`${state}-${disabled}-${bordered}-${size}`}>
          <Checkbox
            size={size}
            bordered={bordered}
            defaultChecked={state === "checked"}
            indeterminate={state === "indeterminate"}
            disabled={disabled}
            label="Locked preference"
            hint="Your workspace admin controls this setting."
          />
        </div>
      }
      controls={
        <>
          <ControlSelect label="Box state" value={state} options={BOX_STATE_OPTIONS} onChange={(v) => setState(v)} />
          <ControlToggle label="Disabled" checked={disabled} onChange={setDisabled} />
          <ControlToggle label="Bordered (card)" checked={bordered} onChange={setBordered} />
          <Field label="Size">
            <SegmentedControl aria-label="Size" value={size} options={SIZE_OPTIONS} onChange={setSize} />
          </Field>
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-fg-muted">
            {!disabled
              ? "Interactive — the whole row (and the card, when bordered) is clickable."
              : state === "unchecked"
                ? "Disabled + unchecked: the box takes a muted surface and a not-allowed cursor, but keeps its resting rim."
                : "Disabled + " +
                  state +
                  ": the brand fill is preserved and simply dimmed — no gray swap. Also note the value of a disabled checkbox is NOT submitted with the form."}
          </p>
          <CodeBlock code={buildDisabledCode(state, disabled, bordered, size)} />
        </div>
      }
    />
  );
}

/* ---- Select all across a group — allValues and the locked-row trap ---- */

const SEATS: CheckboxGroupOption[] = [
  { value: "olivia", label: "Olivia Rhye", hint: "olivia@acme.com" },
  { value: "phoenix", label: "Phoenix Baker", hint: "phoenix@acme.com" },
  { value: "lana", label: "Lana Steiner", hint: "lana@acme.com" },
  { value: "candice", label: "Candice Wu", hint: "Pending invite — not billable yet." },
];

function seatOptions(lock: boolean): CheckboxGroupOption[] {
  return SEATS.map((s) => (lock && s.value === "candice" ? { ...s, disabled: true } : s));
}

function buildSelectAllCode(lock: boolean, exclude: boolean, size: CheckboxSize, value: string[]): string {
  const roster = lock && exclude ? SEATS.filter((s) => s.value !== "candice").map((s) => s.value) : SEATS.map((s) => s.value);
  const p = ['label="Billing seats"', 'hint="You are billed $8 per selected seat."', 'selectAllLabel="Select all seats"'];
  if (size !== "md") p.push(`size="${size}"`);
  p.push("options={seats}", `allValues={${serializeValues(roster)}}`, "value={value}", "onValueChange={setValue}");
  return `${serializeOptions(seatOptions(lock), "seats")}

const [value, setValue] = React.useState<string[]>(${serializeValues(value)});

{/* \`allValues\` is the roster the parent controls — keep untickable rows OUT of it */}
<CheckboxGroup
${p.map((s) => `  ${s}`).join("\n")}
/>`;
}

function SelectAllPlayground() {
  const [lock, setLock] = React.useState(true);
  const [exclude, setExclude] = React.useState(true);
  const [size, setSize] = React.useState<CheckboxSize>("md");
  const [value, setValue] = React.useState<string[]>(["olivia"]);

  const roster = lock && exclude ? SEATS.filter((s) => s.value !== "candice").map((s) => s.value) : SEATS.map((s) => s.value);

  return (
    <StoryPlayground
      title="Select all across a group"
      description="selectAllLabel adds the tri-state parent as a one-liner; allValues is the roster it controls. The trap: a disabled row that stays IN the roster can never be ticked, so the parent can never reach the full check — leave it out."
      preview={
        <CheckboxGroup
          label="Billing seats"
          hint="You are billed $8 per selected seat."
          selectAllLabel="Select all seats"
          size={size}
          options={seatOptions(lock)}
          allValues={roster}
          value={value}
          onValueChange={setValue}
          className="w-full max-w-sm"
        />
      }
      controls={
        <>
          <ControlToggle label="Lock the pending invite (disabled)" checked={lock} onChange={setLock} />
          <ControlToggle label="Exclude it from allValues" checked={exclude} onChange={setExclude} />
          <Field label="Size">
            <SegmentedControl aria-label="Size" value={size} options={SIZE_OPTIONS} onChange={setSize} />
          </Field>
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-fg-muted">
            {!lock
              ? `Every seat is selectable, so allValues is simply all ${SEATS.length} values — “select all” reaches the full check.`
              : exclude
                ? "The pending invite is disabled and left OUT of allValues, so “select all” fills every seat it can actually reach — tick it and the parent reaches a full check."
                : "The pending invite is disabled but still IN allValues — Base UI won't toggle a disabled child, so the parent is stuck on the dash no matter what you tick."}{" "}
            {value.length} of {SEATS.length} seats selected.
          </p>
          <CodeBlock code={buildSelectAllCode(lock, exclude, size, value)} />
        </div>
      }
    />
  );
}

/* ============================================================ 4 · THE FAMILY — CheckboxGroup */

type GroupCfg = {
  label: string;
  hint: string;
  size: CheckboxSize;
  orientation: Orientation;
  tooltip: boolean;
  tooltipDescription: boolean;
  required: boolean;
  hideRequiredIndicator: boolean;
  selectAll: boolean;
  bordered: boolean;
  invalid: boolean;
  error: boolean;
  disabled: boolean;
};

function buildGroupCode(c: GroupCfg): string {
  const p: string[] = [];
  if (c.label) p.push(`label="${c.label}"`);
  else p.push(`aria-label="Notification topics"`);
  if (c.hint) p.push(`hint="${c.hint}"`);
  if (c.tooltip) p.push('tooltip="How often you hear from us"');
  if (c.tooltip && c.tooltipDescription) p.push('tooltipDescription="You can fine-tune this later in settings."');
  if (c.required) p.push("required");
  if (c.required && c.hideRequiredIndicator) p.push("hideRequiredIndicator");
  if (c.selectAll) p.push('selectAllLabel="Select all"');
  if (c.size !== "md") p.push(`size="${c.size}"`);
  if (c.orientation !== "vertical") p.push(`orientation="${c.orientation}"`);
  if (c.bordered) p.push("bordered");
  if (c.invalid && !c.error) p.push("invalid");
  if (c.error) p.push('error="Pick at least one topic"');
  if (c.disabled) p.push("disabled");
  p.push("options={topics}", 'defaultValue={["product"]}');
  return `${serializeOptions(TOPIC_OPTIONS, "topics")}

<CheckboxGroup\n${p.map((s) => `  ${s}`).join("\n")}\n/>`;
}

function CheckboxGroupPlayground() {
  const [cfg, setCfg] = React.useState<GroupCfg>({
    label: "Email notifications",
    hint: "Choose what lands in your inbox.",
    size: "md",
    orientation: "vertical",
    tooltip: false,
    tooltipDescription: false,
    required: false,
    hideRequiredIndicator: false,
    selectAll: false,
    bordered: false,
    invalid: false,
    error: false,
    disabled: false,
  });

  function set<K extends keyof GroupCfg>(key: K, value: GroupCfg[K]) {
    setCfg((c) => ({ ...c, [key]: value }));
  }

  return (
    <StoryPlayground
      title="CheckboxGroup playground"
      description="The group primitive: one value string array instead of N booleans, wearing the same field chrome as RadioGroup and the inputs (label + required * + help tooltip + hint, with the hint→error swap). size / disabled / invalid / bordered cascade to every child. Every prop is a control."
      preview={
        <CheckboxGroup
          key={`${cfg.selectAll}-${cfg.orientation}`}
          label={cfg.label || undefined}
          aria-label={cfg.label ? undefined : "Notification topics"}
          hint={cfg.hint || undefined}
          tooltip={cfg.tooltip ? "How often you hear from us" : undefined}
          tooltipDescription={cfg.tooltip && cfg.tooltipDescription ? "You can fine-tune this later in settings." : undefined}
          required={cfg.required}
          hideRequiredIndicator={cfg.required && cfg.hideRequiredIndicator}
          selectAllLabel={cfg.selectAll ? "Select all" : undefined}
          size={cfg.size}
          orientation={cfg.orientation}
          bordered={cfg.bordered}
          invalid={cfg.invalid}
          error={cfg.error ? "Pick at least one topic" : undefined}
          disabled={cfg.disabled}
          options={TOPIC_OPTIONS}
          defaultValue={["product"]}
          className="w-full max-w-md"
        />
      }
      controls={
        <>
          <ControlTextInput label="Label" value={cfg.label} onChange={(v) => set("label", v)} />
          <ControlTextInput label="Hint" value={cfg.hint} onChange={(v) => set("hint", v)} />
          <Field label="Size">
            <SegmentedControl aria-label="Size" value={cfg.size} options={SIZE_OPTIONS} onChange={(v) => set("size", v)} />
          </Field>
          <Field label="Orientation">
            <SegmentedControl aria-label="Orientation" value={cfg.orientation} options={ORIENTATION_OPTIONS} onChange={(v) => set("orientation", v)} />
          </Field>
          <ControlToggle label="Label tooltip" checked={cfg.tooltip} onChange={(v) => set("tooltip", v)} />
          {cfg.tooltip ? <ControlToggle label="Tooltip description" checked={cfg.tooltipDescription} onChange={(v) => set("tooltipDescription", v)} /> : null}
          <ControlToggle label="Required (*)" checked={cfg.required} onChange={(v) => set("required", v)} />
          {cfg.required ? (
            <ControlToggle label="Hide required indicator" checked={cfg.hideRequiredIndicator} onChange={(v) => set("hideRequiredIndicator", v)} />
          ) : null}
          <ControlToggle label="Select all (tri-state parent)" checked={cfg.selectAll} onChange={(v) => set("selectAll", v)} />
          <ControlToggle label="Bordered (cards)" checked={cfg.bordered} onChange={(v) => set("bordered", v)} />
          <ControlToggle label="Invalid" checked={cfg.invalid} onChange={(v) => set("invalid", v)} />
          <ControlToggle label="Error message" checked={cfg.error} onChange={(v) => set("error", v)} />
          <ControlToggle label="Disabled" checked={cfg.disabled} onChange={(v) => set("disabled", v)} />
        </>
      }
      footer={<CodeBlock code={buildGroupCode(cfg)} />}
    />
  );
}

/* ============================================================ 5 · REFERENCE (appendix) */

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

const REQUIRED_LABEL = (
  <>
    I agree to the terms <span className="text-fg-error">*</span>
  </>
);

const REF_GROUP_CODE = `${serializeOptions(TOPIC_OPTIONS, "topics")}

{/* label + hint, data-first options */}
<CheckboxGroup label="Email notifications" hint="Choose what lands in your inbox." options={topics} defaultValue={["product"]} />

{/* tri-state “select all” parent + a help tooltip — both one-liners */}
<CheckboxGroup
  label="Notification topics"
  tooltip="How often you hear from us"
  tooltipDescription="You can fine-tune this later in settings."
  selectAllLabel="Select all"
  options={topics}
  defaultValue={["marketing"]}
/>

{/* required asterisk + group-level error (implies invalid on every child) */}
<CheckboxGroup
  label="Legal"
  required
  error="Pick at least one topic"
  options={[
    { value: "tos", label: "Terms of service" },
    { value: "privacy", label: "Privacy policy" },
  ]}
/>

{/* horizontal — a wrapping row instead of a column */}
<CheckboxGroup label="Filters" orientation="horizontal" options={topics} defaultValue={["product"]} />

{/* bordered — every child row becomes a card */}
<CheckboxGroup label="Add-ons" bordered size="lg" options={topics} defaultValue={["security"]} />

{/* disabled — cascades to every child */}
<CheckboxGroup label="Managed by your admin" disabled options={topics} defaultValue={["product"]} />`;

export function CheckboxPage() {
  return (
    <div className="flex flex-col gap-12">
      <PageHeader
        title="Checkbox"
        description="A single boolean / tri-state checkbox on Base UI — two sizes, an always-brand fill, optional label + supporting hint, disabled / required / invalid states — plus CheckboxGroup for value-array state and one-liner select-all. Light and dark."
        importLine={'import { Checkbox, CheckboxGroup } from "jenosizeui"'}
      />

      {/* ============================ KITCHEN-SINK PLAYGROUND ============================ */}
      <CheckboxPlayground />

      {/* ================================= STORIES ====================================== */}
      <Category title="Stories" description="Checkbox doing real work — the rows it actually ships in, and how it behaves when reality gets messy." />

      <ExampleBlock
        hero
        title="At a glance"
        description="The distinct looks in one row: the three box states, a label + supporting hint row, a bordered card, and a group with its tri-state “select all” parent."
        code={GLANCE_CODE}
      >
        <div className="flex w-full flex-wrap items-start gap-x-12 gap-y-8">
          <div className="flex items-center gap-4">
            <Checkbox aria-label="Unchecked" />
            <Checkbox defaultChecked aria-label="Checked" />
            <Checkbox indeterminate aria-label="Indeterminate" />
          </div>
          <Checkbox defaultChecked label="Email notifications" hint="Get notified when someone mentions you." className="max-w-xs" />
          <Checkbox bordered defaultChecked label="Extra seats" hint="$8 per seat / month." className="w-64" />
          <CheckboxGroup
            label="Notify me about"
            selectAllLabel="Select all"
            defaultValue={["product"]}
            options={[
              { value: "product", label: "Product updates" },
              { value: "security", label: "Security alerts" },
            ]}
          />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Terms accept"
        description="The most common checkbox in any product: a required row that gates a submit. Press Create account while it is unticked to see the error engage — and note that ticking it is what releases the error, because a checked box has satisfied its requirement."
        code={TERMS_CODE}
        align="center"
      >
        <CreateAccountForm />
      </ExampleBlock>

      <ExampleBlock
        title="Settings list"
        description="The everyday preferences card: labelled groups of label+hint rows. The whole row (hint included) toggles its box, the locked “Security alerts” row is a per-option disabled, and the size set on a group cascades to every child — Email runs at the roomier lg, Push at the default md."
        code={SETTINGS_CODE}
        align="center"
      >
        <NotificationSettings />
      </ExampleBlock>

      <AddonPickerPlayground />

      <ExampleBlock
        title="Bulk selection table"
        code={BULK_TABLE_CODE}
        description="The killer composition: a team-members table whose header checkbox is the group’s tri-state parent — dash while the selection is partial, check when every selectable row is on, empty when none. The “pending invite” row is disabled and excluded from allValues; the footer count and the Notify button react live to the value array."
      >
        <BulkSelectionTable />
      </ExampleBlock>

      {/* ============================ BEHAVIORAL (the rubric) =========================== */}
      <Category
        title="Under real-world conditions"
        description="The behaviours a variant grid never shows: the tri-state dash, the validity contract in a live form, a locked row, and select-all over a roster that contains something untickable — each its own playground."
      />

      <IndeterminatePlayground />
      <FormErrorPlayground />
      <DisabledPlayground />
      <SelectAllPlayground />

      {/* ============================== THE FAMILY ====================================== */}
      <Category title="The Checkbox family" description="CheckboxGroup — the value-array group with the shared field chrome — with every prop as a control." />

      <CheckboxGroupPlayground />

      {/* =============================== REFERENCE ====================================== */}
      <Category
        title="Reference"
        description="The exhaustive matrix — every size, box state, slot, and state, in light AND dark. Coverage lives here so the stories above can stay focused."
      />

      <ExampleBlock
        title="Sizes & box states"
        description="Two sizes — md (16px box, gap-2, text-sm, the default) and lg (20px box, gap-3, text-md) — across the three box states: unchecked, checked, and the indeterminate tri-state dash. The fill is always brand; the glyph crossfades in and out on the same 100ms linear curve as the fill. The bottom row shows the bare md boxes."
        code={`{/* md (default) — unchecked · checked · indeterminate */}
<Checkbox label="Unchecked (md)" />
<Checkbox defaultChecked label="Checked (md)" />
<Checkbox indeterminate label="Indeterminate (md)" />

{/* lg — unchecked · checked · indeterminate */}
<Checkbox size="lg" label="Unchecked (lg)" />
<Checkbox size="lg" defaultChecked label="Checked (lg)" />
<Checkbox size="lg" indeterminate label="Indeterminate (lg)" />

{/* bare md boxes — aria-label only */}
<Checkbox aria-label="Unchecked md" />
<Checkbox defaultChecked aria-label="Checked md" />
<Checkbox indeterminate aria-label="Indeterminate md" />`}
      >
        <div className="flex flex-col gap-5">
          {(["md", "lg"] as const).map((s) => (
            <div key={s} className="flex flex-wrap items-center gap-8">
              <Checkbox size={s} label={`Unchecked (${s})`} />
              <Checkbox size={s} defaultChecked label={`Checked (${s})`} />
              <Checkbox size={s} indeterminate label={`Indeterminate (${s})`} />
            </div>
          ))}
          <div className="flex items-center gap-8">
            <span className="w-8 text-sm text-fg-muted">md</span>
            <Checkbox aria-label="Unchecked md" />
            <Checkbox defaultChecked aria-label="Checked md" />
            <Checkbox indeterminate aria-label="Indeterminate md" />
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

{/* lg size + hint — the text column steps up to text-md */}
<Checkbox size="lg" defaultChecked label="Subscribe to the newsletter" hint="Product news and the occasional offer. Unsubscribe at any time." />`}
      >
        <div className="flex flex-col gap-5">
          <Checkbox label="Remember me on this device" />
          <Checkbox defaultChecked label="Email notifications" hint="Get notified when someone mentions you in a comment." />
          <Checkbox size="lg" defaultChecked label="Subscribe to the newsletter" hint="Product news and the occasional offer. Unsubscribe at any time." />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Bordered (card)"
        description="With `bordered`, the box + text sit in a full-width card whose border turns brand when checked. The whole card is clickable. Shown stacked (unchecked, checked, disabled, both sizes) and as a 2-column add-on picker grid."
        code={`{/* bordered cards — border turns brand when checked; the whole card is clickable */}
<Checkbox bordered defaultChecked label="Email notifications" hint="Get notified when someone mentions you." />
<Checkbox bordered label="Product updates" hint="Occasional news about new features." />
<Checkbox bordered size="lg" defaultChecked label="Security alerts" hint="Important account activity." />

{/* disabled + checked — brand fill dims, the card border stays */}
<Checkbox bordered disabled defaultChecked label="Locked preference" hint="You don't have permission to change this." />

{/* 2-column add-on picker grid */}
<div className="grid grid-cols-2 gap-3">
  <Checkbox bordered defaultChecked label="Extra seats" hint="$8 per seat/month." />
  <Checkbox bordered label="Priority support" hint="$29 per month." />
  <Checkbox bordered label="Audit logs" hint="$19 per month." />
  <Checkbox bordered defaultChecked label="SSO / SAML" hint="$49 per month." />
</div>`}
      >
        <div className="flex w-full max-w-md flex-col gap-4">
          <Checkbox bordered label="Email notifications" hint="Get notified when someone mentions you." defaultChecked />
          <Checkbox bordered label="Product updates" hint="Occasional news about new features." />
          <Checkbox bordered size="lg" label="Security alerts" hint="Important account activity." defaultChecked />
          <Checkbox bordered label="Locked preference" hint="You don't have permission to change this." disabled defaultChecked />
          <div className="grid grid-cols-2 gap-3">
            <Checkbox bordered label="Extra seats" hint="$8 per seat/month." defaultChecked />
            <Checkbox bordered label="Priority support" hint="$29 per month." />
            <Checkbox bordered label="Audit logs" hint="$19 per month." />
            <Checkbox bordered label="SSO / SAML" hint="$49 per month." defaultChecked />
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Disabled"
        description="Non-interactive: only the box fades to opacity-50. A disabled + checked box keeps its brand fill (simply dimmed) — it does NOT swap to gray — and the label and hint keep their full resting color (matching Untitled UI)."
        code={`<Checkbox disabled label="Disabled · unchecked" />

<Checkbox disabled defaultChecked label="Disabled · checked" hint="Only the box dims — this text stays full color." />

<Checkbox disabled indeterminate label="Disabled · indeterminate" />

<Checkbox size="lg" disabled defaultChecked label="Disabled · checked (lg)" />`}
      >
        <div className="flex flex-col gap-5">
          <Checkbox disabled label="Disabled · unchecked" />
          <Checkbox disabled defaultChecked label="Disabled · checked" hint="Only the box dims — this text stays full color." />
          <Checkbox disabled indeterminate label="Disabled · indeterminate" />
          <Checkbox size="lg" disabled defaultChecked label="Disabled · checked (lg)" />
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
          <Checkbox error="You must accept the terms to continue" label="I agree to the terms" />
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
        description="required sets aria-required on the hidden input — it does not add its own asterisk (the * is a field/group-label convention). Compose a marker into the label node when you want a visible indicator, and pair with error for validation feedback."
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
        description="A bare box (no label) needs an aria-label for assistive tech — see the bulk-selection table above for the real table-row composition. A checkbox with a hint but no label renders the supporting text inline."
        code={`{/* bare boxes — aria-label only (no visible label) */}
<Checkbox aria-label="Select row 1" />
<Checkbox aria-label="Select row 2" defaultChecked />
<Checkbox aria-label="Select row 3" indeterminate />
<Checkbox size="lg" aria-label="Select row 4 (lg)" defaultChecked />

{/* hint but no label — the supporting text renders inline */}
<Checkbox aria-label="Acknowledge" hint="I understand this action cannot be undone." />`}
      >
        <div className="flex flex-col gap-5">
          <div className="flex items-center gap-6">
            <Checkbox aria-label="Select row 1" />
            <Checkbox aria-label="Select row 2" defaultChecked />
            <Checkbox aria-label="Select row 3" indeterminate />
            <Checkbox size="lg" aria-label="Select row 4 (lg)" defaultChecked />
          </div>
          <Checkbox aria-label="Acknowledge" hint="I understand this action cannot be undone." />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="CheckboxGroup"
        code={REF_GROUP_CODE}
        description="Every group prop at once: the field chrome (label + hint + tooltip + required * + error), the selectAllLabel parent, both orientations, bordered cards, and the disabled cascade. Lead with the data-first options prop; raw <Checkbox value=…> children remain the escape hatch (see the table story)."
      >
        <div className="flex flex-wrap items-start gap-12">
          <CheckboxGroup label="Email notifications" hint="Choose what lands in your inbox." options={TOPIC_OPTIONS} defaultValue={["product"]} />
          <CheckboxGroup
            label="Notification topics"
            tooltip="How often you hear from us"
            tooltipDescription="You can fine-tune this later in settings."
            selectAllLabel="Select all"
            options={TOPIC_OPTIONS}
            defaultValue={["marketing"]}
          />
          <CheckboxGroup
            label="Legal"
            required
            options={[
              { value: "tos", label: "Terms of service" },
              { value: "privacy", label: "Privacy policy" },
            ]}
            error="Pick at least one topic"
          />
          <CheckboxGroup label="Filters" orientation="horizontal" options={TOPIC_OPTIONS} defaultValue={["product"]} />
          <CheckboxGroup label="Add-ons" bordered size="lg" options={TOPIC_OPTIONS} defaultValue={["security"]} className="w-72" />
          <CheckboxGroup label="Managed by your admin" disabled options={TOPIC_OPTIONS} defaultValue={["product"]} />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="In a native form"
        code={IN_FORM_CODE}
        description="Checkbox participates in native forms through its hidden input: name puts it in FormData when checked, value customizes what submits (default “on” — see the newsletter vs digest entries), id pins the input id (auto-generated when omitted), and inputRef exposes the hidden input — used here to focus the required terms box on a failed submit."
      >
        <InFormDemo />
      </ExampleBlock>

      <ExampleBlock
        title="Overflow & edge cases"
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
