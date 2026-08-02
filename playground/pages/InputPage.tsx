import { AtSign, Check, Copy, Lock, LoaderCircle, Mail, Search, X } from "lucide-react";
import * as React from "react";

import { Badge, Button, cn, Input, InputAddon, type InputSize, NativeSelect } from "../../src";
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
  { value: "leading", label: "leading icon" },
  { value: "trailing", label: "trailing icon" },
  { value: "prefix", label: 'leading text ("https://")' },
  { value: "suffix", label: 'trailing text ("USD")' },
  { value: "addonSelect", label: "leading addon (protocol select)" },
  { value: "addonButton", label: "trailing addon (Copy button)" },
  { value: "addonUnit", label: "trailing addon (USD unit)" },
] as const;

type Affix = (typeof AFFIX_OPTIONS)[number]["value"];

// Protocol picker for the workspace-URL add-on — a REAL `<NativeSelect seamless>` (no className
// hacks). Inside an Input add-on slot it auto-derives its divider + size-matched bleed from context.
const PROTOCOLS = [
  { value: "https://", label: "https://" },
  { value: "http://", label: "http://" },
];

// A borderless inline clear/reset control that sits INSIDE the padding (no bleed, no divider) —
// the search-field affordance, styled like the password reveal toggle. Deliberately NOT `seamless`:
// seamless is for bordered, full-height add-on SEGMENTS; an inline icon button lives inside the
// field padding with no divider (docs/seamless-policy.md draws this distinction).
const INLINE_ICON_BUTTON_CLASS =
  "inline-flex shrink-0 cursor-pointer rounded-md p-0.5 text-fg-quaternary transition duration-100 ease-linear outline-none " +
  // No `!` needed: Input's shell no longer ships a blanket `[&_svg]` rule (see SLOT_ICON).
  "hover:text-fg-quaternary-hover focus-visible:text-fg-quaternary-hover [&_svg]:size-4 [&_svg]:[stroke-width:2.25px]";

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
  kbd: boolean;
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
  leading: "leading={<Mail />}",
  trailing: "trailing={<Mail />}",
  prefix: 'leading="https://"',
  suffix: 'trailing="USD"',
  addonSelect:
    'leadingAddon={<NativeSelect seamless aria-label="Protocol" options={[{ value: "https://", label: "https://" }, { value: "http://", label: "http://" }]} defaultValue="https://" />}',
  addonButton: 'trailingAddon={<Button variant="secondary" iconOnly seamless leading={<Copy />} aria-label="Copy link" />}',
  addonUnit: "trailingAddon={<InputAddon>USD</InputAddon>}",
};

function buildCode(c: Cfg): string {
  const p = ['label="Email"', `type="${c.type}"`, `placeholder="${PLACEHOLDER[c.type]}"`];
  if (c.size !== "md") p.push(`size="${c.size}"`);
  // InputAddon (and any seamless add-on) reads the field size from the add-on slot context, so
  // the code carries no size on the add-on — the host `<Input size>` drives it.
  const affixProp = AFFIX_CODE[c.affix];
  if (affixProp) p.push(affixProp);
  if (c.hint) p.push('hint="We\'ll never share it."');
  if (c.tooltip) p.push('tooltip="We only use this to send receipts."');
  if (c.tooltip && c.tooltipDescription) p.push('tooltipDescription="Receipts are sent monthly."');
  if (c.kbd) p.push(`trailing={<Badge variant="outline" size="sm" className="pointer-events-none">⌘K</Badge>}`);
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
    kbd: false,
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
            leading={cfg.affix === "leading" ? <Mail /> : cfg.affix === "prefix" ? "https://" : undefined}
            trailing={cfg.affix === "trailing" ? <Mail /> : cfg.affix === "suffix" ? "USD" : undefined}
            leadingAddon={cfg.affix === "addonSelect" ? <NativeSelect seamless aria-label="Protocol" options={PROTOCOLS} defaultValue="https://" /> : undefined}
            trailingAddon={
              cfg.affix === "addonButton" ? (
                <Button variant="secondary" iconOnly seamless leading={<Copy />} aria-label="Copy link" />
              ) : cfg.affix === "addonUnit" ? (
                <InputAddon>USD</InputAddon>
              ) : undefined
            }
            hint={cfg.hint ? "We'll never share it." : undefined}
            tooltip={cfg.tooltip ? "We only use this to send receipts." : undefined}
            tooltipDescription={cfg.tooltip && cfg.tooltipDescription ? "Receipts are sent monthly." : undefined}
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
          <ControlToggle label="⌘K chip" checked={cfg.kbd} onChange={(v) => set("kbd", v)} />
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
  const [done, setDone] = React.useState(false);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    setError(ok ? undefined : "Enter a valid email address");
    setDone(ok);
  }

  return (
    <form onSubmit={submit} noValidate className="…card…">
      <div>
        <h4>Sign in</h4>
        <p>Welcome back — enter your details.</p>
      </div>

      {/* a non-empty error ⇒ invalid: red outline + red required asterisk */}
      <Input
        type="email"
        label="Email"
        required
        leading={<Mail />}
        placeholder="you@company.com"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        error={error}
        fullWidth
      />

      <div>
        <Input type="password" label="Password" required leading={<Lock />} placeholder="••••••••" autoComplete="current-password" fullWidth />
        <a href="#">Forgot password?</a>
      </div>

      <Button type="submit" fullWidth>Sign in</Button>
      {done ? <p>Signed in — welcome back, {email}.</p> : null}
      <p>
        Don’t have an account? <a href="#">Sign up</a>
      </p>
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
        leading={<Mail />}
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
        <Input type="password" label="Password" required leading={<Lock />} placeholder="••••••••" autoComplete="current-password" fullWidth />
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

type SearchCfg = { size: InputSize; kbd: boolean };

function buildSearchCode(c: SearchCfg): string {
  const p = ['aria-label="Search"', "leading={<Search />}", 'placeholder="Search projects…"'];
  if (c.size !== "md") p.push(`size="${c.size}"`);
  p.push("value={query}", "onChange={(e) => setQuery(e.target.value)}");
  if (c.kbd)
    p.push(`trailing={!query ? <Badge variant="outline" size="sm" className="pointer-events-none">⌘K</Badge> : undefined} // the hint yields to the value`);
  // An inline clear is a `trailing` control, NOT a `trailingAddon`: it lives inside the padding
  // with no divider (the add-on slot would draw one). The trailing slot keeps interactive nodes
  // reachable, so a real <button> works here.
  p.push(
    `trailing={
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
  const [cfg, setCfg] = React.useState<SearchCfg>({ size: "md", kbd: true });
  const [query, setQuery] = React.useState("Website redesign");

  return (
    <StoryPlayground
      title="Search field"
      description="The canonical search input: a leading Search icon, a ⌘K hint while empty, and an inline clear button that appears once you type. The clear is a trailing control (inline, no divider) — not a bordered add-on."
      preview={
        <Input
          aria-label="Search"
          size={cfg.size}
          leading={<Search />}
          placeholder="Search projects…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          trailing={
            query ? (
              <button type="button" aria-label="Clear search" onClick={() => setQuery("")} className={INLINE_ICON_BUTTON_CLASS}>
                <X />
              </button>
            ) : cfg.kbd ? (
              <Badge variant="outline" size="sm" className="pointer-events-none hidden md:inline-flex">
                ⌘K
              </Badge>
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
          <ControlToggle label="⌘K hint (while empty)" checked={cfg.kbd} onChange={(v) => setCfg((c) => ({ ...c, kbd: v }))} />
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

/* ---- Text affixes + add-ons in a real settings fragment ---- */

const ADDONS_CODE = `<Input
  label="Workspace URL"
  defaultValue="acme"
  leadingAddon={<NativeSelect seamless aria-label="Protocol" options={[{ value: "https://", label: "https://" }, { value: "http://", label: "http://" }]} defaultValue="https://" />}
  trailing=".jenosize.app"
  fullWidth
/>

<Input label="Price per seat" leading="$" trailing="/mo" placeholder="0.00" trailingAddon={<InputAddon>USD</InputAddon>} fullWidth />

<Input
  label="Invite link"
  defaultValue="https://acme.jenosize.app/i/abc123"
  trailingAddon={<Button variant="secondary" iconOnly seamless leading={<Copy />} aria-label="Copy invite link" />}
  fullWidth
/>`;

function AddonsComposition() {
  return (
    <div className="flex w-full max-w-md flex-col gap-5 rounded-xl border border-border bg-bg p-6 shadow-xs">
      <h4 className="text-md font-semibold text-fg">Workspace settings</h4>
      <Input
        label="Workspace URL"
        defaultValue="acme"
        leadingAddon={<NativeSelect seamless aria-label="Protocol" options={PROTOCOLS} defaultValue="https://" />}
        trailing=".jenosize.app"
        fullWidth
      />
      <Input label="Price per seat" leading="$" trailing="/mo" placeholder="0.00" trailingAddon={<InputAddon>USD</InputAddon>} fullWidth />
      <Input
        label="Invite link"
        defaultValue="https://acme.jenosize.app/i/abc123"
        trailingAddon={<Button variant="secondary" iconOnly seamless leading={<Copy />} aria-label="Copy invite link" />}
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
  p.push("leading={<Mail />}", 'placeholder="you@company.com"', "value={email}", "onChange={(e) => setEmail(e.target.value)}");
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
            leading={<Mail />}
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

const API_KEY_VALUE = "sk_live_51H8xJmVpQ";

function buildStateCode(state: FieldState, hasValue: boolean): string {
  const p = ['label="API key"'];
  if (hasValue) p.push(`defaultValue="${API_KEY_VALUE}"`);
  else p.push('placeholder="sk_live_…"');
  p.push("leading={<Lock />}");
  if (state === "disabled") p.push("disabled");
  else if (state === "readonly") p.push("readOnly");
  p.push("fullWidth");
  return `<Input\n${p.map((s) => `  ${s}`).join("\n")}\n/>`;
}

function StatePlayground() {
  const [state, setState] = React.useState<FieldState>("disabled");
  const [hasValue, setHasValue] = React.useState(true);
  const value = hasValue ? API_KEY_VALUE : "";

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
            leading={<Lock />}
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
        <div className="w-full max-w-sm" key={c}>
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
  leading={<AtSign />}
  placeholder="pick a handle"
  value={name}
  onChange={(e) => setName(e.target.value)}
  trailing={
    status === "checking" ? <LoaderCircle className="animate-spin" />
    : status === "available" ? <Check className="text-fg-success" />
    : status === "taken" ? <X className="text-fg-error" />
    : undefined
  }
  hint={status === "available" ? "Nice — that one’s free." : "3–20 characters, letters and numbers."}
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
            leading={<AtSign />}
            placeholder="pick a handle"
            value={name}
            onChange={(e) => setName(e.target.value)}
            trailing={trailing}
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

// The add-on content is placement- and size-agnostic: dropped into `leadingAddon`/`trailingAddon`,
// it reads the host slot from context and self-configures its divider + size-matched bleed.
function addonNode(content: AddonContent): React.ReactNode {
  switch (content) {
    case "unit": {
      return <InputAddon>USD</InputAddon>;
    }
    case "select": {
      return <NativeSelect seamless aria-label="Protocol" options={PROTOCOLS} defaultValue="https://" />;
    }
    case "button": {
      return <Button variant="secondary" iconOnly seamless leading={<Copy />} aria-label="Copy" />;
    }
  }
}

function buildAddonCode(content: AddonContent, side: AddonSide, size: InputSize): string {
  const prop = side === "leading" ? "leadingAddon" : "trailingAddon";
  const node =
    content === "unit"
      ? "<InputAddon>USD</InputAddon>"
      : content === "select"
        ? '<NativeSelect seamless aria-label="Protocol" options={[{ value: "https://", label: "https://" }, { value: "http://", label: "http://" }]} defaultValue="https://" />'
        : '<Button variant="secondary" iconOnly seamless leading={<Copy />} aria-label="Copy" />';
  const attrs = ['label="Workspace URL"'];
  if (size !== "md") attrs.push(`size="${size}"`);
  attrs.push('defaultValue="acme"', `${prop}={${node}}`, "fullWidth");
  return `<Input\n${attrs.map((s) => `  ${s}`).join("\n")}\n/>`;
}

function AddonPlayground() {
  const [content, setContent] = React.useState<AddonContent>("unit");
  const [side, setSide] = React.useState<AddonSide>("trailing");
  const [size, setSize] = React.useState<InputSize>("md");
  const node = addonNode(content);

  return (
    <StoryPlayground
      title="Add-on playground"
      description="Bordered, full-height segments flush to an edge — the “input group”. Static content goes in <InputAddon>; an interactive picker/button uses the seamless prop (<NativeSelect seamless> / <Button seamless>). All three read the host slot from context — divider, size-matched bleed, flush corners, AND the field size all come for free: flip Field size below and the add-on tracks it (height, width, text, bleed) with no per-call size prop."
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
          <Field label="Field size">
            <SegmentedControl aria-label="Size" value={size} options={SIZE_OPTIONS} onChange={(v) => setSize(v)} />
          </Field>
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-fg-muted">
            {content === "unit"
              ? "InputAddon is static text/units; it reads {side, size} from the host slot — the sm/md (px-3) vs lg (px-3.5) bleed is automatic."
              : "Interactive add-ons drop their own box via the seamless prop and share the field's one outline; the divider, bleed, AND size all come from the host slot — the segment adopts the field size (sm→w-9 · md→w-10 · lg→w-11), no size prop needed."}
          </p>
          <CodeBlock code={buildAddonCode(content, side, size)} />
        </div>
      }
    />
  );
}

/* ============================================================ 5 · REFERENCE (appendix) */

/* Hand-authored source for the Reference blocks. Each block wraps its examples in ONE layout
 * `<div>`, and the fallback serializer only blank-line-separates TOP-LEVEL siblings — so an
 * auto-serialized Code tab would be a single wall that also leaks the page's own wrapper
 * (AGENTS §9). These strings show the examples themselves, blank-line separated, each named by
 * a short JSX comment (a uniform one-prop grid gets the blank line only, no per-item comment). */

const REF_SIZES_CODE = `<Input size="sm" label="Size sm" placeholder="Placeholder" fullWidth />

<Input label="Size md" placeholder="Placeholder" fullWidth />

<Input size="lg" label="Size lg" placeholder="Placeholder" fullWidth />`;

const REF_TYPES_CODE = `<Input type="text" label="Text" placeholder="Olivia Rhye" fullWidth />

<Input type="email" label="Email" placeholder="jane@acme.com" fullWidth />

{/* password auto-renders the reveal toggle in the trailing slot */}
<Input type="password" label="Password" placeholder="••••••••" fullWidth />`;

const REF_LABEL_CODE = `{/* label + hint */}
<Input label="Email" hint="We'll never share it." placeholder="jane@acme.com" fullWidth />

{/* no visible label — name the control with aria-label instead */}
<Input aria-label="Search" leading={<Search />} placeholder="Label-less (aria-label)" fullWidth />

{/* required — a brand-tertiary asterisk after the label */}
<Input label="Workspace name" required placeholder="acme" fullWidth />

{/* required + invalid — the asterisk turns red along with the outline */}
<Input label="Workspace name" required error="Only letters, numbers, and dashes are allowed." defaultValue="acme!" fullWidth />

{/* hideRequiredIndicator — required semantics, no visible asterisk */}
<Input label="Company" required hideRequiredIndicator placeholder="Acme Inc." hint="Still required — the asterisk is just hidden." fullWidth />`;

const REF_TOOLTIP_CODE = `{/* tooltip — a help-circle after the label */}
<Input label="Email" tooltip="We only use this to send receipts." placeholder="jane@acme.com" fullWidth />

{/* tooltipDescription — a second line under the title */}
<Input
  label="Tax ID"
  required
  tooltip="Business tax identifier"
  tooltipDescription="Found on your registration certificate."
  placeholder="00-0000000"
  fullWidth
/>

{/* the help-circle stays reachable even when the field itself is disabled */}
<Input label="Legacy code" tooltip="Kept for older integrations." placeholder="ABC-123" disabled fullWidth />`;

const REF_RICH_HINT_CODE = `<Input
  type="password"
  label="Password"
  placeholder="••••••••"
  hint={
    <ul className="mt-0.5 flex flex-col gap-1.5">
      <li className="flex items-center gap-2">
        <Check className="size-4 shrink-0 text-fg-success" />
        <span className="text-fg">At least 8 characters</span>
      </li>
      <li className="flex items-center gap-2">
        <Check className="size-4 shrink-0 text-fg-success" />
        <span className="text-fg">One uppercase letter</span>
      </li>
      <li className="flex items-center gap-2">
        <Check className="size-4 shrink-0 text-fg-subtle" />
        <span className="text-fg-muted">One number</span>
      </li>
    </ul>
  }
  fullWidth
/>`;

const REF_AFFIX_CODE = `{/* icon node — 16px at sm (2.25 stroke) … */}
<Input size="sm" label="Search (sm — 16px icon)" leading={<Search />} placeholder="Search…" fullWidth />

{/* … 20px at md … */}
<Input label="Search (md — 20px icon)" leading={<Search />} placeholder="Search…" fullWidth />

{/* … and still 20px at lg — icons never grow past md */}
<Input size="lg" label="Search (lg — still 20px icon)" leading={<Search />} placeholder="Search…" fullWidth />

{/* the same slot on the other side */}
<Input label="Email" trailing={<Mail />} placeholder="jane@acme.com" fullWidth />

{/* a STRING on either slot renders as a muted, aria-hidden text affix */}
<Input label="Price" leading="$" trailing="USD" placeholder="0.00" fullWidth />`;

const REF_ADDONS_CODE = `{/* leading add-on — a real <NativeSelect seamless> protocol picker */}
<Input
  label="Website"
  placeholder="acme.com"
  leadingAddon={<NativeSelect seamless aria-label="Protocol" options={[{ value: "https://", label: "https://" }, { value: "http://", label: "http://" }]} defaultValue="https://" />}
  fullWidth
/>

{/* trailing add-on — a static unit, alongside a leading text affix */}
<Input label="Amount" placeholder="0.00" leading="$" trailingAddon={<InputAddon>USD</InputAddon>} fullWidth />

{/* trailing add-on — an icon <Button seamless> */}
<Input
  label="Share link"
  defaultValue="https://acme.com/i/abc123"
  trailingAddon={<Button variant="secondary" iconOnly seamless leading={<Copy />} aria-label="Copy link" />}
  fullWidth
/>

{/* the add-on reads the host slot, so it tracks the field size — sm bleeds px-3 … */}
<Input size="sm" label="Amount (sm addon)" placeholder="0.00" trailingAddon={<InputAddon>USD</InputAddon>} fullWidth />

{/* … and lg bleeds px-3.5, with no size prop on the add-on */}
<Input size="lg" label="Amount (lg addon — px-3.5 bleed)" placeholder="0.00" trailingAddon={<InputAddon>USD</InputAddon>} fullWidth />

{/* NOT an add-on — a separate submit action pairs a standalone Button beside the field */}
<div className="flex w-full items-end gap-3">
  <Input aria-label="Search" leading={<Search />} placeholder="Inline pairing…" fullWidth className="min-w-0 flex-1" />
  <Button>Search</Button>
</div>`;

const REF_SHORTCUT_CODE = `{/* the default ⌘K glyph */}
<Input aria-label="Search" leading={<Search />} placeholder="Search…" trailing={<Badge variant="outline" size="sm" className="pointer-events-none hidden md:inline-flex">⌘K</Badge>} fullWidth />

{/* any string/node works */}
<Input aria-label="Search" leading={<Search />} placeholder="Search…" trailing={<Badge variant="outline" size="sm" className="pointer-events-none hidden md:inline-flex">Ctrl K</Badge>} fullWidth />`;

const REF_STATES_CODE = `{/* resting — a 1px inset outline */}
<Input label="Default" placeholder="Click to focus" fullWidth />

{/* focus-within — the outline widens to 2px brand (click the live field to see it) */}
<Input label="Focus — click me (2px brand outline)" placeholder="jane@acme.com" fullWidth />

{/* focus-within + invalid — the same 2px, recoloured to the error ring */}
<Input label="Focus + invalid — click me (2px error outline)" invalid defaultValue="bad value" fullWidth />

{/* disabled — the whole control fades (opacity-50, not-allowed cursor) */}
<Input label="Disabled" placeholder="jane@acme.com" disabled fullWidth />

{/* read-only — full contrast, selectable, but not editable */}
<Input label="Read-only" defaultValue="read-only-value" readOnly fullWidth />

{/* invalid with no message — red outline + aria-invalid only */}
<Input label="Invalid (no message)" defaultValue="bad value" invalid fullWidth />

{/* a non-empty error implies invalid AND renders the message */}
<Input label="Error (with message)" error="Enter a valid email" defaultValue="not-an-email" fullWidth />`;

const REF_SCROLL_FADE_CODE = `{/* default — overflowing text clips hard at the edge */}
<Input aria-label="Without scroll fade" defaultValue="A pre-filled value long enough to overflow the field and clip hard at the edge." />

{/* scrollFade — the clipped edge softens into a gradient scroll hint */}
<Input aria-label="With scroll fade" scrollFade defaultValue="A pre-filled value long enough to overflow the field and fade softly at the edge." />`;

export function InputPage() {
  return (
    <div className="flex flex-col gap-12">
      <PageHeader
        title="Input"
        description="A Field-based text input: three sizes, label + hint + error wiring, a required indicator that turns red on error, password reveal, icon/text affixes, bordered/interactive add-ons, a ⌘K chip, and disabled/read-only states."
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
        title="Text affixes & add-ons"
        description="A settings fragment showing every affix tone at once: a protocol <select> add-on + a trailing text affix, a currency leading/trailing pair with an InputAddon unit, and a Copy-button add-on."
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
        code={REF_SIZES_CODE}
      >
        <div className="flex w-full max-w-sm flex-col gap-4">
          {(["sm", "md", "lg"] as const).map((s) => (
            <Input key={s} size={s} label={`Size ${s}`} placeholder="Placeholder" fullWidth />
          ))}
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Types"
        description="The fixed allow-list: text · email · password (reveal toggle). Numeric entry lives in a dedicated NumberInput."
        code={REF_TYPES_CODE}
      >
        <div className="flex w-full max-w-sm flex-col gap-4">
          <Input type="text" label="Text" placeholder="Olivia Rhye" fullWidth />
          <Input type="email" label="Email" placeholder="jane@acme.com" fullWidth />
          <Input type="password" label="Password" placeholder="••••••••" fullWidth />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Label, hint & required"
        description="Field.Label + Field.Description, auto-associated; omit the label only with an aria-label. required adds a brand-tertiary asterisk that turns red the moment the field is invalid — and hideRequiredIndicator suppresses it (keeping required semantics) for forms where every field is required."
        code={REF_LABEL_CODE}
      >
        <div className="flex w-full max-w-sm flex-col gap-4">
          <Input label="Email" hint="We'll never share it." placeholder="jane@acme.com" fullWidth />
          <Input aria-label="Search" leading={<Search />} placeholder="Label-less (aria-label)" fullWidth />
          <Input label="Workspace name" required placeholder="acme" fullWidth />
          <Input label="Workspace name" required error="Only letters, numbers, and dashes are allowed." defaultValue="acme!" fullWidth />
          <Input label="Company" required hideRequiredIndicator placeholder="Acme Inc." hint="Still required — the asterisk is just hidden." fullWidth />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Label tooltip"
        description="tooltip adds a help-circle after the label (and after the required asterisk); tooltipDescription adds a second line. Hover or focus the icon to reveal it — it stays reachable even when the field itself is disabled, matching Untitled UI."
        code={REF_TOOLTIP_CODE}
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
        code={REF_RICH_HINT_CODE}
      >
        <div className="flex w-full max-w-sm flex-col gap-4">
          <Input type="password" label="Password" placeholder="••••••••" hint={<PasswordChecklist />} fullWidth />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Affixes (icon nodes · text strings)"
        description="One slot per side, node-or-string: a node renders as an icon (fg-quaternary), a string as a text affix (fg-muted). A string affix is decorative (aria-hidden); a node slot is not — it can carry an interactive control, which is what the Search story above uses. Icons are 16px (2.25 stroke) at sm and 20px at md AND lg — they never grow past md, matching Untitled UI."
        code={REF_AFFIX_CODE}
      >
        <div className="flex w-full max-w-sm flex-col gap-4">
          <Input size="sm" label="Search (sm — 16px icon)" leading={<Search />} placeholder="Search…" fullWidth />
          <Input label="Search (md — 20px icon)" leading={<Search />} placeholder="Search…" fullWidth />
          <Input size="lg" label="Search (lg — still 20px icon)" leading={<Search />} placeholder="Search…" fullWidth />
          <Input label="Email" trailing={<Mail />} placeholder="jane@acme.com" fullWidth />
          <Input label="Price" leading="$" trailing="USD" placeholder="0.00" fullWidth />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Add-ons (InputAddon · NativeSelect · Button)"
        description="leadingAddon / trailingAddon place bordered, full-height segments flush to the edge — a unit via InputAddon, a real <NativeSelect seamless> picker, or an icon <Button seamless> — all sharing the field's one outline. Each reads the host slot from context, so the divider + size-matched bleed (px-3 at sm/md, px-3.5 at lg) are automatic. For a separate submit action, pair the Input with a standalone Button instead of fusing them."
        code={REF_ADDONS_CODE}
      >
        <div className="flex w-full max-w-sm flex-col gap-4">
          <Input
            label="Website"
            placeholder="acme.com"
            leadingAddon={<NativeSelect seamless aria-label="Protocol" options={PROTOCOLS} defaultValue="https://" />}
            fullWidth
          />
          <Input label="Amount" placeholder="0.00" leading="$" trailingAddon={<InputAddon>USD</InputAddon>} fullWidth />
          <Input
            label="Share link"
            defaultValue="https://acme.com/i/abc123"
            trailingAddon={<Button variant="secondary" iconOnly seamless leading={<Copy />} aria-label="Copy link" />}
            fullWidth
          />
          <Input size="sm" label="Amount (sm addon)" placeholder="0.00" trailingAddon={<InputAddon>USD</InputAddon>} fullWidth />
          <Input size="lg" label="Amount (lg addon — px-3.5 bleed)" placeholder="0.00" trailingAddon={<InputAddon>USD</InputAddon>} fullWidth />
          <div className="flex w-full items-end gap-3">
            <Input aria-label="Search" leading={<Search />} placeholder="Inline pairing…" fullWidth className="min-w-0 flex-1" />
            <Button>Search</Button>
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Keyboard shortcut"
        description="A <Badge> in the trailing slot renders the ⌘K chip. It is decorative and pointer-transparent, and hides below the md breakpoint — matching Untitled UI. Mirrors the Combobox chip 1:1."
        code={REF_SHORTCUT_CODE}
      >
        <div className="flex w-full max-w-sm flex-col gap-4">
          <Input
            aria-label="Search"
            leading={<Search />}
            placeholder="Search…"
            trailing={
              <Badge variant="outline" size="sm" className="pointer-events-none hidden md:inline-flex">
                ⌘K
              </Badge>
            }
            fullWidth
          />
          <Input
            aria-label="Search"
            leading={<Search />}
            placeholder="Search…"
            trailing={
              <Badge variant="outline" size="sm" className="pointer-events-none hidden md:inline-flex">
                Ctrl K
              </Badge>
            }
            fullWidth
          />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="States"
        description="Resting · focus-within · disabled · read-only · invalid · error. Focus is a live state — click either “click me” row to widen its inset outline to 2px (brand, or red while invalid); the rows are marked for a focus-capable crop, but nothing here auto-focuses. Disabled fades the whole control; read-only stays readable but locked."
        code={REF_STATES_CODE}
      >
        <div className="flex w-full max-w-sm flex-col gap-4">
          <Input label="Default" placeholder="Click to focus" fullWidth />
          <div>
            <Input label="Focus — click me (2px brand outline)" placeholder="jane@acme.com" fullWidth />
          </div>
          <div>
            <Input label="Focus + invalid — click me (2px error outline)" invalid defaultValue="bad value" fullWidth />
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
        code={REF_SCROLL_FADE_CODE}
      >
        <div className="flex w-full max-w-sm flex-col gap-4">
          <Input aria-label="Without scroll fade" defaultValue="A pre-filled value long enough to overflow the field and clip hard at the edge." />
          <div>
            <Input aria-label="With scroll fade" scrollFade defaultValue="A pre-filled value long enough to overflow the field and fade softly at the edge." />
          </div>
        </div>
      </ExampleBlock>
    </div>
  );
}
