import { Check, Copy, Mail, Search } from "lucide-react";
import * as React from "react";

import { Button, cn, Input, InputAddon, type InputSize } from "../../src";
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
] as const;

type InputType = (typeof TYPE_OPTIONS)[number]["value"];

const AFFIX_OPTIONS = [
  { value: "none", label: "none" },
  { value: "leadingIcon", label: "leading icon" },
  { value: "trailingIcon", label: "trailing icon" },
  { value: "prefix", label: "prefix (https://)" },
  { value: "suffix", label: "suffix (USD)" },
  { value: "addonSelect", label: "leading addon (protocol select)" },
  { value: "addonButton", label: "trailing addon (Copy button)" },
  { value: "addonUnit", label: "trailing addon (USD unit)" },
] as const;

type Affix = (typeof AFFIX_OPTIONS)[number]["value"];

const PROTOCOL_SELECT_CLASS = "-ml-3 self-stretch border-r border-border-strong bg-transparent pr-2 pl-3 text-md text-fg-muted outline-none";
const COPY_BUTTON_CLASS = "-mr-3 self-stretch rounded-none border-0 border-l border-border-strong shadow-none ring-0 outline-none";

const AFFIX_CODE: Record<Affix, string | null> = {
  none: null,
  leadingIcon: "leadingIcon={<Mail />}",
  trailingIcon: "trailingIcon={<Mail />}",
  prefix: 'prefix="https://"',
  suffix: 'suffix="USD"',
  addonSelect: `leadingAddon={
    <select aria-label="Protocol" defaultValue="https://" className="${PROTOCOL_SELECT_CLASS}">
      <option value="https://">https://</option>
      <option value="http://">http://</option>
    </select>
  }`,
  addonButton: `trailingAddon={
    <Button variant="secondary" iconOnly leadingIcon={<Copy />} aria-label="Copy link" className="${COPY_BUTTON_CLASS}" />
  }`,
  addonUnit: 'trailingAddon={<InputAddon side="trailing">USD</InputAddon>}',
};

type Cfg = {
  size: InputSize;
  type: InputType;
  affix: Affix;
  hint: boolean;
  tooltip: boolean;
  tooltipDescription: boolean;
  shortcut: boolean;
  scrollFade: boolean;
  required: boolean;
  hideRequiredIndicator: boolean;
  invalid: boolean;
  error: boolean;
  disabled: boolean;
  readOnly: boolean;
  fullWidth: boolean;
};

const PLACEHOLDER: Record<InputType, string> = {
  text: "Olivia Rhye",
  email: "jane@acme.com",
  password: "••••••••",
};

function buildCode(c: Cfg): string {
  const p = ['label="Email"', `type="${c.type}"`, `placeholder="${PLACEHOLDER[c.type]}"`];
  if (c.size !== "md") p.push(`size="${c.size}"`);
  // The USD addon mirrors the field size in the preview, so its codegen must too
  // (InputAddon defaults size="md" — a hardcoded string would misrender at sm/lg).
  const affixProp =
    c.affix === "addonUnit"
      ? `trailingAddon={<InputAddon side="trailing"${c.size === "md" ? "" : ` size="${c.size}"`}>USD</InputAddon>}`
      : AFFIX_CODE[c.affix];
  if (affixProp) p.push(affixProp);
  if (c.hint) p.push('hint="We\'ll never share it."');
  if (c.tooltip) p.push('tooltip="We only use this to send receipts."');
  if (c.tooltip && c.tooltipDescription) p.push('tooltipDescription="Receipts are sent monthly."');
  if (c.shortcut) p.push("shortcut");
  if (c.scrollFade) p.push("scrollFade");
  if (c.required) p.push("required");
  if (c.required && c.hideRequiredIndicator) p.push("hideRequiredIndicator");
  if (c.invalid && !c.error) p.push("invalid");
  if (c.error) p.push('error="Enter a valid email"');
  if (c.disabled) p.push("disabled");
  if (c.readOnly) p.push("readOnly");
  if (c.fullWidth) p.push("fullWidth");
  return `<Input\n${p.map((s) => `  ${s}`).join("\n")}\n/>`;
}

function InputPlayground() {
  const [cfg, setCfg] = React.useState<Cfg>({
    size: "md",
    type: "text",
    affix: "none",
    hint: false,
    tooltip: false,
    tooltipDescription: false,
    shortcut: false,
    scrollFade: false,
    required: false,
    hideRequiredIndicator: false,
    invalid: false,
    error: false,
    disabled: false,
    readOnly: false,
    fullWidth: true,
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
            leadingIcon={cfg.affix === "leadingIcon" ? <Mail /> : undefined}
            trailingIcon={cfg.affix === "trailingIcon" ? <Mail /> : undefined}
            prefix={cfg.affix === "prefix" ? "https://" : undefined}
            suffix={cfg.affix === "suffix" ? "USD" : undefined}
            leadingAddon={
              cfg.affix === "addonSelect" ? (
                <select aria-label="Protocol" defaultValue="https://" className={PROTOCOL_SELECT_CLASS}>
                  <option value="https://">https://</option>
                  <option value="http://">http://</option>
                </select>
              ) : undefined
            }
            trailingAddon={
              cfg.affix === "addonButton" ? (
                <Button variant="secondary" iconOnly leadingIcon={<Copy />} aria-label="Copy link" className={COPY_BUTTON_CLASS} />
              ) : cfg.affix === "addonUnit" ? (
                <InputAddon side="trailing" size={cfg.size}>
                  USD
                </InputAddon>
              ) : undefined
            }
            hint={cfg.hint ? "We'll never share it." : undefined}
            tooltip={cfg.tooltip ? "We only use this to send receipts." : undefined}
            tooltipDescription={cfg.tooltip && cfg.tooltipDescription ? "Receipts are sent monthly." : undefined}
            shortcut={cfg.shortcut}
            scrollFade={cfg.scrollFade}
            required={cfg.required}
            hideRequiredIndicator={cfg.required && cfg.hideRequiredIndicator}
            invalid={cfg.invalid}
            error={cfg.error ? "Enter a valid email" : undefined}
            disabled={cfg.disabled}
            readOnly={cfg.readOnly}
            fullWidth={cfg.fullWidth}
          />
        </div>

        <ControlPanel>
          <Field label="Size">
            <SegmentedControl aria-label="Size" value={cfg.size} options={SIZE_OPTIONS} onChange={(v) => set("size", v)} />
          </Field>
          <ControlSelect label="Type" value={cfg.type} options={TYPE_OPTIONS} onChange={(v) => set("type", v)} />
          <ControlSelect label="Affix / addon" value={cfg.affix} options={AFFIX_OPTIONS} onChange={(v) => set("affix", v)} />
          <ControlToggle label="Hint" checked={cfg.hint} onChange={(v) => set("hint", v)} />
          <ControlToggle label="Label tooltip" checked={cfg.tooltip} onChange={(v) => set("tooltip", v)} />
          {cfg.tooltip ? <ControlToggle label="Tooltip description" checked={cfg.tooltipDescription} onChange={(v) => set("tooltipDescription", v)} /> : null}
          <ControlToggle label="Shortcut (⌘K)" checked={cfg.shortcut} onChange={(v) => set("shortcut", v)} />
          <ControlToggle label="Scroll fade" checked={cfg.scrollFade} onChange={(v) => set("scrollFade", v)} />
          <ControlToggle label="Required" checked={cfg.required} onChange={(v) => set("required", v)} />
          {cfg.required ? (
            <ControlToggle label="Hide required indicator" checked={cfg.hideRequiredIndicator} onChange={(v) => set("hideRequiredIndicator", v)} />
          ) : null}
          <ControlToggle label="Invalid" checked={cfg.invalid} onChange={(v) => set("invalid", v)} />
          <ControlToggle label="Error message" checked={cfg.error} onChange={(v) => set("error", v)} />
          <ControlToggle label="Disabled" checked={cfg.disabled} onChange={(v) => set("disabled", v)} />
          <ControlToggle label="Read-only" checked={cfg.readOnly} onChange={(v) => set("readOnly", v)} />
          <ControlToggle label="Full width" checked={cfg.fullWidth} onChange={(v) => set("fullWidth", v)} />
        </ControlPanel>
      </div>

      <CodeBlock code={buildCode(cfg)} />
    </section>
  );
}

/** Password-strength checklist — proves `hint` accepts rich ReactNode (rendered in a
 *  `<div>`, so block content is valid) like Untitled UI's password input. */
function PasswordChecklist() {
  const rules = [
    { ok: true, text: "At least 8 characters" },
    { ok: true, text: "One uppercase letter" },
    { ok: false, text: "One number" },
  ];
  return (
    <ul className="mt-0.5 flex flex-col gap-1.5">
      {rules.map((r) => (
        <li key={r.text} className="flex items-center gap-2">
          <Check className={cn("size-4 shrink-0", r.ok ? "text-fg-success" : "text-fg-subtle")} />
          <span className={r.ok ? "text-fg" : "text-fg-muted"}>{r.text}</span>
        </li>
      ))}
    </ul>
  );
}

/** Controlled `value` + `onChange` mirrored into a live readout, next to an
 *  uncontrolled `defaultValue` sibling. */
function ControlledDemo() {
  const [value, setValue] = React.useState("Olivia");
  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <Input label="Controlled" value={value} onChange={(e) => setValue(e.target.value)} placeholder="Type here…" fullWidth />
        <p className="text-sm text-fg-muted">
          value: <code className="rounded bg-bg-muted px-1 py-0.5 font-mono text-xs text-fg">{value === "" ? "(empty)" : value}</code>
        </p>
      </div>
      <Input label="Uncontrolled" defaultValue="Olivia" hint="defaultValue — the DOM owns the value after mount." fullWidth />
    </div>
  );
}

const CONTROLLED_CODE = `const [value, setValue] = React.useState("Olivia");

<Input label="Controlled" value={value} onChange={(e) => setValue(e.target.value)} fullWidth />
<Input label="Uncontrolled" defaultValue="Olivia" fullWidth />`;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Killer demo — every Input slot and both affix tones in one real `<form>`:
 *  the Field validity contract, addons, tooltip, rich hint, reveal toggle, and a
 *  controlled field cooperating in a realistic checkout layout. The Email field
 *  starts as if submitted empty once, so the full error state renders next to
 *  its pristine siblings. */
function CheckoutForm() {
  const [email, setEmail] = React.useState("");
  const [emailError, setEmailError] = React.useState<string | undefined>("Enter a valid email");
  const [cardHolder, setCardHolder] = React.useState("Olivia Rhye");
  const [submitted, setSubmitted] = React.useState(false);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const ok = EMAIL_RE.test(email);
    setEmailError(ok ? undefined : "Enter a valid email");
    setSubmitted(ok);
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="flex w-full max-w-md flex-col gap-5 rounded-xl border border-border bg-bg p-6 shadow-xs">
      <h4 className="text-md font-semibold text-fg">Checkout details</h4>

      <Input
        type="email"
        label="Email"
        required
        placeholder="jane@acme.com"
        leadingIcon={<Mail />}
        hint="Receipts go here."
        value={email}
        onChange={(e) => {
          setEmail(e.target.value);
          if (emailError && EMAIL_RE.test(e.target.value)) setEmailError(undefined);
        }}
        error={emailError}
        fullWidth
      />

      <Input type="password" label="Password" required placeholder="••••••••" hint={<PasswordChecklist />} autoComplete="new-password" fullWidth />

      <Input
        label="Website"
        defaultValue="acme.com"
        leadingAddon={
          <select aria-label="Protocol" defaultValue="https://" className={PROTOCOL_SELECT_CLASS}>
            <option value="https://">https://</option>
            <option value="http://">http://</option>
          </select>
        }
        trailingAddon={<Button variant="secondary" iconOnly leadingIcon={<Copy />} aria-label="Copy link" className={COPY_BUTTON_CLASS} />}
        fullWidth
      />

      <Input label="Amount" placeholder="0.00" prefix="$" trailingAddon={<InputAddon side="trailing">USD</InputAddon>} fullWidth />

      <Input
        label="Tax ID"
        required
        tooltip="Business tax identifier"
        tooltipDescription="Found on your registration certificate."
        placeholder="00-0000000"
        fullWidth
      />

      <div className="flex flex-col gap-1.5">
        <Input label="Card holder" value={cardHolder} onChange={(e) => setCardHolder(e.target.value)} fullWidth />
        <p className="text-sm text-fg-muted">
          on card: <code className="rounded bg-bg-muted px-1 py-0.5 font-mono text-xs text-fg">{cardHolder === "" ? "(empty)" : cardHolder}</code>
        </p>
      </div>

      <Button type="submit" fullWidth>
        Pay $120.00
      </Button>
      {submitted ? <p className="text-sm text-fg-success">Order placed — check your inbox.</p> : null}
    </form>
  );
}

export function InputPage() {
  return (
    <div className="flex flex-col gap-12">
      <PageHeader
        title="Input"
        description="A Field-based text input: three sizes, label + hint + error wiring, a required indicator that turns red on error, password reveal, icon/text affixes, bordered/interactive add-ons, a ⌘K shortcut chip, and disabled/read-only states."
        importLine={'import { Input, InputAddon } from "jenosizeui"'}
      />

      <InputPlayground />

      <ExampleBlock
        title="Sizes"
        description="sm (h-9) · md (h-10, default) · lg (h-11). Text steps sm → md/lg (14 → 16px, capped at 16px — it never grows past md, matching Untitled UI)."
      >
        <div className="flex w-full max-w-sm flex-col gap-4">
          {(["sm", "md", "lg"] as const).map((s) => (
            <Input key={s} size={s} label={`Size ${s}`} placeholder="Placeholder" fullWidth data-fidelity={s === "md" ? "default" : undefined} />
          ))}
        </div>
      </ExampleBlock>

      <ExampleBlock title="Types" description="The fixed allow-list: text · email · password (reveal toggle). Numeric entry lives in a dedicated NumberInput.">
        <div className="flex w-full max-w-sm flex-col gap-4">
          <Input type="text" label="Text" placeholder="Olivia Rhye" fullWidth />
          <Input type="email" label="Email" placeholder="jane@acme.com" fullWidth />
          <Input type="password" label="Password" placeholder="••••••••" fullWidth />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Label, hint & required"
        description="Field.Label + Field.Description, auto-associated; omit the label only with an aria-label. required adds a brand-tertiary asterisk that turns red the moment the field is invalid — and hideRequiredIndicator suppresses it (keeping required semantics) for forms where every field is required."
      >
        <div className="flex w-full max-w-sm flex-col gap-4">
          <Input label="Email" hint="We'll never share it." placeholder="jane@acme.com" fullWidth />
          <Input aria-label="Search" leadingIcon={<Search />} placeholder="Label-less (aria-label)" fullWidth />
          <Input label="Workspace name" required placeholder="acme" fullWidth />
          <Input label="Workspace name" required error="Only letters, numbers, and dashes are allowed." defaultValue="acme!" fullWidth data-fidelity="error" />
          <Input
            label="Company"
            required
            hideRequiredIndicator
            placeholder="Acme Inc."
            hint="Still required — the asterisk is just hidden."
            fullWidth
          />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Label tooltip"
        description="tooltip adds a help-circle after the label (and after the required asterisk); tooltipDescription adds a second line. Hover or focus the icon to reveal it — it stays reachable even when the field itself is disabled, matching Untitled UI."
      >
        <div className="flex w-full max-w-sm flex-col gap-4">
          <Input label="Email" tooltip="We only use this to send receipts." placeholder="jane@acme.com" fullWidth />
          <Input
            label="Tax ID"
            required
            tooltip="Business tax identifier"
            tooltipDescription="Found on your registration certificate."
            placeholder="00-0000000"
            fullWidth
          />
          <Input label="Legacy code" tooltip="Kept for older integrations." placeholder="ABC-123" disabled fullWidth />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Rich hint (password strength)"
        description="hint accepts any ReactNode — here a live-style requirement checklist, mirroring Untitled UI's password input. It renders in a <div>, so block content is valid HTML and stays aria-describedby-linked."
      >
        <div className="flex w-full max-w-sm flex-col gap-4">
          <Input type="password" label="Password" placeholder="••••••••" hint={<PasswordChecklist />} fullWidth />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Affixes (icons · prefix/suffix)"
        description="One slot per side: leading/trailing icons or static text prefix/suffix. Icons render fg-quaternary, static text fg-muted; both are decorative. Icons are 16px (2.25 stroke) at sm and 20px at md AND lg — they never grow past md, matching Untitled UI."
      >
        <div className="flex w-full max-w-sm flex-col gap-4">
          <Input size="sm" label="Search (sm — 16px icon)" leadingIcon={<Search />} placeholder="Search…" fullWidth />
          <Input label="Search (md — 20px icon)" leadingIcon={<Search />} placeholder="Search…" fullWidth />
          <Input size="lg" label="Search (lg — still 20px icon)" leadingIcon={<Search />} placeholder="Search…" fullWidth />
          <Input label="Email" trailingIcon={<Mail />} placeholder="jane@acme.com" fullWidth />
          <Input label="Price" prefix="$" suffix="USD" placeholder="0.00" fullWidth />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Add-ons (InputAddon · select · button)"
        description="leadingAddon / trailingAddon place bordered, full-height segments flush to the edge — a unit via InputAddon, a native <select>, or an icon Button — all sharing the one wrapper ring. InputAddon takes a size matching the Input (the sm/lg rows prove the px-3 vs px-3.5 bleed). For a separate submit action, pair the Input with a standalone Button instead of fusing them."
      >
        <div className="flex w-full max-w-sm flex-col gap-4">
          <Input
            label="Website"
            placeholder="acme.com"
            leadingAddon={
              <select aria-label="Protocol" defaultValue="https://" className={PROTOCOL_SELECT_CLASS}>
                <option value="https://">https://</option>
                <option value="http://">http://</option>
              </select>
            }
            fullWidth
          />
          <Input label="Amount" placeholder="0.00" prefix="$" trailingAddon={<InputAddon side="trailing">USD</InputAddon>} fullWidth />
          <Input
            label="Share link"
            defaultValue="https://acme.com/i/abc123"
            trailingAddon={<Button variant="secondary" iconOnly leadingIcon={<Copy />} aria-label="Copy link" className={COPY_BUTTON_CLASS} />}
            fullWidth
          />
          <Input
            size="sm"
            label="Amount (sm addon)"
            placeholder="0.00"
            trailingAddon={
              <InputAddon side="trailing" size="sm">
                USD
              </InputAddon>
            }
            fullWidth
          />
          <Input
            size="lg"
            label="Amount (lg addon — px-3.5 bleed)"
            placeholder="0.00"
            trailingAddon={
              <InputAddon side="trailing" size="lg">
                USD
              </InputAddon>
            }
            fullWidth
          />
          <div className="flex w-full items-end gap-3">
            <Input aria-label="Search" leadingIcon={<Search />} placeholder="Inline pairing…" fullWidth className="min-w-0 flex-1" />
            <Button>Search</Button>
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Keyboard shortcut"
        description="shortcut renders a trailing ⌘K chip (pass true for the default glyph, or any node). It is decorative and pointer-transparent, and hides below the md breakpoint — matching Untitled UI. Mirrors the Combobox chip 1:1."
      >
        <div className="flex w-full max-w-sm flex-col gap-4">
          <Input aria-label="Search" leadingIcon={<Search />} placeholder="Search…" shortcut fullWidth />
          <Input aria-label="Search" leadingIcon={<Search />} placeholder="Search…" shortcut="Ctrl K" fullWidth />
        </div>
      </ExampleBlock>

      <ExampleBlock
        hero
        title="States"
        description="Click any live field to see the 2px brand focus ring (red in the error state) — the two captured rows below pin focus for the visual harness. Disabled fades the whole control; read-only stays readable but locked."
      >
        <div className="flex w-full max-w-sm flex-col gap-4">
          <Input label="Default" placeholder="Click to focus" fullWidth />
          <div data-fidelity="focus">
            <Input label="Focus (2px brand ring)" placeholder="jane@acme.com" fullWidth />
          </div>
          <div data-fidelity="focus-error">
            <Input label="Focus + invalid (2px error ring)" invalid defaultValue="bad value" fullWidth />
          </div>
          <Input label="Disabled" placeholder="jane@acme.com" disabled fullWidth />
          <Input label="Read-only" defaultValue="read-only-value" readOnly fullWidth />
          <Input label="Invalid (no message)" defaultValue="bad value" invalid fullWidth />
          <Input label="Error (with message)" error="Enter a valid email" defaultValue="not-an-email" fullWidth />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Scroll fade"
        description="scrollFade fades the overflowing edge of the text horizontally as a hint, instead of a hard clip at the border (the border is on the wrapper, so it stays crisp). Both fields are pre-filled past their width — focus and move the caret to see the fade follow left/right. Top is the default hard clip for comparison. (The same affordance is available for any scrollable panel via the standalone ScrollFade wrapper in src/lib/scroll-fade.)"
      >
        <div className="flex w-full max-w-sm flex-col gap-4">
          <Input aria-label="Without scroll fade" defaultValue="A pre-filled value long enough to overflow the field and clip hard at the edge." />
          <div data-fidelity="scroll-fade">
            <Input aria-label="With scroll fade" scrollFade defaultValue="A pre-filled value long enough to overflow the field and fade softly at the edge." />
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Controlled vs uncontrolled"
        description="value + onChange makes the field controlled (React owns the value — mirrored live below the field); defaultValue leaves it uncontrolled. Both pass straight through to the native <input>."
      >
        <div className="flex w-full flex-col gap-6">
          <ControlledDemo />
          <CodeBlock code={CONTROLLED_CODE} />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="In a form — Checkout details"
        description="The whole Input API in one real <form onSubmit>: every slot (label / tooltip / hint / error / required), both affix tones, both addon kinds, the password reveal, a controlled field, and the Field validity contract cooperating. The Email field was submitted empty once, so its full error state (red ring + red asterisk + Field.Error) renders next to pristine siblings — fix the email and press Pay."
      >
        <CheckoutForm />
      </ExampleBlock>

      <ExampleBlock
        title="Edge cases"
        description="Overflowing value/placeholder clip to the control width; long labels and long multi-sentence errors wrap; fullWidth stretches while the default hugs its container."
      >
        <div className="flex w-full max-w-sm flex-col gap-4">
          <Input label="Very long value" defaultValue="supercalifragilisticexpialidocious-no-spaces-at-all-keeps-going-and-going" fullWidth />
          <Input label="Long placeholder" placeholder="A very long placeholder that runs past the visible width of the control" fullWidth />
          <Input label="A deliberately long label that wraps onto a second line to prove the layout holds" placeholder="…" fullWidth />
          <Input
            label="Long error message"
            defaultValue="not-an-email"
            error="This address does not look valid — check for a typo before the @ sign. If you use a plus alias, make sure your provider actually supports it."
            fullWidth
          />
          <Input label="Auto width (no fullWidth)" placeholder="hugs its content box" />
        </div>
      </ExampleBlock>
    </div>
  );
}
