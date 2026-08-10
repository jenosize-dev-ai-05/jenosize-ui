import * as React from "react";

import {
  Badge,
  Button,
  Card,
  Input,
  VerificationCodeInput,
  type VerificationCodeInputSize,
  type VerificationCodeMask,
  type VerificationCodeValidationType,
} from "../../src";
import { CheckIcon, CopyIcon, MailIcon } from "../../src/entries/icons";
import { Category } from "../ui/Category";
import { CodeBlock } from "../ui/CodeBlock";
import { ControlSelect } from "../ui/controls/ControlSelect";
import { ControlToggle } from "../ui/controls/ControlToggle";
import { Field } from "../ui/controls/Field";
import { SegmentedControl } from "../ui/controls/SegmentedControl";
import { ExampleBlock } from "../ui/ExampleBlock";
import { PageHeader } from "../ui/PageHeader";
import { StoryPlayground } from "../ui/StoryPlayground";

/* ================================================================= shared data */

const SIZE_OPTIONS = [
  { value: "sm", label: "sm" },
  { value: "md", label: "md" },
  { value: "lg", label: "lg" },
] as const;

/** The four shapes a real code takes. `length` is ONE prop: a number is a flat row, an array is
 *  groups whose total is the sum — so a length/groups disagreement is unspellable. */
type LengthPreset = "6" | "3-3" | "4" | "8";

const LENGTH_OPTIONS: { value: LengthPreset; label: string }[] = [
  { value: "6", label: "6 — one flat row" },
  { value: "3-3", label: "[3, 3] — two groups" },
  { value: "4", label: "4 — a PIN" },
  { value: "8", label: "8 — a backup code" },
];

const LENGTH_VALUE: Record<LengthPreset, number | readonly number[]> = { "6": 6, "3-3": [3, 3], "4": 4, "8": 8 };
const LENGTH_CODE: Record<LengthPreset, string> = { "6": "{6}", "3-3": "{[3, 3]}", "4": "{4}", "8": "{8}" };
/** A COMPLETE code per preset, so the read-only demo has a full row to refuse to edit rather than
 *  a partly-filled one (which reads as a bug, not as read-only). */
const LENGTH_FILLED: Record<LengthPreset, string> = { "6": "913472", "3-3": "913472", "4": "9134", "8": "91347205" };

/** `mask` is ONE prop — the switch and the glyph travel together, so `false` is a real member of the
 *  union rather than an unspellable "off". The control mirrors that shape 1:1. */
const MASK_OPTIONS = [
  { value: "off", label: "off" },
  { value: "star", label: "star" },
  { value: "dot", label: "dot" },
] as const;

const VALIDATION_OPTIONS: { value: VerificationCodeValidationType; label: string }[] = [
  { value: "numeric", label: "numeric (default) — 0–9" },
  { value: "alpha", label: "alpha — letters" },
  { value: "alphanumeric", label: "alphanumeric" },
  { value: "none", label: "none — anything" },
];

/* ============================================================ 1 · KITCHEN-SINK */

type Cfg = {
  lengthPreset: LengthPreset;
  size: VerificationCodeInputSize;
  validationType: VerificationCodeValidationType;
  mask: "off" | VerificationCodeMask;
  autoSubmit: boolean;
  readOnly: boolean;
  hint: boolean;
  tooltip: boolean;
  tooltipDescription: boolean;
  required: boolean;
  hideRequiredIndicator: boolean;
  invalid: boolean;
  error: boolean;
  disabled: boolean;
  fullWidth: boolean;
};

function buildCode(c: Cfg): string {
  const p = ['label="Verification code"', `length=${LENGTH_CODE[c.lengthPreset]}`];
  if (c.size !== "md") p.push(`size="${c.size}"`);
  if (c.validationType !== "numeric") p.push(`validationType="${c.validationType}"`);
  if (c.mask !== "off") p.push(`mask="${c.mask}"`);
  if (c.autoSubmit) p.push("autoSubmit");
  // The prefill is part of what the preview renders, so it has to appear in the source too —
  // a `readOnly` field with nothing in it demonstrates nothing.
  if (c.readOnly) p.push("readOnly", `defaultValue="${LENGTH_FILLED[c.lengthPreset]}"`);
  if (c.hint) p.push('hint="Check your inbox — the code expires in 10 minutes."');
  if (c.tooltip) p.push('tooltip="Where do I find this?"');
  if (c.tooltip && c.tooltipDescription) p.push('tooltipDescription="We sent it to the address on your account."');
  if (c.required) p.push("required");
  if (c.required && c.hideRequiredIndicator) p.push("hideRequiredIndicator");
  if (c.invalid && !c.error) p.push("invalid");
  if (c.error) p.push('error="That code is not right — check it and try again."');
  if (c.disabled) p.push("disabled");
  if (!c.fullWidth) p.push("fullWidth={false}");
  return `<VerificationCodeInput\n${p.map((s) => `  ${s}`).join("\n")}\n/>`;
}

function VerificationCodeInputPlayground() {
  const [cfg, setCfg] = React.useState<Cfg>({
    lengthPreset: "6",
    size: "md",
    validationType: "numeric",
    mask: "off",
    autoSubmit: false,
    readOnly: false,
    hint: false,
    tooltip: false,
    tooltipDescription: false,
    required: false,
    hideRequiredIndicator: false,
    invalid: false,
    error: false,
    disabled: false,
    fullWidth: true,
  });
  function set<K extends keyof Cfg>(key: K, value: Cfg[K]) {
    setCfg((c) => ({ ...c, [key]: value }));
  }

  return (
    <StoryPlayground
      title="Verification code playground"
      description="Every prop is a control — type into the row, or paste a whole code into any slot. The source below is generated from this exact configuration."
      // flex-col + items-start, not a plain block: a `w-auto` field column fills a BLOCK parent
      // exactly like `w-full` does, which would make the `fullWidth` control dead.
      preview={
        <div className="flex w-full flex-col items-start">
          <VerificationCodeInput
            // Remount when the slot count changes so a readOnly demo picks up a fresh value.
            key={cfg.lengthPreset}
            label="Verification code"
            length={LENGTH_VALUE[cfg.lengthPreset]}
            size={cfg.size}
            validationType={cfg.validationType}
            mask={cfg.mask === "off" ? false : cfg.mask}
            autoSubmit={cfg.autoSubmit}
            readOnly={cfg.readOnly}
            defaultValue={cfg.readOnly ? LENGTH_FILLED[cfg.lengthPreset] : undefined}
            hint={cfg.hint ? "Check your inbox — the code expires in 10 minutes." : undefined}
            tooltip={cfg.tooltip ? "Where do I find this?" : undefined}
            tooltipDescription={cfg.tooltip && cfg.tooltipDescription ? "We sent it to the address on your account." : undefined}
            required={cfg.required}
            hideRequiredIndicator={cfg.required && cfg.hideRequiredIndicator}
            invalid={cfg.invalid}
            error={cfg.error ? "That code is not right — check it and try again." : undefined}
            disabled={cfg.disabled}
            fullWidth={cfg.fullWidth}
          />
        </div>
      }
      controls={
        <>
          <ControlSelect label="Length" value={cfg.lengthPreset} options={LENGTH_OPTIONS} onChange={(v) => set("lengthPreset", v)} />
          <Field label="Size">
            <SegmentedControl aria-label="Size" value={cfg.size} options={SIZE_OPTIONS} onChange={(v) => set("size", v)} />
          </Field>
          <ControlSelect label="Validation type" value={cfg.validationType} options={VALIDATION_OPTIONS} onChange={(v) => set("validationType", v)} />
          <Field label="Mask" hint="Hides the characters (type=password) and paints our own glyph over each filled slot.">
            <SegmentedControl aria-label="Mask" value={cfg.mask} options={MASK_OPTIONS} onChange={(v) => set("mask", v)} />
          </Field>
          <ControlToggle
            label="Auto-submit"
            checked={cfg.autoSubmit}
            onChange={(v) => set("autoSubmit", v)}
            hint="Submits the owning form the instant the code completes."
          />
          <ControlToggle
            label="Read only"
            checked={cfg.readOnly}
            onChange={(v) => set("readOnly", v)}
            hint="Prefills a code so there is something to refuse to edit."
          />
          <ControlToggle label="Hint" checked={cfg.hint} onChange={(v) => set("hint", v)} />
          <ControlToggle label="Label tooltip" checked={cfg.tooltip} onChange={(v) => set("tooltip", v)} />
          {cfg.tooltip ? <ControlToggle label="Tooltip description" checked={cfg.tooltipDescription} onChange={(v) => set("tooltipDescription", v)} /> : null}
          <ControlToggle label="Required" checked={cfg.required} onChange={(v) => set("required", v)} />
          {cfg.required ? (
            <ControlToggle label="Hide required indicator" checked={cfg.hideRequiredIndicator} onChange={(v) => set("hideRequiredIndicator", v)} />
          ) : null}
          <ControlToggle label="Invalid" checked={cfg.invalid} onChange={(v) => set("invalid", v)} />
          <ControlToggle label="Error message" checked={cfg.error} onChange={(v) => set("error", v)} />
          <ControlToggle label="Disabled" checked={cfg.disabled} onChange={(v) => set("disabled", v)} />
          <ControlToggle label="Full width" checked={cfg.fullWidth} onChange={(v) => set("fullWidth", v)} />
        </>
      }
      footer={<CodeBlock code={buildCode(cfg)} />}
    />
  );
}

/* ============================================================ 2 · STORIES — real context */

/* ---- Check your email (the hero) — the one screen this control ships on ---- */

const EMAIL_CODE = `function CheckYourEmail() {
  const [state, setState] = React.useState("idle"); // "idle" | "verifying" | "verified"

  return (
    <Card variant="outlined" padding="lg" className="flex w-full max-w-sm flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h4 className="text-lg font-semibold text-primary">Check your email</h4>
        <p className="text-sm text-tertiary">
          We sent a 6-digit code to <span className="font-medium text-secondary">ada@lovelace.dev</span>.
        </p>
      </div>

      {/* onComplete is the validation trigger — NOT onBlur. Blur bubbles out of every slot, so an
          onBlur handler would fire on each move between boxes and validate a half-typed code. */}
      <VerificationCodeInput
        label="Verification code"
        length={6}
        required
        disabled={state !== "idle"}
        onComplete={() => {
          setState("verifying");
          setTimeout(() => setState("verified"), 900);
        }}
      />

      {state === "verified" ? (
        <Card variant="subtle" padding="sm" className="flex items-center gap-2 text-sm font-medium text-success-primary">
          <span aria-hidden="true" className="[&>svg]:size-4">
            <CheckIcon />
          </span>
          You&rsquo;re in — redirecting…
        </Card>
      ) : (
        <Button fullWidth loading={state === "verifying"} disabled={state !== "idle"}>
          {state === "verifying" ? "Verifying…" : "Verify"}
        </Button>
      )}

      <p className="text-center text-sm text-tertiary">
        Didn&rsquo;t get it?{" "}
        <button type="button" className="font-medium text-brand-secondary hover:text-brand-secondary_hover">
          Resend code
        </button>
      </p>
    </Card>
  );
}`;

type VerifyState = "idle" | "verifying" | "verified";

function CheckYourEmail() {
  const [state, setState] = React.useState<VerifyState>("idle");
  const timer = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  React.useEffect(() => () => globalThis.clearTimeout(timer.current), []);

  return (
    <Card variant="outlined" padding="lg" className="flex w-full max-w-sm flex-col gap-5">
      <div className="flex flex-col gap-1">
        <span aria-hidden="true" className="mb-1 flex size-10 items-center justify-center rounded-lg bg-brand-primary text-fg-brand-secondary [&>svg]:size-5">
          <MailIcon />
        </span>
        <h4 className="text-lg font-semibold text-primary">Check your email</h4>
        <p className="text-sm text-tertiary">
          We sent a 6-digit code to <span className="font-medium text-secondary">ada@lovelace.dev</span>.
        </p>
      </div>

      <VerificationCodeInput
        label="Verification code"
        length={6}
        required
        disabled={state !== "idle"}
        onComplete={() => {
          setState("verifying");
          timer.current = globalThis.setTimeout(() => setState("verified"), 900);
        }}
      />

      {state === "verified" ? (
        <Card variant="subtle" padding="sm" className="flex items-center gap-2 text-sm font-medium text-success-primary">
          <span aria-hidden="true" className="[&>svg]:size-4">
            <CheckIcon />
          </span>
          You&rsquo;re in — redirecting…
        </Card>
      ) : (
        <Button fullWidth loading={state === "verifying"} disabled={state !== "idle"}>
          {state === "verifying" ? "Verifying…" : "Verify"}
        </Button>
      )}

      <p className="text-center text-sm text-tertiary">
        Didn&rsquo;t get it?{" "}
        <button type="button" className="font-medium text-brand-secondary hover:text-brand-secondary_hover" onClick={() => setState("idle")}>
          Resend code
        </button>
      </p>
    </Card>
  );
}

/* ---- Confirm your PIN — mask, in a settings row ---- */

const PIN_CODE = `{/* mask renders every slot as type="password" — a PIN is a secret, so it is never shown.
    "star" is the glyph painted over each filled slot; "dot" is the other one. */}
<VerificationCodeInput label="New PIN" length={4} mask="star" hint="Four digits. You'll use this to authorise transfers." />

{/* the confirmation row is the same control again — nothing special about it */}
<VerificationCodeInput label="Confirm PIN" length={4} mask="star" />`;

function ConfirmYourPin() {
  const [pin, setPin] = React.useState("");
  const [confirm, setConfirm] = React.useState("");
  const mismatch = confirm.length === 4 && pin !== confirm;

  return (
    <Card variant="outlined" padding="lg" className="flex w-full max-w-md flex-col gap-5">
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h4 className="text-md font-semibold text-primary">Transfer PIN</h4>
          <p className="text-sm text-tertiary">Required for transfers over $1,000.</p>
        </div>
        <Badge color="neutral" size="sm">
          Security
        </Badge>
      </div>

      <VerificationCodeInput
        label="New PIN"
        length={4}
        mask="star"
        value={pin}
        onValueChange={setPin}
        hint="Four digits. You'll use this to authorise transfers."
      />
      <VerificationCodeInput
        label="Confirm PIN"
        length={4}
        mask="star"
        value={confirm}
        onValueChange={setConfirm}
        error={mismatch ? "Those PINs don't match." : undefined}
      />
    </Card>
  );
}

/* ---- Grouped — the reference's headline treatment ---- */

const GROUPED_CODE = `{/* a NUMBER is one flat row */}
<VerificationCodeInput label="Flat" length={6} />

{/* an ARRAY is groups, dash-separated — the total is the SUM, so it can't disagree with itself */}
<VerificationCodeInput label="Two groups" length={[3, 3]} />

{/* any shape the issuing service uses */}
<VerificationCodeInput label="Three groups" length={[2, 3, 2]} />`;

/* ---- Backup code — alphanumeric, 8 slots ---- */

const BACKUP_CODE = `{/* validationType widens what a slot accepts AND what a paste keeps — a backup code is
    letters and digits, so "numeric" would silently drop half of a pasted one */}
<VerificationCodeInput
  label="Backup code"
  length={8}
  validationType="alphanumeric"
  hint="Eight characters from the list you saved when you turned on 2FA."
/>`;

/* ============================================================ 2b · STORIES — behavioural */

/* ---- Paste a whole code ---- */

const PASTE_CODE = `{/* one paste from ANY slot fills the whole row and lands focus on the last written box */}
<VerificationCodeInput label="Paste target" length={6} onComplete={(code) => console.log(code)} />`;

function PasteStory() {
  const [copied, setCopied] = React.useState(false);
  const [value, setValue] = React.useState("");

  React.useEffect(() => {
    if (!copied) return;
    const id = globalThis.setTimeout(() => setCopied(false), 1500);
    return () => globalThis.clearTimeout(id);
  }, [copied]);

  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <div className="flex items-center gap-3">
        <Card variant="subtle" padding="sm" className="font-mono text-sm tracking-[0.3em] text-primary">
          913472
        </Card>
        <Button
          variant="secondary"
          size="sm"
          leading={copied ? <CheckIcon /> : <CopyIcon />}
          onClick={() => {
            void navigator.clipboard?.writeText("913472");
            setCopied(true);
          }}
        >
          {copied ? "Copied" : "Copy code"}
        </Button>
      </div>

      <VerificationCodeInput label="Paste target" length={6} value={value} onValueChange={setValue} hint="Copy the code above, then paste into any slot." />

      <p className="text-sm text-tertiary">
        Value: <span className="font-mono text-secondary">{value === "" ? "(empty)" : value}</span>
      </p>
    </div>
  );
}

/* ---- Wrong code, in context ---- */

const WRONG_CODE = `function WrongCode() {
  const [code, setCode] = React.useState("");
  const [error, setError] = React.useState(undefined);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        // the error arrives AFTER a submit — not as a static prop
        setError(code === "913472" ? undefined : "That code is not right. Codes expire after 10 minutes.");
      }}
      className="flex w-full max-w-md flex-col gap-4"
    >
      <VerificationCodeInput
        label="Verification code"
        length={6}
        required
        value={code}
        onValueChange={(next) => {
          setCode(next);
          setError(undefined); // clear the error the moment they start fixing it
        }}
        error={error}
      />
      <Button type="submit" fullWidth>Verify</Button>
    </form>
  );
}`;

function WrongCodeStory() {
  const [code, setCode] = React.useState("");
  const [error, setError] = React.useState<string | undefined>(undefined);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        setError(code === "913472" ? undefined : "That code is not right. Codes expire after 10 minutes.");
      }}
      className="flex w-full max-w-md flex-col gap-4"
      noValidate
    >
      <VerificationCodeInput
        label="Verification code"
        length={6}
        required
        value={code}
        onValueChange={(next) => {
          setCode(next);
          setError(undefined);
        }}
        error={error}
        hint="913472 is the only code that passes here."
      />
      <Button type="submit" fullWidth>
        Verify
      </Button>
    </form>
  );
}

/* ---- Auto-submit ---- */

const AUTO_SUBMIT_CODE = `{/* autoSubmit calls requestSubmit() on the owning form the instant the last slot fills, so
    there is no Verify button to press. Pick ONE of autoSubmit / onComplete — using both
    submits the same code twice. */}
<form onSubmit={handleSubmit}>
  <VerificationCodeInput label="Verification code" length={6} name="otp" autoSubmit />
</form>`;

function AutoSubmitStory() {
  const [submitted, setSubmitted] = React.useState<string | undefined>(undefined);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        setSubmitted(String(new FormData(e.currentTarget).get("otp") ?? ""));
      }}
      className="flex w-full max-w-md flex-col gap-4"
      noValidate
    >
      <VerificationCodeInput label="Verification code" length={6} name="otp" autoSubmit hint="No Verify button — the sixth digit submits the form." />
      {submitted === undefined ? null : (
        <Card variant="subtle" padding="sm" className="flex items-center gap-2 text-sm text-secondary">
          <span aria-hidden="true" className="text-fg-success-secondary [&>svg]:size-4">
            <CheckIcon />
          </span>
          Submitted — <code className="font-mono text-primary">FormData.get(&quot;otp&quot;) === &quot;{submitted}&quot;</code>
        </Card>
      )}
    </form>
  );
}

/* ---- Disabled vs read-only ---- */

const DISABLED_READONLY_CODE = `{/* disabled — not editable, not submitted, faded (opacity-50) and skipped by Tab */}
<VerificationCodeInput label="Disabled" length={6} defaultValue="913472" disabled />

{/* readOnly — full contrast and still focusable/copyable, but typing does nothing */}
<VerificationCodeInput label="Read only" length={6} defaultValue="913472" readOnly />`;

/* ============================================================ 4 · REFERENCE */

const REF_SIZES_CODE = `{/* the same 36 / 40 / 44 ladder as every bar control, so a code row lines up with an <Input> */}
<VerificationCodeInput label="sm — 36px" length={6} size="sm" />

<VerificationCodeInput label="md — 40px (default)" length={6} />

<VerificationCodeInput label="lg — 44px" length={6} size="lg" />`;

const REF_FILLED_CODE = `{/* a FILLED slot looks exactly like an empty one apart from its character — no brand fill, no
    ghost 0. Every other field in this library does the same, so an OTP must not teach otherwise. */}
<VerificationCodeInput label="Empty" length={6} />

<VerificationCodeInput label="Partly filled" length={6} defaultValue="913" />

<VerificationCodeInput label="Complete" length={6} defaultValue="913472" />`;

const REF_MASK_CODE = `{/* off (default) — the characters are readable */}
<VerificationCodeInput label="mask={false} — the default" length={4} defaultValue="9134" />

{/* star — the slots become type="password", so the characters are unreadable AND uncopyable. The
    glyph is ours, painted over the box: a browser gives no way to choose it and draws a different
    one per platform. */}
<VerificationCodeInput label='mask="star"' length={4} defaultValue="9134" mask="star" />

{/* dot — the same masking, the rounder glyph */}
<VerificationCodeInput label='mask="dot"' length={4} defaultValue="9134" mask="dot" />

{/* the glyph belongs to the box: it steps with size and fades with disabled */}
<VerificationCodeInput label='mask="star" · lg' length={4} defaultValue="9134" mask="star" size="lg" />

<VerificationCodeInput label='mask="dot" · disabled' length={4} defaultValue="9134" mask="dot" disabled />`;

const REF_STATES_CODE = `{/* resting */}
<VerificationCodeInput label="Default" length={6} />

{/* focus — click a slot: the inset outline widens 1px → 2px brand (red while invalid) */}
<VerificationCodeInput label="Focus — click a slot" length={6} />

{/* invalid with no message — every slot reddens, not just the first */}
<VerificationCodeInput label="Invalid (no message)" length={6} defaultValue="913" invalid />

{/* a non-empty error IMPLIES invalid and hides the hint */}
<VerificationCodeInput label="Error" length={6} defaultValue="913" error="That code is not right." hint="This hint is hidden while the error shows." />

{/* error="" is NOT an error — the hint stays */}
<VerificationCodeInput label='error="" is not an error' length={6} error="" hint="Still showing, because the error string is empty." />

{/* disabled */}
<VerificationCodeInput label="Disabled" length={6} defaultValue="913472" disabled />

{/* read-only */}
<VerificationCodeInput label="Read only" length={6} defaultValue="913472" readOnly />`;

const REF_VALIDATION_CODE = `{/* numeric (default) — inputMode="numeric" brings up the digit keypad on mobile */}
<VerificationCodeInput label="numeric (default)" length={6} />

{/* alpha — letters only */}
<VerificationCodeInput label="alpha" length={6} validationType="alpha" />

{/* alphanumeric — letters and digits */}
<VerificationCodeInput label="alphanumeric" length={6} validationType="alphanumeric" />

{/* none — anything, including punctuation */}
<VerificationCodeInput label="none" length={6} validationType="none" />`;

const REF_FRAME_CODE = `{/* the whole shared frame chrome, identical to every other Field control */}
<VerificationCodeInput label="Verification code" length={6} hint="The code expires in 10 minutes." />

<VerificationCodeInput label="Verification code" length={6} tooltip="Where do I find this?" tooltipDescription="We sent it to the address on your account." />

<VerificationCodeInput label="Verification code" length={6} required />

<VerificationCodeInput label="Verification code" length={6} required hideRequiredIndicator hint="Still required — only the asterisk is hidden." />`;

const REF_EDGE_CODE = `{/* a 6-slot md row is 280px of content (6 × 40 + 5 × 8). In a 200px parent the boxes stay
    SQUARE and the row overflows — shrink-0 is what refuses to compress them. */}
<div className="flex w-[200px]">
  <VerificationCodeInput label="200px parent — the row overflows" length={6} />
</div>

{/* fullWidth={false} is the toolbar opt-out, and it is where the floor bites: w-auto lets
    min-width:auto resolve to the content-based minimum shrink-0 raised, so the column measures
    the full 280px instead of collapsing. */}
<div className="flex w-[200px]">
  <VerificationCodeInput label="…and fullWidth={false} floors at 280px" length={6} fullWidth={false} />
</div>

{/* several fields inline in one row — the case fullWidth={false} exists for */}
<div className="flex items-end gap-3">
  <VerificationCodeInput label="Hugs" length={4} fullWidth={false} />
  <VerificationCodeInput label="Takes the rest" length={4} />
</div>

{/* a long label wraps and the row stays put */}
<VerificationCodeInput
  label="A deliberately long field label that wraps onto a second line to prove the slot row stays aligned"
  length={6}
/>

{/* className is layout/spacing only — it is what BOUNDS the column, never what restyles a slot */}
<VerificationCodeInput label="className (layout only)" length={6} className="max-w-[16rem]" />`;

const REF_ALIGNMENT_CODE = `{/* md — a 40px slot is exactly the h-10 Input bar above it, and starts at the same left edge */}
<Input label="Email" defaultValue="ada@lovelace.dev" />

<VerificationCodeInput label="Verification code" length={6} />

{/* lg — 44px against the h-11 bar */}
<Input label="Email" size="lg" defaultValue="ada@lovelace.dev" />

<VerificationCodeInput label="Verification code" length={6} size="lg" />`;

/* ================================================================= the page */

export function VerificationCodeInputPage() {
  return (
    <div className="flex flex-col gap-12">
      <PageHeader
        title="Verification code"
        description="A one-time-code field: N square slots that behave as one control, wearing the whole Field frame."
        importLine={'import { VerificationCodeInput } from "jenosize-ui"'}
      />

      {/* 1 · Kitchen sink */}
      <VerificationCodeInputPlayground />

      {/* 2 · Stories — real context first */}
      <Category title="In context" description="Where this control actually ships: an email confirmation, a PIN, a grouped code, a backup code." />

      <ExampleBlock
        title="Check your email"
        description="The screen this component exists for. onComplete fires the instant the sixth digit lands — including on a paste — so the code verifies itself and the Verify button is a fallback, not the path. Type or paste six digits to watch it run."
        code={EMAIL_CODE}
        hero
      >
        <CheckYourEmail />
      </ExampleBlock>

      <ExampleBlock
        title="Confirm your PIN"
        description="mask renders each slot as type=password, so a PIN is never shown — star here, dot in the Reference below. Two controlled fields compared on every keystroke — the confirmation reddens the moment four digits disagree, and clears itself the moment they don't."
        code={PIN_CODE}
      >
        <ConfirmYourPin />
      </ExampleBlock>

      <ExampleBlock
        title="Grouped"
        description="length is ONE prop: a number is a flat row, an array is groups with a dash between them and a total that is the sum. There is no separate groups prop for it to disagree with, and the dash is aria-hidden — a screen reader reads the slots, not the punctuation."
        code={GROUPED_CODE}
      >
        <div className="flex w-full max-w-md flex-col gap-5">
          <VerificationCodeInput label="Flat" length={6} />
          <VerificationCodeInput label="Two groups" length={[3, 3]} />
          <VerificationCodeInput label="Three groups" length={[2, 3, 2]} />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Backup code"
        description="validationType widens what a slot accepts and what a paste keeps. A backup code is letters and digits, so the default numeric would silently drop half of a pasted one."
        code={BACKUP_CODE}
      >
        <div className="flex w-full max-w-lg flex-col gap-4">
          <VerificationCodeInput
            label="Backup code"
            length={8}
            validationType="alphanumeric"
            hint="Eight characters from the list you saved when you turned on 2FA."
          />
        </div>
      </ExampleBlock>

      {/* 2b · Behavioural */}
      <Category
        title="Behaviour"
        description="The things a variant grid never shows: paste, an error that arrives after a submit, auto-submit, and the disabled/read-only pair."
      />

      <ExampleBlock
        title="Paste a whole code"
        description="One paste from any slot fills the entire row and lands focus on the last written box — the single most common way a real user enters a code. Copy the code below and paste it into any slot."
        code={PASTE_CODE}
      >
        <PasteStory />
      </ExampleBlock>

      <ExampleBlock
        title="Wrong code, in context"
        description="The error arrives after a submit rather than as a static prop, and clears the moment the user starts fixing it. A non-empty error implies invalid, reddens every slot and hides the hint."
        code={WRONG_CODE}
      >
        <WrongCodeStory />
      </ExampleBlock>

      <ExampleBlock
        title="Auto-submit"
        description="autoSubmit calls requestSubmit() on the owning form the instant the code completes, so there is no button to press. Pair it with name so the value reaches FormData — the primitive renders a hidden named input for exactly that. Pick one of autoSubmit / onComplete: using both submits the same code twice."
        code={AUTO_SUBMIT_CODE}
      >
        <AutoSubmitStory />
      </ExampleBlock>

      <ExampleBlock
        title="Disabled vs read-only"
        description="They look similar and behave differently: disabled fades the row, drops it from the tab order and submits nothing; read-only keeps full contrast and stays focusable and copyable, but refuses edits."
        code={DISABLED_READONLY_CODE}
      >
        <div className="flex w-full max-w-md flex-col gap-5">
          <VerificationCodeInput label="Disabled" length={6} defaultValue="913472" disabled />
          <VerificationCodeInput label="Read only" length={6} defaultValue="913472" readOnly />
        </div>
      </ExampleBlock>

      {/* 3 · The family */}
      <Category
        title="The family"
        description="None — VerificationCodeInput is a single component with no siblings and no public parts. The slots, the group and the separator are all internal; length and size are the whole surface for what gets rendered."
      />

      {/* 4 · Reference appendix */}
      <Category title="Reference" description="The exhaustive matrix. Every block below has its own light/dark toggle in the header." />

      <ExampleBlock
        title="Sizes"
        description="sm 36px · md 40px (default) · lg 44px — the same ladder as BAR_SIZE's h-9/h-10/h-11, with BAR_SIZE's own 6/8/8px gaps. The corner stays rounded-lg at every step; the corner is a constant in this library, not a size step."
        code={REF_SIZES_CODE}
      >
        <div className="flex w-full max-w-md flex-col gap-5">
          <VerificationCodeInput label="sm — 36px" length={6} size="sm" />
          <VerificationCodeInput label="md — 40px (default)" length={6} />
          <VerificationCodeInput label="lg — 44px" length={6} size="lg" />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Filled"
        description="A filled slot looks exactly like an empty one apart from its character. No brand fill, no faded 0 placeholder — the reference does both and this library deliberately does neither, because every other field here looks identical filled and empty."
        code={REF_FILLED_CODE}
      >
        <div className="flex w-full max-w-md flex-col gap-5">
          <VerificationCodeInput label="Empty" length={6} />
          <VerificationCodeInput label="Partly filled" length={6} defaultValue="913" />
          <VerificationCodeInput label="Complete" length={6} defaultValue="913472" />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Mask"
        description="mask is ONE prop — the switch and the glyph travel together (false · star · dot), so there is no second setting that goes dead when masking is off. Either mode renders the slots as type=password, then hides the browser's own bullets and paints ours: no browser lets you choose that glyph, and each platform draws a different one. Only a FILLED slot carries a glyph, and it steps with size and fades with disabled, exactly like the character it replaces."
        code={REF_MASK_CODE}
      >
        <div className="flex w-full max-w-md flex-col gap-5">
          <VerificationCodeInput label="mask={false} — the default" length={4} defaultValue="9134" />
          <VerificationCodeInput label={'mask="star"'} length={4} defaultValue="9134" mask="star" />
          <VerificationCodeInput label={'mask="dot"'} length={4} defaultValue="9134" mask="dot" />
          <VerificationCodeInput label={'mask="star" · lg'} length={4} defaultValue="9134" mask="star" size="lg" />
          <VerificationCodeInput label={'mask="dot" · disabled'} length={4} defaultValue="9134" mask="dot" disabled />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="States"
        description="Resting · focus · invalid · error · error='' · disabled · read-only. Focus is live — click a slot to widen its inset outline from 1px to 2px brand (red while invalid). Nothing here auto-focuses."
        code={REF_STATES_CODE}
      >
        <div className="flex w-full max-w-md flex-col gap-5">
          <VerificationCodeInput label="Default" length={6} />
          <VerificationCodeInput label="Focus — click a slot" length={6} />
          <VerificationCodeInput label="Invalid (no message)" length={6} defaultValue="913" invalid />
          <VerificationCodeInput
            label="Error"
            length={6}
            defaultValue="913"
            error="That code is not right."
            hint="This hint is hidden while the error shows."
          />
          <VerificationCodeInput label={'error="" is not an error'} length={6} error="" hint="Still showing, because the error string is empty." />
          <VerificationCodeInput label="Disabled" length={6} defaultValue="913472" disabled />
          <VerificationCodeInput label="Read only" length={6} defaultValue="913472" readOnly />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Validation type"
        description="What a slot accepts, what inputMode the mobile keyboard gets, and what a paste keeps. Try typing a letter into each — numeric refuses it outright rather than accepting and clearing."
        code={REF_VALIDATION_CODE}
      >
        <div className="flex w-full max-w-md flex-col gap-5">
          <VerificationCodeInput label="numeric (default)" length={6} />
          <VerificationCodeInput label="alpha" length={6} validationType="alpha" />
          <VerificationCodeInput label="alphanumeric" length={6} validationType="alphanumeric" />
          <VerificationCodeInput label="none" length={6} validationType="none" />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Label, hint, tooltip & required"
        description="The whole shared frame contract, identical to every other Field control: hint under the field (hidden while an error shows), a help-circle tooltip after the label, and the required asterisk that turns red the moment the field is invalid — hideRequiredIndicator suppresses the glyph while keeping required semantics."
        code={REF_FRAME_CODE}
      >
        <div className="flex w-full max-w-md flex-col gap-5">
          <VerificationCodeInput label="Verification code" length={6} hint="The code expires in 10 minutes." />
          <VerificationCodeInput
            label="Verification code"
            length={6}
            tooltip="Where do I find this?"
            tooltipDescription="We sent it to the address on your account."
          />
          <VerificationCodeInput label="Verification code" length={6} required />
          <VerificationCodeInput label="Verification code" length={6} required hideRequiredIndicator hint="Still required — only the asterisk is hidden." />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Width & edge cases"
        description="The column fills and the boxes stay square. shrink-0 raises the row's min-content to 280px for a 6-slot md row — which floors a fullWidth={false} column exactly there, while a fullWidth one matches its parent (200px) and lets the row overflow instead. The two rows below put the same code in the same 200px parent (marked by the dashed rule) and the boxes land identically: the tell is the LABEL, which wraps in the 200px column and fits on one line in the 280px one. Never a flat min-w-*: an explicit min-width REPLACES min-width:auto and lets the column shrink below its own content."
        code={REF_EDGE_CODE}
      >
        <div className="flex w-full max-w-lg flex-col gap-5">
          {/* The dashed bound is a 200px measuring stick, not a card — it marks where the parent
              ends so the overflow in the first row is visible rather than merely true. */}
          {/* rule-ok: a bounds affordance, not a divider — it marks where the parent ends, and is brand-coloured on purpose */}
          <div className="flex w-[200px] border-l border-dashed border-brand pl-2">
            <VerificationCodeInput label="200px parent — the row overflows" length={6} />
          </div>
          {/* rule-ok: a bounds affordance, not a divider — it marks where the parent ends, and is brand-coloured on purpose */}
          <div className="flex w-[200px] border-l border-dashed border-brand pl-2">
            <VerificationCodeInput label="…and fullWidth={false} floors at 280px" length={6} fullWidth={false} />
          </div>
          <div className="flex items-end gap-3">
            <VerificationCodeInput label="Hugs" length={4} fullWidth={false} />
            <VerificationCodeInput label="Takes the rest" length={4} />
          </div>
          <VerificationCodeInput label="A deliberately long field label that wraps onto a second line to prove the slot row stays aligned" length={6} />
          <VerificationCodeInput label="className (layout only)" length={6} className="max-w-[16rem]" />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Alignment with the rest of the form"
        description="The reason the size ladder is BAR_SIZE's rather than the reference's display family: a 40px slot row is exactly as tall as the md Input stacked above it, and starts at the same left edge."
        code={REF_ALIGNMENT_CODE}
      >
        <div className="flex w-full max-w-md flex-col gap-5">
          <Input label="Email" defaultValue="ada@lovelace.dev" />
          <VerificationCodeInput label="Verification code" length={6} />
          <Input label="Email" size="lg" defaultValue="ada@lovelace.dev" />
          <VerificationCodeInput label="Verification code" length={6} size="lg" />
        </div>
      </ExampleBlock>
    </div>
  );
}
