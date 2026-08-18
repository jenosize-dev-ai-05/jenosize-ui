import * as React from "react";

import {
  Button,
  ButtonUtility,
  Card,
  ColorInput,
  ColorPicker,
  Popover,
  toCss,
  type ColorFormat,
  type ColorInputSize,
  type ColorPickerValue,
  type PopoverAlign,
  type PopoverSide,
} from "../../src";
import { PaletteIcon } from "../../src/entries/icons";
import { Category } from "../ui/Category";
import { CodeBlock } from "../ui/CodeBlock";
import { ControlPanel } from "../ui/controls/ControlPanel";
import { ControlSelect } from "../ui/controls/ControlSelect";
import { ControlTextInput } from "../ui/controls/ControlTextInput";
import { ControlToggle } from "../ui/controls/ControlToggle";
import { ExampleBlock } from "../ui/ExampleBlock";
import { PageHeader } from "../ui/PageHeader";
import { StoryPlayground } from "../ui/StoryPlayground";

/** A labelled example cell inside a reference block. */
function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex w-full min-w-0 flex-col gap-2">
      <p className="font-mono text-xs text-tertiary">{label}</p>
      {children}
    </div>
  );
}

const solid = (color: string): ColorPickerValue => ({ kind: "solid", color });

/**
 * A reference cell that actually works.
 *
 * A grid of `value={solid("#7f56d9")} onValueChange={() => {}}` renders a field that LOOKS live and
 * does nothing — the popover opens, the plane drags, and the value snaps back on every frame. A
 * reference block is the page's proof that a prop combination behaves, so each cell owns its own
 * state; the shown source keeps the idiomatic `value` / `setValue` pair, which is the same statement
 * one level up.
 */
function LiveColorInput({ initial = "#7f56d9", ...rest }: { initial?: string } & Omit<React.ComponentProps<typeof ColorInput>, "value" | "onValueChange">) {
  const [value, setValue] = React.useState<ColorPickerValue>(solid(initial));
  return <ColorInput {...rest} value={value} onValueChange={setValue} />;
}

/* ─────────────────────────────────────────────────────────────────────── page */

export function ColorInputPage() {
  return (
    <div className="flex flex-col gap-16">
      <PageHeader
        title="ColorInput"
        description="The colour field: a Field-family bar whose trigger is a swatch and the current value, with ColorPicker's panel in a Popover behind it. It owes the whole frame contract every other field owes — label, tooltip, hint, required, invalid, error, disabled, fullWidth — and adds the one decision the panel cannot make for itself: when a change reaches you."
        importLine='import { ColorInput } from "jenosize-ui"'
      />

      <KitchenSink />

      <section className="flex flex-col gap-10">
        <Category
          title="Stories"
          description="The field doing its actual job — several in a row on one screen, the two commit modes side by side, and the case where the bar is not the shape you want."
        />
        <ChartSeriesStory />
        <ConfirmStory />
        <CustomTriggerStory />
        <FormStory />
      </section>

      <section className="flex flex-col gap-10">
        <Category
          divider="bottom"
          title="Reference"
          description="Every size, every frame state, both slot pairs, both width modes and the copy layer. Toggle the theme on each block — all of it is owed in light AND dark."
        />
        <SizesReference />
        <StatesReference />
        <SlotsReference />
        <WidthReference />
        <LabelsReference />
      </section>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────── kitchen sink */

const FORMAT_SETS = {
  all: undefined,
  "hex only": ["hex"] as const,
  "hex + rgb": ["hex", "rgb"] as const,
} satisfies Record<string, readonly ColorFormat[] | undefined>;

type FormatKey = keyof typeof FORMAT_SETS;

/* Hand-written source, 1:1 with the live table above — two tables rather than a serializer keeps the
 * shown code adjacent to the rendered config, which is what stops the two drifting (AGENTS §9 rule
 * (b), the half a static gate cannot prove). */
const FORMAT_SOURCE: Record<FormatKey, string | undefined> = {
  all: undefined,
  "hex only": `["hex"]`,
  "hex + rgb": `["hex", "rgb"]`,
};

const SAVED = ["#7f56d9", "#f04438", "#12b76a", "#f79009", "#0ba5ec"];
const SAVED_SOURCE = `["#7f56d9", "#f04438", "#12b76a", "#f79009", "#0ba5ec"]`;

interface SinkState {
  size: ColorInputSize;
  commit: "instant" | "confirm";
  formats: FormatKey;
  alpha: boolean;
  eyedropper: boolean;
  saved: boolean;
  side: PopoverSide;
  align: PopoverAlign;
  label: string;
  placeholder: string;
  hint: boolean;
  tooltip: boolean;
  required: boolean;
  error: boolean;
  disabled: boolean;
  fullWidth: boolean;
  color: string;
}

const HINT = "Used for links and the primary button.";
const TOOLTIP = "Where does this colour show up?";
const TOOLTIP_DESCRIPTION = "Links, the primary button, and the focus ring.";
const ERROR = "Pick something legible on white.";

function buildColorInputCode(s: SinkState) {
  const formats = FORMAT_SOURCE[s.formats];
  const lines = [
    "<ColorInput",
    `  label="${s.label}"`,
    `  value={{ kind: "solid", color: "${s.color}" }}`,
    "  onValueChange={setValue}",
    ...(s.size === "md" ? [] : [`  size="${s.size}"`]),
    ...(s.commit === "instant" ? [] : [`  commit="${s.commit}"`]),
    ...(s.placeholder === "" ? [] : [`  placeholder="${s.placeholder}"`]),
    ...(s.side === "bottom" ? [] : [`  side="${s.side}"`]),
    ...(s.align === "start" ? [] : [`  align="${s.align}"`]),
    ...(formats ? [`  formats={${formats}}`] : []),
    ...(s.alpha ? [] : ["  alpha={false}"]),
    ...(s.eyedropper ? [] : ["  eyedropper={false}"]),
    ...(s.saved ? [`  swatches={${SAVED_SOURCE}}`, "  onAddSwatch={(color) => setSaved((c) => [...c, color])}"] : []),
    ...(s.hint ? [`  hint="${HINT}"`] : []),
    ...(s.tooltip ? [`  tooltip="${TOOLTIP}"`, `  tooltipDescription="${TOOLTIP_DESCRIPTION}"`] : []),
    ...(s.required ? ["  required"] : []),
    ...(s.error ? [`  error="${ERROR}"`] : []),
    ...(s.disabled ? ["  disabled"] : []),
    ...(s.fullWidth ? [] : ["  fullWidth={false}"]),
    "/>",
  ];
  return lines.join("\n");
}

function KitchenSink() {
  const [value, setValue] = React.useState<ColorPickerValue>(solid("#7f56d9"));
  const [size, setSize] = React.useState<ColorInputSize>("md");
  const [commit, setCommit] = React.useState<"instant" | "confirm">("instant");
  const [formats, setFormats] = React.useState<FormatKey>("all");
  const [alpha, setAlpha] = React.useState(true);
  const [eyedropper, setEyedropper] = React.useState(true);
  const [saved, setSaved] = React.useState(true);
  const [side, setSide] = React.useState<PopoverSide>("bottom");
  const [align, setAlign] = React.useState<PopoverAlign>("start");
  const [label, setLabel] = React.useState("Brand color");
  const [placeholder, setPlaceholder] = React.useState("");
  const [hint, setHint] = React.useState(false);
  const [tooltip, setTooltip] = React.useState(false);
  const [required, setRequired] = React.useState(false);
  const [error, setError] = React.useState(false);
  const [disabled, setDisabled] = React.useState(false);
  const [fullWidth, setFullWidth] = React.useState(true);

  const color = value.kind === "solid" ? value.color : toCss(value);
  const state: SinkState = {
    size,
    commit,
    formats,
    alpha,
    eyedropper,
    saved,
    side,
    align,
    label,
    placeholder,
    hint,
    tooltip,
    required,
    error,
    disabled,
    fullWidth,
    color,
  };

  return (
    <section className="flex flex-col gap-4">
      <Category
        divider="bottom"
        title="Playground"
        description="Every prop, live. The frame row is the contract every Field control shares; the panel row is passed straight through to ColorPicker behind the trigger. Open the popover to see side/align and the panel props take effect — a screenshot of this page can never show them, because a baseline shoots the page at rest."
      />
      <Card variant="outlined" padding="lg" className="flex flex-col gap-6">
        <ControlPanel columns={4}>
          <ControlSelect label="Size" value={size} options={["sm", "md", "lg"] as const} onChange={setSize} />
          <ControlSelect
            label="Commit"
            value={commit}
            options={["instant", "confirm"] as const}
            onChange={setCommit}
            hint="confirm stages a draft behind Cancel/Apply."
          />
          <ControlSelect label="Side" value={side} options={["top", "right", "bottom", "left"] as const} onChange={setSide} />
          <ControlSelect label="Align" value={align} options={["start", "center", "end"] as const} onChange={setAlign} />

          <ControlSelect
            label="Formats"
            value={formats}
            options={Object.keys(FORMAT_SETS) as FormatKey[]}
            onChange={setFormats}
            hint="One entry renders a static label — one option is not a choice."
          />
          <ControlToggle label="Alpha" checked={alpha} onChange={setAlpha} hint="Drops the rail AND the opacity segment together." />
          <ControlToggle label="Eyedropper" checked={eyedropper} onChange={setEyedropper} />
          <ControlToggle label="Saved swatches" checked={saved} onChange={setSaved} hint="Persistence is the caller's — it is a cookie." />

          <ControlTextInput label="Label" value={label} onChange={setLabel} />
          <ControlTextInput label="Placeholder" value={placeholder} onChange={setPlaceholder} placeholder="Select color" />
          <ControlToggle label="Hint" checked={hint} onChange={setHint} />
          <ControlToggle label="Tooltip" checked={tooltip} onChange={setTooltip} />

          <ControlToggle label="Required" checked={required} onChange={setRequired} />
          <ControlToggle label="Error" checked={error} onChange={setError} hint="A non-empty error implies invalid, and hides the hint." />
          <ControlToggle label="Disabled" checked={disabled} onChange={setDisabled} />
          <ControlToggle label="Full width" checked={fullWidth} onChange={setFullWidth} hint="Bound the field with a width in className instead." />
        </ControlPanel>

        <div className="flex flex-wrap items-start gap-8">
          <div className="w-80 max-w-full">
            <ColorInput
              label={label}
              value={value}
              onValueChange={setValue}
              size={size}
              commit={commit}
              placeholder={placeholder === "" ? undefined : placeholder}
              side={side}
              align={align}
              formats={FORMAT_SETS[formats]}
              alpha={alpha}
              eyedropper={eyedropper}
              swatches={saved ? SAVED : undefined}
              onAddSwatch={saved ? () => {} : undefined}
              hint={hint ? HINT : undefined}
              tooltip={tooltip ? TOOLTIP : undefined}
              tooltipDescription={tooltip ? TOOLTIP_DESCRIPTION : undefined}
              required={required}
              error={error ? ERROR : undefined}
              disabled={disabled}
              fullWidth={fullWidth}
            />
          </div>
          <div className="flex flex-col gap-2">
            <p className="font-mono text-xs text-tertiary">toCss(value)</p>
            <p className="font-mono text-sm text-primary">{toCss(value)}</p>
          </div>
        </div>
      </Card>
      <CodeBlock code={buildColorInputCode(state)} />
    </section>
  );
}

/* ───────────────────────────────────────────────────────────────── the stories */

const SERIES = [
  { key: "Revenue", initial: "#7f56d9" },
  { key: "Costs", initial: "#f04438" },
  { key: "Margin", initial: "#12b76a" },
] as const;

const SERIES_CODE = `{/* hold the UNION, and cross to a string only where you paint. Storing toCss(v) and
    reading it back through { kind: "solid", color } would narrow the value: a gradient
    would be committed into the SOLID member and the tab would snap back on reopen. */}
const [colors, setColors] = React.useState({
  Revenue: { kind: "solid", color: "#7f56d9" },
  Costs: { kind: "solid", color: "#f04438" },
  Margin: { kind: "solid", color: "#12b76a" },
});

{/* one bounded field per series — fullWidth={false} plus a width, because these sit
    inline in a row rather than filling a form column */}
{["Revenue", "Costs", "Margin"].map((key) => (
  <div key={key} className="flex items-center gap-3">
    <ColorInput
      label={key}
      fullWidth={false}
      size="sm"
      className="w-44"
      value={colors[key]}
      onValueChange={(v) => setColors((c) => ({ ...c, [key]: v }))}
    />
    <div className="mt-6 h-6 flex-1 rounded-sm" style={{ background: toCss(colors[key]) }} />
  </div>
))}`;

function ChartSeriesStory() {
  const [colors, setColors] = React.useState<Record<string, ColorPickerValue>>(() => Object.fromEntries(SERIES.map((s) => [s.key, solid(s.initial)])));

  return (
    <ExampleBlock
      hero
      title="Assigning a chart's series colours"
      description="Three fields on one screen, each bounded rather than filling its column. This is where `fullWidth={false}` earns its keep — in a flex row a filled field would take the whole width, and a flat `min-w-*` would let it shrink BELOW its own content instead of flooring it. Each field holds the union and calls `toCss` only at the paint site."
      code={SERIES_CODE}
    >
      <div className="flex w-full max-w-xl flex-col gap-4">
        {SERIES.map((series) => {
          const value = colors[series.key] ?? solid(series.initial);
          return (
            <div key={series.key} className="flex items-center gap-3">
              <ColorInput
                label={series.key}
                fullWidth={false}
                size="sm"
                className="w-44"
                value={value}
                onValueChange={(v) => setColors((c) => ({ ...c, [series.key]: v }))}
              />
              <div className="mt-6 h-6 flex-1 rounded-sm" style={{ background: toCss(value) }} />
            </div>
          );
        })}
      </div>
    </ExampleBlock>
  );
}

const CONFIRM_CODE = `{/* "confirm" stages a draft and renders Cancel/Apply. Esc and an outside press are
    Cancel too — the draft is re-seeded from the value on EVERY open, so discarding
    needs no callback and nothing is silently committed on dismissal. */}
<ColorInput label="Brand color" value={value} onValueChange={setValue} commit="confirm" />`;

function ConfirmStory() {
  const [instant, setInstant] = React.useState<ColorPickerValue>(solid("#7f56d9"));
  const [confirmed, setConfirmed] = React.useState<ColorPickerValue>(solid("#7f56d9"));

  return (
    <ExampleBlock
      title="Instant, or staged behind Apply"
      description="Open both, drag, then press Escape. The left one has already committed every frame; the right one throws the draft away and reopens on the value it had. One union rather than a `staged` boolean: the “neither” state gets a name and the default is a real member. There is no `onValueCommit` — it would be dead under `confirm`, where Apply IS the commit."
      code={CONFIRM_CODE}
    >
      <div className="grid w-full gap-6 sm:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-2">
          <ColorInput label="Instant" value={instant} onValueChange={setInstant} />
          <p className="font-mono text-xs text-tertiary">{toCss(instant)}</p>
        </div>
        <div className="flex min-w-0 flex-col gap-2">
          <ColorInput label="Confirm" commit="confirm" value={confirmed} onValueChange={setConfirmed} />
          <p className="font-mono text-xs text-tertiary">{toCss(confirmed)}</p>
        </div>
      </div>
    </ExampleBlock>
  );
}

const TRIGGER_CODE = `{/* the bar */}
<ColorInput label="Brand color" value={value} onValueChange={setValue} />

{/* not the bar — there is no \`trigger\` prop, deliberately. Staging is the picker's
    concern; the trigger is yours, so you compose <Popover trigger> + the panel.
    padding="none" is REQUIRED here: the popover body is a real scroll container,
    so the panel's full-bleed rows have no gutter to fight. */}
<Popover
  trigger={<ButtonUtility icon={<PaletteIcon />} aria-label="Pick a color" />}
  padding="none"
  size="panel"
>
  <ColorPicker value={value} onValueChange={setValue} />
</Popover>`;

function CustomTriggerStory() {
  const [value, setValue] = React.useState<ColorPickerValue>(solid("#7f56d9"));
  const [size, setSize] = React.useState<ColorInputSize>("md");

  return (
    <StoryPlayground
      title="When the bar is not the shape you want"
      description="ColorInput IS the composed answer — a field, a swatch-and-value trigger, and the panel in a Popover. When you need a different trigger, do not reach for a `trigger` prop; compose one. Both of these drive the same value."
      controls={<ControlSelect label="Size" value={size} options={["sm", "md", "lg"] as const} onChange={setSize} />}
      preview={
        <div className="flex w-full flex-col items-start gap-4">
          <ColorInput label="Brand color" size={size} value={value} onValueChange={setValue} />
          <div className="flex items-center gap-3">
            <Popover trigger={<ButtonUtility icon={<PaletteIcon />} aria-label="Pick a color" />} padding="none" size="panel">
              <ColorPicker value={value} onValueChange={setValue} />
            </Popover>
            <Popover
              trigger={
                <Button variant="secondary" size={size}>
                  Pick a color
                </Button>
              }
              padding="none"
              size="panel"
            >
              <ColorPicker value={value} onValueChange={setValue} />
            </Popover>
          </div>
        </div>
      }
      footer={<CodeBlock code={TRIGGER_CODE} />}
    />
  );
}

const FORM_CODE = `{/* the form layer's binding. The FIELD holds a CSS string — toCss/parseCss are the
    boundary, so \`required\` and the rest of the string rules work unchanged and the
    value serialises straight into your payload. */}
const [form, Form] = useForm({ defaultValues: { accent: "" } });

<Form onSubmit={(values) => save(values)}>
  <Form.ColorInput name="accent" label="Accent color" validate={{ required: true }} />
  <Form.Submit>Save</Form.Submit>
</Form>;`;

function FormStory() {
  const [value, setValue] = React.useState<ColorPickerValue>(solid(""));
  const [submitted, setSubmitted] = React.useState<string | null>(null);
  // The real form layer's default `mode` is `onSubmit`, so an untouched field is NOT invalid — it has
  // not been judged yet. Tracking the ATTEMPT separately is what keeps that true here: deriving the
  // error from "empty" alone would paint the field red at rest, which is the one state a required
  // field must not open in.
  const [attempted, setAttempted] = React.useState(false);
  const css = value.kind === "solid" && value.color === "" ? "" : toCss(value);

  return (
    <ExampleBlock
      title="Inside a form, the value is a string"
      description="`Form.ColorInput` holds the CSS string rather than the union, because that is what a payload carries and what `required` can already judge. Press Save with nothing picked to see the frame's error; pick a colour and press it again."
      code={FORM_CODE}
    >
      <form
        className="flex w-full max-w-sm flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          setAttempted(true);
          setSubmitted(css === "" ? null : css);
        }}
      >
        <ColorInput
          label="Accent color"
          required
          value={value}
          onValueChange={setValue}
          error={attempted && css === "" ? "Accent color is required" : undefined}
          hint="Stored as a CSS string."
        />
        <div className="flex items-center gap-3">
          <Button type="submit" size="sm">
            Save
          </Button>
          <p className="font-mono text-xs text-tertiary">{submitted == null ? "not submitted" : `{ accent: "${submitted}" }`}</p>
        </div>
      </form>
    </ExampleBlock>
  );
}

/* ─────────────────────────────────────────────────────────────────── reference */

function SizesReference() {
  return (
    <ExampleBlock
      title="Sizes"
      description="The bar ladder every Field control shares — sm (h-9) · md (h-10, default) · lg (h-11)."
      code={`<ColorInput label="Brand color" size="sm" value={value} onValueChange={setValue} />

<ColorInput label="Brand color" size="md" value={value} onValueChange={setValue} />

<ColorInput label="Brand color" size="lg" value={value} onValueChange={setValue} />`}
    >
      <div className="grid w-full gap-6 sm:grid-cols-3">
        {(["sm", "md", "lg"] as const).map((size) => (
          <Row key={size} label={size}>
            <LiveColorInput label="Brand color" size={size} />
          </Row>
        ))}
      </div>
    </ExampleBlock>
  );
}

function StatesReference() {
  return (
    <ExampleBlock
      title="Every state"
      description="The whole frame contract: hint, tooltip, required, invalid with a message, and disabled. Hover and focus-visible are live on the bars themselves."
      code={`{/* the resting bar */}
<ColorInput label="Brand color" value={value} onValueChange={setValue} />

{/* with a hint under it */}
<ColorInput label="Brand color" hint="Used for links and the primary button." value={value} onValueChange={setValue} />

{/* a help-circle after the label, with an optional second line */}
<ColorInput
  label="Brand color"
  tooltip="Where does this colour show up?"
  tooltipDescription="Links, the primary button, and the focus ring."
  value={value}
  onValueChange={setValue}
/>

{/* required — the asterisk is visible, and the requirement also travels in the accessible name,
    because aria-required is illegal on role="button" */}
<ColorInput label="Brand color" required value={value} onValueChange={setValue} />

{/* a non-empty error IMPLIES invalid, and hides the hint */}
<ColorInput label="Brand color" hint="Used for links." error="Pick something legible on white." value={value} onValueChange={setValue} />

{/* disabled — the popover cannot open */}
<ColorInput label="Brand color" disabled value={value} onValueChange={setValue} />

{/* nothing picked yet — the placeholder, not a swatch of black */}
<ColorInput label="Brand color" value={{ kind: "solid", color: "" }} onValueChange={setValue} />`}
    >
      <div className="grid w-full gap-6 sm:grid-cols-2 xl:grid-cols-3">
        <Row label="default">
          <LiveColorInput label="Brand color" />
        </Row>
        <Row label="hint">
          <LiveColorInput label="Brand color" hint={HINT} />
        </Row>
        <Row label="tooltip">
          <LiveColorInput label="Brand color" tooltip={TOOLTIP} tooltipDescription={TOOLTIP_DESCRIPTION} />
        </Row>
        <Row label="required">
          <LiveColorInput label="Brand color" required />
        </Row>
        <Row label="invalid">
          <LiveColorInput label="Brand color" hint="Used for links." error={ERROR} initial="#fff59d" />
        </Row>
        <Row label="disabled">
          <LiveColorInput label="Brand color" disabled />
        </Row>
        <Row label="placeholder">
          <LiveColorInput label="Brand color" initial="" />
        </Row>
      </div>
    </ExampleBlock>
  );
}

function SlotsReference() {
  return (
    <ExampleBlock
      title="Slots & add-ons"
      description="`leading` / `trailing` take a NODE (an icon) or a STRING (a muted affix); `leadingAddon` / `trailingAddon` are bordered, interactive segments flush to the edge. The swatch and the value in the trigger are the component's OWN chrome, not slots — they are aria-hidden and aria-labelled respectively, and they do not go through <Slot>."
      code={`{/* an icon in the start slot */}
<ColorInput label="Brand color" leading={<PaletteIcon />} value={value} onValueChange={setValue} />

{/* a string renders as a muted affix, not an icon */}
<ColorInput label="Brand color" trailing="hex" value={value} onValueChange={setValue} />

{/* a bordered, interactive segment flush to the end edge */}
<ColorInput
  label="Brand color"
  trailingAddon={<Button seamless variant="secondary">Reset</Button>}
  value={value}
  onValueChange={setValue}
/>`}
    >
      <div className="grid w-full gap-6 sm:grid-cols-2 xl:grid-cols-3">
        <Row label="leading (node)">
          <LiveColorInput label="Brand color" leading={<PaletteIcon />} />
        </Row>
        <Row label="trailing (string)">
          <LiveColorInput label="Brand color" trailing="hex" />
        </Row>
        <Row label="trailingAddon">
          <LiveColorInput
            label="Brand color"
            trailingAddon={
              <Button seamless variant="secondary">
                Reset
              </Button>
            }
          />
        </Row>
      </div>
    </ExampleBlock>
  );
}

function WidthReference() {
  return (
    <ExampleBlock
      title="Width — the column's, and it fills by default"
      description="`fullWidth` defaults to true, and it is only ever observable where the parent would let the column shrink-to-fit — a flex row, a grid cell. To BOUND a field, put a width in `className`; `fullWidth={false}` is the opt-out for the toolbar case, several fields inline in one row. Never give the column a flat `min-w-*` — a flex item is already floored at min-content, and an explicit min-width REPLACES that floor."
      code={`{/* fills its column — the default */}
<ColorInput label="Brand color" value={value} onValueChange={setValue} />

{/* bounded: a width in className, which is layout-only and merges via cn() */}
<ColorInput label="Brand color" className="w-56" value={value} onValueChange={setValue} />

{/* several fields inline in one row — the toolbar case */}
<div className="flex items-end gap-3">
  <ColorInput label="Fill" fullWidth={false} className="w-40" value={fill} onValueChange={setFill} />
  <ColorInput label="Stroke" fullWidth={false} className="w-40" value={stroke} onValueChange={setStroke} />
</div>`}
    >
      <div className="flex w-full flex-col gap-6">
        <Row label="fullWidth (default) — in a flex row">
          <div className="flex w-full gap-3">
            <LiveColorInput label="Brand color" />
          </div>
        </Row>
        <Row label='bounded — className="w-56"'>
          <div className="flex w-full gap-3">
            <LiveColorInput label="Brand color" className="w-56" />
          </div>
        </Row>
        <Row label="fullWidth={false} — a toolbar row">
          <div className="flex items-end gap-3">
            <LiveColorInput label="Fill" fullWidth={false} className="w-40" />
            <LiveColorInput label="Stroke" fullWidth={false} className="w-40" initial="#f04438" />
          </div>
        </Row>
      </div>
    </ExampleBlock>
  );
}

function LabelsReference() {
  return (
    <ExampleBlock
      title="Copy — the `labels` cascade"
      description="Every string the field authors but the caller never passes in reaches you in two layers that compose: an app-wide <JenosizeUIProvider labels={{ colorPicker: … }}> and a per-instance `labels`, which wins because it is the more specific statement. The scope is `colorPicker` — one panel, one scope, so translating the field and translating the panel behind it is one job. Per-instance CONTENT is not a label and still wins: `placeholder` stays a prop."
      code={`{/* app-wide — the same cascade src/form/messages.tsx has shipped from the start */}
<JenosizeUIProvider labels={{ colorPicker: { placeholder: "เลือกสี", apply: "ตกลง", cancel: "ยกเลิก" } }}>
  <ColorInput label="สีแบรนด์" commit="confirm" value={value} onValueChange={setValue} />
</JenosizeUIProvider>

{/* per instance — wins over the provider */}
<ColorInput
  label="สีแบรนด์"
  labels={{ placeholder: "เลือกสี", apply: "ตกลง", cancel: "ยกเลิก" }}
  commit="confirm"
  value={value}
  onValueChange={setValue}
/>`}
    >
      <div className="grid w-full gap-6 sm:grid-cols-2">
        <Row label="default copy">
          <LiveColorInput label="Brand color" commit="confirm" initial="" />
        </Row>
        <Row label="labels overridden">
          <LiveColorInput label="สีแบรนด์" commit="confirm" labels={{ placeholder: "เลือกสี", apply: "ตกลง", cancel: "ยกเลิก" }} initial="" />
        </Row>
      </div>
    </ExampleBlock>
  );
}
