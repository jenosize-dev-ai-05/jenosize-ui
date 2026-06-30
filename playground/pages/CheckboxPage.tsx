import * as React from "react";

import { Checkbox, type CheckboxSize } from "../../src";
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
  description: string;
  checked: boolean;
  indeterminate: boolean;
  required: boolean;
  invalid: boolean;
  disabled: boolean;
};

function buildCheckboxCode(c: CheckboxCfg): string {
  const p: string[] = [];
  if (c.label) p.push(`label="${c.label}"`);
  if (c.description) p.push(`description="${c.description}"`);
  if (!c.label && !c.description) p.push(`aria-label="Subscribe"`);
  if (c.size !== "md") p.push(`size="${c.size}"`);
  if (c.indeterminate) p.push("indeterminate");
  if (c.checked && !c.indeterminate) p.push("defaultChecked");
  if (c.required) p.push("required");
  if (c.invalid) p.push(`error="Please accept to continue"`);
  if (c.disabled) p.push("disabled");
  if (p.length === 0) return "<Checkbox />";
  return `<Checkbox\n${p.map((s) => `  ${s}`).join("\n")}\n/>`;
}

function CheckboxPlayground() {
  const [cfg, setCfg] = React.useState<CheckboxCfg>({
    size: "md",
    label: "Email notifications",
    description: "Get notified when someone mentions you.",
    checked: true,
    indeterminate: false,
    required: false,
    invalid: false,
    disabled: false,
  });

  function set<K extends keyof CheckboxCfg>(key: K, value: CheckboxCfg[K]) {
    setCfg((c) => ({ ...c, [key]: value }));
  }

  // Controlled preview: clicking the box drives `checked` and clears the
  // tri-state dash (toggling an indeterminate box resolves it to checked).
  const preview = (
    <Checkbox
      size={cfg.size}
      label={cfg.label || undefined}
      description={cfg.description || undefined}
      aria-label={!cfg.label && !cfg.description ? "Subscribe" : undefined}
      checked={cfg.checked}
      onCheckedChange={(next) => setCfg((s) => ({ ...s, checked: next, indeterminate: false }))}
      indeterminate={cfg.indeterminate}
      required={cfg.required}
      error={cfg.invalid ? "Please accept to continue" : undefined}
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
          <ControlTextInput label="Description" value={cfg.description} onChange={(v) => set("description", v)} />
          <ControlToggle label="Checked" checked={cfg.checked} onChange={(v) => set("checked", v)} />
          <ControlToggle label="Indeterminate" checked={cfg.indeterminate} onChange={(v) => set("indeterminate", v)} />
          <ControlToggle label="Required" checked={cfg.required} onChange={(v) => set("required", v)} />
          <ControlToggle label="Error" checked={cfg.invalid} onChange={(v) => set("invalid", v)} />
          <ControlToggle label="Disabled" checked={cfg.disabled} onChange={(v) => set("disabled", v)} />
        </ControlPanel>
      </div>

      <CodeBlock code={buildCheckboxCode(cfg)} />
    </section>
  );
}

/* ---------------------------------------------------------------- select-all demo */

const NEWSLETTER_TOPICS = ["Marketing emails", "Product updates", "Security alerts"] as const;

/** Interactive tri-state header: the "Select all" box reflects partial selection
 *  as indeterminate, and toggling it checks/unchecks every child. */
function SelectAllDemo() {
  const [checked, setChecked] = React.useState<boolean[]>([true, false, false]);

  const allChecked = checked.every(Boolean);
  const noneChecked = checked.every((c) => !c);
  const isIndeterminate = !allChecked && !noneChecked;

  return (
    <div className="flex w-full max-w-xs flex-col gap-3">
      <Checkbox
        label="Select all"
        checked={allChecked}
        indeterminate={isIndeterminate}
        onCheckedChange={(next) => setChecked(NEWSLETTER_TOPICS.map(() => next))}
      />
      <div className="ml-8 flex flex-col gap-3">
        {NEWSLETTER_TOPICS.map((topic, i) => (
          <Checkbox key={topic} label={topic} checked={checked[i]} onCheckedChange={(next) => setChecked((prev) => prev.map((c, j) => (j === i ? next : c)))} />
        ))}
      </div>
    </div>
  );
}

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
        description="A single boolean / tri-state checkbox on Base UI: two sizes, an always-brand fill, optional label + supporting description, and disabled / required / invalid states — light and dark."
        importLine={'import { Checkbox } from "jenosizeui"'}
      />

      <CheckboxPlayground />

      <ExampleBlock
        title="Sizes"
        description="Two sizes: sm (16px box, gap-2) and md (20px box, gap-3, default). The label stays text-sm at both sizes; the box, glyph, and row gap scale."
      >
        <div className="flex flex-col gap-5">
          {(["sm", "md"] as const).map((s) => (
            <div key={s} className="flex flex-wrap items-center gap-8">
              <Checkbox size={s} label={`Unchecked (${s})`} />
              <Checkbox size={s} defaultChecked label={`Checked (${s})`} />
              <Checkbox size={s} indeterminate label={`Indeterminate (${s})`} />
            </div>
          ))}
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Checked states"
        description="The three box states — unchecked, checked, and the indeterminate tri-state dash. The fill is always brand; indeterminate shares the checked fill but draws a dash instead of the check."
      >
        <div className="flex flex-col gap-6">
          {(["md", "sm"] as const).map((s) => (
            <div key={s} className="flex items-center gap-8">
              <span className="w-8 text-sm text-fg-muted">{s}</span>
              <Checkbox size={s} aria-label={`Unchecked ${s}`} data-fidelity={s === "md" ? "unchecked" : undefined} />
              <Checkbox size={s} defaultChecked aria-label={`Checked ${s}`} data-fidelity={s === "md" ? "checked" : undefined} />
              <Checkbox size={s} indeterminate aria-label={`Indeterminate ${s}`} data-fidelity={s === "md" ? "indeterminate" : undefined} />
            </div>
          ))}
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Label & description"
        description="A label makes the whole row clickable. Add a description for supporting text under the label — it is wired to the input via aria-describedby and aligns with the box at the top (items-start)."
      >
        <div className="flex flex-col gap-5">
          <Checkbox label="Remember me on this device" />
          <Checkbox defaultChecked label="Email notifications" description="Get notified when someone mentions you in a comment." />
          <Checkbox
            size="sm"
            defaultChecked
            label="Subscribe to the newsletter"
            description="Product news and the occasional offer. Unsubscribe at any time."
          />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Disabled"
        description="Non-interactive and faded to opacity-50. A disabled + checked box keeps its brand fill (simply dimmed) — it does NOT swap to gray — and the label and description dim with it."
      >
        <div className="flex flex-col gap-5">
          <Checkbox disabled label="Disabled · unchecked" />
          <Checkbox disabled defaultChecked label="Disabled · checked" description="The brand fill is preserved and dimmed to 50%." data-fidelity="disabled" />
          <Checkbox disabled indeterminate label="Disabled · indeterminate" />
          <Checkbox size="sm" disabled defaultChecked label="Disabled · checked (sm)" />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Error & invalid"
        description="invalid paints a red border and switches the focus ring to the error ring; error adds a message below (and implies invalid). Both set aria-invalid on the input."
      >
        <div className="flex flex-col gap-5">
          <Checkbox invalid label="Invalid (no message)" />
          <Checkbox invalid defaultChecked label="Invalid · checked" />
          <Checkbox error="You must accept the terms to continue" label="I agree to the terms" data-fidelity="error" />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Required"
        description="required sets aria-required on the hidden input — it does not add its own asterisk. Compose a marker into the label node when you want a visible indicator, and pair with error for validation feedback."
      >
        <div className="flex flex-col gap-5">
          <Checkbox required label="I accept the privacy policy" />
          <Checkbox required label={REQUIRED_LABEL} />
          <Checkbox required error="You must accept the terms to continue" label={REQUIRED_LABEL} />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Standalone & description-only"
        description="A bare box (no label) needs an aria-label for assistive tech — ideal for table-row selectors. A checkbox with a description but no label renders the supporting text inline."
      >
        <div className="flex flex-col gap-5">
          <div className="flex items-center gap-6">
            <Checkbox aria-label="Select row 1" />
            <Checkbox aria-label="Select row 2" defaultChecked />
            <Checkbox aria-label="Select row 3" indeterminate />
            <Checkbox size="sm" aria-label="Select row 4 (sm)" defaultChecked />
          </div>
          <Checkbox aria-label="Acknowledge" description="I understand this action cannot be undone." />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Select all (indeterminate)"
        description="A live tri-state header: the “Select all” box shows the dash while the selection is partial, the check when every child is on, and empty when none are."
      >
        <SelectAllDemo />
      </ExampleBlock>

      <ExampleBlock
        title="Edge cases"
        description="Long label text wraps to multiple lines while the box stays pinned to the first line (items-start); a long description wraps beneath the label in a width-constrained container."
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
              description="Keep your data up to date by allowing the app to refresh content in the background even when it is not actively open on your screen."
            />
          </div>
        </div>
      </ExampleBlock>
    </div>
  );
}
