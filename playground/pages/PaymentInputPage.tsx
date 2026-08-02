import { Lock } from "lucide-react";
import * as React from "react";

import {
  Button,
  CARD_ICON,
  cn,
  detectCardType,
  formatCardNumber,
  Input,
  InputAddon,
  PaymentInput,
  type CardType,
  type PaymentInputChangeMeta,
  type PaymentInputSize,
} from "../../src";
import { CodeBlock } from "../ui/CodeBlock";
import { ControlPanel } from "../ui/controls/ControlPanel";
import { ControlSelect } from "../ui/controls/ControlSelect";
import { ControlTextInput } from "../ui/controls/ControlTextInput";
import { ControlToggle } from "../ui/controls/ControlToggle";
import { Field } from "../ui/controls/Field";
import { SegmentedControl } from "../ui/controls/SegmentedControl";
import { SLOT_OPTIONS, slotCode, slotProps, type SlotChoice } from "../ui/controls/slotControls";
import { ExampleBlock } from "../ui/ExampleBlock";
import { PageHeader } from "../ui/PageHeader";

/* ================================================================= shared data */

const SIZE_OPTIONS = [
  { value: "sm", label: "sm" },
  { value: "md", label: "md" },
  { value: "lg", label: "lg" },
] as const;

const BRAND_NAME: Record<CardType, string> = {
  visa: "Visa",
  mastercard: "Mastercard",
  amex: "American Express",
  unionpay: "UnionPay",
  jcb: "JCB",
  unknown: "Unknown",
};

/** Sandbox PANs — the numbers every processor publishes for test checkouts. Every one of these
 *  satisfies Luhn (the UnionPay/unrecognized rows are checksum-exempt), so no demo shows a
 *  spurious "a digit looks wrong". */
const PAN: Record<CardType, string> = {
  visa: "4242424242424242",
  mastercard: "5555555555554444",
  amex: "378282246310005",
  unionpay: "6212345678901234567",
  jcb: "3566002020360505",
  unknown: "9111222233334444",
};

const BRAND_PRESET_OPTIONS: { value: CardType; label: string }[] = [
  { value: "visa", label: "Visa · 4242 …" },
  { value: "mastercard", label: "Mastercard · 5555 …" },
  { value: "amex", label: "Amex · 3782 … (15 digits)" },
  { value: "unionpay", label: "UnionPay · 6212 … (19 digits)" },
  { value: "jcb", label: "JCB · 3566 …" },
  { value: "unknown", label: "Unrecognized · 9111 …" },
];

type Prefill = "none" | CardType;
const PREFILL_OPTIONS: { value: Prefill; label: string }[] = [{ value: "none", label: "empty" }, ...BRAND_PRESET_OPTIONS];

const DEFAULT_BRAND_OPTIONS: { value: CardType; label: string }[] = [
  { value: "unknown", label: "unknown (generic mark)" },
  { value: "visa", label: "visa" },
  { value: "mastercard", label: "mastercard" },
  { value: "amex", label: "amex" },
  { value: "unionpay", label: "unionpay" },
  { value: "jcb", label: "jcb" },
];

type Accepted = "any" | "major" | CardType;
const ACCEPTED_OPTIONS: { value: Accepted; label: string }[] = [
  { value: "any", label: "any brand" },
  { value: "major", label: "visa + mastercard + amex" },
  { value: "visa", label: "visa only" },
  { value: "mastercard", label: "mastercard only" },
  { value: "amex", label: "amex only" },
  { value: "unionpay", label: "unionpay only" },
  { value: "jcb", label: "jcb only" },
];

const MAJOR = ["visa", "mastercard", "amex"] as const;

function acceptedList(a: Accepted): readonly CardType[] | undefined {
  if (a === "any") return undefined;
  if (a === "major") return MAJOR;
  return [a];
}

/** Serialize an accepted set the way a caller would write it. */
function acceptedCode(a: Accepted): string {
  return `acceptedBrands={[${(acceptedList(a) ?? []).map((b) => `"${b}"`).join(", ")}]}`;
}

/** Complete-number length per brand — Amex is the 15-digit outlier. */
function targetDigits(brand: CardType): number {
  return brand === "amex" ? 15 : 16;
}

/** The metadata `onValueChange` would report for a raw value — same `detectCardType` the
 *  component uses, so a preset jump (which fires no change event) can't drift from a keystroke. */
function metaFor(raw: string, gated: boolean): PaymentInputChangeMeta {
  const cardType = detectCardType(raw);
  return {
    cardType,
    digits: raw.replaceAll(/\D/g, ""),
    accepted: !gated || cardType === "unknown" || (MAJOR as readonly CardType[]).includes(cardType),
  };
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
 *  controls that drive it (+ an optional note/code footer). Takes `controls` as a prop, so
 *  `pnpm play:check` treats it as a scaffold (the concrete playground that USES it supplies its
 *  own code footer). Same shape as the Input page — the Field-family pattern. */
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

/** The 34×24 brand mark at its natural size — the same box the field paints it in. The mark
 *  fills its box (`block h-full w-full`), so the box must be block-level: an inline <span>
 *  would drop h-6/w-8.5 and let the svg stretch to the container. */
function BrandMark({ brand }: { brand: CardType }) {
  return (
    <span aria-hidden="true" className="inline-block h-6 w-8.5 shrink-0 text-fg-quaternary">
      {CARD_ICON[brand]}
    </span>
  );
}

/* ============================================================ 1 · KITCHEN-SINK */

type Cfg = {
  prefill: Prefill;
  size: PaymentInputSize;
  defaultBrand: CardType;
  accepted: Accepted;
  brandError: boolean;
  placeholder: string;
  cap16: boolean;
  hint: boolean;
  tooltip: boolean;
  tooltipDescription: boolean;
  scrollFade: boolean;
  required: boolean;
  hideRequiredIndicator: boolean;
  invalid: boolean;
  error: boolean;
  disabled: boolean;
  fullWidth: boolean;
  affix: SlotChoice;
};

/** A lock beside the brand plate is the clearest demo of the ordering rule on this control. */
const PI_SLOT_DEMO = { icon: <Lock />, iconCode: "<Lock />", leadingText: "card", trailingText: "USD", addonText: "CVC", buttonLabel: "Verify" };

function buildCode(c: Cfg): string {
  const p = ['label="Card number"'];
  if (c.size !== "md") p.push(`size="${c.size}"`);
  if (c.prefill !== "none") p.push(`defaultValue="${PAN[c.prefill]}"`);
  if (c.defaultBrand !== "unknown") p.push(`defaultBrand="${c.defaultBrand}"`);
  if (c.accepted !== "any") p.push(acceptedCode(c.accepted));
  if (c.accepted !== "any" && c.brandError) p.push('brandError="We only take Visa, Mastercard and Amex."');
  if (c.placeholder.trim() !== "") p.push(`placeholder="${c.placeholder.trim()}"`);
  if (c.cap16) p.push("maxDigits={16}");
  if (c.hint) p.push('hint="We accept Visa, Mastercard and Amex."');
  if (c.tooltip) p.push('tooltip="Your card details are encrypted"');
  if (c.tooltip && c.tooltipDescription) p.push('tooltipDescription="We never store the full number."');
  if (c.scrollFade) p.push("scrollFade");
  if (c.required) p.push("required");
  if (c.required && c.hideRequiredIndicator) p.push("hideRequiredIndicator");
  if (c.invalid && !c.error) p.push("invalid");
  if (c.error) p.push('error="Enter a valid card number"');
  if (c.disabled) p.push("disabled");
  const slot = slotCode(c.affix, PI_SLOT_DEMO);
  if (slot) p.push(slot);
  if (c.fullWidth) p.push("fullWidth");
  return `<PaymentInput\n${p.map((s) => `  ${s}`).join("\n")}\n/>`;
}

function PaymentInputPlayground() {
  const [cfg, setCfg] = React.useState<Cfg>({
    prefill: "visa",
    size: "md",
    defaultBrand: "unknown",
    accepted: "any",
    brandError: false,
    placeholder: "",
    cap16: false,
    hint: false,
    tooltip: false,
    tooltipDescription: false,
    scrollFade: false,
    required: false,
    hideRequiredIndicator: false,
    invalid: false,
    error: false,
    disabled: false,
    fullWidth: true,
    affix: "none",
  });
  function set<K extends keyof Cfg>(key: K, value: Cfg[K]) {
    setCfg((c) => ({ ...c, [key]: value }));
  }

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h3 className="text-lg font-semibold text-fg">Payment input playground</h3>
        <p className="text-sm text-fg-muted">
          Configure one card field and copy the code — every prop is a control. Type over the prefill to watch the mark switch.
        </p>
      </div>

      <div className="grid gap-6 rounded-xl border border-border bg-bg-subtle p-6 sm:grid-cols-[minmax(0,1fr)_280px]">
        <div className="flex min-h-[160px] items-center justify-center rounded-lg border border-border bg-bg p-6">
          {/* Remount on prefill/cap so the uncontrolled field picks up the new defaultValue. The
              fade only EXISTS while the value overflows, so narrow the box when it's switched on —
              otherwise the control silently does nothing in a roomy preview. */}
          <div className={cn("w-full", cfg.scrollFade && "max-w-[13rem]")} key={`${cfg.prefill}-${cfg.cap16}`}>
            <PaymentInput
              size={cfg.size}
              label="Card number"
              defaultValue={cfg.prefill === "none" ? undefined : PAN[cfg.prefill]}
              defaultBrand={cfg.defaultBrand}
              acceptedBrands={acceptedList(cfg.accepted)}
              brandError={cfg.accepted !== "any" && cfg.brandError ? "We only take Visa, Mastercard and Amex." : undefined}
              placeholder={cfg.placeholder.trim() || undefined}
              maxDigits={cfg.cap16 ? 16 : undefined}
              hint={cfg.hint ? "We accept Visa, Mastercard and Amex." : undefined}
              tooltip={cfg.tooltip ? "Your card details are encrypted" : undefined}
              tooltipDescription={cfg.tooltip && cfg.tooltipDescription ? "We never store the full number." : undefined}
              scrollFade={cfg.scrollFade}
              required={cfg.required}
              hideRequiredIndicator={cfg.required && cfg.hideRequiredIndicator}
              invalid={cfg.invalid}
              error={cfg.error ? "Enter a valid card number" : undefined}
              disabled={cfg.disabled}
              {...slotProps(cfg.affix, PI_SLOT_DEMO)}
              fullWidth={cfg.fullWidth}
            />
            {cfg.scrollFade ? (
              <p className="mt-2 text-xs text-fg-muted">
                Preview narrowed so the number overflows — a fade needs something to scroll. Prefill a card if the field is empty.
              </p>
            ) : null}
          </div>
        </div>

        <ControlPanel>
          <ControlSelect label="Prefill" value={cfg.prefill} options={PREFILL_OPTIONS} onChange={(v) => set("prefill", v)} />
          <Field label="Size">
            <SegmentedControl aria-label="Size" value={cfg.size} options={SIZE_OPTIONS} onChange={(v) => set("size", v)} />
          </Field>
          <ControlSelect label="Default (resting) icon" value={cfg.defaultBrand} options={DEFAULT_BRAND_OPTIONS} onChange={(v) => set("defaultBrand", v)} />
          <ControlSelect label="Accepted brands" value={cfg.accepted} options={ACCEPTED_OPTIONS} onChange={(v) => set("accepted", v)} />
          {cfg.accepted === "any" ? null : <ControlToggle label="Custom brand error" checked={cfg.brandError} onChange={(v) => set("brandError", v)} />}
          <ControlTextInput label="Placeholder" value={cfg.placeholder} onChange={(v) => set("placeholder", v)} placeholder="1234 1234 1234 1234" />
          <ControlToggle label="Cap at 16 digits" checked={cfg.cap16} onChange={(v) => set("cap16", v)} />
          <ControlToggle label="Hint" checked={cfg.hint} onChange={(v) => set("hint", v)} />
          <ControlToggle label="Label tooltip" checked={cfg.tooltip} onChange={(v) => set("tooltip", v)} />
          {cfg.tooltip ? <ControlToggle label="Tooltip description" checked={cfg.tooltipDescription} onChange={(v) => set("tooltipDescription", v)} /> : null}
          <ControlToggle label="Scroll fade" checked={cfg.scrollFade} onChange={(v) => set("scrollFade", v)} />
          <ControlToggle label="Required" checked={cfg.required} onChange={(v) => set("required", v)} />
          {cfg.required ? (
            <ControlToggle label="Hide required indicator" checked={cfg.hideRequiredIndicator} onChange={(v) => set("hideRequiredIndicator", v)} />
          ) : null}
          <ControlToggle label="Invalid" checked={cfg.invalid} onChange={(v) => set("invalid", v)} />
          <ControlToggle label="Error message" checked={cfg.error} onChange={(v) => set("error", v)} />
          <ControlToggle label="Disabled" checked={cfg.disabled} onChange={(v) => set("disabled", v)} />
          <ControlSelect label="Affix / add-on" value={cfg.affix} options={SLOT_OPTIONS} onChange={(v) => set("affix", v)} />
          <ControlToggle label="Full width" checked={cfg.fullWidth} onChange={(v) => set("fullWidth", v)} />
        </ControlPanel>
      </div>

      <CodeBlock code={buildCode(cfg)} />
    </section>
  );
}

/* ============================================================ 2 · STORIES — real context */

/* ---- Checkout (the hero) — the one place this field ships ---- */

const CHECKOUT_CODE = `const BRAND_NAME: Record<CardType, string> = {
  visa: "Visa",
  mastercard: "Mastercard",
  amex: "American Express",
  unionpay: "UnionPay",
  jcb: "JCB",
  unknown: "Unknown",
};

function Checkout() {
  const [card, setCard] = React.useState("");
  const [meta, setMeta] = React.useState<PaymentInputChangeMeta>({ cardType: "unknown", digits: "", accepted: true });
  const [error, setError] = React.useState<string | undefined>(undefined);
  const [paid, setPaid] = React.useState(false);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    // Amex is 15 digits, everything else 16 — the detected brand tells you which.
    const complete = meta.digits.length === (meta.cardType === "amex" ? 15 : 16);
    setError(complete ? undefined : meta.digits ? "That card number is incomplete." : "Enter your card number.");
    setPaid(complete && meta.accepted);
  }

  return (
    <form onSubmit={submit} noValidate className="…card…">
      <div>
        <h4>Payment details</h4>
        <p>Pro plan · $148.00 billed monthly</p>
      </div>

      {/* the brand mark comes from the digits; acceptedBrands gates the ones we take */}
      <PaymentInput
        label="Card number"
        required
        acceptedBrands={["visa", "mastercard", "amex"]}
        brandError="We can't take that card — try a Visa, Mastercard or Amex."
        hint="We accept Visa, Mastercard and American Express."
        tooltip="Your card details are encrypted"
        value={card}
        onValueChange={(v, m) => {
          setCard(v);
          setMeta(m);
        }}
        error={error}
        fullWidth
      />

      <div className="grid grid-cols-2 gap-4">
        <Input label="Expiry" required placeholder="MM / YY" inputMode="numeric" autoComplete="cc-exp" fullWidth />
        <Input label="CVC" required placeholder="123" inputMode="numeric" autoComplete="cc-csc" fullWidth />
      </div>

      <Input label="Name on card" required placeholder="Olivia Rhye" autoComplete="cc-name" fullWidth />

      <Button type="submit" fullWidth>
        Pay $148.00
      </Button>

      <p>
        <Lock /> Encrypted end-to-end — we never store the full number.
      </p>

      {paid ? <p>Approved — {BRAND_NAME[meta.cardType]} ending {meta.digits.slice(-4)}.</p> : null}
    </form>
  );
}`;

function CheckoutForm() {
  const [card, setCard] = React.useState("");
  const [meta, setMeta] = React.useState<PaymentInputChangeMeta>({ cardType: "unknown", digits: "", accepted: true });
  const [error, setError] = React.useState<string | undefined>(undefined);
  const [paid, setPaid] = React.useState(false);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const complete = meta.digits.length === targetDigits(meta.cardType);
    setError(complete ? undefined : meta.digits ? "That card number is incomplete." : "Enter your card number.");
    setPaid(complete && meta.accepted);
  }

  return (
    <form onSubmit={submit} noValidate className="flex w-full max-w-md flex-col gap-5 rounded-xl border border-border bg-bg p-6 shadow-xs">
      <div className="flex flex-col gap-1">
        <h4 className="text-lg font-semibold text-fg">Payment details</h4>
        <p className="text-sm text-fg-muted">Pro plan · $148.00 billed monthly</p>
      </div>

      <PaymentInput
        label="Card number"
        required
        acceptedBrands={MAJOR}
        brandError="We can't take that card — try a Visa, Mastercard or Amex."
        hint="We accept Visa, Mastercard and American Express."
        tooltip="Your card details are encrypted"
        value={card}
        onValueChange={(v, m) => {
          setCard(v);
          setMeta(m);
          if (error) setError(undefined);
          setPaid(false);
        }}
        error={error}
        fullWidth
      />

      <div className="grid grid-cols-2 gap-4">
        <Input label="Expiry" required placeholder="MM / YY" inputMode="numeric" autoComplete="cc-exp" fullWidth />
        <Input label="CVC" required placeholder="123" inputMode="numeric" autoComplete="cc-csc" fullWidth />
      </div>

      <Input label="Name on card" required placeholder="Olivia Rhye" autoComplete="cc-name" fullWidth />

      <Button type="submit" fullWidth>
        Pay $148.00
      </Button>

      <p className="flex items-center justify-center gap-1.5 text-xs text-fg-muted">
        <Lock className="size-3.5 shrink-0" />
        Encrypted end-to-end — we never store the full number.
      </p>

      {paid ? (
        <p className="text-center text-sm text-fg-success">
          Approved — {BRAND_NAME[meta.cardType]} ending {meta.digits.slice(-4)}.
        </p>
      ) : null}
    </form>
  );
}

/* ---- Brand gate — the merchant decides which cards it takes (mini-playground) ---- */

function buildGateCode(accepted: Accepted, custom: boolean, card: string): string {
  const p = ['label="Card number"', `defaultValue="${card}"`];
  if (accepted !== "any") p.push(acceptedCode(accepted));
  if (accepted !== "any" && custom) p.push('brandError="Sorry — that network isn\'t supported at checkout."');
  p.push("fullWidth");
  return `<PaymentInput\n${p.map((s) => `  ${s}`).join("\n")}\n/>`;
}

function BrandGatePlayground() {
  const [accepted, setAccepted] = React.useState<Accepted>("major");
  const [custom, setCustom] = React.useState(false);
  const [preset, setPreset] = React.useState<CardType>("jcb");
  const card = PAN[preset];
  const rejected = accepted !== "any" && preset !== "unknown" && !(acceptedList(accepted) ?? []).includes(preset);

  return (
    <StoryPlayground
      title="Only the brands you take"
      description="Most checkouts accept a subset of the networks. acceptedBrands turns the field invalid the moment a number outside the set is detected — no submit needed, no validation code of your own."
      preview={
        <div className="w-full max-w-sm" key={`${preset}-${accepted}-${String(custom)}`}>
          <PaymentInput
            label="Card number"
            defaultValue={card}
            acceptedBrands={acceptedList(accepted)}
            brandError={accepted !== "any" && custom ? "Sorry — that network isn't supported at checkout." : undefined}
            fullWidth
          />
        </div>
      }
      controls={
        <>
          <ControlSelect label="Accepted brands" value={accepted} options={ACCEPTED_OPTIONS} onChange={(v) => setAccepted(v)} />
          <ControlSelect label="Card typed" value={preset} options={BRAND_PRESET_OPTIONS} onChange={(v) => setPreset(v)} />
          {accepted === "any" ? null : <ControlToggle label="Custom brandError copy" checked={custom} onChange={setCustom} />}
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-fg-muted">
            {rejected
              ? `${BRAND_NAME[preset]} is outside the accepted set → the field goes invalid and shows ${custom ? "your brandError copy" : 'the default "This card type isn\'t accepted."'}.`
              : preset === "unknown"
                ? "An unrecognized number detects as `unknown`, and unknown is never rejected — completeness is the caller's job, not the gate's."
                : `${BRAND_NAME[preset]} is inside the accepted set → the field stays valid.`}
          </p>
          <CodeBlock code={buildGateCode(accepted, custom, card)} />
        </div>
      }
    />
  );
}

/* ---- Saved cards — where the exported CARD_ICON map earns its keep ---- */

const SAVED_CARDS_CODE = `// CARD_ICON is exported alongside PaymentInput, so a "cards on file" list can paint the
// same mark the field does — no second icon set.
const cards = [
  { brand: "visa", last4: "4242", exp: "04 / 27", primary: true },
  { brand: "mastercard", last4: "4444", exp: "11 / 26", primary: false },
] as const;

<div className="…card…">
  <h4>Payment methods</h4>

  {cards.map((c) => (
    <div key={c.last4} className="flex items-center gap-3">
      <span aria-hidden="true" className="h-6 w-8.5 shrink-0 text-fg-quaternary">
        {CARD_ICON[c.brand]}
      </span>
      <span>•••• {c.last4}</span>
      <span>Expires {c.exp}</span>
      {c.primary ? <span>Default</span> : null}
    </div>
  ))}

  {/* add a new one with the field itself */}
  <PaymentInput label="Add a card" placeholder="1234 1234 1234 1234" acceptedBrands={["visa", "mastercard", "amex"]} fullWidth />

  <Button variant="secondary">Save card</Button>
</div>`;

function SavedCards() {
  const cards = [
    { brand: "visa", last4: "4242", exp: "04 / 27", primary: true },
    { brand: "mastercard", last4: "4444", exp: "11 / 26", primary: false },
  ] as const;

  return (
    <div className="flex w-full max-w-md flex-col gap-5 rounded-xl border border-border bg-bg p-6 shadow-xs">
      <h4 className="text-md font-semibold text-fg">Payment methods</h4>

      <div className="flex flex-col gap-3">
        {cards.map((c) => (
          <div key={c.last4} className="flex items-center gap-3 rounded-lg border border-border px-3 py-2.5">
            <BrandMark brand={c.brand} />
            <span className="text-sm font-medium text-fg">•••• {c.last4}</span>
            <span className="text-sm text-fg-muted">Expires {c.exp}</span>
            {c.primary ? <span className="ml-auto rounded-full bg-bg-brand-soft px-2 py-0.5 text-xs font-medium text-fg-brand">Default</span> : null}
          </div>
        ))}
      </div>

      <PaymentInput label="Add a card" placeholder="1234 1234 1234 1234" acceptedBrands={MAJOR} fullWidth />

      <Button variant="secondary" className="self-start">
        Save card
      </Button>
    </div>
  );
}

/* ============================================================ 3 · BEHAVIORAL (the rubric) */

/* ---- Detection as you type ---- */

const DETECT_CODE_HEAD = `const BRAND_NAME: Record<CardType, string> = {
  visa: "Visa",
  mastercard: "Mastercard",
  amex: "American Express",
  unionpay: "UnionPay",
  jcb: "JCB",
  unknown: "Unknown",
};

const [value, setValue] = React.useState("4242");
const [meta, setMeta] = React.useState<PaymentInputChangeMeta>({ cardType: "visa", digits: "4242", accepted: true });
const target = meta.cardType === "amex" ? 15 : 16;
`;

function buildDetectCode(gated: boolean): string {
  const p = ['label="Card number"', "value={value}", "onValueChange={(v, m) => { setValue(v); setMeta(m); }}"];
  if (gated) p.push('acceptedBrands={["visa", "mastercard", "amex"]}');
  p.push("fullWidth");
  return `${DETECT_CODE_HEAD}
<PaymentInput
${p.map((s) => `  ${s}`).join("\n")}
/>

{/* every edit reports the brand, the bare digits and whether the gate accepts it */}
<div className="flex items-center gap-3">
  <span aria-hidden="true" className="h-6 w-8.5 shrink-0 text-fg-quaternary">
    {CARD_ICON[meta.cardType]}
  </span>
  <span>{BRAND_NAME[meta.cardType]}</span>
  <span>
    {meta.digits.length} / {target} digits
  </span>
  <span>{meta.accepted ? "accepted" : "not accepted"}</span>
</div>`;
}

function DetectionPlayground() {
  const [gated, setGated] = React.useState(false);
  const [preset, setPreset] = React.useState<CardType>("visa");
  const [value, setValue] = React.useState("4242");
  // Seeded (not left stale) so the resting render matches what the field would report for "4242".
  const [meta, setMeta] = React.useState<PaymentInputChangeMeta>(() => metaFor("4242", false));
  const target = targetDigits(meta.cardType);

  // Jumping to a preset doesn't fire onValueChange, so recompute the SAME metadata the field
  // reports — `detectCardType` is the very function it uses internally (and a public export).
  function apply(next: string) {
    setValue(next);
    setMeta(metaFor(next, gated));
  }

  return (
    <StoryPlayground
      title="Detection as you type"
      description="The brand is derived from the digits on every keystroke — no “card type” dropdown. Type into the field (or jump to a preset) and watch the leading mark switch and the metadata follow: cardType, the bare digits, and whether the accepted-brands gate is happy."
      preview={
        <div className="flex w-full max-w-sm flex-col gap-3">
          <PaymentInput
            label="Card number"
            value={value}
            onValueChange={(v, m) => {
              setValue(v);
              setMeta(m);
            }}
            acceptedBrands={gated ? MAJOR : undefined}
            fullWidth
          />
          <dl className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 gap-y-1.5 rounded-lg border border-border bg-bg-subtle px-4 py-3 font-mono text-xs">
            <dt className="text-fg-muted">mark</dt>
            <dd>
              <BrandMark brand={meta.cardType} />
            </dd>
            <dt className="text-fg-muted">cardType</dt>
            <dd className="text-fg">
              {meta.cardType} <span className="text-fg-muted">({BRAND_NAME[meta.cardType]})</span>
            </dd>
            <dt className="text-fg-muted">digits</dt>
            <dd className="text-fg">
              {meta.digits === "" ? "—" : meta.digits}{" "}
              <span className="text-fg-muted">
                ({meta.digits.length} / {target})
              </span>
            </dd>
            <dt className="text-fg-muted">accepted</dt>
            <dd className={meta.accepted ? "text-fg-success" : "text-fg-error"}>{String(meta.accepted)}</dd>
          </dl>
        </div>
      }
      controls={
        <>
          <ControlSelect
            label="Jump to a test PAN"
            value={preset}
            options={BRAND_PRESET_OPTIONS}
            onChange={(v) => {
              setPreset(v);
              apply(PAN[v]);
            }}
          />
          <ControlToggle
            label="Gate to visa/mastercard/amex"
            checked={gated}
            onChange={(v) => {
              setGated(v);
              setMeta(metaFor(value, v));
            }}
          />
          <button
            type="button"
            onClick={() => apply("4242")}
            className="rounded-lg border border-border bg-bg px-3 py-2 text-sm font-semibold text-fg-secondary transition-colors hover:bg-bg-muted"
          >
            Reset to “4242”
          </button>
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-fg-muted">
            {meta.cardType === "unknown"
              ? "No pattern matches yet, so cardType is `unknown` and the resting mark shows — detection never guesses."
              : `The first ${meta.cardType === "amex" ? "two" : "one to four"} digits already identify ${BRAND_NAME[meta.cardType]}; the mark switched long before the number is complete.`}
          </p>
          <CodeBlock code={buildDetectCode(gated)} />
        </div>
      }
    />
  );
}

/* ---- Invalid / error inside a form ---- */

type ErrorSource = "none" | "incomplete" | "checksum" | "parent";

const ERROR_SOURCE_OPTIONS = [
  { value: "none", label: "Valid — no error" },
  { value: "incomplete", label: "Submitted incomplete (form error)" },
  { value: "checksum", label: "Mistyped a digit (built-in Luhn)" },
  { value: "parent", label: "Declined by the processor (parent error)" },
] as const;

const ERROR_NOTE: Record<ErrorSource, string> = {
  none: "A complete, accepted Visa number: no error, so the hint shows and the ring/asterisk rest at their normal colour.",
  incomplete:
    "Ten digits is already enough to identify Visa, but not to charge it — so the form passes its own `error` down. A non-empty error implies invalid: the ring turns red, the required * turns red, and the message replaces the hint.",
  checksum:
    "Nobody passed an error here — the field found this one itself. The number is a complete 16-digit Visa whose last digit is off by one, so it fails the Luhn checksum. That verdict waits until the number is COMPLETE, so it never nags you mid-typing (and it never fires for UnionPay, whose PANs aren't guaranteed to satisfy Luhn).",
  parent:
    "The number in the field is a JCB PAN, so the acceptedBrands gate is armed and would render its own rejection — but a parent-supplied `error` (here, a decline from the processor) always WINS. One message at a time, and the caller's is the authoritative one.",
};

/** A complete Visa PAN with its final digit bumped — 16 digits, right brand, wrong checksum. */
const MISTYPED_VISA = "4242424242424243";

function buildFormErrorCode(source: ErrorSource, required: boolean, gated: boolean, card: string): string {
  const p = ['label="Card number"'];
  if (required) p.push("required");
  if (gated) p.push('acceptedBrands={["visa", "mastercard", "amex"]}');
  p.push('hint="We accept Visa, Mastercard and American Express."', `defaultValue="${card}"`);
  switch (source) {
    case "incomplete": {
      p.push('error="That card number is incomplete."  // truthy ⇒ invalid; the hint hides');
      break;
    }
    case "parent": {
      p.push('error="Your bank declined this card."  // a parent error beats the brandError');
      break;
    }
    case "checksum": {
      p.push("// no error prop — the built-in Luhn check owns this one");
      break;
    }
    case "none": {
      break;
    }
  }
  p.push("fullWidth");
  return `<PaymentInput\n${p.map((s) => `  ${s}`).join("\n")}\n/>`;
}

function FormErrorPlayground() {
  const [source, setSource] = React.useState<ErrorSource>("incomplete");
  const [required, setRequired] = React.useState(true);
  const [gated, setGated] = React.useState(true);
  // "parent" holds a COMPLETE JCB PAN so the brandError is genuinely armed — that's the
  // only way the "parent error wins" claim is visible. "incomplete" is a half-typed Visa
  // (detected, but too short to charge), so nothing but the form's own message is in play.
  // "checksum" hands the field a complete-but-mistyped Visa and passes NO error at all.
  const card = source === "parent" ? PAN.jcb : source === "incomplete" ? PAN.visa.slice(0, 10) : source === "checksum" ? MISTYPED_VISA : PAN.visa;
  const error = source === "incomplete" ? "That card number is incomplete." : source === "parent" ? "Your bank declined this card." : undefined;

  return (
    <StoryPlayground
      title="Invalid & error in a form"
      description="Three error channels meet on this field: the two the component owns (a brand outside acceptedBrands, and a complete number that fails its Luhn checksum) and whatever the form itself decides (incomplete, declined, fraud-flagged). The Field contract is the same as every other control — a non-empty error implies invalid — and precedence runs parent error → brand rejection → checksum, so only one message ever shows."
      preview={
        <form
          noValidate
          onSubmit={(e) => e.preventDefault()}
          className="flex w-full max-w-sm flex-col gap-4"
          key={`${source}-${String(required)}-${String(gated)}`}
        >
          <PaymentInput
            label="Card number"
            required={required}
            acceptedBrands={gated ? MAJOR : undefined}
            hint="We accept Visa, Mastercard and American Express."
            defaultValue={card}
            error={error}
            fullWidth
          />
          <Button type="submit" fullWidth>
            Pay $148.00
          </Button>
        </form>
      }
      controls={
        <>
          <ControlSelect label="Error source" value={source} options={ERROR_SOURCE_OPTIONS} onChange={(v) => setSource(v)} />
          <ControlToggle label="Required (show *)" checked={required} onChange={setRequired} />
          <ControlToggle label="Gate to visa/mastercard/amex" checked={gated} onChange={setGated} />
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-fg-muted">
            {ERROR_NOTE[source]}
            {source === "parent" && !gated ? " (The gate is off right now, so there's nothing to override — turn it on to watch the parent message hold.)" : ""}
          </p>
          <CodeBlock code={buildFormErrorCode(source, required, gated, card)} />
        </div>
      }
    />
  );
}

/* ---- Empty — what the field looks like before a single digit ---- */

function buildEmptyCode(defaultBrand: CardType, placeholder: string, hint: boolean, required: boolean): string {
  const p = ['label="Card number"'];
  if (defaultBrand !== "unknown") p.push(`defaultBrand="${defaultBrand}"`);
  if (placeholder.trim() !== "") p.push(`placeholder="${placeholder.trim()}"`);
  if (hint) p.push('hint="Visa, Mastercard or Amex."');
  if (required) p.push("required");
  p.push("fullWidth");
  return `<PaymentInput\n${p.map((s) => `  ${s}`).join("\n")}\n/>`;
}

function EmptyPlayground() {
  const [defaultBrand, setDefaultBrand] = React.useState<CardType>("unknown");
  const [placeholder, setPlaceholder] = React.useState("");
  const [hint, setHint] = React.useState(false);
  const [required, setRequired] = React.useState(false);

  return (
    <StoryPlayground
      title="Empty (the resting state)"
      description="With nothing typed there is no brand to detect, so the leading slot is never blank — it shows defaultBrand. Leave it unknown for the brandless card mark, or pin your primary network. The placeholder shows the shape of the number the field expects."
      preview={
        <div className="w-full max-w-sm">
          <PaymentInput
            label="Card number"
            defaultBrand={defaultBrand}
            placeholder={placeholder.trim() || undefined}
            hint={hint ? "Visa, Mastercard or Amex." : undefined}
            required={required}
            fullWidth
          />
        </div>
      }
      controls={
        <>
          <ControlSelect label="Resting mark (defaultBrand)" value={defaultBrand} options={DEFAULT_BRAND_OPTIONS} onChange={(v) => setDefaultBrand(v)} />
          <ControlTextInput label="Placeholder" value={placeholder} onChange={setPlaceholder} placeholder="1234 1234 1234 1234" />
          <ControlToggle label="Hint" checked={hint} onChange={setHint} />
          <ControlToggle label="Required" checked={required} onChange={setRequired} />
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-fg-muted">
            {defaultBrand === "unknown"
              ? "unknown is the default: an anonymous card mark that commits to no network (Untitled UI reuses the Mastercard artwork for it). Detection still overrides it the moment a pattern matches."
              : `The resting mark is pinned to ${BRAND_NAME[defaultBrand]} — display only. Type a number from another network and detection wins immediately.`}
          </p>
          <CodeBlock code={buildEmptyCode(defaultBrand, placeholder, hint, required)} />
        </div>
      }
    />
  );
}

/* ---- Masked segments — the formatter ---- */

type PasteCase = "dashes" | "amex" | "long" | "junk";

const PASTE_OPTIONS = [
  { value: "dashes", label: "4242-4242-4242-4242" },
  { value: "amex", label: "3782 822463 10005 (Amex spacing)" },
  { value: "long", label: "6212345678901234567 (19 digits)" },
  { value: "junk", label: "42a4b2!! 4242  4242 4242" },
] as const;

const PASTE_RAW: Record<PasteCase, string> = {
  dashes: "4242-4242-4242-4242",
  amex: "3782 822463 10005",
  long: "6212345678901234567",
  junk: "42a4b2!! 4242  4242 4242",
};

// The readout must show what the FIELD shows, so it calls the library formatter rather than
// re-deriving the grouping here (a local copy would have silently kept Amex at 4-4-4-3).

function buildMaskCode(c: PasteCase, cap16: boolean, scrollFade: boolean): string {
  const p = ['label="Card number"', `defaultValue="${PASTE_RAW[c]}"`];
  if (cap16) p.push("maxDigits={16}  // default is 19 — enough for the longest UnionPay PANs");
  if (scrollFade) p.push("scrollFade");
  p.push("fullWidth");
  return `<PaymentInput\n${p.map((s) => `  ${s}`).join("\n")}\n/>`;
}

function MaskPlayground() {
  const [c, setCase] = React.useState<PasteCase>("dashes");
  const [cap16, setCap16] = React.useState(false);
  const [scrollFade, setScrollFade] = React.useState(false);
  const [narrow, setNarrow] = React.useState(false);
  const raw = PASTE_RAW[c];
  const masked = formatCardNumber(raw, cap16 ? 16 : 19);

  return (
    <StoryPlayground
      title="Masked segments"
      description="Whatever goes in — dashes, the issuer's own spacing, letters, a paste from a password manager — comes out grouped the way the brand prints it on the card, so a customer copying digits can compare group-for-group. Visa/Mastercard/UnionPay/JCB are 4-4-4-4; Amex is 4-6-5. The value the field reports is always the formatted string; meta.digits is the bare number for your API."
      preview={
        <div className={cn("flex w-full flex-col gap-3", narrow ? "max-w-[13rem]" : "max-w-sm")} key={`${c}-${String(cap16)}-${String(scrollFade)}`}>
          <div>
            <PaymentInput label="Card number" defaultValue={raw} maxDigits={cap16 ? 16 : undefined} scrollFade={scrollFade} fullWidth />
          </div>
          <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 rounded-lg border border-border bg-bg-subtle px-4 py-3 font-mono text-xs">
            <dt className="text-fg-muted">in</dt>
            <dd className="truncate text-fg">{raw}</dd>
            <dt className="text-fg-muted">out</dt>
            <dd className="truncate text-fg">{masked}</dd>
          </dl>
        </div>
      }
      controls={
        <>
          <ControlSelect label="Pasted value" value={c} options={PASTE_OPTIONS} onChange={(v) => setCase(v)} />
          <ControlToggle label="Cap at 16 digits (maxDigits)" checked={cap16} onChange={setCap16} />
          <ControlToggle label="Narrow container" checked={narrow} onChange={setNarrow} />
          {/* A fade with nothing to scroll is invisible, so switching it on narrows the box too. */}
          <ControlToggle
            label="Scroll fade"
            checked={scrollFade}
            onChange={(v) => {
              setScrollFade(v);
              if (v) setNarrow(true);
            }}
          />
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-fg-muted">
            {c === "amex"
              ? "Amex prints its 15 digits as 4-6-5, and so does the field — paste the issuer's own spacing and it survives untouched. (Untitled UI groups every brand 4-4-4-x, which would render this 3782 8224 6310 005 — spacing the card never shows.)"
              : c === "junk"
                ? "Non-digits are dropped, not rejected: the caret keeps up and the value stays a clean, formatted number."
                : cap16
                  ? "maxDigits truncates past the cap as you type — a 19-digit PAN stops at 16 here."
                  : "The default cap is 19 digits, which covers the longest real PANs (17–19-digit UnionPay)."}
            {narrow
              ? " In a narrow container the number overflows — scroll fade softens the clipped edge into a gradient instead of cutting it dead."
              : scrollFade
                ? " Note the box is wide enough to fit the whole number, so nothing overflows and there is no edge to fade: the affordance exists only while the value is clipped."
                : ""}
          </p>
          <CodeBlock code={buildMaskCode(c, cap16, scrollFade)} />
        </div>
      }
    />
  );
}

/* ============================================================ 4 · REFERENCE (appendix) */

/* Hand-authored source for the Reference blocks: each block wraps its examples in ONE layout
 * `<div>`, and the fallback serializer only blank-line-separates TOP-LEVEL siblings — so an
 * auto-serialized Code tab would be a single wall that also leaks the page's own wrapper
 * (AGENTS §9). Examples are blank-line separated and named by a short JSX comment (a uniform
 * one-prop grid gets the blank line only). */

const REF_SIZES_CODE = `<PaymentInput size="sm" label="Size sm" defaultValue="4242424242424242" fullWidth />

<PaymentInput label="Size md" defaultValue="4242424242424242" fullWidth />

<PaymentInput size="lg" label="Size lg" defaultValue="4242424242424242" fullWidth />`;

const REF_BRANDS_CODE = `{/* Visa — 16 digits */}
<PaymentInput label="Visa" defaultValue="4242424242424242" fullWidth />

{/* Mastercard */}
<PaymentInput label="Mastercard" defaultValue="5555555555554444" fullWidth />

{/* Amex — 15 digits, so the last block is a 3 */}
<PaymentInput label="Amex (15 digits)" defaultValue="378282246310005" fullWidth />

{/* UnionPay — up to 19 digits */}
<PaymentInput label="UnionPay (19 digits)" defaultValue="6212345678901234567" fullWidth />

{/* JCB — ours, not Untitled UI's */}
<PaymentInput label="JCB" defaultValue="3566002020360505" fullWidth />

{/* unrecognized — the brandless generic mark, never another network's logo */}
<PaymentInput label="Unrecognized" defaultValue="9111222233334444" fullWidth />`;

const REF_MARKS_CODE = `{/* CARD_ICON is a public export — the same 34×24 marks the field paints, for
    "card on file" rows, receipts and order summaries. */}
<span aria-hidden="true" className="inline-block h-6 w-8.5 text-fg-quaternary">{CARD_ICON.visa}</span>

<span aria-hidden="true" className="inline-block h-6 w-8.5 text-fg-quaternary">{CARD_ICON.mastercard}</span>

<span aria-hidden="true" className="inline-block h-6 w-8.5 text-fg-quaternary">{CARD_ICON.amex}</span>

<span aria-hidden="true" className="inline-block h-6 w-8.5 text-fg-quaternary">{CARD_ICON.unionpay}</span>

<span aria-hidden="true" className="inline-block h-6 w-8.5 text-fg-quaternary">{CARD_ICON.jcb}</span>

<span aria-hidden="true" className="inline-block h-6 w-8.5 text-fg-quaternary">{CARD_ICON.unknown}</span>`;

const REF_DEFAULT_BRAND_CODE = `{/* no defaultBrand — the resting "unknown" mark */}
<PaymentInput label="unknown (default)" fullWidth />

{/* Visa resting logo */}
<PaymentInput label='defaultBrand="visa"' defaultBrand="visa" fullWidth />

{/* Mastercard resting logo */}
<PaymentInput label='defaultBrand="mastercard"' defaultBrand="mastercard" fullWidth />

{/* Amex resting logo */}
<PaymentInput label='defaultBrand="amex"' defaultBrand="amex" fullWidth />

{/* display only — detection still wins once a pattern matches */}
<PaymentInput label='defaultBrand="visa" + an Amex number' defaultBrand="visa" defaultValue="378282246310005" fullWidth />`;

const REF_RESTRICTED_CODE = `{/* accepted — a Visa number matches the Visa-only set */}
<PaymentInput label="Visa only — accepted" acceptedBrands={["visa"]} defaultValue="4242424242424242" fullWidth />

{/* rejected — a Mastercard number fails the Visa-only set (default message) */}
<PaymentInput label="Visa only — rejected (Mastercard number)" acceptedBrands={["visa"]} defaultValue="5555555555554444" fullWidth />

{/* multi-brand set — a JCB number falls outside visa/mastercard/amex */}
<PaymentInput
  label="Visa / Mastercard / Amex — rejected (JCB number)"
  acceptedBrands={["visa", "mastercard", "amex"]}
  defaultValue="3566002020360505"
  fullWidth
/>

{/* custom rejection copy via brandError */}
<PaymentInput
  label="Visa only — custom message"
  acceptedBrands={["visa"]}
  brandError="We only accept Visa cards."
  defaultValue="378282246310005"
  fullWidth
/>

{/* a parent-supplied error always wins over the brand error */}
<PaymentInput
  label="Visa only — parent error wins"
  acceptedBrands={["visa"]}
  error="Your bank declined this card."
  defaultValue="5555555555554444"
  fullWidth
/>`;

const REF_CHECKSUM_CODE = `{/* complete + valid checksum — no error */}
<PaymentInput label="Valid Visa" defaultValue="4242424242424242" fullWidth />

{/* complete + WRONG checksum (last digit bumped) — the field flags it on its own */}
<PaymentInput label="Mistyped digit" defaultValue="4242424242424243" fullWidth />

{/* custom copy via luhnError */}
<PaymentInput label="Mistyped digit — custom message" luhnError="Double-check those digits." defaultValue="4242424242424243" fullWidth />

{/* incomplete — a checksum verdict would be noise, so there is none yet */}
<PaymentInput label="Still typing (10 of 16)" defaultValue="4242424242" fullWidth />

{/* UnionPay is checksum-EXEMPT: this PAN fails Luhn and is still not flagged */}
<PaymentInput label="UnionPay (exempt)" defaultValue="6212345678901234567" fullWidth />

{/* an unrecognized brand has no known length, so it is never checksummed either */}
<PaymentInput label="Unrecognized (never checksummed)" defaultValue="9111222233334444" fullWidth />`;

const REF_DIGITS_CODE = `{/* default cap — 19 digits, enough for the longest UnionPay PANs */}
<PaymentInput label="maxDigits default (19)" defaultValue="6212345678901234567" fullWidth />

{/* a stricter cap truncates as you type */}
<PaymentInput label="maxDigits={16}" maxDigits={16} defaultValue="6212345678901234567" fullWidth />`;

const REF_LABEL_CODE = `{/* hint — renders under the field, hidden while an error shows */}
<PaymentInput label="Card number" hint="We accept Visa, Mastercard and Amex." fullWidth />

{/* tooltip — a help-circle after the label; tooltipDescription adds a second line */}
<PaymentInput
  label="Card number"
  tooltip="Your card details are encrypted"
  tooltipDescription="We never store the full number."
  fullWidth
/>

{/* required — a brand-tertiary asterisk after the label */}
<PaymentInput label="Card number (required)" required fullWidth />

{/* required + error — the asterisk turns red with the ring */}
<PaymentInput label="Card number (required, invalid)" required error="Enter a valid card number." defaultValue="4242" fullWidth />

{/* hideRequiredIndicator — required semantics, no visible asterisk */}
<PaymentInput
  label="Card number (required, asterisk hidden)"
  required
  hideRequiredIndicator
  hint="Still required — the asterisk is just hidden."
  fullWidth
/>`;

const REF_STATES_CODE = `{/* resting — a 1px inset ring */}
<PaymentInput label="Default" fullWidth />

{/* focus-within — click the field to widen the ring to 2px brand */}
<PaymentInput label="Focus — click me (2px brand ring)" fullWidth />

{/* focus-within + invalid — the same 2px, recoloured to the error ring */}
<PaymentInput label="Focus + invalid — click me (2px error ring)" invalid defaultValue="4242" fullWidth />

{/* disabled — the whole control fades (opacity-50, not-allowed cursor) */}
<PaymentInput label="Disabled" defaultValue="4242424242424242" disabled fullWidth />

{/* invalid with no message — red ring + aria-invalid only */}
<PaymentInput label="Invalid (no message)" defaultValue="4242424242424242" invalid fullWidth />

{/* a non-empty error implies invalid AND renders the message */}
<PaymentInput label="Error (with message)" required error="Enter a valid card number." defaultValue="4242" fullWidth />`;

const REF_SCROLL_FADE_CODE = `{/* default — the overflowing number clips hard at the edge */}
<PaymentInput label="Without scroll fade" defaultValue="4242424242424242" fullWidth />

{/* scrollFade — the clipped edge softens into a gradient scroll hint */}
<PaymentInput label="With scroll fade" scrollFade defaultValue="4242424242424242" fullWidth />`;

const REF_EDGE_CODE = `{/* a long label wraps; the field + hint stay aligned */}
<PaymentInput
  label="A deliberately long field label that wraps onto a second line to prove the control and hint stay aligned"
  hint="The label above wraps; the field below stays put."
  fullWidth
/>

{/* no fullWidth — the field hugs its content box */}
<PaymentInput label="Auto width (no fullWidth)" defaultValue="4242424242424242" />

{/* no label — the placeholder becomes the accessible name */}
<PaymentInput placeholder="Card number (no label — placeholder is the accessible name)" fullWidth />

{/* className is layout only — it never restyles the control */}
<PaymentInput label="className (layout only)" defaultValue="4242424242424242" className="max-w-[16rem]" />`;

/* ---------------------------------------------------------------- slots story */

const SLOTS_CODE = `{/* leading — the caller's node sits LEFT of the brand plate, which slides right */}
<PaymentInput label="Secure card number" leading={<Lock />} defaultValue="4242424242424242" fullWidth />

{/* trailing — an affix rides the end edge, outside the field's own content */}
<PaymentInput label="Charged in" trailing="USD" defaultValue="4242424242424242" fullWidth />

{/* trailingAddon — a bordered, full-height segment flush to the edge */}
<PaymentInput
  label="Card number"
  trailingAddon={<InputAddon>CVC 123</InputAddon>}
  defaultValue="4242424242424242"
  fullWidth
/>`;

function SlotsStory() {
  return (
    <ExampleBlock
      title="Slots — and why the brand plate moves"
      description="PaymentInput has the same four slots as every other bar control. The interesting one is `leading`: the brand plate is the field's OWN glyph, so the ordering rule (bordered segment › caller affix › own glyph › content) puts your node to its LEFT and slides the plate right. Nothing is replaced — both are visible at once."
      code={SLOTS_CODE}
    >
      <div className="flex w-full max-w-md flex-col gap-4">
        <PaymentInput label="Secure card number" leading={<Lock />} defaultValue="4242424242424242" fullWidth />
        <PaymentInput label="Charged in" trailing="USD" defaultValue="4242424242424242" fullWidth />
        <PaymentInput label="Card number" trailingAddon={<InputAddon>CVC 123</InputAddon>} defaultValue="4242424242424242" fullWidth />
      </div>
    </ExampleBlock>
  );
}

export function PaymentInputPage() {
  return (
    <div className="flex flex-col gap-12">
      <PageHeader
        title="Payment input"
        description="A card-number field that detects the brand from the digits as you type, shows its logo as a leading mark, groups the number the way that brand prints it (Amex 4-6-5, the rest 4-4-4-4) with the caret staying put mid-edit, catches a mistyped digit via Luhn, and can refuse the networks you don't accept."
        importLine={'import { PaymentInput, CARD_ICON } from "jenosizeui"'}
      />

      {/* ============================ KITCHEN-SINK PLAYGROUND ============================ */}
      <PaymentInputPlayground />

      {/* ================================= STORIES ====================================== */}
      <Category
        title="Stories"
        description="The card field doing its one job — taking a payment — and the two surfaces around it: the brands you accept, and the cards already on file."
      />

      <ExampleBlock
        hero
        title="Checkout"
        description="The clearest picture of what this field is for. Type 4242 4242 4242 4242 to watch the Visa mark appear and pay; submit a short number to see the form's own error; paste the JCB PAN 3566 0020 2036 0505 to hit the brand gate before you ever press Pay."
        code={CHECKOUT_CODE}
        align="center"
      >
        <CheckoutForm />
      </ExampleBlock>

      <SlotsStory />

      <BrandGatePlayground />

      <ExampleBlock
        title="Cards on file"
        description="Billing settings: the CARD_ICON map is exported next to the component, so the saved-card rows paint the exact same brand marks the field does — one icon set for the whole payment surface."
        code={SAVED_CARDS_CODE}
        align="center"
      >
        <SavedCards />
      </ExampleBlock>

      {/* ============================ BEHAVIORAL (the rubric) =========================== */}
      <Category
        title="Under real-world conditions"
        description="The behaviours a variant grid never shows: detection mid-typing, the two error channels colliding in a form, the empty resting state, and what the formatter does to a messy paste."
      />

      <DetectionPlayground />
      <FormErrorPlayground />
      <EmptyPlayground />
      <MaskPlayground />

      {/* =============================== REFERENCE ====================================== */}
      <Category
        title="Reference"
        description="The exhaustive matrix — every size, brand mark, restriction and state, in light AND dark. Coverage lives here so the stories above can stay focused."
      />

      <ExampleBlock
        title="Sizes"
        description="sm (h-9) · md (h-10, default) · lg (h-11). The logo offset and the input's left padding are bumped per size to clear the ~34px mark."
        code={REF_SIZES_CODE}
      >
        <div className="flex w-full max-w-md flex-col gap-4">
          {(["sm", "md", "lg"] as const).map((s) => (
            <div key={s}>
              <PaymentInput size={s} label={`Size ${s}`} defaultValue="4242424242424242" fullWidth />
            </div>
          ))}
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Detected brands"
        description="The leading logo is detected from the number — Visa, Mastercard, Amex, UnionPay, JCB — and anything unrecognized gets a brandless card mark, never another network's logo. Each brand groups the way its card is printed: Amex 4-6-5 at 15 digits, the rest 4-4-4-4, and past that the formatter keeps chunking by four — which is why a 19-digit UnionPay PAN reads 4-4-4-4-3 (the digit cap is maxDigits, default 19). Two deliberate departures from Untitled UI's table: JCB is added (~80% of Japan's domestic market, widely issued in Thailand, and its 3528–3589 range collided with nothing), and Discover is dropped (~2% of global volume, effectively US-only acceptance) — so a 6011/65xx number reads as unrecognized and, having no known length, is never Luhn-checked either."
        code={REF_BRANDS_CODE}
      >
        <div className="grid w-full gap-4 sm:grid-cols-2">
          {(["visa", "mastercard", "amex", "unionpay", "jcb", "unknown"] as const).map((b) => (
            <PaymentInput key={b} label={b === "unknown" ? "Unrecognized" : BRAND_NAME[b]} defaultValue={PAN[b]} fullWidth />
          ))}
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Brand marks (CARD_ICON)"
        description="The mark map is exported so a receipt, an order summary or a saved-card row can reuse it. Each entry is a 34×24 node — give it a box (h-6 w-8.5) and it fills it; the card face is white with a theme-aware hairline, so it reads in both themes. The brand marks are Untitled UI's trademark artwork in literal brand hex — the sanctioned exception to token discipline; the unknown mark is ours, so it is the one that draws from semantic tokens."
        code={REF_MARKS_CODE}
      >
        <div className="flex w-full flex-wrap items-center gap-6">
          {(["visa", "mastercard", "amex", "unionpay", "jcb", "unknown"] as const).map((b) => (
            <div key={b} className="flex flex-col items-center gap-2">
              <BrandMark brand={b} />
              <span className="font-mono text-xs text-fg-muted">{b}</span>
            </div>
          ))}
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Resting mark (defaultBrand)"
        description="defaultBrand sets the logo shown while the field is empty or the number hasn't matched a brand yet. It is display only — auto-detection still wins the moment a brand is identified."
        code={REF_DEFAULT_BRAND_CODE}
      >
        <div className="grid w-full gap-4 sm:grid-cols-2">
          <PaymentInput label="unknown (default)" fullWidth />
          <PaymentInput label='defaultBrand="visa"' defaultBrand="visa" fullWidth />
          <PaymentInput label='defaultBrand="mastercard"' defaultBrand="mastercard" fullWidth />
          <PaymentInput label='defaultBrand="amex"' defaultBrand="amex" fullWidth />
          <PaymentInput label='defaultBrand="visa" + an Amex number' defaultBrand="visa" defaultValue="378282246310005" fullWidth />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Restricted brands"
        description="acceptedBrands invalidates the field when the detected brand is outside the set (default message, overridable via brandError). Pass several brands for a multi-brand set. A parent-supplied error always wins."
        code={REF_RESTRICTED_CODE}
      >
        <div className="flex w-full max-w-md flex-col gap-4">
          <PaymentInput label="Visa only — accepted" acceptedBrands={["visa"]} defaultValue="4242424242424242" fullWidth />
          <PaymentInput label="Visa only — rejected (Mastercard number)" acceptedBrands={["visa"]} defaultValue="5555555555554444" fullWidth />
          <PaymentInput
            label="Visa / Mastercard / Amex — rejected (JCB number)"
            acceptedBrands={["visa", "mastercard", "amex"]}
            defaultValue="3566002020360505"
            fullWidth
          />
          <PaymentInput
            label="Visa only — custom message"
            acceptedBrands={["visa"]}
            brandError="We only accept Visa cards."
            defaultValue="378282246310005"
            fullWidth
          />
          <PaymentInput
            label="Visa only — parent error wins"
            acceptedBrands={["visa"]}
            error="Your bank declined this card."
            defaultValue="5555555555554444"
            fullWidth
          />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Checksum (Luhn)"
        description="Every real card number satisfies the Luhn mod-10 checksum, so a complete number that fails it means a mistyped digit — and the field says so without any wiring from you (override the copy with luhnError). Two deliberate silences: the verdict waits for a COMPLETE length so it never nags mid-typing, and UnionPay is exempt because its PANs are not guaranteed to satisfy Luhn (Baymard) — a checksum there would be a false accusation."
        code={REF_CHECKSUM_CODE}
      >
        <div className="flex w-full max-w-md flex-col gap-4">
          <PaymentInput label="Valid Visa" defaultValue="4242424242424242" fullWidth />
          <div>
            <PaymentInput label="Mistyped digit" defaultValue="4242424242424243" fullWidth />
          </div>
          <PaymentInput label="Mistyped digit — custom message" luhnError="Double-check those digits." defaultValue="4242424242424243" fullWidth />
          <PaymentInput label="Still typing (10 of 16)" defaultValue="4242424242" fullWidth />
          <PaymentInput label="UnionPay (exempt)" defaultValue="6212345678901234567" fullWidth />
          <PaymentInput label="Unrecognized (never checksummed)" defaultValue="9111222233334444" fullWidth />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Digit cap (maxDigits)"
        description="maxDigits caps how many digits are accepted and formatted. The default is 19 — Untitled UI's overridable maxLength parity, which covers the longest real PANs; pass a stricter cap for a 16-digit-only flow."
        code={REF_DIGITS_CODE}
      >
        <div className="flex w-full max-w-md flex-col gap-4">
          <PaymentInput label="maxDigits default (19)" defaultValue="6212345678901234567" fullWidth />
          <PaymentInput label="maxDigits={16}" maxDigits={16} defaultValue="6212345678901234567" fullWidth />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Label, hint, tooltip & required"
        description="hint renders under the field (hidden while an error shows); tooltip adds a help-circle after the label (tooltipDescription adds a second line); required appends the brand asterisk, which turns red the moment the field is invalid — hideRequiredIndicator suppresses it while keeping required semantics (Untitled UI parity)."
        code={REF_LABEL_CODE}
      >
        <div className="flex w-full max-w-md flex-col gap-4">
          <PaymentInput label="Card number" hint="We accept Visa, Mastercard and Amex." fullWidth />
          <PaymentInput label="Card number" tooltip="Your card details are encrypted" tooltipDescription="We never store the full number." fullWidth />
          <PaymentInput label="Card number (required)" required fullWidth />
          <div>
            <PaymentInput label="Card number (required, invalid)" required error="Enter a valid card number." defaultValue="4242" fullWidth />
          </div>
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
        title="States"
        description="Resting · focus-within · disabled · invalid · error. Focus is a live state — click either “click me” row to widen its inset ring to 2px (brand, or red while invalid); the rows are marked for a focus-capable crop, but nothing here auto-focuses."
        code={REF_STATES_CODE}
      >
        <div className="flex w-full max-w-md flex-col gap-4">
          <PaymentInput label="Default" fullWidth />
          <div>
            <PaymentInput label="Focus — click me (2px brand ring)" fullWidth />
          </div>
          <div>
            <PaymentInput label="Focus + invalid — click me (2px error ring)" invalid defaultValue="4242" fullWidth />
          </div>
          <PaymentInput label="Disabled" defaultValue="4242424242424242" disabled fullWidth />
          <PaymentInput label="Invalid (no message)" defaultValue="4242424242424242" invalid fullWidth />
          <PaymentInput label="Error (with message)" required error="Enter a valid card number." defaultValue="4242" fullWidth />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Scroll fade"
        description="scrollFade fades the overflowing edge of the number horizontally as a hint, instead of a hard clip at the border (the border is on the shell, so it stays crisp). Both fields hold a full number in a narrow container — focus and move the caret to see the fade follow left/right. Top is the default hard clip for comparison."
        code={REF_SCROLL_FADE_CODE}
      >
        <div className="flex w-full max-w-[12rem] flex-col gap-4">
          <PaymentInput label="Without scroll fade" defaultValue="4242424242424242" fullWidth />
          <div>
            <PaymentInput label="With scroll fade" scrollFade defaultValue="4242424242424242" fullWidth />
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Edge cases"
        description="A long label wraps and keeps the field aligned; without fullWidth the field hugs its content box; without a label the input takes its accessible name from the placeholder (Untitled UI parity); className is layout/spacing only."
        code={REF_EDGE_CODE}
      >
        <div className="flex w-full max-w-md flex-col gap-4">
          <PaymentInput
            label="A deliberately long field label that wraps onto a second line to prove the control and hint stay aligned"
            hint="The label above wraps; the field below stays put."
            fullWidth
          />
          <PaymentInput label="Auto width (no fullWidth)" defaultValue="4242424242424242" />
          <PaymentInput placeholder="Card number (no label — placeholder is the accessible name)" fullWidth />
          <PaymentInput label="className (layout only)" defaultValue="4242424242424242" className="max-w-[16rem]" />
        </div>
      </ExampleBlock>
    </div>
  );
}
