import * as React from "react";

import { Button, CARD_ICON, cn, PaymentInput, type CardType, type PaymentInputChangeMeta, type PaymentInputSize } from "../../src";
import { CodeBlock } from "../ui/CodeBlock";
import { ControlPanel } from "../ui/controls/ControlPanel";
import { ControlSelect } from "../ui/controls/ControlSelect";
import { ControlTextInput } from "../ui/controls/ControlTextInput";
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

const BRANDS = [
  { label: "Visa", value: "4242424242424242" },
  { label: "Mastercard", value: "5555555555554444" },
  { label: "Amex (15 digits)", value: "378282246310005" },
  { label: "Discover", value: "6011111111111117" },
  { label: "UnionPay (19 digits)", value: "6212345678901234567" },
  { label: "Unknown", value: "9111222233334444" },
] as const;

const DEFAULT_BRAND_OPTIONS: { value: CardType; label: string }[] = [
  { value: "unknown", label: "unknown (Mastercard)" },
  { value: "visa", label: "visa" },
  { value: "mastercard", label: "mastercard" },
  { value: "amex", label: "amex" },
  { value: "discover", label: "discover" },
  { value: "unionpay", label: "unionpay" },
];

type Accepted = "any" | "major" | CardType;
const ACCEPTED_OPTIONS: { value: Accepted; label: string }[] = [
  { value: "any", label: "any brand" },
  { value: "major", label: "visa + mastercard + amex" },
  { value: "visa", label: "visa only" },
  { value: "mastercard", label: "mastercard only" },
  { value: "amex", label: "amex only" },
  { value: "discover", label: "discover only" },
  { value: "unionpay", label: "unionpay only" },
];

const MAJOR_BRANDS = ["visa", "mastercard", "amex"] as const;

function acceptedList(a: Accepted): readonly CardType[] | undefined {
  if (a === "any") return undefined;
  if (a === "major") return MAJOR_BRANDS;
  return [a];
}

type Cfg = {
  size: PaymentInputSize;
  defaultBrand: CardType;
  accepted: Accepted;
  placeholder: string;
  hint: boolean;
  tooltip: boolean;
  scrollFade: boolean;
  required: boolean;
  invalid: boolean;
  error: boolean;
  disabled: boolean;
  fullWidth: boolean;
};

function buildCode(c: Cfg): string {
  const p = ['label="Card number"'];
  if (c.size !== "md") p.push(`size="${c.size}"`);
  if (c.defaultBrand !== "unknown") p.push(`defaultBrand="${c.defaultBrand}"`);
  if (c.accepted !== "any") p.push(`acceptedBrands={[${(acceptedList(c.accepted) ?? []).map((b) => `"${b}"`).join(", ")}]}`);
  if (c.placeholder.trim() !== "") p.push(`placeholder="${c.placeholder.trim()}"`);
  if (c.hint) p.push('hint="We accept Visa, Mastercard and Amex."');
  if (c.tooltip) p.push('tooltip="Your card details are encrypted"');
  if (c.scrollFade) p.push("scrollFade");
  if (c.required) p.push("required");
  if (c.invalid) p.push("invalid");
  if (c.error) p.push('error="Enter a valid card number"');
  if (c.disabled) p.push("disabled");
  if (c.fullWidth) p.push("fullWidth");
  return `<PaymentInput\n${p.map((s) => `  ${s}`).join("\n")}\n/>`;
}

function PaymentInputPlayground() {
  const [cfg, setCfg] = React.useState<Cfg>({
    size: "md",
    defaultBrand: "unknown",
    accepted: "any",
    placeholder: "",
    hint: false,
    tooltip: false,
    scrollFade: false,
    required: false,
    invalid: false,
    error: false,
    disabled: false,
    fullWidth: true,
  });
  function set<K extends keyof Cfg>(key: K, value: Cfg[K]) {
    setCfg((c) => ({ ...c, [key]: value }));
  }

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h3 className="text-lg font-semibold text-fg">Payment input playground</h3>
        <p className="text-sm text-fg-muted">Type a card number and watch the brand logo switch. Set a default icon or restrict the accepted brands.</p>
      </div>

      <div className="grid gap-6 rounded-xl border border-border bg-bg-subtle p-6 sm:grid-cols-[minmax(0,1fr)_280px]">
        <div className="flex min-h-[160px] items-center justify-center rounded-lg border border-border bg-bg p-6">
          <PaymentInput
            size={cfg.size}
            label="Card number"
            defaultBrand={cfg.defaultBrand}
            acceptedBrands={acceptedList(cfg.accepted)}
            placeholder={cfg.placeholder.trim() || undefined}
            hint={cfg.hint ? "We accept Visa, Mastercard and Amex." : undefined}
            tooltip={cfg.tooltip ? "Your card details are encrypted" : undefined}
            scrollFade={cfg.scrollFade}
            required={cfg.required}
            invalid={cfg.invalid}
            error={cfg.error ? "Enter a valid card number" : undefined}
            disabled={cfg.disabled}
            fullWidth={cfg.fullWidth}
          />
        </div>

        <ControlPanel>
          <Field label="Size">
            <SegmentedControl aria-label="Size" value={cfg.size} options={SIZE_OPTIONS} onChange={(v) => set("size", v)} />
          </Field>
          <ControlSelect label="Default icon" value={cfg.defaultBrand} options={DEFAULT_BRAND_OPTIONS} onChange={(v) => set("defaultBrand", v)} />
          <ControlSelect label="Accepted brands" value={cfg.accepted} options={ACCEPTED_OPTIONS} onChange={(v) => set("accepted", v)} />
          <ControlTextInput label="Placeholder" value={cfg.placeholder} onChange={(v) => set("placeholder", v)} placeholder="1234 1234 1234 1234" />
          <ControlToggle label="Hint" checked={cfg.hint} onChange={(v) => set("hint", v)} />
          <ControlToggle label="Label tooltip" checked={cfg.tooltip} onChange={(v) => set("tooltip", v)} />
          <ControlToggle label="Scroll fade" checked={cfg.scrollFade} onChange={(v) => set("scrollFade", v)} />
          <ControlToggle label="Required" checked={cfg.required} onChange={(v) => set("required", v)} />
          <ControlToggle label="Invalid" checked={cfg.invalid} onChange={(v) => set("invalid", v)} />
          <ControlToggle label="Error" checked={cfg.error} onChange={(v) => set("error", v)} />
          <ControlToggle label="Disabled" checked={cfg.disabled} onChange={(v) => set("disabled", v)} />
          <ControlToggle label="Full width" checked={cfg.fullWidth} onChange={(v) => set("fullWidth", v)} />
        </ControlPanel>
      </div>

      <CodeBlock code={buildCode(cfg)} />
    </section>
  );
}

const CONTROLLED_META_CODE = `const [value, setValue] = React.useState("");
const [meta, setMeta] = React.useState<PaymentInputChangeMeta>({ cardType: "unknown", digits: "", accepted: true });

<PaymentInput
  label="Card number (controlled)"
  value={value}
  onValueChange={(v, m) => {
    setValue(v);
    setMeta(m);
  }}
  fullWidth
/>
// meta.cardType → "visa" | "mastercard" | … | "unknown"
// meta.digits   → digits only (no spaces)
// meta.accepted → false only when acceptedBrands rejects a detected brand`;

function ControlledMetaDemo() {
  const [value, setValue] = React.useState("");
  const [meta, setMeta] = React.useState<PaymentInputChangeMeta>({ cardType: "unknown", digits: "", accepted: true });

  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <PaymentInput
        label="Card number (controlled)"
        value={value}
        onValueChange={(v, m) => {
          setValue(v);
          setMeta(m);
        }}
        fullWidth
      />
      <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 rounded-lg border border-border bg-bg-subtle px-4 py-3 font-mono text-xs">
        <dt className="text-fg-muted">meta.cardType</dt>
        <dd className="text-fg">{meta.cardType}</dd>
        <dt className="text-fg-muted">meta.digits</dt>
        <dd className="text-fg">{meta.digits === "" ? "—" : meta.digits}</dd>
        <dt className="text-fg-muted">meta.accepted</dt>
        <dd className="text-fg">{String(meta.accepted)}</dd>
      </dl>
    </div>
  );
}

const BRAND_NAME: Record<CardType, string> = {
  visa: "Visa",
  mastercard: "Mastercard",
  amex: "American Express",
  discover: "Discover",
  unionpay: "UnionPay",
  unknown: "Unknown",
};

const CHECKOUT_CODE = `const BRAND_NAME: Record<CardType, string> = {
  visa: "Visa",
  mastercard: "Mastercard",
  amex: "American Express",
  discover: "Discover",
  unionpay: "UnionPay",
  unknown: "Unknown",
};

const [value, setValue] = React.useState("");
const [meta, setMeta] = React.useState<PaymentInputChangeMeta>({ cardType: "unknown", digits: "", accepted: true });
const target = meta.cardType === "amex" ? 15 : 16;

<form onSubmit={(e) => e.preventDefault()}>
  <PaymentInput
    label="Card information"
    required
    tooltip="Your card details are encrypted"
    hint="We accept Visa, Mastercard and American Express."
    acceptedBrands={["visa", "mastercard", "amex"]}
    value={value}
    onValueChange={(v, m) => {
      setValue(v);
      setMeta(m);
    }}
    fullWidth
  />
  {/* live telemetry panel */}
  <div>
    {CARD_ICON[meta.cardType]} {BRAND_NAME[meta.cardType]} · {meta.digits.length} / {target} digits ·{" "}
    {meta.accepted ? "accepted" : "not accepted"}
  </div>
  <Button type="submit">Pay now</Button>
</form>`;

function CheckoutTelemetryDemo() {
  const [value, setValue] = React.useState("");
  const [meta, setMeta] = React.useState<PaymentInputChangeMeta>({ cardType: "unknown", digits: "", accepted: true });
  const target = meta.cardType === "amex" ? 15 : 16;

  return (
    <form className="flex w-full max-w-xl flex-col gap-4" onSubmit={(e) => e.preventDefault()}>
      <PaymentInput
        label="Card information"
        required
        tooltip="Your card details are encrypted"
        hint="We accept Visa, Mastercard and American Express."
        acceptedBrands={MAJOR_BRANDS}
        value={value}
        onValueChange={(v, m) => {
          setValue(v);
          setMeta(m);
        }}
        fullWidth
      />
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg border border-border bg-bg-subtle px-4 py-3">
        <span aria-hidden="true" className="h-6 w-8.5 shrink-0 text-fg-quaternary">
          {CARD_ICON[meta.cardType]}
        </span>
        <span className="text-sm font-medium text-fg">{BRAND_NAME[meta.cardType]}</span>
        <span className="text-sm text-fg-muted">
          {meta.digits.length} / {target} digits
        </span>
        <span
          className={cn(
            "rounded-full px-2 py-0.5 text-xs font-medium",
            meta.accepted ? "bg-bg-success-soft text-fg-success" : "bg-bg-error-soft text-fg-error"
          )}
        >
          {meta.accepted ? "✓ accepted" : "✗ not accepted"}
        </span>
      </div>
      <Button type="submit" className="self-start">
        Pay now
      </Button>
    </form>
  );
}

const BRANDS_CODE = `{/* Visa — 16 digits */}
<PaymentInput label="Visa" defaultValue="4242424242424242" fullWidth />

{/* Mastercard */}
<PaymentInput label="Mastercard" defaultValue="5555555555554444" fullWidth />

{/* Amex — 15 digits, shorter last block */}
<PaymentInput label="Amex (15 digits)" defaultValue="378282246310005" fullWidth />

{/* Discover */}
<PaymentInput label="Discover" defaultValue="6011111111111117" fullWidth />

{/* UnionPay — up to 19 digits */}
<PaymentInput label="UnionPay (19 digits)" defaultValue="6212345678901234567" fullWidth />

{/* Unrecognized — falls back to the Mastercard mark (UUI parity) */}
<PaymentInput label="Unknown" defaultValue="9111222233334444" fullWidth />`;

const DEFAULT_ICON_CODE = `{/* no defaultBrand — the resting "unknown" mark */}
<PaymentInput label="unknown (default)" fullWidth />

{/* Visa resting logo */}
<PaymentInput label='defaultBrand="visa"' defaultBrand="visa" fullWidth />

{/* Mastercard resting logo */}
<PaymentInput label='defaultBrand="mastercard"' defaultBrand="mastercard" fullWidth />

{/* Amex resting logo */}
<PaymentInput label='defaultBrand="amex"' defaultBrand="amex" fullWidth />`;

const RESTRICTED_CODE = `{/* accepted — a Visa number matches the Visa-only set */}
<PaymentInput label="Visa only — accepted" acceptedBrands={["visa"]} defaultValue="4242424242424242" fullWidth />

{/* rejected — a Mastercard number fails the Visa-only set (default message) */}
<PaymentInput label="Visa only — rejected (Mastercard number)" acceptedBrands={["visa"]} defaultValue="5555555555554444" fullWidth />

{/* multi-brand set — a Discover number falls outside visa/mastercard/amex */}
<PaymentInput
  label="Visa / Mastercard / Amex — rejected (Discover number)"
  acceptedBrands={["visa", "mastercard", "amex"]}
  defaultValue="6011111111111117"
  fullWidth
/>

{/* custom rejection copy via brandError */}
<PaymentInput
  label="Visa only — custom message"
  acceptedBrands={["visa"]}
  brandError="We only accept Visa cards."
  defaultValue="378282246310005"
  fullWidth
/>`;

const SIZES_CODE = `<PaymentInput size="sm" label="Size sm" defaultValue="4242424242424242" fullWidth />

<PaymentInput size="md" label="Size md" defaultValue="4242424242424242" fullWidth />

<PaymentInput size="lg" label="Size lg" defaultValue="4242424242424242" fullWidth />`;

const LABEL_HINT_TOOLTIP_CODE = `{/* hint — renders under the field */}
<PaymentInput label="Card number" hint="We accept Visa, Mastercard and Amex." fullWidth />

{/* tooltip — help-circle after the label; tooltipDescription adds a second line */}
<PaymentInput
  label="Card number"
  tooltip="Your card details are encrypted"
  tooltipDescription="We never store the full number."
  placeholder="Card number"
  fullWidth
/>

{/* required — appends the brand asterisk */}
<PaymentInput label="Card number (required)" required fullWidth />

{/* required, asterisk hidden — keeps required semantics (UUI parity) */}
<PaymentInput
  label="Card number (required, asterisk hidden)"
  required
  hideRequiredIndicator
  hint="Still required — the asterisk is just hidden."
  fullWidth
/>`;

const STATES_CODE = `{/* default — empty placeholder */}
<PaymentInput label="Default" fullWidth />

{/* focus — focus-within paints the 2px brand ring */}
<PaymentInput label="Tab to focus — brand ring" fullWidth />

{/* focus + invalid — the ring turns red */}
<PaymentInput label="Tab to focus — error ring" invalid defaultValue="4242" fullWidth />

{/* disabled */}
<PaymentInput label="Disabled" defaultValue="4242424242424242" disabled fullWidth />

{/* invalid without a message — red border only */}
<PaymentInput label="Invalid (no message)" defaultValue="4242424242424242" invalid fullWidth />

{/* error — red border/ring + message + red required asterisk */}
<PaymentInput label="Required" required error="Enter a valid card number." defaultValue="4242" fullWidth />`;

const SCROLL_FADE_CODE = `{/* default hard clip — for comparison */}
<PaymentInput label="Without scroll fade" defaultValue="4242424242424242" fullWidth />

{/* scrollFade — fades the overflowing edge instead of a hard clip */}
<PaymentInput label="With scroll fade" scrollFade defaultValue="4242424242424242" fullWidth />`;

const EDGE_CASES_CODE = `{/* long label wraps; the field + hint stay aligned */}
<PaymentInput
  label="A deliberately long field label that wraps onto a second line to prove the control and hint stay aligned"
  hint="The label above wraps; the field below stays put."
  fullWidth
/>

{/* no fullWidth — the field hugs its content box */}
<PaymentInput label="Auto width (no fullWidth)" defaultValue="4242424242424242" />

{/* no label — the placeholder becomes the accessible name */}
<PaymentInput placeholder="Card number (no label — placeholder is the accessible name)" fullWidth />`;

export function PaymentInputPage() {
  return (
    <div className="flex flex-col gap-12">
      <PageHeader
        title="Payment input"
        description="A card-number field that auto-detects the brand from the digits, shows its logo as a leading mark, and groups the number in blocks of 4 as you type (matching Untitled UI 1:1)."
        importLine={'import { PaymentInput } from "jenosizeui"'}
      />

      <PaymentInputPlayground />

      <ExampleBlock
        hero
        title="Card brands & formatting"
        description="The leading logo is detected from the number — Visa, Mastercard, Amex, Discover, UnionPay; unrecognized numbers fall back to the Mastercard mark (UUI parity). Every brand groups in blocks of 4: Amex is 15 digits so its last block is shorter, and the digit cap is maxDigits (default 19, UUI parity) — long 17–19-digit UnionPay PANs fit."
        code={BRANDS_CODE}
      >
        <div className="grid w-full gap-4 sm:grid-cols-2">
          {BRANDS.map((b) => (
            <div key={b.label} data-fidelity={b.label === "Visa" ? "default" : undefined}>
              <PaymentInput label={b.label} defaultValue={b.value} fullWidth />
            </div>
          ))}
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Default icon"
        description="`defaultBrand` sets the resting logo shown while the field is empty or the number hasn't matched a brand yet. Auto-detection still wins once a brand is identified as you type."
        code={DEFAULT_ICON_CODE}
      >
        <div className="grid w-full gap-4 sm:grid-cols-2">
          <PaymentInput label="unknown (default)" fullWidth />
          <PaymentInput label='defaultBrand="visa"' defaultBrand="visa" fullWidth />
          <PaymentInput label='defaultBrand="mastercard"' defaultBrand="mastercard" fullWidth />
          <PaymentInput label='defaultBrand="amex"' defaultBrand="amex" fullWidth />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Restricted brands"
        description="`acceptedBrands` invalidates the field when the detected brand is outside the set (default message, overridable via `brandError`). Pass several brands for a multi-brand set. A parent-supplied `error` always wins."
        code={RESTRICTED_CODE}
      >
        <div className="flex w-full max-w-md flex-col gap-4">
          <PaymentInput label="Visa only — accepted" acceptedBrands={["visa"]} defaultValue="4242424242424242" fullWidth />
          <PaymentInput label="Visa only — rejected (Mastercard number)" acceptedBrands={["visa"]} defaultValue="5555555555554444" fullWidth />
          <PaymentInput
            label="Visa / Mastercard / Amex — rejected (Discover number)"
            acceptedBrands={["visa", "mastercard", "amex"]}
            defaultValue="6011111111111117"
            fullWidth
          />
          <PaymentInput
            label="Visa only — custom message"
            acceptedBrands={["visa"]}
            brandError="We only accept Visa cards."
            defaultValue="378282246310005"
            fullWidth
          />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Sizes"
        description="sm (h-9) · md (h-10, default) · lg (h-11). The logo offset and the input's left padding are bumped per size to clear the ~34px logo."
        code={SIZES_CODE}
      >
        <div className="flex w-full max-w-md flex-col gap-4">
          {(["sm", "md", "lg"] as const).map((s) => (
            <PaymentInput key={s} size={s} label={`Size ${s}`} defaultValue="4242424242424242" fullWidth />
          ))}
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Label, hint & tooltip"
        description="hint renders under the field (hidden while an error shows); tooltip adds a help-circle after the label (tooltipDescription adds a second line); required appends the brand asterisk — hideRequiredIndicator hides it while keeping required semantics (UUI parity)."
        code={LABEL_HINT_TOOLTIP_CODE}
      >
        <div className="flex w-full max-w-md flex-col gap-4">
          <PaymentInput label="Card number" hint="We accept Visa, Mastercard and Amex." fullWidth />
          <PaymentInput
            label="Card number"
            tooltip="Your card details are encrypted"
            tooltipDescription="We never store the full number."
            placeholder="Card number"
            fullWidth
          />
          <PaymentInput label="Card number (required)" required fullWidth />
          <PaymentInput
            label="Card number (required, asterisk hidden)"
            required
            hideRequiredIndicator
            hint="Still required — the asterisk is just hidden."
            fullWidth
          />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Controlled value & change metadata"
        description="Pass value + onValueChange to control the field. Every edit reports { cardType, digits, accepted } — type 4242… or paste an Amex number and watch the readout follow."
        code={CONTROLLED_META_CODE}
      >
        <ControlledMetaDemo />
      </ExampleBlock>

      <ExampleBlock
        title="States"
        description="Default (empty placeholder), focus (tab into a field: focus-within paints the 2px brand ring — the error ring when invalid), disabled, invalid without a message (red border only), and error (red border/ring + message + red required asterisk)."
        code={STATES_CODE}
      >
        <div className="flex w-full max-w-md flex-col gap-4">
          <PaymentInput label="Default" fullWidth />
          <PaymentInput label="Tab to focus — brand ring" fullWidth />
          <PaymentInput label="Tab to focus — error ring" invalid defaultValue="4242" fullWidth />
          <PaymentInput label="Disabled" defaultValue="4242424242424242" disabled fullWidth />
          <PaymentInput label="Invalid (no message)" defaultValue="4242424242424242" invalid fullWidth />
          <PaymentInput label="Required" required error="Enter a valid card number." defaultValue="4242" fullWidth />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Scroll fade"
        description="scrollFade fades the overflowing edge of the card number horizontally as a hint, instead of a hard clip at the border (the border is on the shell, so it stays crisp). Both fields hold a full number in a narrow container — focus and move the caret to see the fade follow left/right. Top is the default hard clip for comparison."
        code={SCROLL_FADE_CODE}
      >
        <div className="flex w-full max-w-[12rem] flex-col gap-4">
          <PaymentInput label="Without scroll fade" defaultValue="4242424242424242" fullWidth />
          <div data-fidelity="scroll-fade">
            <PaymentInput label="With scroll fade" scrollFade defaultValue="4242424242424242" fullWidth />
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Edge cases"
        description="A long label wraps and keeps the field aligned; without fullWidth the field hugs its content box; without a label the input takes its accessible name from the placeholder (UUI parity)."
        code={EDGE_CASES_CODE}
      >
        <div className="flex w-full max-w-md flex-col gap-4">
          <PaymentInput
            label="A deliberately long field label that wraps onto a second line to prove the control and hint stay aligned"
            hint="The label above wraps; the field below stays put."
            fullWidth
          />
          <PaymentInput label="Auto width (no fullWidth)" defaultValue="4242424242424242" />
          <PaymentInput placeholder="Card number (no label — placeholder is the accessible name)" fullWidth />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Checkout card field with live brand telemetry"
        description="A realistic checkout composition: a required, tooltip'd, multi-brand-gated field controlled via onValueChange, next to a live panel showing the detected brand mark + name, a digit-count progress and an accepted chip. Type 4242 4242 4242 4242 to flip the logo to Visa and the panel to 16/16 · accepted; paste Discover 6011 1111 1111 1117 to see the Discover mark AND the inline brand-rejection error with the red ring."
        code={CHECKOUT_CODE}
      >
        <CheckoutTelemetryDemo />
      </ExampleBlock>
    </div>
  );
}
