import { Armchair, Headphones, Trash2 } from "lucide-react";
import * as React from "react";

import { Button, InputAddon, NumberInput, type NumberInputSize, type NumberInputVariant } from "../../src";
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

const VARIANT_OPTIONS = [
  { value: "vertical", label: "vertical" },
  { value: "horizontal", label: "horizontal" },
] as const;

type FormatPreset = "none" | "currency" | "percent" | "unit";

const FORMAT_PRESETS: Record<FormatPreset, { options?: Intl.NumberFormatOptions; code?: string }> = {
  none: {},
  currency: { options: { style: "currency", currency: "USD" }, code: 'format={{ style: "currency", currency: "USD" }}' },
  percent: { options: { style: "percent" }, code: 'format={{ style: "percent" }}' },
  unit: { options: { style: "unit", unit: "kilogram" }, code: 'format={{ style: "unit", unit: "kilogram" }}' },
};

/** Parse an optional numeric control field ("" → undefined). */
function num(s: string): number | undefined {
  const t = s.trim();
  if (t === "") return undefined;
  const n = Number(t);
  return Number.isFinite(n) ? n : undefined;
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
 *  own code footer). Same shell as InputPage — the Field-family pattern. */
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

/** Keycap for the keyboard-stepping legend (page chrome — never part of a shown snippet). */
function Kbd({ children }: { children: React.ReactNode }) {
  return <kbd className="rounded-md border border-border bg-bg px-1.5 py-0.5 font-sans text-xs font-medium text-fg-secondary">{children}</kbd>;
}

/* ============================================================ 1 · KITCHEN-SINK */

type Cfg = {
  label: string;
  placeholder: string;
  size: NumberInputSize;
  variant: NumberInputVariant;
  min: string;
  max: string;
  step: string;
  smallStep: string;
  largeStep: string;
  format: FormatPreset;
  hint: boolean;
  tooltip: boolean;
  tooltipDescription: boolean;
  scrollFade: boolean;
  fullWidth: boolean;
  required: boolean;
  hideRequiredIndicator: boolean;
  invalid: boolean;
  error: boolean;
  disabled: boolean;
  readOnly: boolean;
  affix: SlotChoice;
};

/** Units read naturally on a number field, so the shared slot axis uses them here. */
const NI_SLOT_DEMO = { icon: <Trash2 />, iconCode: "<Trash2 />", leadingText: "$", trailingText: "kg", addonText: "min", buttonLabel: "Max" };

function buildCode(c: Cfg): string {
  const p = [`label="${c.label || "Quantity"}"`];
  if (c.placeholder.trim() !== "") p.push(`placeholder="${c.placeholder}"`);
  else p.push("defaultValue={1}");
  if (c.variant !== "vertical") p.push(`variant="${c.variant}"`);
  if (c.size !== "md") p.push(`size="${c.size}"`);
  if (num(c.min) !== undefined) p.push(`min={${num(c.min)}}`);
  if (num(c.max) !== undefined) p.push(`max={${num(c.max)}}`);
  if (num(c.step) !== undefined && c.step.trim() !== "1") p.push(`step={${num(c.step)}}`);
  if (num(c.smallStep) !== undefined) p.push(`smallStep={${num(c.smallStep)}}`);
  if (num(c.largeStep) !== undefined) p.push(`largeStep={${num(c.largeStep)}}`);
  const fmt = FORMAT_PRESETS[c.format].code;
  if (fmt) p.push(fmt);
  if (c.hint) p.push('hint="Between min and max."');
  if (c.tooltip) p.push('tooltip="Quantity"');
  if (c.tooltip && c.tooltipDescription) p.push('tooltipDescription="How many units to order."');
  const slot = slotCode(c.affix, NI_SLOT_DEMO);
  if (slot) p.push(slot);
  if (c.scrollFade) p.push("scrollFade");
  if (c.fullWidth) p.push("fullWidth");
  if (c.required) p.push("required");
  if (c.required && c.hideRequiredIndicator) p.push("hideRequiredIndicator");
  if (c.invalid && !c.error) p.push("invalid");
  if (c.error) p.push('error="Enter a valid amount"');
  if (c.disabled) p.push("disabled");
  if (c.readOnly) p.push("readOnly");
  return `<NumberInput\n${p.map((s) => `  ${s}`).join("\n")}\n/>`;
}

function NumberInputPlayground() {
  const [cfg, setCfg] = React.useState<Cfg>({
    label: "Quantity",
    placeholder: "",
    size: "md",
    variant: "vertical",
    min: "0",
    max: "99",
    step: "1",
    smallStep: "",
    largeStep: "",
    format: "none",
    hint: false,
    tooltip: false,
    tooltipDescription: false,
    scrollFade: false,
    fullWidth: true,
    required: false,
    hideRequiredIndicator: false,
    invalid: false,
    error: false,
    disabled: false,
    readOnly: false,
    affix: "none",
  });
  function set<K extends keyof Cfg>(key: K, value: Cfg[K]) {
    setCfg((c) => ({ ...c, [key]: value }));
  }

  const hasPlaceholder = cfg.placeholder.trim() !== "";

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h3 className="text-lg font-semibold text-fg">Number input playground</h3>
        <p className="text-sm text-fg-muted">Configure one number input and copy the code — every prop is a control.</p>
      </div>

      <div className="grid gap-6 rounded-xl border border-border bg-bg-subtle p-6 sm:grid-cols-[minmax(0,1fr)_280px]">
        <div className="flex min-h-[160px] items-center justify-center rounded-lg border border-border bg-bg p-6">
          <NumberInput
            key={`${cfg.format}-${hasPlaceholder}`}
            size={cfg.size}
            variant={cfg.variant}
            label={cfg.label || "Quantity"}
            placeholder={hasPlaceholder ? cfg.placeholder : undefined}
            defaultValue={hasPlaceholder ? undefined : 1}
            min={num(cfg.min)}
            max={num(cfg.max)}
            step={num(cfg.step)}
            smallStep={num(cfg.smallStep)}
            largeStep={num(cfg.largeStep)}
            format={FORMAT_PRESETS[cfg.format].options}
            hint={cfg.hint ? "Between min and max." : undefined}
            tooltip={cfg.tooltip ? "Quantity" : undefined}
            tooltipDescription={cfg.tooltip && cfg.tooltipDescription ? "How many units to order." : undefined}
            {...slotProps(cfg.affix, NI_SLOT_DEMO)}
            scrollFade={cfg.scrollFade}
            required={cfg.required}
            hideRequiredIndicator={cfg.required && cfg.hideRequiredIndicator}
            invalid={cfg.invalid}
            error={cfg.error ? "Enter a valid amount" : undefined}
            disabled={cfg.disabled}
            readOnly={cfg.readOnly}
            fullWidth={cfg.fullWidth}
          />
        </div>

        <ControlPanel>
          <ControlTextInput label="Label" value={cfg.label} onChange={(v) => set("label", v)} placeholder="Quantity" />
          <ControlTextInput label="Placeholder" value={cfg.placeholder} onChange={(v) => set("placeholder", v)} placeholder="(shows empty state)" />
          <Field label="Size">
            <SegmentedControl aria-label="Size" value={cfg.size} options={SIZE_OPTIONS} onChange={(v) => set("size", v)} />
          </Field>
          <Field label="Variant">
            <SegmentedControl aria-label="Variant" value={cfg.variant} options={VARIANT_OPTIONS} onChange={(v) => set("variant", v)} />
          </Field>
          <ControlTextInput label="Min" value={cfg.min} onChange={(v) => set("min", v)} placeholder="none" />
          <ControlTextInput label="Max" value={cfg.max} onChange={(v) => set("max", v)} placeholder="none" />
          <ControlTextInput label="Step" value={cfg.step} onChange={(v) => set("step", v)} placeholder="1" />
          <ControlTextInput label="Small step (Alt)" value={cfg.smallStep} onChange={(v) => set("smallStep", v)} placeholder="0.1" />
          <ControlTextInput label="Large step (Shift)" value={cfg.largeStep} onChange={(v) => set("largeStep", v)} placeholder="10" />
          <ControlSelect label="Format" value={cfg.format} options={["none", "currency", "percent", "unit"] as const} onChange={(v) => set("format", v)} />
          <ControlToggle label="Hint" checked={cfg.hint} onChange={(v) => set("hint", v)} />
          <ControlToggle label="Label tooltip" checked={cfg.tooltip} onChange={(v) => set("tooltip", v)} />
          {cfg.tooltip ? <ControlToggle label="Tooltip description" checked={cfg.tooltipDescription} onChange={(v) => set("tooltipDescription", v)} /> : null}
          <ControlSelect label="Affix / add-on" value={cfg.affix} options={SLOT_OPTIONS} onChange={(v) => set("affix", v)} />
          <ControlToggle label="Scroll fade" checked={cfg.scrollFade} onChange={(v) => set("scrollFade", v)} />
          <ControlToggle label="Full width" checked={cfg.fullWidth} onChange={(v) => set("fullWidth", v)} />
          <ControlToggle label="Required" checked={cfg.required} onChange={(v) => set("required", v)} />
          {cfg.required ? (
            <ControlToggle label="Hide required indicator" checked={cfg.hideRequiredIndicator} onChange={(v) => set("hideRequiredIndicator", v)} />
          ) : null}
          <ControlToggle label="Invalid" checked={cfg.invalid} onChange={(v) => set("invalid", v)} />
          <ControlToggle label="Error message" checked={cfg.error} onChange={(v) => set("error", v)} />
          <ControlToggle label="Disabled" checked={cfg.disabled} onChange={(v) => set("disabled", v)} />
          <ControlToggle label="Read-only" checked={cfg.readOnly} onChange={(v) => set("readOnly", v)} />
        </ControlPanel>
      </div>

      <CodeBlock code={buildCode(cfg)} />
    </section>
  );
}

/* ============================================================ 2 · STORIES — real context */

/* ---- Cart row (the hero) — the job NumberInput actually ships in ---- */

const USD = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

type CartLine = { id: string; name: string; meta: string; price: number; stock: number; icon: React.ReactNode };

const CART_LINES: CartLine[] = [
  { id: "ch-1044", name: "Ergonomic desk chair", meta: "Graphite · SKU CH-1044", price: 149.99, stock: 8, icon: <Armchair /> },
  { id: "hp-220", name: "Studio headphones", meta: "Black · SKU HP-220", price: 89.5, stock: 3, icon: <Headphones /> },
];

const CART_CODE = `function CartRows() {
  const lines = [
    { id: "ch-1044", name: "Ergonomic desk chair", meta: "Graphite · SKU CH-1044", price: 149.99, stock: 8, icon: <Armchair /> },
    { id: "hp-220", name: "Studio headphones", meta: "Black · SKU HP-220", price: 89.5, stock: 3, icon: <Headphones /> },
  ];
  const [qty, setQty] = React.useState<Record<string, number | null>>({ "ch-1044": 1, "hp-220": 2 });
  const [removed, setRemoved] = React.useState<string[]>([]);
  const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

  const visible = lines.filter((l) => !removed.includes(l.id));
  const subtotal = visible.reduce((sum, l) => sum + (qty[l.id] ?? 0) * l.price, 0);

  return (
    <div className="…card…">
      {visible.map((line) => (
        <div key={line.id} className="flex items-center gap-4">
          <div className="…thumbnail…">{line.icon}</div>
          <div className="min-w-0 flex-1">
            <p>{line.name}</p>
            <p>{line.meta}</p>
          </div>

          {/* the cart stepper: horizontal Minus/Plus, clamped to what's in stock —
              the stepper at the bound disables itself, so the row can't go invalid */}
          <NumberInput
            aria-label={\`Quantity for \${line.name}\`}
            variant="horizontal"
            size="sm"
            min={1}
            max={line.stock}
            value={qty[line.id] ?? null}
            onValueChange={(v) => setQty((q) => ({ ...q, [line.id]: v }))}
            className="w-28"
          />

          <span className="w-20 text-right">{usd.format((qty[line.id] ?? 0) * line.price)}</span>
          <Button
            variant="tertiary"
            iconOnly
            leading={<Trash2 />}
            aria-label={\`Remove \${line.name}\`}
            onClick={() => setRemoved((r) => [...r, line.id])}
          />
        </div>
      ))}

      {/* empty state — every line removed */}
      {visible.length === 0 ? <p>Your cart is empty.</p> : null}

      <div className="flex items-center justify-between border-t border-border pt-4">
        <span>Subtotal</span>
        <span>{usd.format(subtotal)}</span>
      </div>
    </div>
  );
}`;

function CartRows() {
  const [qty, setQty] = React.useState<Record<string, number | null>>({ "ch-1044": 1, "hp-220": 2 });
  const [removed, setRemoved] = React.useState<string[]>([]);

  const visible = CART_LINES.filter((l) => !removed.includes(l.id));
  const subtotal = visible.reduce((sum, l) => sum + (qty[l.id] ?? 0) * l.price, 0);

  return (
    <div className="flex w-full max-w-xl flex-col gap-5 rounded-xl border border-border bg-bg p-6 shadow-xs">
      <h4 className="text-md font-semibold text-fg">Your cart</h4>

      {visible.map((line) => (
        <div key={line.id} className="flex items-center gap-4">
          <div className="grid size-12 shrink-0 place-items-center rounded-lg bg-bg-muted text-fg-quaternary [&_svg]:size-5">{line.icon}</div>
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="truncate font-sans text-sm font-semibold text-fg">{line.name}</span>
            <span className="truncate font-sans text-sm text-fg-muted">{line.meta}</span>
          </div>
          <NumberInput
            aria-label={`Quantity for ${line.name}`}
            variant="horizontal"
            size="sm"
            min={1}
            max={line.stock}
            value={qty[line.id] ?? null}
            onValueChange={(v) => setQty((q) => ({ ...q, [line.id]: v }))}
            className="w-28"
          />
          <span className="w-20 shrink-0 text-right font-sans text-sm font-medium text-fg">{USD.format((qty[line.id] ?? 0) * line.price)}</span>
          <Button variant="tertiary" iconOnly leading={<Trash2 />} aria-label={`Remove ${line.name}`} onClick={() => setRemoved((r) => [...r, line.id])} />
        </div>
      ))}

      {visible.length === 0 ? (
        <div className="flex flex-col items-start gap-3 rounded-lg border border-dashed border-border py-6 text-center">
          <p className="w-full font-sans text-sm text-fg-muted">Your cart is empty.</p>
        </div>
      ) : null}

      <div className="flex items-center justify-between border-t border-border pt-4">
        <span className="font-sans text-sm font-medium text-fg-secondary">Subtotal</span>
        <span className="font-sans text-lg font-semibold text-fg">{USD.format(subtotal)}</span>
      </div>

      <div className="flex items-center justify-between gap-3">
        <Button variant="tertiary" size="sm" onClick={() => setRemoved([])} disabled={removed.length === 0}>
          Restore removed items
        </Button>
        <Button disabled={visible.length === 0}>Checkout</Button>
      </div>
    </div>
  );
}

/* ---- Formatted amounts — an invoice line (mini-playground) ---- */

type Currency = "USD" | "EUR" | "THB";

const CURRENCY_OPTIONS = [
  { value: "USD", label: "USD ($)" },
  { value: "EUR", label: "EUR (€)" },
  { value: "THB", label: "THB (฿)" },
] as const;

type InvoiceCfg = { currency: Currency; variant: NumberInputVariant; size: NumberInputSize };

function buildInvoiceCode(c: InvoiceCfg): string {
  const v = c.variant === "vertical" ? "" : `\n  variant="${c.variant}"`;
  const s = c.size === "md" ? "" : `\n  size="${c.size}"`;
  return `// The three numeric shapes of a money form: a count, an amount, and a rate.
// \`format\` takes Intl.NumberFormat options — the field parses the formatted text back.
const [qty, setQty] = React.useState<number | null>(3);
const [price, setPrice] = React.useState<number | null>(149.99);
const [tax, setTax] = React.useState<number | null>(0.07);
const total = qty != null && price != null ? qty * price * (1 + (tax ?? 0)) : null;

{/* a count — no format, clamped 1–99 */}
<NumberInput${v}${s}
  label="Quantity"
  min={1}
  max={99}
  value={qty}
  onValueChange={(v) => setQty(v)}
  fullWidth
/>

{/* an amount — currency formatting, cent-sized steps */}
<NumberInput${v}${s}
  label="Unit price"
  min={0}
  step={0.01}
  value={price}
  onValueChange={(v) => setPrice(v)}
  format={{ style: "currency", currency: "${c.currency}" }}
  fullWidth
/>

{/* a rate — percent formatting: the stored value is 0.07, the field shows 7% */}
<NumberInput${v}${s}
  label="Tax rate"
  min={0}
  max={0.3}
  step={0.01}
  value={tax}
  onValueChange={(v) => setTax(v)}
  format={{ style: "percent" }}
  hint="Stored as 0.07 — displayed as 7%."
  fullWidth
/>`;
}

function InvoicePlayground() {
  const [cfg, setCfg] = React.useState<InvoiceCfg>({ currency: "USD", variant: "vertical", size: "md" });
  const [qty, setQty] = React.useState<number | null>(3);
  const [price, setPrice] = React.useState<number | null>(149.99);
  const [tax, setTax] = React.useState<number | null>(0.07);

  const total = qty != null && price != null ? qty * price * (1 + (tax ?? 0)) : null;
  const money = React.useMemo(() => new Intl.NumberFormat("en-US", { style: "currency", currency: cfg.currency }), [cfg.currency]);

  return (
    <StoryPlayground
      title="Formatted amounts"
      description="An invoice line — the three numeric shapes a money form needs: a count (plain), an amount (currency), and a rate (percent). format takes Intl.NumberFormat options, so the field displays 7% while the value stays 0.07, and typing the formatted text back parses fine."
      preview={
        <form className="flex w-full max-w-sm flex-col gap-4" onSubmit={(e) => e.preventDefault()}>
          <NumberInput
            key={`qty-${cfg.variant}`}
            variant={cfg.variant}
            size={cfg.size}
            label="Quantity"
            min={1}
            max={99}
            value={qty}
            onValueChange={(v) => setQty(v)}
            fullWidth
          />
          <NumberInput
            key={`price-${cfg.currency}-${cfg.variant}`}
            variant={cfg.variant}
            size={cfg.size}
            label="Unit price"
            min={0}
            step={0.01}
            value={price}
            onValueChange={(v) => setPrice(v)}
            format={{ style: "currency", currency: cfg.currency }}
            fullWidth
          />
          <NumberInput
            key={`tax-${cfg.variant}`}
            variant={cfg.variant}
            size={cfg.size}
            label="Tax rate"
            min={0}
            max={0.3}
            step={0.01}
            value={tax}
            onValueChange={(v) => setTax(v)}
            format={{ style: "percent" }}
            hint="Stored as 0.07 — displayed as 7%."
            fullWidth
          />
          <div className="flex items-center justify-between border-t border-border pt-4">
            <span className="font-sans text-sm font-medium text-fg-secondary">Line total</span>
            <span className="font-sans text-lg font-semibold text-fg">{total != null ? money.format(total) : "—"}</span>
          </div>
        </form>
      }
      controls={
        <>
          <ControlSelect label="Currency" value={cfg.currency} options={CURRENCY_OPTIONS} onChange={(v) => setCfg((c) => ({ ...c, currency: v }))} />
          <Field label="Variant">
            <SegmentedControl aria-label="Variant" value={cfg.variant} options={VARIANT_OPTIONS} onChange={(v) => setCfg((c) => ({ ...c, variant: v }))} />
          </Field>
          <Field label="Size">
            <SegmentedControl aria-label="Size" value={cfg.size} options={SIZE_OPTIONS} onChange={(v) => setCfg((c) => ({ ...c, size: v }))} />
          </Field>
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-fg-muted">
            The three controlled values feed the live total: {qty ?? "—"} × {price != null ? money.format(price) : "—"} +{" "}
            {tax != null ? `${Math.round(tax * 100)}%` : "0%"} tax.
          </p>
          <CodeBlock code={buildInvoiceCode(cfg)} />
        </div>
      }
    />
  );
}

/* ============================================================ 3 · BEHAVIORAL (the rubric) */

/* ---- Clamping at the edges ---- */

function buildClampCode(min: string, max: string, variant: NumberInputVariant): string {
  const p = ['label="Quantity"'];
  if (variant !== "vertical") p.push(`variant="${variant}"`);
  if (num(min) !== undefined) p.push(`min={${num(min)}}`);
  if (num(max) !== undefined) p.push(`max={${num(max)}}`);
  p.push("value={qty}", "onValueChange={(v) => setQty(v)}", 'hint="Stepping stops at the bounds — the stepper at the limit disables itself."', "fullWidth");
  return `const [qty, setQty] = React.useState<number | null>(10);\n\n<NumberInput\n${p.map((s) => `  ${s}`).join("\n")}\n/>`;
}

function ClampPlayground() {
  const [min, setMin] = React.useState("1");
  const [max, setMax] = React.useState("10");
  const [variant, setVariant] = React.useState<NumberInputVariant>("vertical");
  const [qty, setQty] = React.useState<number | null>(10);

  const lo = num(min);
  const hi = num(max);
  const atMax = hi !== undefined && qty !== null && qty >= hi;
  const atMin = lo !== undefined && qty !== null && qty <= lo;

  return (
    <StoryPlayground
      title="Clamping at the bounds"
      description="min / max clamp every path into the value: the steppers, the arrow keys, the scroll wheel, and text typed straight into the field (it snaps back on blur). The stepper that would cross a bound disables itself, so the control can never produce an out-of-range value."
      preview={
        <div className="flex w-full max-w-sm flex-col gap-3">
          <NumberInput
            variant={variant}
            label="Quantity"
            min={lo}
            max={hi}
            value={qty}
            onValueChange={(v) => setQty(v)}
            hint="Stepping stops at the bounds — the stepper at the limit disables itself."
            fullWidth
          />
          <p className="font-sans text-sm text-fg-muted">
            value: <span className="font-medium text-fg">{qty === null ? "null" : qty}</span>
          </p>
        </div>
      }
      controls={
        <>
          <ControlTextInput label="Min" value={min} onChange={setMin} placeholder="none" />
          <ControlTextInput label="Max" value={max} onChange={setMax} placeholder="none" />
          <Field label="Variant">
            <SegmentedControl aria-label="Variant" value={variant} options={VARIANT_OPTIONS} onChange={setVariant} />
          </Field>
          <button
            type="button"
            onClick={() => setQty(lo ?? 0)}
            className="rounded-lg border border-border bg-bg px-3 py-2 text-sm font-semibold text-fg-secondary transition-colors hover:bg-bg-muted"
          >
            Jump to min
          </button>
          <button
            type="button"
            onClick={() => setQty(hi ?? 100)}
            className="rounded-lg border border-border bg-bg px-3 py-2 text-sm font-semibold text-fg-secondary transition-colors hover:bg-bg-muted"
          >
            Jump to max
          </button>
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-fg-muted">
            {atMax
              ? `At the maximum (${hi}) — the increment stepper is disabled (not-allowed cursor) and ↑ does nothing. Decrement still works.`
              : atMin
                ? `At the minimum (${lo}) — the decrement stepper is disabled and ↓ does nothing. Increment still works.`
                : "Between the bounds — both steppers are live. Jump to an edge, or type a wildly out-of-range number and blur to watch it clamp back."}{" "}
            With a min/max set, <Kbd>Home</Kbd> jumps to the minimum and <Kbd>End</Kbd> to the maximum.
          </p>
          <CodeBlock code={buildClampCode(min, max, variant)} />
        </div>
      }
    />
  );
}

/* ---- Validation & the Field contract ---- */

const AVAILABLE_SEATS = 25;

function seatError(v: number | null): string | undefined {
  if (v === null) return "Enter how many seats to add";
  if (v > AVAILABLE_SEATS) return `Only ${AVAILABLE_SEATS} seats are available on your plan`;
  return undefined;
}

function buildValidationCode(hasError: boolean, required: boolean, showHint: boolean): string {
  const p = ['label="Seats to add"'];
  if (required) p.push("required");
  p.push("min={1}", "value={seats}", "onValueChange={(v) => setSeats(v)}");
  if (showHint) p.push('hint="25 seats are available on your plan."');
  if (hasError) p.push('error="Only 25 seats are available on your plan"  // truthy ⇒ invalid; the hint is hidden');
  p.push("fullWidth");
  return `<NumberInput\n${p.map((s) => `  ${s}`).join("\n")}\n/>`;
}

function ValidationPlayground() {
  const [seats, setSeats] = React.useState<number | null>(40);
  const [submitted, setSubmitted] = React.useState(true);
  const [required, setRequired] = React.useState(true);
  const [showHint, setShowHint] = React.useState(true);

  const error = submitted ? seatError(seats) : undefined;

  return (
    <StoryPlayground
      title="Validation & the Field contract"
      description="NumberInput carries the same contract as every other Field control: a non-empty error implies invalid (red outline + aria-invalid + a red required asterisk), and the message replaces the hint while it shows. min/max stop the steppers — but a typed or pasted value still needs a form-level rule, which is what this is."
      preview={
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            setSubmitted(true);
          }}
          className="flex w-full max-w-sm flex-col gap-4"
        >
          <NumberInput
            label="Seats to add"
            required={required}
            min={1}
            value={seats}
            onValueChange={(v) => setSeats(v)}
            hint={showHint ? "25 seats are available on your plan." : undefined}
            error={error}
            fullWidth
          />
          <Button type="submit" fullWidth>
            Add seats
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
              setSeats(40);
              setSubmitted(true);
            }}
            className="rounded-lg border border-border bg-bg px-3 py-2 text-sm font-semibold text-fg-secondary transition-colors hover:bg-bg-muted"
          >
            Reset to invalid (40)
          </button>
          <button
            type="button"
            onClick={() => {
              setSeats(null);
              setSubmitted(true);
            }}
            className="rounded-lg border border-border bg-bg px-3 py-2 text-sm font-semibold text-fg-secondary transition-colors hover:bg-bg-muted"
          >
            Clear the field
          </button>
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-fg-muted">
            {error
              ? "error is non-empty → the field is invalid (red outline + red *), and the hint is hidden in favour of the message."
              : "Valid → no error, so the hint shows and the outline/asterisk return to their resting colour."}
          </p>
          <CodeBlock code={buildValidationCode(Boolean(error), required, showHint)} />
        </div>
      }
    />
  );
}

/* ---- Disabled & read-only ---- */

type FieldState = "default" | "disabled" | "readonly";

const STATE_OPTIONS = [
  { value: "default", label: "Default" },
  { value: "disabled", label: "Disabled" },
  { value: "readonly", label: "Read-only" },
] as const;

const STATE_NOTE: Record<FieldState, string> = {
  default: "Editable and submittable — the resting state.",
  disabled: "The whole control fades (opacity-50, not-allowed cursor), BOTH steppers are inert, and the value is NOT submitted with the form.",
  readonly: "Stays full-contrast and its text is selectable/copyable, and the steppers no longer change it — but unlike disabled, its value IS submitted.",
};

function buildStateCode(state: FieldState, variant: NumberInputVariant, hasValue: boolean): string {
  const p = ['label="Licences"'];
  if (variant !== "vertical") p.push(`variant="${variant}"`);
  if (hasValue) p.push("defaultValue={12}");
  else p.push('placeholder="0"');
  if (state === "disabled") p.push("disabled");
  else if (state === "readonly") p.push("readOnly");
  p.push("fullWidth");
  return `<NumberInput\n${p.map((s) => `  ${s}`).join("\n")}\n/>`;
}

function StatePlayground() {
  const [state, setState] = React.useState<FieldState>("disabled");
  const [variant, setVariant] = React.useState<NumberInputVariant>("vertical");
  const [hasValue, setHasValue] = React.useState(true);

  return (
    <StoryPlayground
      title="Disabled & read-only"
      description="Two ways to lock a number field, with different intent — and both must reach the steppers, not just the text. Toggle a value to see how each renders full vs. empty."
      preview={
        <div className="w-full max-w-sm" key={`${state}-${variant}-${hasValue}`}>
          <NumberInput
            label="Licences"
            variant={variant}
            defaultValue={hasValue ? 12 : undefined}
            placeholder={hasValue ? undefined : "0"}
            disabled={state === "disabled"}
            readOnly={state === "readonly"}
            fullWidth
          />
        </div>
      }
      controls={
        <>
          <ControlSelect label="State" value={state} options={STATE_OPTIONS} onChange={(v) => setState(v)} />
          <Field label="Variant">
            <SegmentedControl aria-label="Variant" value={variant} options={VARIANT_OPTIONS} onChange={setVariant} />
          </Field>
          <ControlToggle label="Has value" checked={hasValue} onChange={setHasValue} />
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-fg-muted">{STATE_NOTE[state]}</p>
          <CodeBlock code={buildStateCode(state, variant, hasValue)} />
        </div>
      }
    />
  );
}

/* ---- Keyboard stepping ---- */

function buildKeyboardCode(step: string, smallStep: string, largeStep: string, variant: NumberInputVariant): string {
  const p = ['label="Amount"'];
  if (variant !== "vertical") p.push(`variant="${variant}"`);
  p.push("min={0}", "max={1000}");
  if (num(step) !== undefined) p.push(`step={${num(step)}}`);
  if (num(smallStep) !== undefined) p.push(`smallStep={${num(smallStep)}}`);
  if (num(largeStep) !== undefined) p.push(`largeStep={${num(largeStep)}}`);
  p.push("value={amount}", "onValueChange={(v) => setAmount(v)}", "fullWidth");
  return `// ↑/↓ = step · Shift+↑/↓ = largeStep · Alt+↑/↓ = smallStep · Home/End = min/max.
// The same modifiers apply to a stepper CLICK, so pointer and keyboard stay in sync.
const [amount, setAmount] = React.useState<number | null>(100);

<NumberInput\n${p.map((s) => `  ${s}`).join("\n")}\n/>`;
}

function KeyboardPlayground() {
  const [step, setStep] = React.useState("1");
  const [smallStep, setSmallStep] = React.useState("0.25");
  const [largeStep, setLargeStep] = React.useState("25");
  const [variant, setVariant] = React.useState<NumberInputVariant>("vertical");
  const [amount, setAmount] = React.useState<number | null>(100);

  return (
    <StoryPlayground
      title="Keyboard stepping"
      description="Focus the field and drive it from the keyboard: ↑/↓ walk by step, Shift by largeStep, Alt by smallStep, and Home/End jump to min/max. The stepper BUTTONS are deliberately not tabbable (Base UI makes them tabIndex=-1), so the input itself is the single keyboard target — and the same Shift/Alt modifiers work on a click."
      preview={
        <div className="flex w-full max-w-sm flex-col gap-3">
          <NumberInput
            variant={variant}
            label="Amount"
            min={0}
            max={1000}
            step={num(step)}
            smallStep={num(smallStep)}
            largeStep={num(largeStep)}
            value={amount}
            onValueChange={(v) => setAmount(v)}
            fullWidth
          />
          <p className="font-sans text-sm text-fg-muted">
            value: <span className="font-medium text-fg">{amount === null ? "null" : amount}</span>
          </p>
        </div>
      }
      controls={
        <>
          <ControlTextInput label="Step (↑/↓)" value={step} onChange={setStep} placeholder="1" />
          <ControlTextInput label="Small step (Alt)" value={smallStep} onChange={setSmallStep} placeholder="0.1" />
          <ControlTextInput label="Large step (Shift)" value={largeStep} onChange={setLargeStep} placeholder="10" />
          <Field label="Variant">
            <SegmentedControl aria-label="Variant" value={variant} options={VARIANT_OPTIONS} onChange={setVariant} />
          </Field>
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <ul className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-fg-muted">
            <li className="flex items-center gap-2">
              <Kbd>↑</Kbd> <Kbd>↓</Kbd> step by {num(step) ?? 1}
            </li>
            <li className="flex items-center gap-2">
              <Kbd>Shift</Kbd> + <Kbd>↑</Kbd> step by {num(largeStep) ?? 10}
            </li>
            <li className="flex items-center gap-2">
              <Kbd>Alt</Kbd> + <Kbd>↑</Kbd> step by {num(smallStep) ?? 0.1}
            </li>
            <li className="flex items-center gap-2">
              <Kbd>Home</Kbd> → 0 · <Kbd>End</Kbd> → 1000
            </li>
          </ul>
          <CodeBlock code={buildKeyboardCode(step, smallStep, largeStep, variant)} />
        </div>
      }
    />
  );
}

/* ---- Overflow ---- */

type OverflowCase = "value" | "label" | "error";

const OVERFLOW_OPTIONS = [
  { value: "value", label: "Long value" },
  { value: "label", label: "Long label" },
  { value: "error", label: "Long error" },
] as const;

const LONG_LABEL = "A deliberately long field label that wraps onto a second line to prove the control alignment holds";
const LONG_ERROR =
  "That quantity exceeds what this warehouse can reserve today — reduce it to 10 or fewer, or split the order across two shipments and try again.";

const OVERFLOW_NOTE: Record<OverflowCase, string> = {
  value:
    "A value wider than the field clips at the stepper edge (the caret scrolls it) — the steppers never get pushed out. Turn on scroll fade to soften the clipped edge into a gradient hint.",
  label: "The label wraps freely above the control; the control keeps its height and the steppers stay square.",
  error: "A long, multi-sentence error wraps under the field — it never truncates, so the whole message stays readable.",
};

function buildOverflowCode(c: OverflowCase, scrollFade: boolean): string {
  const p: string[] = [];
  switch (c) {
    case "value": {
      p.push('label="Account balance"', "defaultValue={123456789012345}");
      break;
    }
    case "label": {
      p.push(`label="${LONG_LABEL}"`, "defaultValue={7}");
      break;
    }
    case "error": {
      p.push('label="Quantity"', "defaultValue={4000}", "max={10}", `error="${LONG_ERROR}"`);
      break;
    }
  }
  if (scrollFade && c === "value") p.push("scrollFade");
  p.push("fullWidth");
  return `<NumberInput\n${p.map((s) => `  ${s}`).join("\n")}\n/>`;
}

function OverflowPlayground() {
  const [c, setCase] = React.useState<OverflowCase>("value");
  const [scrollFade, setScrollFade] = React.useState(false);
  const fadeApplies = c === "value";

  return (
    <StoryPlayground
      title="Overflow"
      description="Long content never breaks the layout: the value clips inside the field (with an optional scroll fade) without displacing the steppers, labels wrap, errors wrap."
      preview={
        <div className="w-full max-w-[180px]" key={c}>
          <NumberInput
            label={c === "label" ? LONG_LABEL : c === "error" ? "Quantity" : "Account balance"}
            defaultValue={c === "value" ? 123_456_789_012_345 : c === "error" ? 4000 : 7}
            max={c === "error" ? 10 : undefined}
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
            {!fadeApplies && scrollFade ? " (Scroll fade only affects the overflowing value text.)" : ""}
          </p>
          <CodeBlock code={buildOverflowCode(c, scrollFade)} />
        </div>
      }
    />
  );
}

/* ============================================================ 4 · REFERENCE (appendix) */

/* Hand-authored source for the Reference blocks. Each block wraps its examples in ONE layout
 * `<div>`, and the fallback serializer only blank-line-separates TOP-LEVEL siblings — so an
 * auto-serialized Code tab would be a single wall that also leaks the page's own wrapper
 * (AGENTS §9). These strings show the examples themselves, blank-line separated, each named by
 * a short JSX comment (a uniform one-prop grid gets the blank line only, no per-item comment). */

const REF_VARIANTS_CODE = `{/* vertical (default) — a stacked chevron column at the trailing edge */}
<NumberInput label="Vertical (default)" defaultValue={8} min={0} fullWidth />

{/* horizontal — Minus/Plus buttons flanking the field */}
<NumberInput variant="horizontal" label="Horizontal" defaultValue={8} min={0} fullWidth />`;

const REF_SIZES_CODE = `<NumberInput size="sm" label="Vertical sm" defaultValue={4} fullWidth />

<NumberInput label="Vertical md" defaultValue={4} fullWidth />

<NumberInput size="lg" label="Vertical lg" defaultValue={4} fullWidth />

<NumberInput size="sm" variant="horizontal" label="Horizontal sm" defaultValue={4} fullWidth />

<NumberInput variant="horizontal" label="Horizontal md" defaultValue={4} fullWidth />

<NumberInput size="lg" variant="horizontal" label="Horizontal lg" defaultValue={4} fullWidth />`;

const REF_LABEL_CODE = `{/* label + hint */}
<NumberInput label="Seats" hint="Between 1 and 100." defaultValue={4} fullWidth />

{/* tooltip — a help-circle after the label; tooltipDescription adds a second line */}
<NumberInput
  label="Budget"
  tooltip="Monthly budget"
  tooltipDescription="The cap applied to this campaign each month."
  defaultValue={500}
  fullWidth
/>

{/* required — a brand asterisk after the label */}
<NumberInput label="Required" required defaultValue={1} fullWidth />

{/* required + error — the asterisk turns red along with the outline */}
<NumberInput label="Required, invalid" required error="Enter a value greater than 0." defaultValue={0} fullWidth />

{/* hideRequiredIndicator — required semantics, no visible asterisk */}
<NumberInput label="Required, indicator hidden" required hideRequiredIndicator defaultValue={1} hint="Still required on submit." fullWidth />

{/* no visible label — name the control with aria-label instead */}
<NumberInput aria-label="Label-less quantity" defaultValue={2} fullWidth />`;

const REF_STATES_CODE = `{/* resting — a 1px inset outline */}
<NumberInput label="Default" defaultValue={3} fullWidth />

{/* empty — the placeholder shows until a value is typed or stepped */}
<NumberInput label="Empty (placeholder)" placeholder="Enter amount" fullWidth />

{/* focus-within — click the field to widen the outline to 2px brand */}
<NumberInput label="Focus — click me (2px brand outline)" defaultValue={3} fullWidth />

{/* disabled — the whole control fades and both steppers go inert */}
<NumberInput label="Disabled" defaultValue={3} disabled fullWidth />

{/* read-only — full contrast, selectable, but not steppable */}
<NumberInput label="Read-only" defaultValue={3} readOnly fullWidth />

{/* invalid with no message — red outline + aria-invalid only */}
<NumberInput label="Invalid (no message)" defaultValue={0} invalid fullWidth />

{/* a non-empty error implies invalid AND renders the message */}
<NumberInput label="Error (with message)" required error="Enter a value greater than 0." defaultValue={0} fullWidth />`;

const REF_CLAMP_CODE = `{/* clamp 0–10 — the increment stepper disables at 10 */}
<NumberInput label="0 – 10" defaultValue={10} min={0} max={10} hint="Try incrementing past 10." fullWidth />

{/* horizontal, clamp 1–5 — the decrement stepper disables at 1 */}
<NumberInput variant="horizontal" label="Horizontal, 1 – 5" defaultValue={1} min={1} max={5} hint="Try decrementing past 1." fullWidth />

{/* a range crossing zero — the minus sign parses fine */}
<NumberInput label="Temperature (−20 – 40 °C)" defaultValue={-5} min={-20} max={40} hint="Decrement into negatives." fullWidth />`;

const REF_STEP_CODE = `{/* step 5 — each increment adds 5 */}
<NumberInput label="Step 5" defaultValue={0} step={5} fullWidth />

{/* modifier overrides — Shift = largeStep 25, Alt = smallStep 0.25 */}
<NumberInput
  label="Step 1 · Shift 25 · Alt 0.25"
  defaultValue={50}
  step={1}
  largeStep={25}
  smallStep={0.25}
  hint="Click a stepper (or press ↑) while holding Shift or Alt."
  fullWidth
/>

{/* step="any" — free decimals, no step validation */}
<NumberInput label="Weight (kg)" defaultValue={1.234} step="any" hint='step="any" — accepts free decimals like 1.234.' fullWidth />`;

const REF_FORMAT_CODE = `{/* currency — USD */}
<NumberInput label="Price (USD)" defaultValue={19.99} step={0.01} format={{ style: "currency", currency: "USD" }} fullWidth />

{/* percent — the value is 0.25, the display is 25% */}
<NumberInput label="Rate" defaultValue={0.25} step={0.05} format={{ style: "percent" }} fullWidth />

{/* unit — kilogram */}
<NumberInput label="Weight" defaultValue={2.5} step={0.5} format={{ style: "unit", unit: "kilogram" }} fullWidth />`;

const REF_CONTROLLED_CODE = `// controlled — value + onValueChange, external buttons drive it (null = empty)
function ControlledDemo() {
  const [seats, setSeats] = React.useState<number | null>(4);
  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <NumberInput label="Seats (controlled)" value={seats} onValueChange={(v) => setSeats(v)} min={0} max={16} fullWidth />
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="secondary" size="sm" onClick={() => setSeats((s) => Math.max(0, (s ?? 0) - 1))}>−1 seat</Button>
        <Button variant="secondary" size="sm" onClick={() => setSeats((s) => Math.min(16, (s ?? 0) + 1))}>+1 seat</Button>
        <Button variant="tertiary" size="sm" onClick={() => setSeats(null)}>Clear</Button>
        <span>value: {seats === null ? "null" : seats}</span>
      </div>
    </div>
  );
}

// in a form — name + required; a hidden native input submits the numeric value
function InAFormDemo() {
  return (
    <form className="flex w-full max-w-sm flex-col gap-4" onSubmit={(e) => e.preventDefault()}>
      <NumberInput label="Tickets" name="tickets" required defaultValue={2} min={1} max={8} hint="Submitted via a hidden native input." fullWidth />
      <Button type="submit" variant="secondary" size="sm">Submit</Button>
    </form>
  );
}`;

const REF_SCROLL_FADE_CODE = `{/* default — the overflowing value clips hard at the stepper edge */}
<NumberInput aria-label="Without scroll fade" defaultValue={123456789012345} fullWidth />

{/* scrollFade — the clipped edge softens into a gradient scroll hint */}
<NumberInput aria-label="With scroll fade" scrollFade defaultValue={123456789012345} fullWidth />`;

const REF_EDGE_CODE = `{/* no fullWidth — auto-width (w-auto) */}
<NumberInput label="Auto width" defaultValue={2} />

{/* a long label wraps above the control without breaking the alignment underneath */}
<NumberInput
  label="A very long label that wraps onto multiple lines without breaking the control alignment underneath it"
  defaultValue={7}
  fullWidth
/>

{/* className is layout only — width/placement, never internals */}
<NumberInput aria-label="Narrow" defaultValue={2} className="w-28" />`;

/** Controlled demo — external buttons + a readout driving `value` / `onValueChange`. */
function ControlledDemo() {
  const [seats, setSeats] = React.useState<number | null>(4);
  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <NumberInput label="Seats (controlled)" value={seats} onValueChange={(v) => setSeats(v)} min={0} max={16} fullWidth />
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="secondary" size="sm" onClick={() => setSeats((s) => Math.max(0, (s ?? 0) - 1))}>
          −1 seat
        </Button>
        <Button variant="secondary" size="sm" onClick={() => setSeats((s) => Math.min(16, (s ?? 0) + 1))}>
          +1 seat
        </Button>
        <Button variant="tertiary" size="sm" onClick={() => setSeats(null)}>
          Clear
        </Button>
        <span className="font-sans text-sm text-fg-muted">value: {seats === null ? "null" : seats}</span>
      </div>
    </div>
  );
}

/** Form demo — `name` + `required` prove the hidden input submits the numeric value. */
function InAFormDemo() {
  const [submitted, setSubmitted] = React.useState<string | null>(null);
  return (
    <form
      className="flex w-full max-w-sm flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        const data = Object.fromEntries(new FormData(e.currentTarget));
        setSubmitted(JSON.stringify(data));
      }}
    >
      <NumberInput label="Tickets" name="tickets" required defaultValue={2} min={1} max={8} hint="Submitted via a hidden native input." fullWidth />
      <Button type="submit" variant="secondary" size="sm" className="self-start">
        Submit
      </Button>
      {submitted ? <pre className="overflow-x-auto rounded-lg border border-border bg-bg-subtle p-3 font-mono text-xs text-fg">{submitted}</pre> : null}
    </form>
  );
}

/* ---------------------------------------------------------------- slots reference */

const NI_SLOTS_CODE = `{/* leading / trailing text affixes — a unit reads better than a label suffix */}
<NumberInput label="Weight" trailing="kg" defaultValue={72} fullWidth />
<NumberInput label="Budget" leading="$" defaultValue={1500} fullWidth />

{/* a caller add-on nests INSIDE the stepper, which keeps the edge — note the square inner corner */}
<NumberInput label="Duration" trailingAddon={<InputAddon>min</InputAddon>} defaultValue={30} fullWidth />

{/* the horizontal variant puts a stepper on BOTH edges; affixes sit inside them */}
<NumberInput label="Quantity" variant="horizontal" trailing="pcs" defaultValue={3} fullWidth />`;

function NumberInputSlotsStory() {
  return (
    <ExampleBlock
      title="Slots — affixes live inside the stepper"
      description="The stepper column is a BORDERED segment, so the ordering rule keeps it outermost and lands your node inside it. That is the opposite of Select's chevron (a plain glyph, which a caller's node sits outside) — same one rule, different outcome, because one is a bordered segment and the other is not. A caller add-on nested inside the stepper keeps a square inner corner for free."
      code={NI_SLOTS_CODE}
    >
      <div className="flex w-full max-w-md flex-col gap-4">
        <NumberInput label="Weight" trailing="kg" defaultValue={72} fullWidth />
        <NumberInput label="Budget" leading="$" defaultValue={1500} fullWidth />
        <NumberInput label="Duration" trailingAddon={<InputAddon>min</InputAddon>} defaultValue={30} fullWidth />
        <NumberInput label="Quantity" variant="horizontal" trailing="pcs" defaultValue={3} fullWidth />
      </div>
    </ExampleBlock>
  );
}
export function NumberInputPage() {
  return (
    <div className="flex flex-col gap-12">
      <PageHeader
        title="Number input"
        description="A numeric field with custom stepper buttons — vertical (a stacked chevron column, the default) or horizontal (Minus/Plus flanking). Built on Base UI NumberField for parsing, clamping, Intl formatting, and press-and-hold stepping; no native browser spinners."
        importLine={'import { NumberInput } from "jenosizeui"'}
      />

      {/* ============================ KITCHEN-SINK PLAYGROUND ============================ */}
      <NumberInputPlayground />

      {/* ================================= STORIES ====================================== */}
      <Category
        title="Stories"
        description="NumberInput doing real work — the quantity and money forms it actually ships in, and how it behaves when the numbers get messy."
      />

      <ExampleBlock
        hero
        title="Cart rows"
        description="The clearest picture of what a number input is for: the quantity stepper in a cart line. Horizontal Minus/Plus at sm, clamped to what's in stock (headphones cap at 3), each row feeding a live subtotal. Remove every line to see the empty state."
        code={CART_CODE}
        align="center"
      >
        <CartRows />
      </ExampleBlock>

      <InvoicePlayground />

      {/* ============================ BEHAVIORAL (the rubric) =========================== */}
      <Category
        title="Under real-world conditions"
        description="The behaviours a variant grid never shows: what happens at the bounds, when a form rejects the number, when the field is locked, when the keyboard drives it, and when the value outgrows the box."
      />

      <ClampPlayground />
      <ValidationPlayground />
      <StatePlayground />
      <KeyboardPlayground />
      <OverflowPlayground />

      {/* =============================== REFERENCE ====================================== */}
      <Category
        title="Reference"
        description="The exhaustive matrix — every variant, size, stepper style, and state, in light AND dark. Coverage lives here so the stories above can stay focused."
      />

      <ExampleBlock
        title="Variants (stepper buttons)"
        description="vertical (default) = a stacked chevron column at the trailing edge, divided from the field; horizontal = Minus/Plus buttons flanking it with no divider. The value is left-aligned in both, and both stepper styles are ours — never the native browser spinners."
        code={REF_VARIANTS_CODE}
      >
        <div className="flex w-full max-w-sm flex-col gap-4">
          <NumberInput label="Vertical (default)" defaultValue={8} min={0} fullWidth />
          <NumberInput variant="horizontal" label="Horizontal" defaultValue={8} min={0} fullWidth />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Sizes"
        description="sm (h-9) · md (h-10, default) · lg (h-11), in both variants. Chevron-column icons bump from size-3 to size-3.5 at lg (with a thinner stroke); the horizontal stepper padding scales px-2 / px-2.5 / px-3."
        code={REF_SIZES_CODE}
      >
        <div className="flex w-full flex-wrap gap-8">
          <div className="flex w-full max-w-xs flex-col gap-4">
            {(["sm", "md", "lg"] as const).map((s) => (
              <NumberInput key={s} size={s} label={`Vertical ${s}`} defaultValue={4} fullWidth />
            ))}
          </div>
          <div className="flex w-full max-w-xs flex-col gap-4">
            {(["sm", "md", "lg"] as const).map((s) => (
              <NumberInput key={s} size={s} variant="horizontal" label={`Horizontal ${s}`} defaultValue={4} fullWidth />
            ))}
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Label, hint, tooltip & required"
        description="label renders a Field.Label; tooltip adds a help-circle trigger after it (tooltipDescription is the secondary line); hint sits under the field and hides while an error shows. required appends a brand asterisk that turns red the moment the field is invalid — hideRequiredIndicator suppresses it while keeping required semantics. Drop the label only with an aria-label."
        code={REF_LABEL_CODE}
      >
        <div className="flex w-full max-w-sm flex-col gap-4">
          <NumberInput label="Seats" hint="Between 1 and 100." defaultValue={4} fullWidth />
          <NumberInput label="Budget" tooltip="Monthly budget" tooltipDescription="The cap applied to this campaign each month." defaultValue={500} fullWidth />
          <NumberInput label="Required" required defaultValue={1} fullWidth />
          <NumberInput label="Required, invalid" required error="Enter a value greater than 0." defaultValue={0} fullWidth />
          <NumberInput label="Required, indicator hidden" required hideRequiredIndicator defaultValue={1} hint="Still required on submit." fullWidth />
          <NumberInput aria-label="Label-less quantity" defaultValue={2} fullWidth />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="States"
        description="Resting · empty · focus-within · disabled · read-only · invalid · error. Focus is a live state — click the “click me” row to widen its inset outline to 2px brand (or the error ring while invalid); nothing here auto-focuses. Disabled fades the whole control including both steppers; read-only stays readable but unsteppable."
        code={REF_STATES_CODE}
      >
        <div className="flex w-full max-w-sm flex-col gap-4">
          <NumberInput label="Default" defaultValue={3} fullWidth />
          <NumberInput label="Empty (placeholder)" placeholder="Enter amount" fullWidth />
          <div>
            <NumberInput label="Focus — click me (2px brand outline)" defaultValue={3} fullWidth />
          </div>
          <NumberInput label="Disabled" defaultValue={3} disabled fullWidth />
          <NumberInput label="Read-only" defaultValue={3} readOnly fullWidth />
          <NumberInput label="Invalid (no message)" defaultValue={0} invalid fullWidth />
          <NumberInput label="Error (with message)" required error="Enter a value greater than 0." defaultValue={0} fullWidth />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Min / max clamp"
        description="Stepping (steppers, arrow keys, wheel) clamps to the bounds; the relevant stepper disables at the limit (not-allowed cursor) and a typed out-of-range value snaps back on blur. Ranges may cross zero — the minus sign parses fine."
        code={REF_CLAMP_CODE}
      >
        <div className="flex w-full max-w-sm flex-col gap-4">
          <NumberInput label="0 – 10" defaultValue={10} min={0} max={10} hint="Try incrementing past 10." fullWidth />
          <NumberInput variant="horizontal" label="Horizontal, 1 – 5" defaultValue={1} min={1} max={5} hint="Try decrementing past 1." fullWidth />
          <NumberInput label="Temperature (−20 – 40 °C)" defaultValue={-5} min={-20} max={40} hint="Decrement into negatives." fullWidth />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Step & keyboard modifiers"
        description='step controls the increment. Hold Alt for smallStep and Shift for largeStep — on a stepper click AND on ↑/↓ — and the second field overrides both (Shift = 25, Alt = 0.25). step="any" disables step validation for free decimals.'
        code={REF_STEP_CODE}
      >
        <div className="flex w-full max-w-sm flex-col gap-4">
          <NumberInput label="Step 5" defaultValue={0} step={5} fullWidth />
          <NumberInput
            label="Step 1 · Shift 25 · Alt 0.25"
            defaultValue={50}
            step={1}
            largeStep={25}
            smallStep={0.25}
            hint="Click a stepper (or press ↑) while holding Shift or Alt."
            fullWidth
          />
          <NumberInput label="Weight (kg)" defaultValue={1.234} step="any" hint='step="any" — accepts free decimals like 1.234.' fullWidth />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Formatting"
        description="format passes Intl.NumberFormat options — currency, percent, unit, grouping. The stored value stays a plain number (0.25 renders as 25%), and parsing accepts the formatted text back."
        code={REF_FORMAT_CODE}
      >
        <div className="flex w-full max-w-sm flex-col gap-4">
          <NumberInput label="Price (USD)" defaultValue={19.99} step={0.01} format={{ style: "currency", currency: "USD" }} fullWidth />
          <NumberInput label="Rate" defaultValue={0.25} step={0.05} format={{ style: "percent" }} fullWidth />
          <NumberInput label="Weight" defaultValue={2.5} step={0.5} format={{ style: "unit", unit: "kilogram" }} fullWidth />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Controlled & in a form"
        description="Left: value + onValueChange with external buttons and a readout (null = empty). Right: name + required — a hidden native input carries the numeric value through normal form submission."
        code={REF_CONTROLLED_CODE}
      >
        <div className="flex w-full flex-wrap gap-10">
          <ControlledDemo />
          <InAFormDemo />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Scroll fade"
        description="scrollFade fades the overflowing trailing edge of a long value as a scroll hint instead of a hard clip (the border stays on the shell); focus and move the caret to see it follow. Top is the default hard clip for comparison."
        code={REF_SCROLL_FADE_CODE}
      >
        <div className="flex w-full max-w-[220px] flex-col gap-4">
          <NumberInput aria-label="Without scroll fade" defaultValue={123_456_789_012_345} fullWidth />
          <div>
            <NumberInput aria-label="With scroll fade" scrollFade defaultValue={123_456_789_012_345} fullWidth />
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Edge cases"
        description="Without fullWidth the field is auto-width (w-auto); a long label wraps above the control; className is layout-only, so it sets width/placement and never restyles internals."
        code={REF_EDGE_CODE}
      >
        <div className="flex w-full max-w-sm flex-col gap-4">
          <NumberInput label="Auto width" defaultValue={2} />
          <NumberInput
            label="A very long label that wraps onto multiple lines without breaking the control alignment underneath it"
            defaultValue={7}
            fullWidth
          />
          <NumberInput aria-label="Narrow" defaultValue={2} className="w-28" />
        </div>
      </ExampleBlock>
      <NumberInputSlotsStory />
    </div>
  );
}
