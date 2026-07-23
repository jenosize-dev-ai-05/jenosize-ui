import { AtSign, Check, Copy, Lock, LoaderCircle, Mail, Search, X } from "lucide-react";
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

/* ================================================================= shared data */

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

// Interactive add-ons flush to an edge — the leading/trailing variants differ only in which
// side gets the bleed margin + divider border. The unsuffixed aliases are the common cases.
const PROTOCOL_SELECT_LEADING = "-ml-3 self-stretch border-r border-border-strong bg-transparent pr-2 pl-3 text-md text-fg-muted outline-none";
const PROTOCOL_SELECT_TRAILING = "-mr-3 self-stretch border-l border-border-strong bg-transparent pl-2 pr-3 text-md text-fg-muted outline-none";
const COPY_BUTTON_TRAILING = "-mr-3 self-stretch rounded-none border-0 border-l border-border-strong shadow-none ring-0 outline-none";
const COPY_BUTTON_LEADING = "-ml-3 self-stretch rounded-none border-0 border-r border-border-strong shadow-none ring-0 outline-none";
const PROTOCOL_SELECT_CLASS = PROTOCOL_SELECT_LEADING;
const COPY_BUTTON_CLASS = COPY_BUTTON_TRAILING;
// A borderless inline clear/reset control that sits INSIDE the padding (no bleed, no divider) —
// the search-field affordance, styled like the password reveal toggle.
const INLINE_ICON_BUTTON_CLASS =
  "inline-flex shrink-0 cursor-pointer rounded-md p-0.5 text-fg-quaternary transition duration-100 ease-linear outline-none " +
  "hover:text-fg-quaternary-hover focus-visible:text-fg-quaternary-hover [&_svg]:size-4! [&_svg]:[stroke-width:2.25px]";

const PLACEHOLDER: Record<InputType, string> = {
  text: "Olivia Rhye",
  email: "jane@acme.com",
  password: "••••••••",
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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
 *  own code footer). This is the pattern the whole Field family copies. */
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

/* ============================================================ 1 · KITCHEN-SINK */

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

function buildCode(c: Cfg): string {
  const p = ['label="Email"', `type="${c.type}"`, `placeholder="${PLACEHOLDER[c.type]}"`];
  if (c.size !== "md") p.push(`size="${c.size}"`);
  // The USD addon mirrors the field size in the preview, so its codegen must too
  // (InputAddon defaults size="md" — a hardcoded string would misrender at sm/lg).
  const affixProp =
    c.affix === "addonUnit" ? `trailingAddon={<InputAddon side="trailing"${c.size === "md" ? "" : ` size="${c.size}"`}>USD</InputAddon>}` : AFFIX_CODE[c.affix];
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
        <p className="text-sm text-fg-muted">Configure one input and copy the code — every prop is a control.</p>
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

/* ============================================================ 2 · STORIES — real context */

/* ---- Sign in (the hero) — a believable form, the single clearest "what Input is for" ---- */

const SIGN_IN_CODE = String.raw`function SignIn() {
  const [email, setEmail] = React.useState("");
  const [error, setError] = React.useState<string>();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? undefined : "Enter a valid email address");
  }

  return (
    <form onSubmit={submit} noValidate className="…card…">
      <Input
        type="email"
        label="Email"
        required
        leadingIcon={<Mail />}
        placeholder="you@company.com"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        error={error}       {/* non-empty error ⇒ invalid: red ring + red * */}
        fullWidth
      />
      <Input type="password" label="Password" required leadingIcon={<Lock />} placeholder="••••••••" fullWidth />
      <Button type="submit" fullWidth>Sign in</Button>
    </form>
  );
}`;

function SignInForm() {
  const [email, setEmail] = React.useState("");
  const [error, setError] = React.useState<string | undefined>(undefined);
  const [done, setDone] = React.useState(false);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const ok = EMAIL_RE.test(email);
    setError(ok ? undefined : "Enter a valid email address");
    setDone(ok);
  }

  return (
    <form onSubmit={submit} noValidate className="flex w-full max-w-sm flex-col gap-5 rounded-xl border border-border bg-bg p-6 shadow-xs">
      <div className="flex flex-col gap-1">
        <h4 className="text-lg font-semibold text-fg">Sign in</h4>
        <p className="text-sm text-fg-muted">Welcome back — enter your details.</p>
      </div>

      <Input
        type="email"
        label="Email"
        required
        leadingIcon={<Mail />}
        placeholder="you@company.com"
        value={email}
        onChange={(e) => {
          setEmail(e.target.value);
          if (error && EMAIL_RE.test(e.target.value)) setError(undefined);
        }}
        error={error}
        fullWidth
      />

      <div className="flex flex-col gap-1.5">
        <Input type="password" label="Password" required leadingIcon={<Lock />} placeholder="••••••••" autoComplete="current-password" fullWidth />
        <a href="#" onClick={(e) => e.preventDefault()} className="self-end text-sm font-semibold text-fg-brand hover:underline">
          Forgot password?
        </a>
      </div>

      <Button type="submit" fullWidth>
        Sign in
      </Button>
      {done ? <p className="text-center text-sm text-fg-success">Signed in — welcome back, {email}.</p> : null}
      <p className="text-center text-sm text-fg-muted">
        Don’t have an account?{" "}
        <a href="#" onClick={(e) => e.preventDefault()} className="font-semibold text-fg-brand hover:underline">
          Sign up
        </a>
      </p>
    </form>
  );
}

/* ---- Search field with leading icon + clear (mini-playground) ---- */

type SearchCfg = { size: InputSize; shortcut: boolean };

function buildSearchCode(c: SearchCfg): string {
  const p = ['aria-label="Search"', "leadingIcon={<Search />}", 'placeholder="Search projects…"'];
  if (c.size !== "md") p.push(`size="${c.size}"`);
  p.push("value={query}", "onChange={(e) => setQuery(e.target.value)}");
  if (c.shortcut) p.push("shortcut={!query} // the ⌘K hint yields to the value");
  p.push(
    `trailingAddon={
    query ? (
      <button type="button" aria-label="Clear search" onClick={() => setQuery("")} className="${INLINE_ICON_BUTTON_CLASS}">
        <X />
      </button>
    ) : undefined
  }`,
    "fullWidth"
  );
  return `<Input\n${p.map((s) => `  ${s}`).join("\n")}\n/>`;
}

function SearchPlayground() {
  const [cfg, setCfg] = React.useState<SearchCfg>({ size: "md", shortcut: true });
  const [query, setQuery] = React.useState("Website redesign");

  return (
    <StoryPlayground
      title="Search field"
      description="The canonical search input: a leading Search icon, a ⌘K hint while empty, and an inline clear button that appears once you type. Type or clear to watch the trailing slot swap."
      preview={
        <Input
          aria-label="Search"
          size={cfg.size}
          leadingIcon={<Search />}
          placeholder="Search projects…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          shortcut={cfg.shortcut && !query}
          trailingAddon={
            query ? (
              <button type="button" aria-label="Clear search" onClick={() => setQuery("")} className={INLINE_ICON_BUTTON_CLASS}>
                <X />
              </button>
            ) : undefined
          }
          fullWidth
        />
      }
      controls={
        <>
          <Field label="Size">
            <SegmentedControl aria-label="Size" value={cfg.size} options={SIZE_OPTIONS} onChange={(v) => setCfg((c) => ({ ...c, size: v }))} />
          </Field>
          <ControlToggle label="⌘K hint (while empty)" checked={cfg.shortcut} onChange={(v) => setCfg((c) => ({ ...c, shortcut: v }))} />
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-fg-muted">
            {query
              ? "There is a value, so the clear button shows and the ⌘K hint is suppressed."
              : "The field is empty — the ⌘K hint shows and there is nothing to clear."}
          </p>
          <CodeBlock code={buildSearchCode(cfg)} />
        </div>
      }
    />
  );
}

/* ---- Prefix / suffix + add-ons in a real settings fragment ---- */

const ADDONS_CODE = `<Input
  label="Workspace URL"
  defaultValue="acme"
  leadingAddon={
    <select aria-label="Protocol" defaultValue="https://" className="…">
      <option value="https://">https://</option>
      <option value="http://">http://</option>
    </select>
  }
  suffix=".jenosize.app"
  fullWidth
/>

<Input label="Price per seat" prefix="$" suffix="/mo" placeholder="0.00" trailingAddon={<InputAddon side="trailing">USD</InputAddon>} fullWidth />

<Input
  label="Invite link"
  defaultValue="https://acme.jenosize.app/i/abc123"
  trailingAddon={<Button variant="secondary" iconOnly leadingIcon={<Copy />} aria-label="Copy invite link" className="…" />}
  fullWidth
/>`;

function AddonsComposition() {
  return (
    <div className="flex w-full max-w-md flex-col gap-5 rounded-xl border border-border bg-bg p-6 shadow-xs">
      <h4 className="text-md font-semibold text-fg">Workspace settings</h4>
      <Input
        label="Workspace URL"
        defaultValue="acme"
        leadingAddon={
          <select aria-label="Protocol" defaultValue="https://" className={PROTOCOL_SELECT_CLASS}>
            <option value="https://">https://</option>
            <option value="http://">http://</option>
          </select>
        }
        suffix=".jenosize.app"
        fullWidth
      />
      <Input label="Price per seat" prefix="$" suffix="/mo" placeholder="0.00" trailingAddon={<InputAddon side="trailing">USD</InputAddon>} fullWidth />
      <Input
        label="Invite link"
        defaultValue="https://acme.jenosize.app/i/abc123"
        trailingAddon={<Button variant="secondary" iconOnly leadingIcon={<Copy />} aria-label="Copy invite link" className={COPY_BUTTON_CLASS} />}
        fullWidth
      />
    </div>
  );
}

/* ============================================================ 3 · BEHAVIORAL (the rubric) */

/* ---- Error / invalid in a real form — the Field validity contract ---- */

function buildValidationCode(hasError: boolean, required: boolean, showHint: boolean): string {
  const p = ['type="email"', 'label="Email"'];
  if (required) p.push("required");
  p.push("leadingIcon={<Mail />}", 'placeholder="you@company.com"', "value={email}", "onChange={(e) => setEmail(e.target.value)}");
  if (showHint) p.push('hint="We\'ll send a reset link here."');
  if (hasError) p.push('error="Enter a valid email address"  // truthy ⇒ invalid; hint is hidden');
  p.push("fullWidth");
  return `<Input\n${p.map((s) => `  ${s}`).join("\n")}\n/>`;
}

function ValidationPlayground() {
  const [email, setEmail] = React.useState("olivia");
  const [submitted, setSubmitted] = React.useState(true);
  const [required, setRequired] = React.useState(true);
  const [showHint, setShowHint] = React.useState(true);

  const invalid = submitted && !EMAIL_RE.test(email);
  const error = invalid ? "Enter a valid email address" : undefined;

  return (
    <StoryPlayground
      title="Validation & the Field contract"
      description="The one rule the whole Field family shares: a non-empty error implies invalid (red ring + aria-invalid + the required * turns red), and the error message replaces the hint while it shows. Fix the email and submit to watch the contract release."
      preview={
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            setSubmitted(true);
          }}
          className="flex w-full max-w-sm flex-col gap-4"
        >
          <Input
            type="email"
            label="Email"
            required={required}
            leadingIcon={<Mail />}
            placeholder="you@company.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            hint={showHint ? "We'll send a reset link here." : undefined}
            error={error}
            fullWidth
          />
          <Button type="submit" fullWidth>
            Send reset link
          </Button>
        </form>
      }
      controls={
        <>
          <ControlToggle label="Required (show *)" checked={required} onChange={setRequired} />
          <ControlToggle label="Hint" checked={showHint} onChange={setShowHint} />
          <button
            type="button"
            onClick={() => {
              setEmail("olivia");
              setSubmitted(true);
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
            {error
              ? "error is non-empty → the field is invalid (red ring + red *), and the hint is hidden in favour of the message."
              : "Valid → no error, so the hint shows and the ring/asterisk return to their resting colour."}
          </p>
          <CodeBlock code={buildValidationCode(Boolean(error), required, showHint)} />
        </div>
      }
    />
  );
}

/* ---- Disabled / read-only ---- */

type FieldState = "default" | "disabled" | "readonly";

const STATE_OPTIONS = [
  { value: "default", label: "Default" },
  { value: "disabled", label: "Disabled" },
  { value: "readonly", label: "Read-only" },
] as const;

const STATE_NOTE: Record<FieldState, string> = {
  default: "Editable and submittable — the resting state.",
  disabled: "The whole control fades (opacity-50, not-allowed cursor), is unfocusable, and its value is NOT submitted with the form.",
  readonly: "Stays full-contrast and its text is selectable/copyable, but it can’t be edited — and unlike disabled, its value IS submitted.",
};

function buildStateCode(state: FieldState, hasValue: boolean): string {
  const p = ['label="API key"'];
  if (hasValue) p.push('defaultValue="sk_live_51H8x…"');
  else p.push('placeholder="sk_live_…"');
  if (state === "disabled") p.push("disabled");
  else if (state === "readonly") p.push("readOnly");
  p.push("fullWidth");
  return `<Input\n${p.map((s) => `  ${s}`).join("\n")}\n/>`;
}

function StatePlayground() {
  const [state, setState] = React.useState<FieldState>("disabled");
  const [hasValue, setHasValue] = React.useState(true);
  const value = hasValue ? "sk_live_51H8xДmVpQ" : "";

  return (
    <StoryPlayground
      title="Disabled & read-only"
      description="Two ways to lock a field, with different intent. Toggle a value to see how each renders full vs. empty."
      preview={
        <div className="w-full max-w-sm" key={`${state}-${hasValue}`}>
          <Input
            label="API key"
            defaultValue={value || undefined}
            placeholder={hasValue ? undefined : "sk_live_…"}
            leadingIcon={<Lock />}
            disabled={state === "disabled"}
            readOnly={state === "readonly"}
            fullWidth
          />
        </div>
      }
      controls={
        <>
          <ControlSelect label="State" value={state} options={STATE_OPTIONS} onChange={(v) => setState(v)} />
          <ControlToggle label="Has value" checked={hasValue} onChange={setHasValue} />
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-fg-muted">{STATE_NOTE[state]}</p>
          <CodeBlock code={buildStateCode(state, hasValue)} />
        </div>
      }
    />
  );
}

/* ---- Overflow — long value / placeholder / label / error, + scroll fade ---- */

type OverflowCase = "value" | "placeholder" | "label" | "error";

const OVERFLOW_OPTIONS = [
  { value: "value", label: "Long value" },
  { value: "placeholder", label: "Long placeholder" },
  { value: "label", label: "Long label" },
  { value: "error", label: "Long error" },
] as const;

const LONG_VALUE = "supercalifragilisticexpialidocious-no-spaces-at-all-keeps-going-and-going-and-going";
const LONG_LABEL = "A deliberately long field label that wraps onto a second line to prove the layout holds";
const LONG_ERROR =
  "This address does not look valid — check for a typo before the @ sign. If you use a plus alias, make sure your provider actually supports it.";

const OVERFLOW_NOTE: Record<OverflowCase, string> = {
  value: "Overflowing text clips to the control width (the caret scrolls it). Turn on scroll fade to soften the clipped edge into a gradient hint.",
  placeholder: "A placeholder longer than the control clips the same way the value does — the box never grows to fit it.",
  label: "The label wraps freely above the control; the control keeps its height.",
  error: "A long, multi-sentence error wraps under the field — it never truncates, so the whole message is always readable.",
};

function buildOverflowCode(c: OverflowCase, scrollFade: boolean): string {
  const p: string[] = [];
  const fade = scrollFade && (c === "value" || c === "placeholder") ? "\n  scrollFade" : "";
  switch (c) {
    case "value": {
      p.push('label="Slug"', `defaultValue="${LONG_VALUE}"`);
      break;
    }
    case "placeholder": {
      p.push('label="Slug"', 'placeholder="A very long placeholder that runs past the visible width of the control"');
      break;
    }
    case "label": {
      p.push(`label="${LONG_LABEL}"`, 'placeholder="…"');
      break;
    }
    case "error": {
      p.push('label="Email"', 'defaultValue="not-an-email"', `error="${LONG_ERROR}"`);
      break;
    }
  }
  p.push("fullWidth");
  return `<Input\n${p.map((s) => `  ${s}`).join("\n")}${fade}\n/>`;
}

function OverflowPlayground() {
  const [c, setCase] = React.useState<OverflowCase>("value");
  const [scrollFade, setScrollFade] = React.useState(false);
  const fadeApplies = c === "value" || c === "placeholder";

  return (
    <StoryPlayground
      title="Overflow"
      description="Long content never breaks the layout: text clips (with an optional scroll fade), labels wrap, errors wrap. Pick a case and see how it holds."
      preview={
        <div className="w-full max-w-sm" key={c} data-fidelity={c === "value" && scrollFade ? "scroll-fade" : undefined}>
          <Input
            label={c === "label" ? LONG_LABEL : c === "error" ? "Email" : "Slug"}
            defaultValue={c === "value" ? LONG_VALUE : c === "error" ? "not-an-email" : undefined}
            placeholder={c === "placeholder" ? "A very long placeholder that runs past the visible width of the control" : c === "label" ? "…" : undefined}
            error={c === "error" ? LONG_ERROR : undefined}
            scrollFade={scrollFade && fadeApplies}
            fullWidth
          />
        </div>
      }
      controls={
        <>
          <ControlSelect label="Case" value={c} options={OVERFLOW_OPTIONS} onChange={(v) => setCase(v)} />
          <ControlToggle label="Scroll fade" checked={scrollFade} onChange={setScrollFade} />
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-fg-muted">
            {OVERFLOW_NOTE[c]}
            {!fadeApplies && scrollFade ? " (Scroll fade only affects overflowing input text.)" : ""}
          </p>
          <CodeBlock code={buildOverflowCode(c, scrollFade)} />
        </div>
      }
    />
  );
}

/* ---- Loading / async — a username-availability check ---- */

type AvailStatus = "idle" | "checking" | "available" | "taken";
const TAKEN = new Set(["olivia", "admin", "support", "root", "jane"]);
const resolveAvailability = (name: string): AvailStatus => (name ? (TAKEN.has(name.trim().toLowerCase()) ? "taken" : "available") : "idle");

const USERNAME_PRESETS = [
  { value: "olivia_r", label: "olivia_r (free)" },
  { value: "olivia", label: "olivia (taken)" },
] as const;

const LOADING_CODE = `// A composed async check: the trailing slot swaps spinner → check / error while a
// debounced request resolves. (Input has no built-in loading prop — you drive the slot.)
const [name, setName] = React.useState("");
const [status, setStatus] = React.useState<"idle" | "checking" | "available" | "taken">("idle");

React.useEffect(() => {
  if (!name) return setStatus("idle");
  setStatus("checking");
  const id = setTimeout(() => setStatus(isTaken(name) ? "taken" : "available"), 900);
  return () => clearTimeout(id);
}, [name]);

<Input
  label="Username"
  leadingIcon={<AtSign />}
  value={name}
  onChange={(e) => setName(e.target.value)}
  trailingIcon={
    status === "checking" ? <LoaderCircle className="animate-spin" />
    : status === "available" ? <Check className="text-fg-success" />
    : status === "taken" ? <X className="text-fg-error" />
    : undefined
  }
  hint={status === "available" ? "Nice — that one's free." : "3–20 characters."}
  error={status === "taken" ? "That username is taken — try another." : undefined}
  fullWidth
/>`;

function LoadingPlayground() {
  const [name, setName] = React.useState("olivia");
  // Seed the resolved status so the resting render is deterministic (no pending timer, no
  // spinner) — the visual baseline captures this. The debounce/spinner only runs on a real
  // interaction (typing, a preset switch, or Re-check), never on mount.
  const [status, setStatus] = React.useState<AvailStatus>(() => resolveAvailability("olivia"));
  const [nonce, setNonce] = React.useState(0);
  const mounted = React.useRef(false);

  React.useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    if (!name) {
      setStatus("idle");
      return;
    }
    setStatus("checking");
    const id = globalThis.setTimeout(() => setStatus(resolveAvailability(name)), 900);
    return () => globalThis.clearTimeout(id);
  }, [name, nonce]);

  const trailing =
    status === "checking" ? (
      <LoaderCircle className="animate-spin" />
    ) : status === "available" ? (
      <Check className="text-fg-success" />
    ) : status === "taken" ? (
      <X className="text-fg-error" />
    ) : undefined;

  return (
    <StoryPlayground
      title="Loading / async availability"
      description="Input has no loading prop — you drive the trailing slot. Here a debounced check swaps a spinner for a green check or a red error. Pick a preset or type your own (olivia, admin, support are “taken”)."
      preview={
        <div className="w-full max-w-sm">
          <Input
            label="Username"
            leadingIcon={<AtSign />}
            placeholder="pick a handle"
            value={name}
            onChange={(e) => setName(e.target.value)}
            trailingIcon={trailing}
            hint={status === "available" ? "Nice — that one’s free." : "3–20 characters, letters and numbers."}
            error={status === "taken" ? "That username is taken — try another." : undefined}
            fullWidth
          />
        </div>
      }
      controls={
        <>
          <ControlSelect label="Preset" value={TAKEN.has(name.toLowerCase()) ? "olivia" : "olivia_r"} options={USERNAME_PRESETS} onChange={(v) => setName(v)} />
          <button
            type="button"
            onClick={() => setNonce((n) => n + 1)}
            className="rounded-lg border border-border bg-bg px-3 py-2 text-sm font-semibold text-fg-secondary transition-colors hover:bg-bg-muted"
          >
            Re-check
          </button>
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-fg-muted">
            {status === "checking"
              ? "Checking availability… the spinner holds the trailing slot until the request resolves."
              : status === "available"
                ? "Available — a green check replaces the spinner, and the hint confirms it."
                : status === "taken"
                  ? "Taken — the error engages the Field contract (red ring + message) and a red ✕ marks the slot."
                  : "Empty — nothing to check yet."}
          </p>
          <CodeBlock code={LOADING_CODE} />
        </div>
      }
    />
  );
}

/* ============================================================ 4 · THE FAMILY — InputAddon */

type AddonSide = "leading" | "trailing";
type AddonContent = "unit" | "select" | "button";

const ADDON_SIDE_OPTIONS = [
  { value: "leading", label: "Leading" },
  { value: "trailing", label: "Trailing" },
] as const;

const ADDON_CONTENT_OPTIONS = [
  { value: "unit", label: "Unit (InputAddon)" },
  { value: "select", label: "Protocol <select>" },
  { value: "button", label: "Copy <Button>" },
] as const;

function addonNode(content: AddonContent, side: AddonSide, size: InputSize): React.ReactNode {
  switch (content) {
    case "unit": {
      return (
        <InputAddon side={side} size={size}>
          USD
        </InputAddon>
      );
    }
    case "select": {
      return (
        <select aria-label="Protocol" defaultValue="https://" className={side === "leading" ? PROTOCOL_SELECT_LEADING : PROTOCOL_SELECT_TRAILING}>
          <option value="https://">https://</option>
          <option value="http://">http://</option>
        </select>
      );
    }
    case "button": {
      return (
        <Button
          variant="secondary"
          iconOnly
          leadingIcon={<Copy />}
          aria-label="Copy"
          className={side === "trailing" ? COPY_BUTTON_TRAILING : COPY_BUTTON_LEADING}
        />
      );
    }
  }
}

function buildAddonCode(content: AddonContent, side: AddonSide, size: InputSize): string {
  const sizeProp = size === "md" ? "" : ` size="${size}"`;
  const prop = side === "leading" ? "leadingAddon" : "trailingAddon";
  let node = "";
  if (content === "unit") node = `<InputAddon side="${side}"${sizeProp}>USD</InputAddon>`;
  else if (content === "select")
    node = `<select aria-label="Protocol" className="…">\n      <option>https://</option>\n      <option>http://</option>\n    </select>`;
  else node = `<Button variant="secondary" iconOnly leadingIcon={<Copy />} aria-label="Copy" className="…" />`;
  const attrs = [`label="Workspace URL"`];
  if (size !== "md") attrs.push(`size="${size}"`);
  attrs.push(`${prop}={${node}}`, "fullWidth");
  return `<Input\n${attrs.map((s) => `  ${s}`).join("\n")}\n/>`;
}

function AddonPlayground() {
  const [content, setContent] = React.useState<AddonContent>("unit");
  const [side, setSide] = React.useState<AddonSide>("trailing");
  const [size, setSize] = React.useState<InputSize>("md");
  const node = addonNode(content, side, size);

  return (
    <StoryPlayground
      title="InputAddon playground"
      description="Bordered, full-height segments flush to an edge — the “input group”. Wrap static content in InputAddon (match its size to the field so the bleed cancels the padding); pass an interactive <select>/<Button> directly. Every prop is a control."
      preview={
        <div className="w-full max-w-sm">
          <Input
            label="Workspace URL"
            size={size}
            defaultValue="acme"
            leadingAddon={side === "leading" ? node : undefined}
            trailingAddon={side === "trailing" ? node : undefined}
            fullWidth
          />
        </div>
      }
      controls={
        <>
          <ControlSelect label="Content" value={content} options={ADDON_CONTENT_OPTIONS} onChange={(v) => setContent(v)} />
          <Field label="Side">
            <SegmentedControl aria-label="Side" value={side} options={ADDON_SIDE_OPTIONS} onChange={(v) => setSide(v)} />
          </Field>
          <Field label="Size (match the field)">
            <SegmentedControl aria-label="Size" value={size} options={SIZE_OPTIONS} onChange={(v) => setSize(v)} />
          </Field>
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-fg-muted">
            {content === "unit"
              ? "InputAddon draws the divider + bleed; its size must match the field (sm/md pad px-3, lg pads px-3.5)."
              : "Interactive add-ons go in the slot directly with a layout className — they share the one wrapper ring."}
          </p>
          <CodeBlock code={buildAddonCode(content, side, size)} />
        </div>
      }
    />
  );
}

/* ============================================================ 5 · REFERENCE (appendix) */

export function InputPage() {
  return (
    <div className="flex flex-col gap-12">
      <PageHeader
        title="Input"
        description="A Field-based text input: three sizes, label + hint + error wiring, a required indicator that turns red on error, password reveal, icon/text affixes, bordered/interactive add-ons, a ⌘K shortcut chip, and disabled/read-only states."
        importLine={'import { Input, InputAddon } from "jenosizeui"'}
      />

      {/* ============================ KITCHEN-SINK PLAYGROUND ============================ */}
      <InputPlayground />

      {/* ================================= STORIES ====================================== */}
      <Category title="Stories" description="Input doing real work — the forms it actually ships in, and how it behaves when reality gets messy." />

      <ExampleBlock
        hero
        title="Sign in"
        description="The clearest picture of what Input is for: a real form. Submit an invalid email to see the Field validity contract engage; fix it to sign in."
        code={SIGN_IN_CODE}
        align="center"
      >
        <SignInForm />
      </ExampleBlock>

      <SearchPlayground />

      <ExampleBlock
        title="Prefix, suffix & add-ons"
        description="A settings fragment showing every affix tone at once: a protocol <select> add-on + a static suffix, a currency prefix/suffix pair with an InputAddon unit, and a Copy-button add-on."
        code={ADDONS_CODE}
        align="center"
      >
        <AddonsComposition />
      </ExampleBlock>

      {/* ============================ BEHAVIORAL (the rubric) =========================== */}
      <Category
        title="Under real-world conditions"
        description="The behaviours a variant grid never shows: the validity contract in a live form, locked fields, overflowing content, and an async load window — each its own playground."
      />

      <ValidationPlayground />
      <StatePlayground />
      <OverflowPlayground />
      <LoadingPlayground />

      {/* ============================== THE FAMILY ====================================== */}
      <Category title="The Input family" description="InputAddon — the bordered add-on segment — with its own focused playground." />

      <AddonPlayground />

      {/* =============================== REFERENCE ====================================== */}
      <Category
        title="Reference"
        description="The exhaustive matrix — every size, affix/addon slot, and state, in light AND dark. Coverage lives here so the stories above can stay focused."
      />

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
          <Input label="Company" required hideRequiredIndicator placeholder="Acme Inc." hint="Still required — the asterisk is just hidden." fullWidth />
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
        description="hint accepts any ReactNode — here a requirement checklist, mirroring Untitled UI's password input. It renders in a <div>, so block content is valid HTML and stays aria-describedby-linked."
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
    </div>
  );
}
