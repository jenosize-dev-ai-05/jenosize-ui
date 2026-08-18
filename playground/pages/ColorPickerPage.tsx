import * as React from "react";

import {
  Badge,
  Button,
  Card,
  ColorInput,
  ColorPalettePicker,
  ColorPicker,
  ColorSlider,
  ColorSwatchPicker,
  GradientPicker,
  InlineBanner,
  Popover,
  toCss,
  token,
  type ColorFormat,
  type ColorPickMeta,
  type ColorPickerProps,
  type ColorPickerValue,
  type ColorSwatch,
  type ColorToken,
  type GradientPickerProps,
  type GradientSwatch,
  type GradientType,
  type GradientValue,
} from "../../src";
import { Category } from "../ui/Category";
import { CodeBlock } from "../ui/CodeBlock";
import { ControlPanel } from "../ui/controls/ControlPanel";
import { ControlSelect } from "../ui/controls/ControlSelect";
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

const GRADIENT = {
  kind: "gradient",
  type: "linear",
  angle: 90,
  stops: [
    { color: "#7f56d9", offset: 0 },
    { color: "#f04438", offset: 1 },
  ],
} as const satisfies ColorPickerValue;

/**
 * A reference cell that owns its own value.
 *
 * Both pickers are CONTROLLED, so `onValueChange={() => {}}` beside a frozen `value` renders a
 * panel that looks live and discards every edit. The mode strip is where that shows first, because
 * the active tab reads straight off `value.kind` while the plane and both rails keep HSVA locally —
 * so the thumbs move, the value never lands, and only the Gradient tab looks broken. State is per
 * CELL rather than per block: a reference matrix is a set of independent statements, and one cell
 * switching to Gradient must not drag its neighbours with it.
 */
function LivePicker({ initial = "#7f56d9", ...props }: { initial?: string } & Omit<ColorPickerProps, "value" | "onValueChange">) {
  const [value, setValue] = React.useState<ColorPickerValue>(solid(initial));
  return <ColorPicker value={value} onValueChange={setValue} {...props} />;
}

/** The same, for the gradient body — `type` seeds the cell, the panel's own dropdown then owns it. */
function LiveGradient({ type, ...props }: { type: GradientType } & Omit<GradientPickerProps, "value" | "onValueChange">) {
  const [value, setValue] = React.useState<GradientValue>({ ...GRADIENT, type });
  return <GradientPicker value={value} onValueChange={setValue} {...props} />;
}

/* ─────────────────────────────────────────────────────────────────────── page */

export function ColorPickerPage() {
  return (
    <div className="flex flex-col gap-16">
      <PageHeader
        title="ColorPicker"
        description="The panel, and the four bodies it is built from. It draws no surface and holds no draft — a Popover or a Card gives it a box. The value is a discriminated union rather than a CSS string, so a gradient's stops survive a reopen instead of being re-serialized into the caller's file. The Field-family bar that stages this panel is its own component: see ColorInput."
        importLine='import { ColorPicker } from "jenosize-ui"'
      />

      <KitchenSink />

      <section className="flex flex-col gap-10">
        <Category
          title="Stories"
          description="The component doing its actual job first — the theme editor it ships for, the design-system tokens it offers as swatches, and the saved palette it hands back to your server — then the five behaviours a variant grid can never show, each of which is a defect this build was designed around."
        />
        <ThemeEditorStory />
        <TokenSwatchStory />
        <ServerPaletteStory />
        <BlackCornerStory />
        <TypingStory />
        <AlphaOverContentStory />
        <BadValueStory />
        <UnresolvableSwatchStory />
      </section>

      <section className="flex flex-col gap-10">
        <Category
          title="The family"
          description="Four siblings, each worth having alone. They share the value row, the swatch recipe and the track — only the body differs. The fifth, ColorInput, has its own page: it is a Field control first, and owes the whole frame contract."
        />
        <GradientStory />
        <FadeToTransparentStory />
        <SavedGradientStory />
        <SwatchPickerStory />
        <PalettePickerStory />
        <SliderStory />
      </section>

      <section className="flex flex-col gap-10">
        <Category
          divider="bottom"
          title="Reference"
          description="Every format, every gradient type, both swatch sizes, both hosts, and the empty palette. Toggle the theme on each block — all of it is owed in light AND dark."
        />
        <FormatsReference />
        <GradientTypesReference />
        <HostsReference />
        <EdgesReference />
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

/* Hand-written source, 1:1 with the live table above. Two tables rather than a serializer keeps the
 * shown code adjacent to the rendered config, which is what stops the two drifting (AGENTS §9 rule
 * (b) — the half a static gate cannot prove). */
const FORMAT_SOURCE: Record<FormatKey, string | undefined> = {
  all: undefined,
  "hex only": `["hex"]`,
  "hex + rgb": `["hex", "rgb"]`,
};

const SAVED = ["#7f56d9", "#f04438", "#12b76a", "#f79009", "#0ba5ec"];

function buildColorPickerCode(state: {
  formats: FormatKey;
  alpha: boolean;
  eyedropper: boolean;
  saved: readonly string[] | undefined;
  savedGradients: readonly GradientSwatch[] | undefined;
  value: ColorPickerValue;
}) {
  const formats = FORMAT_SOURCE[state.formats];
  const lines = [
    "<ColorPicker",
    // The whole VALUE, not `color` — the strip switches it to a gradient, and a code block that kept
    // printing `{ kind: "solid" }` under a gradient preview would be the drift rule (b) exists for.
    ...(state.value.kind === "solid"
      ? [`  value={{ kind: "solid", color: "${state.value.color}" }}`]
      : [
          `  value={{ kind: "gradient", type: "${state.value.type}", angle: ${state.value.angle}, stops: [`,
          ...state.value.stops.map((stop) => `    { color: "${stop.color}", offset: ${stop.offset} },`),
          "  ] }}",
        ]),
    "  onValueChange={setValue}",
    ...(formats ? [`  formats={${formats}}`] : []),
    ...(state.alpha ? [] : ["  alpha={false}"]),
    ...(state.eyedropper ? [] : ["  eyedropper={false}"]),
    // Serialized from the SAME array the preview renders, so pressing Add moves both.
    ...(state.saved
      ? [`  swatches={[${state.saved.map((c) => `"${c}"`).join(", ")}]}`, "  onAddSwatch={(color) => setSaved((s) => (s.includes(color) ? s : [...s, color]))}"]
      : []),
    // The SECOND list, on its own prop — a ramp is a whole value, not a colour. Broken across lines
    // rather than serialized flat: one swatch on one line is ~155 characters, which is a horizontal
    // scrollbar in the code block and unreadable in the copy.
    ...(state.savedGradients
      ? [
          "  gradientSwatches={[",
          ...state.savedGradients.flatMap((s) => [
            "    {",
            ...(s.label === undefined ? [] : [`      label: "${s.label}",`]),
            `      gradient: { kind: "gradient", type: "${s.gradient.type}", angle: ${s.gradient.angle}, stops: [`,
            ...s.gradient.stops.map((stop) => `        { color: "${stop.color}", offset: ${stop.offset} },`),
            "      ] },",
            "    },",
          ]),
          "  ]}",
          "  onAddGradientSwatch={(gradient) => setSavedGradients((s) => [...s, { gradient }])}",
        ]
      : []),
    "/>",
  ];
  // The panel draws no box — the recipe a reader will copy is the Card that gives it one.
  return `<Card padding="none" className="w-80">\n  ${lines.join("\n  ")}\n</Card>`;
}

function KitchenSink() {
  const [value, setValue] = React.useState<ColorPickerValue>(solid("#7f56d9"));
  const [formats, setFormats] = React.useState<FormatKey>("all");
  const [alpha, setAlpha] = React.useState(true);
  const [eyedropper, setEyedropper] = React.useState(true);
  const [showSaved, setShowSaved] = React.useState(true);
  // The palette is the CALLER's state — that is the whole point of the prop pair, so the demo holds
  // it for real rather than no-op-ing Add.
  const [saved, setSaved] = React.useState<readonly string[]>(SAVED);
  // The gradient list is the SECOND one and it lives on its own prop, so it needs its own state —
  // that IS the point being demonstrated. Switch the strip to Gradient to reach it. TWO of the three
  // the story shows: a saved gradient serializes to nine lines, and the sink's snippet is the first
  // code on the page.
  const [savedGradients, setSavedGradients] = React.useState<readonly GradientSwatch[]>(SAVED_GRADIENTS.slice(0, 2));

  const color = value.kind === "solid" ? value.color : toCss(value);

  return (
    <section className="flex flex-col gap-4">
      <Category
        divider="bottom"
        title="Playground"
        description="Every prop, live. Drag the plane and both rails; type into the value field and watch the thumbs stay put. One format entry is not a choice, so the segmented row renders a static label instead. Press Add to save the current colour — persistence is the caller's, a cookie rather than localStorage. Switch the strip to Gradient for the SECOND saved list: `gradientSwatches` is its own prop, because a saved gradient is a whole value rather than a colour, and its chip is a bar rather than a dot. The eyedropper renders only where the browser has the API — Chromium today — so it is simply absent in Safari and Firefox rather than present and disabled."
      />
      <Card variant="outlined" padding="lg" className="flex flex-col gap-6">
        <ControlPanel columns={4}>
          <ControlSelect
            label="Formats"
            value={formats}
            options={Object.keys(FORMAT_SETS) as FormatKey[]}
            onChange={setFormats}
            hint="One entry renders a static label."
          />
          <ControlToggle label="Alpha" checked={alpha} onChange={setAlpha} hint="Drops the rail AND the opacity segment together." />
          <ControlToggle label="Eyedropper" checked={eyedropper} onChange={setEyedropper} />
          <ControlToggle label="Saved swatches" checked={showSaved} onChange={setShowSaved} hint="Two lists: colours on Solid, gradients on Gradient." />
        </ControlPanel>

        <div className="flex flex-wrap items-start gap-6">
          <Card padding="none" className="w-80">
            <ColorPicker
              value={value}
              onValueChange={setValue}
              formats={FORMAT_SETS[formats]}
              alpha={alpha}
              eyedropper={eyedropper}
              swatches={showSaved ? saved : undefined}
              onAddSwatch={(color) => setSaved((s) => (s.includes(color) ? s : [...s, color]))}
              gradientSwatches={showSaved ? savedGradients : undefined}
              onAddGradientSwatch={(gradient) =>
                setSavedGradients((s) => (s.some((x) => toCss(x.gradient) === toCss(gradient)) ? s : [...s, { gradient, label: toCss(gradient) }]))
              }
            />
          </Card>
          <div className="flex flex-col gap-2">
            <p className="font-mono text-xs text-tertiary">value</p>
            <Badge color="neutral">{color}</Badge>
          </div>
        </div>
      </Card>
      <CodeBlock
        code={buildColorPickerCode({
          formats,
          alpha,
          eyedropper,
          saved: showSaved ? saved : undefined,
          savedGradients: showSaved ? savedGradients : undefined,
          value,
        })}
      />
    </section>
  );
}

/* ───────────────────────────────────────────────────────────────── the stories */

/* ─────────────────────────────────────────── token swatches ─────────────────────────────────── */

/* ONE source table drives both the rendered picker and the shown snippet, because the two spell a
 * house colour differently: `token("brand-600")` is what a reader copies, `var(--color-brand-600)` is
 * what it resolves to, and printing the resolved value would teach the wrong thing. The BarChartPage
 * pattern, for the same reason — a hand-written `var(--color-…)` fails silently, so the checked
 * `token()` call is the only spelling worth putting in front of a reader.
 *
 * A `ColorToken` for ours, a raw string for the app's own: `--brand-hero` is not in our union and no
 * union of ours could enumerate it, which is exactly why `ColorSwatch.color` stays `string`. */
const TOKEN_SPEC: readonly (readonly [ColorToken | `var(--${string})`, string])[] = [
  ["brand-600", "Brand"],
  ["utility-blue-700", "Info"],
  ["utility-green-700", "Success"],
  ["utility-amber-700", "Warning"],
  ["utility-red-700", "Danger"],
  ["var(--brand-hero)", "Hero"],
];

const isOwnVar = (name: string): name is `var(--${string})` => name.startsWith("var(");

const TOKEN_SWATCHES: readonly ColorSwatch[] = TOKEN_SPEC.map(([name, label]) => ({
  color: isOwnVar(name) ? name : token(name),
  label,
}));

/* Serialized from the SAME table, in SOURCE spelling, so the two cannot drift and what a reader copies
 * is the `token()` call. It lands as literal text, which is what keeps it copy-pasteable — a
 * page-local const would fail `snippet:check`. */
const TOKEN_CODE = `{/* the app's own custom property, declared anywhere ABOVE the picker — which is why the
    resolver probes INSIDE the panel rather than at the document root */}
<div style={{ "--brand-hero": "#ee46bc" }}>
  <ColorPicker
    value={value}
    modes={["solid"]}
    onValueChange={(next, meta) => {
      setValue(next);
      // \`meta\` is present ONLY on a swatch pick. Store \`meta.token\` and the colour follows the
      // theme; store the hex and it is correct today and wrong in dark forever.
      setPicked(meta ?? null);
    }}
    swatches={[
${TOKEN_SPEC.map(([name, label]) => `      { color: ${isOwnVar(name) ? `"${name}"` : `token("${name}")`}, label: "${label}" },`).join("\n")}
      "#f04438", // a literal is still just a string
    ]}
  />
</div>`;

function TokenSwatchStory() {
  const [value, setValue] = React.useState<ColorPickerValue>(solid("#7f56d9"));
  const [picked, setPicked] = React.useState<{ token?: string; label?: string } | null>(null);

  return (
    <ExampleBlock
      hero
      title="Swatches that are TOKENS, not hexes"
      description="A swatch may be a `var()` — one of ours or one your app declares — and both are the same mechanism. The chip is announced by its name, and the pick reports which reference it came from on `onValueChange`'s second argument, while the value itself stays canonical hex. Pick `Info`, then flip the page theme and look at the chip: `--color-utility-blue-700` is blue-700 in light and blue-300 in dark, so a stored NAME repaints and a stored hex never can."
      code={TOKEN_CODE}
    >
      {/* The app's own property, declared on an ANCESTOR of the picker — the case that makes probing
          at the document root wrong, and the reason the probe is appended inside the panel. */}
      <div className="grid w-full gap-6 lg:grid-cols-2" style={{ "--brand-hero": "#ee46bc" } as React.CSSProperties}>
        <Card padding="none" className="w-full max-w-80">
          <ColorPicker
            value={value}
            modes={["solid"]}
            eyedropper={false}
            swatches={[...TOKEN_SWATCHES, "#f04438"]}
            onValueChange={(next, meta) => {
              setValue(next);
              setPicked(meta ?? null);
            }}
          />
        </Card>

        <Card variant="subtle" padding="md" className="flex h-fit min-w-0 flex-col gap-3">
          <Row label="value.color — always canonical hex">
            <p className="font-mono text-sm text-primary">{toCss(value)}</p>
          </Row>
          <Row label="meta.token — the reference, when there was one">
            {picked?.token === undefined ? (
              <p className="text-sm text-tertiary">
                {picked === null
                  ? "Nothing picked from the grid yet — a drag reports no meta at all."
                  : "A literal chip: a hex is not a reference to anything."}
              </p>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <Badge color="brand" size="sm">
                  {picked.label}
                </Badge>
                <p className="font-mono text-sm break-all text-primary">{picked.token}</p>
              </div>
            )}
          </Row>
          <InlineBanner
            tone="info"
            title="A var that resolves to nothing is reported, not guessed"
            description="An undefined custom property warns in dev and leaves a chip that cannot be picked. It has its own story: “A swatch that resolves to nothing”, the last block in this section."
            bordered
          />
        </Card>
      </div>
    </ExampleBlock>
  );
}

/* Four chips, and the difference between them is invisible to the type system: every one of these is a
 * `string`, and three of the four are valid CSS. Only a live cascade can tell them apart. */
const UNRESOLVABLE_SWATCHES = [
  { color: "var(--brand-hero)", label: "Hero — declared above" },
  { color: "var(--brand-missing)", label: "Missing — declared nowhere" },
  { color: "not-a-color", label: "Typo — refused by the CSSOM" },
  { color: "rebeccapurple", label: "Named — the browser resolves it" },
] as const satisfies readonly ColorSwatch[];

const UNRESOLVABLE_CODE = `{/* --brand-hero is declared HERE; --brand-missing is declared nowhere at all. Both are
    the same mechanism and both are valid CSS, so nothing but a live cascade can tell them
    apart — which is why an unresolvable chip is REPORTED rather than guessed. */}
<div style={{ "--brand-hero": "#ee46bc" }}>
  <ColorSwatchPicker
    value={color}
    alpha={false}
    formats={["hex"]}
    swatches={[
${UNRESOLVABLE_SWATCHES.map((sw) => `      { color: "${sw.color}", label: "${sw.label}" },`).join("\n")}
    ]}
    onValueChange={(next, meta) => {
      // A refused chip never arrives here at all — no emission, so nothing to count and no
      // last pick to show. Writing its raw string into the value would poison it instead.
      setColor(next);
      setCalls((n) => n + 1);
      setLast({ color: next, ...meta });
    }}
  />
</div>`;

function UnresolvableSwatchStory() {
  const [color, setColor] = React.useState("#ee46bc");
  const [calls, setCalls] = React.useState(0);
  const [last, setLast] = React.useState<({ color: string } & ColorPickMeta) | null>(null);

  return (
    <ExampleBlock
      title="A swatch that resolves to nothing"
      description="Four chips, one mechanism, and two of them cannot be picked. `--brand-hero` is declared on the wrapper above, so it resolves, matches and reports its token. `--brand-missing` is declared nowhere and `not-a-color` is refused outright, so both lose their paint entirely, warn once in dev-mode and refuse the click — click either three times and the counter beside them does not move, because writing the raw string into the value would poison it (`parseColor` refuses a var, so the panel would jump to black). `rebeccapurple` is the case that surprises: a named colour is not a value this library accepts, but the BROWSER resolves it, so the swatch takes it and emits the hex it resolved to."
      code={UNRESOLVABLE_CODE}
    >
      {/* Declared on an ANCESTOR of the picker, which is the whole reason the probe is appended inside
          the panel rather than at the document root. Its sibling `--brand-missing` is declared nowhere. */}
      <div className="grid w-full gap-6 lg:grid-cols-2" style={{ "--brand-hero": "#ee46bc" } as React.CSSProperties}>
        <Card padding="none" className="w-full max-w-80">
          <ColorSwatchPicker
            value={color}
            alpha={false}
            formats={["hex"]}
            swatches={UNRESOLVABLE_SWATCHES}
            onValueChange={(next, meta) => {
              setColor(next);
              setCalls((n) => n + 1);
              setLast({ color: next, ...meta });
            }}
          />
        </Card>

        <Card variant="subtle" padding="md" className="flex h-fit min-w-0 flex-col gap-3">
          <Row label="onValueChange calls">
            <p className="font-mono text-sm text-primary">{calls}</p>
          </Row>
          <Row label="the last one that landed">
            {last === null ? (
              <p className="text-sm text-tertiary">Nothing picked yet. The Hero chip starts selected — a var-backed chip matches once it has resolved.</p>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                {last.label === undefined ? null : (
                  <Badge color="brand" size="sm">
                    {last.label}
                  </Badge>
                )}
                <p className="font-mono text-sm break-all text-primary">{last.token ?? last.color}</p>
              </div>
            )}
          </Row>
          <InlineBanner
            tone="info"
            title="Refused, and said so once"
            description="A chip paints from the caller's own string and MATCHES on a resolved one — two jobs, and only the second needs JavaScript. So resolution only ever buys the selected outline and the announced hex, and the warning is emitted once per colour rather than once per click."
            bordered
          />
          <InlineBanner
            tone="warning"
            title="In dark, a refused chip is invisible"
            description="Toggle this block's theme. A colour that does not resolve makes the whole `background` invalid, which takes the checkerboard with it, and the chip's own hairline is `ring-on-color` — a 10% BLACK edge, correct on a colour and unreadable on the dark panel. So the grid keeps two options a sighted reader cannot see. A known defect, surfaced by this story, not a design."
            bordered
          />
        </Card>
      </div>
    </ExampleBlock>
  );
}

const THEME_CODE = `const [accent, setAccent] = React.useState({ kind: "solid", color: "#7f56d9" });

{/* the field — a bar, a swatch, and the panel behind it. \`modes\` is narrowed to solid
    because this accent paints TEXT and a BORDER, and neither property accepts a
    gradient — offering the tab would let the picker emit a value the demo cannot paint. */}
<ColorInput label="Accent" modes={["solid"]} value={accent} onValueChange={setAccent} />

{/* the thing it paints, repainting live as you drag */}
<Card variant="outlined" padding="lg" style={{ borderColor: toCss(accent) }}>
  <p className="text-lg font-semibold" style={{ color: toCss(accent) }}>
    Quarterly review
  </p>
  <p className="text-sm text-tertiary">Due Friday · 3 open items</p>
  <Button style={{ backgroundColor: toCss(accent) }}>Open</Button>
</Card>`;

function ThemeEditorStory() {
  const [accent, setAccent] = React.useState<ColorPickerValue>(solid("#7f56d9"));
  const css = toCss(accent);

  return (
    <ExampleBlock
      hero
      title="A theme editor"
      description="The job the component actually ships for. Drag the plane and the card beside it repaints on the same frame — because the panel holds HSVA locally and the string it emits is a projection, a slow controlled parent cannot make the thumb stutter. The echo guard is also the performance story."
      code={THEME_CODE}
    >
      <div className="grid w-full gap-6 lg:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-4">
          <ColorInput label="Accent" hint="Used for links, the primary button and the focus ring." modes={["solid"]} value={accent} onValueChange={setAccent} />
        </div>
        <Card variant="outlined" padding="lg" className="flex min-w-0 flex-col items-start gap-3" style={{ borderColor: css }}>
          <p className="text-lg font-semibold" style={{ color: css }}>
            Quarterly review
          </p>
          <p className="text-sm text-tertiary">Due Friday · 3 open items</p>
          <Button size="sm" style={{ backgroundColor: css, borderColor: css }}>
            Open
          </Button>
        </Card>
      </div>
    </ExampleBlock>
  );
}

const BLACK_CORNER_CODE = `{/* nothing special at the call site — this is what the panel does by construction */}
<ColorPicker value={value} onValueChange={setValue} />`;

function BlackCornerStory() {
  const [value, setValue] = React.useState<ColorPickerValue>(solid("#7f56d9"));

  return (
    <StoryPlayground
      title="The black corner keeps your hue"
      description="Drag the plane's thumb into the bottom-left corner and back out. The hue rail does not move, and the colour comes back on the hue you had — where a naive picker snaps to red and cannot get back. rgb→hsv is genuinely undefined at S=0 and at V=0, so HSVA is the master here and the string is only a projection of it; the value never round-trips through 8 bits and back."
      controls={
        <Button variant="secondary" size="sm" onClick={() => setValue(solid("#7f56d9"))}>
          Reset to purple
        </Button>
      }
      layout="stack"
      preview={
        <Card padding="none" className="w-80">
          <ColorPicker value={value} onValueChange={setValue} eyedropper={false} />
        </Card>
      }
      footer={<CodeBlock code={BLACK_CORNER_CODE} />}
    />
  );
}

const TYPING_CODE = `{/* the value row's text buffer is local: while you type it shows YOUR characters,
    not the canonical spelling of whatever last parsed — so "#f0" stays "#f0" and the
    thumbs sit still. On blur the buffer drops and the canonical value returns. */}
<ColorPicker value={value} onValueChange={setValue} formats={["hex", "rgb", "hsl"]} />`;

function TypingStory() {
  const [value, setValue] = React.useState<ColorPickerValue>(solid("#7f56d9"));

  return (
    <ExampleBlock
      title="Typing does not fight the thumbs"
      description="Type rgb(127, 86, 217) over the hex — the same colour spelled differently — and nothing moves: the re-derive is gated on 8-bit RGBA inequality, so a value the panel just emitted coming back around is a numeric no-op. Then type an incomplete #f0 and watch the digits survive instead of being rewritten mid-word."
      code={TYPING_CODE}
    >
      <Card padding="none" className="w-80">
        <ColorPicker value={value} onValueChange={setValue} formats={["hex", "rgb", "hsl"]} eyedropper={false} />
      </Card>
    </ExampleBlock>
  );
}

const ALPHA_CODE = `const [value, setValue] = React.useState({ kind: "solid", color: "#7f56d980" });

{/* the checkerboard is the CALLER's — the picker's own rail and swatches carry one, but the
    surface a translucent colour is judged against belongs to whatever it is painting */}
<div className="bg-[repeating-linear-gradient(45deg,var(--color-bg-secondary)_0_12px,var(--color-bg-tertiary)_12px_24px)]">
  {/* \`background\`, NEVER \`backgroundColor\` — toCss() returns a gradient string as soon as the
      Gradient tab is used, and a gradient is a background-IMAGE. Assigning one to the colour
      longhand is dropped by CSSOM rather than cleared, so the element keeps painting the
      PREVIOUS colour and the gradient reads as a stale solid. */}
  <div className="size-32 rounded-lg" style={{ background: toCss(value) }} />
</div>

{/* the alpha rail and every swatch paint over a checkerboard too, so a translucent colour
    reads as translucent rather than as a lighter opaque one */}
<ColorPicker value={value} onValueChange={setValue} formats={["hex"]} eyedropper={false} />`;

function AlphaOverContentStory() {
  const [value, setValue] = React.useState<ColorPickerValue>(solid("#7f56d980"));
  const css = toCss(value);

  return (
    <ExampleBlock
      title="Alpha, over real content"
      description="A translucent colour is only legible against something. Drag the opacity rail and watch the overlay above it — the checkerboard is a convention rather than a colour role, which is why it is a literal in both themes and does not invert in dark."
      code={ALPHA_CODE}
    >
      <div className="grid w-full gap-6 lg:grid-cols-2">
        <div className="flex min-h-40 items-center justify-center rounded-lg bg-[repeating-linear-gradient(45deg,var(--color-bg-secondary)_0_12px,var(--color-bg-tertiary)_12px_24px)]">
          {/* `background`, never `backgroundColor` — a gradient value is a background-IMAGE, and
              assigning one to the colour longhand is silently dropped by CSSOM, which leaves the
              PREVIOUS inline colour painting and makes a gradient look like a stale solid. */}
          <div className="flex size-32 items-center justify-center rounded-lg text-sm font-semibold text-primary" style={{ background: css }}>
            {css}
          </div>
        </div>
        <Card padding="none" className="w-80">
          <ColorPicker value={value} onValueChange={setValue} eyedropper={false} formats={["hex"]} />
        </Card>
      </div>
    </ExampleBlock>
  );
}

const BAD_VALUE_CODE = `{/* an unparseable value is reported, never absorbed: parseColor returns null and
    dev-warns, the thumbs stay where they are, and the field paints invalid. Named
    CSS colours are deliberately unsupported — 148 keywords is a table this library
    will not ship to a consumer of a picker that never emits one. */}
<ColorPicker value={{ kind: "solid", color: "rebeccapurple" }} onValueChange={setValue} />`;

function BadValueStory() {
  const [value, setValue] = React.useState<ColorPickerValue>(solid("#7f56d9"));

  return (
    <ExampleBlock
      title="A value that does not parse"
      description="Type `rebeccapurple` into the value field, or paste `oklch(0.7 0.1 250)`. The field goes invalid, a dev-mode warning names the limit and what to pass instead, and the thumbs do not move — a caller's typo must never reset a picker to black."
      code={BAD_VALUE_CODE}
    >
      <Card padding="none" className="w-80">
        <ColorPicker value={value} onValueChange={setValue} eyedropper={false} formats={["hex"]} />
      </Card>
    </ExampleBlock>
  );
}

/** Where the insert sits relative to the request — the default is the one that cannot lie. */
type SaveOrder = "refetch the list" | "insert on 200" | "optimistic";

const HANDLER_SOURCE: Record<SaveOrder, string> = {
  "refetch the list": `// FULLY controlled: nothing local ever patches the list — the server's response IS the list,
// so a failed save leaves the palette byte-identical to what the server holds
async function addSwatch(color) {
  if (swatches.includes(color) || flight) return;
  setError(null);
  setFlight({ color, step: "saving" });

  const res = await fetch("/api/palette", { method: "POST", body: JSON.stringify({ color }) });
  if (!res.ok) {
    setFlight(null);
    setError("Could not save that colour."); // nothing was rendered, so there is nothing to undo
    return;
  }

  setFlight({ color, step: "reloading" });
  setSwatches(await fetch("/api/palette").then((r) => r.json())); // REPLACE, never patch
  setFlight(null);
}`,
  "insert on 200": `// still never renders an unsaved colour — it just trusts the 200 instead of re-reading.
// One request instead of two; the cost is that a server which normalises the colour
// (or rejects a duplicate quietly) leaves your copy subtly ahead of its own.
async function addSwatch(color) {
  if (swatches.includes(color) || flight) return;
  setError(null);
  setFlight({ color, step: "saving" });

  const res = await fetch("/api/palette", { method: "POST", body: JSON.stringify({ color }) });
  setFlight(null);
  if (res.ok) setSwatches((s) => [...s, color]);
  else setError("Could not save that colour.");
}`,
  optimistic: `// the chip lands on the click's own frame — and has to be TAKEN BACK when the POST fails,
// which is the flicker the two orders above do not have
async function addSwatch(color) {
  if (swatches.includes(color) || flight) return;
  setError(null);
  setFlight({ color, step: "saving" });
  setSwatches((s) => [...s, color]);

  const res = await fetch("/api/palette", { method: "POST", body: JSON.stringify({ color }) });
  setFlight(null);
  if (!res.ok) {
    setSwatches((s) => s.filter((c) => c !== color)); // rollback
    setError("Could not save that colour.");
  }
}`,
};

const buildServerCode = (order: SaveOrder) => `// undefined until the GET lands — NOT [], which claims an EMPTY palette you have not read yet
const [swatches, setSwatches] = React.useState(undefined);
const [flight, setFlight] = React.useState(null);
const [error, setError] = React.useState(null);

React.useEffect(() => {
  fetch("/api/palette")
    .then((r) => r.json())
    .then(setSwatches);
}, []);

${HANDLER_SOURCE[order]}

{/* \`swatches\` is CONTROLLED — the panel inserts nothing and never holds a draft, so a colour
    exists on screen only because YOU put it in this array. \`addingSwatch\` is the one thing
    you cannot say from outside: dropping \`onAddSwatch\` would REMOVE the button
    mid-interaction instead of spinning it. */}
<ColorPicker
  value={value}
  onValueChange={setValue}
  swatches={swatches}
  onAddSwatch={addSwatch}
  addingSwatch={flight !== null}
/>`;

const SERVER_PALETTE = ["#7f56d9", "#f04438", "#12b76a"];

/** A round trip you can see — an optimistic insert that resolves instantly would prove nothing. */
const roundTrip = () => new Promise((resolve) => setTimeout(resolve, 900));

function ServerPaletteStory() {
  const [value, setValue] = React.useState<ColorPickerValue>(solid("#ee46bc"));
  // Two arrays on purpose: what the PANEL shows, and what the server has actually accepted. An
  // optimistic UI is exactly the moment those two disagree, and the story is unreadable if you
  // cannot see both.
  const [swatches, setSwatches] = React.useState<readonly string[]>(SERVER_PALETTE);
  const [server, setServer] = React.useState<readonly string[]>(SERVER_PALETTE);
  const [flight, setFlight] = React.useState<{ color: string; step: "saving" | "reloading" } | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [order, setOrder] = React.useState<SaveOrder>("refetch the list");
  const [failing, setFailing] = React.useState(false);

  async function addSwatch(color: string) {
    if (swatches.includes(color) || flight !== null) return;
    setError(null);
    setFlight({ color, step: "saving" });
    if (order === "optimistic") setSwatches((s) => [...s, color]);

    const ok = !failing;
    await roundTrip(); // POST /api/palette

    if (!ok) {
      setFlight(null);
      // Only the optimistic branch has anything to take back — the other two never claimed it.
      if (order === "optimistic") setSwatches((s) => s.filter((c) => c !== color));
      setError(`POST /api/palette failed — ${color} ${order === "optimistic" ? "was rolled back" : "never rendered"}.`);
      return;
    }

    const next = [...server, color];
    setServer(next);

    if (order === "refetch the list") {
      // The second request is the point: the panel's list is REPLACED by what the server sends
      // back, so it can never hold a colour the server does not. Add keeps spinning across both.
      setFlight({ color, step: "reloading" });
      await roundTrip(); // GET /api/palette
      setSwatches(next);
    } else if (order === "insert on 200") {
      setSwatches((s) => [...s, color]);
    }
    setFlight(null);
  }

  return (
    <StoryPlayground
      title="A palette that lives on your server"
      description="Turn saves off and press Add: no chip appears, because `swatches` is CONTROLLED — the panel inserts nothing and holds no draft, so a colour is on screen only while it is in the array YOU passed. The default order proves it twice over: the POST lands first, then the list is REPLACED by a refetch, so what the grid shows is literally what the server sent back and a failed save leaves it byte-identical. `addingSwatch` covers both requests — the one thing you cannot say from outside, since withholding `onAddSwatch` would remove the button under the cursor instead of spinning it. Switch to optimistic to see the flicker this order exists to avoid: the chip lands early and has to be taken back."
      controls={
        <>
          <ControlSelect
            label="Save order"
            value={order}
            options={["refetch the list", "insert on 200", "optimistic"] as const}
            onChange={setOrder}
            hint="Where the insert sits relative to the request — entirely the caller's."
          />
          <ControlToggle label="Saves fail" checked={failing} onChange={setFailing} hint="The POST rejects after 900ms." />
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setSwatches(SERVER_PALETTE);
              setServer(SERVER_PALETTE);
              setError(null);
            }}
          >
            Reset to the server's three
          </Button>
        </>
      }
      layout="stack"
      preview={
        <div className="grid w-full gap-6 sm:grid-cols-[20rem_minmax(0,1fr)]">
          <Card padding="none" className="w-80">
            <ColorPicker value={value} onValueChange={setValue} eyedropper={false} swatches={swatches} onAddSwatch={addSwatch} addingSwatch={flight !== null} />
          </Card>

          <div className="flex min-w-0 flex-col gap-3">
            <p className="font-mono text-xs text-tertiary">GET /api/palette</p>
            <Card variant="subtle" padding="md" className="flex flex-wrap gap-2">
              {server.map((color) => (
                <Badge key={color} color="neutral" leading={<span className="size-2.5 rounded-full" style={{ backgroundColor: color }} />}>
                  {color}
                </Badge>
              ))}
            </Card>

            {flight === null ? null : (
              <p className="text-sm text-tertiary">
                {flight.step === "saving" ? "POST /api/palette · saving" : "GET /api/palette · reloading after"}{" "}
                <span className="font-mono">{flight.color}</span>…
              </p>
            )}

            {error === null ? null : <InlineBanner tone="error" title="Save failed" description={error} bordered />}
          </div>
        </div>
      }
      footer={<CodeBlock code={buildServerCode(order)} />}
    />
  );
}

/* ──────────────────────────────────────────────────────────────── the family */

const SWATCH_CODE = `<Card padding="none" className="w-55">
  <ColorSwatchPicker
    swatches={["#7f56d9", "#f04438", "#12b76a", "#f79009", "#0ba5ec", "#fff59d", "#1a1a1a", "#ffffff"]}
    defaultValue="#7f56d9"
    onValueChange={setColor}
  />
</Card>`;

const SWATCHES = ["#7f56d9", "#f04438", "#12b76a", "#f79009", "#0ba5ec", "#fff59d", "#1a1a1a", "#ffffff"];

function SwatchPickerStory() {
  const [color, setColor] = React.useState("#7f56d9");
  const [size, setSize] = React.useState<"sm" | "md">("md");
  const [preview, setPreview] = React.useState(true);

  return (
    <StoryPlayground
      title="ColorSwatchPicker — a fixed set"
      description="A preview, a grid of chips, the value row. The readout's tone is chosen from the swatch's own WCAG luminance rather than hard-coded white — pick the pale yellow and it flips to dark, which is the one place this clone deliberately departs from its reference."
      controls={
        <>
          <ControlSelect label="Swatch size" value={size} options={["sm", "md"] as const} onChange={setSize} />
          <ControlToggle label="Preview" checked={preview} onChange={setPreview} />
        </>
      }
      preview={
        <Card padding="none" className="w-55">
          <ColorSwatchPicker swatches={SWATCHES} value={color} onValueChange={setColor} swatchSize={size} preview={preview} />
        </Card>
      }
      footer={<CodeBlock code={SWATCH_CODE} />}
    />
  );
}

const PALETTE_ROWS = [
  ["#fef3f2", "#fee4e2", "#fecdca", "#fda29b", "#f97066", "#f04438", "#d92d20"],
  ["#fffaeb", "#fef0c7", "#fedf89", "#fec84b", "#fdb022", "#f79009", "#dc6803"],
  ["#ecfdf3", "#d1fadf", "#a6f4c5", "#6ce9a6", "#32d583", "#12b76a", "#039855"],
  ["#f4f3ff", "#ebe9fe", "#d9d6fe", "#bdb4fe", "#9b8afb", "#7a5af8", "#6938ef"],
];

const PALETTE_CODE = `{/* the column count is DERIVED from the first row — a \`columns\` prop would be a
    second channel describing data you already passed, and the two could disagree */}
<Card padding="none" className="w-95">
  <ColorPalettePicker
    palette={[
      ["#fef3f2", "#fee4e2", "#fecdca", "#fda29b", "#f97066", "#f04438", "#d92d20"],
      ["#fffaeb", "#fef0c7", "#fedf89", "#fec84b", "#fdb022", "#f79009", "#dc6803"],
      ["#ecfdf3", "#d1fadf", "#a6f4c5", "#6ce9a6", "#32d583", "#12b76a", "#039855"],
      ["#f4f3ff", "#ebe9fe", "#d9d6fe", "#bdb4fe", "#9b8afb", "#7a5af8", "#6938ef"],
    ]}
    defaultValue="#7a5af8"
    onValueChange={setColor}
  />
</Card>`;

function PalettePickerStory() {
  const [color, setColor] = React.useState("#7a5af8");

  return (
    <ExampleBlock
      title="ColorPalettePicker — a tessellated ramp"
      description="One clipped block: no gap, no per-cell radius, and the selected cell's outline is its own colour. The palette defaults to empty on purpose — the library ships the grid renderer, never the colour data, so no ramp of literal hexes lives inside src/components."
      code={PALETTE_CODE}
    >
      <Card padding="none" className="w-95">
        <ColorPalettePicker palette={PALETTE_ROWS} value={color} onValueChange={setColor} />
      </Card>
    </ExampleBlock>
  );
}

const SLIDER_CODE = `{/* hue — 0–360, red at both ends */}
<ColorSlider channel="hue" value={hue} onValueChange={setHue} />

{/* alpha — needs the colour it fades, and paints it over a checkerboard */}
<ColorSlider channel="alpha" baseColor="#7f56d9" value={alpha} onValueChange={setAlpha} />

{/* no chip, no readout — the two are independent switches */}
<ColorSlider channel="hue" value={hue} onValueChange={setHue} swatch={false} readout={false} />`;

function SliderStory() {
  const [hue, setHue] = React.useState(259);
  const [alpha, setAlpha] = React.useState(0.6);
  const [swatch, setSwatch] = React.useState(true);
  const [readout, setReadout] = React.useState(true);

  return (
    <StoryPlayground
      title="ColorSlider — one track, standalone"
      description="The rail the panel draws twice, exported because it is genuinely useful alone. The readout is width-floored to the widest string its channel can print (360° / 100%), so the track cannot shrink under the pointer mid-drag — a defect the reference has and this does not."
      controls={
        <>
          <ControlToggle label="Swatch" checked={swatch} onChange={setSwatch} />
          <ControlToggle label="Readout" checked={readout} onChange={setReadout} />
        </>
      }
      layout="stack"
      preview={
        <div className="flex w-full max-w-md flex-col gap-5">
          <ColorSlider channel="hue" value={hue} onValueChange={setHue} swatch={swatch} readout={readout} />
          <ColorSlider channel="alpha" baseColor="#7f56d9" value={alpha} onValueChange={setAlpha} swatch={swatch} readout={readout} />
        </div>
      }
      footer={<CodeBlock code={SLIDER_CODE} />}
    />
  );
}

/* ─────────────────────────────────────────────────────────────────── reference */

const ALL_FORMATS: readonly ColorFormat[] = ["hex", "rgb", "css", "hsl", "hsb"];

function FormatsReference() {
  return (
    <ExampleBlock
      title="Every format"
      description="One canonical output, five display notations. The format changes only what the row shows and accepts — `value.color` stays canonical hex, because `hsb()` is not valid CSS and a picker that wrote it into the value would break `style={{ background: value.color }}` for two of the five."
      code={`{/* each pinned to one notation — one option renders a static label, not a dropdown */}
${ALL_FORMATS.map((f) => `<ColorPicker value={{ kind: "solid", color: "#7f56d9" }} onValueChange={setValue} formats={["${f}"]} />`).join("\n")}`}
    >
      <div className="grid w-full gap-6 sm:grid-cols-2 xl:grid-cols-3">
        {ALL_FORMATS.map((format) => (
          <Row key={format} label={format}>
            <Card padding="none" className="w-80 max-w-full">
              <LivePicker initial="#7f56d980" formats={[format]} eyedropper={false} />
            </Card>
          </Row>
        ))}
      </div>
    </ExampleBlock>
  );
}

function HostsReference() {
  return (
    <ExampleBlock
      title="Both hosts, one panel"
      description="The picker never learns which host it is in: it pads its own rows, so the box only has to stop padding them again. `padding=none` is the documented recipe on both — and inside a Popover it is required rather than tidy, because that body is a real scroll container and no descendant can bleed past its gutter at all."
      code={`{/* in a card — an in-flow panel */}
<Card padding="none" className="w-80">
  <ColorPicker value={value} onValueChange={setValue} />
</Card>

{/* in a popover — same panel, same rows, no gutter to fight */}
<Popover trigger={<Button variant="secondary">Open</Button>} padding="none" size="panel">
  <ColorPicker value={value} onValueChange={setValue} />
</Popover>`}
    >
      <div className="flex w-full flex-wrap items-start gap-6">
        <Row label='Card padding="none"'>
          <Card padding="none" className="w-80">
            <LivePicker eyedropper={false} formats={["hex"]} />
          </Card>
        </Row>
        <Row label='Popover padding="none"'>
          <Popover trigger={<Button variant="secondary">Open</Button>} padding="none" size="panel" aria-label="Color picker">
            <LivePicker eyedropper={false} formats={["hex"]} />
          </Popover>
        </Row>
      </div>
    </ExampleBlock>
  );
}

function EdgesReference() {
  return (
    <ExampleBlock
      title="The edges"
      description="An empty palette says why there is nothing to pick rather than drawing an empty box; a picker with no alpha drops the rail and the opacity segment together; and saved swatches with no `onAddSwatch` stay selectable, they just cannot grow."
      code={`{/* palette defaults to [] — the library ships the renderer, never the data */}
<ColorPalettePicker />

{/* no alpha at all: the rail and the opacity segment go together */}
<ColorPicker value={value} onValueChange={setValue} alpha={false} formats={["hex"]} />

{/* saved, but read-only: no onAddSwatch means no "Add" */}
<ColorPicker value={value} onValueChange={setValue} swatches={["#7f56d9", "#f04438"]} />`}
    >
      <div className="grid w-full gap-6 xl:grid-cols-3">
        <Row label="empty palette">
          <Card padding="none" className="w-80 max-w-full">
            <ColorPalettePicker />
          </Card>
        </Row>
        <Row label="alpha={false}">
          <Card padding="none" className="w-80 max-w-full">
            <LivePicker alpha={false} formats={["hex"]} eyedropper={false} />
          </Card>
        </Row>
        <Row label="saved, no Add">
          <Card padding="none" className="w-80 max-w-full">
            <LivePicker swatches={["#7f56d9", "#f04438", "#12b76a"]} formats={["hex"]} eyedropper={false} />
          </Card>
        </Row>
      </div>
    </ExampleBlock>
  );
}

const GRADIENT_CODE = `{/* the gradient body, standalone — the same value shape the union's
    \`gradient\` member holds, so it needs no adapter */}
<GradientPicker
  value={{
    kind: "gradient",
    type: "linear",
    angle: 90,
    stops: [
      { color: "#7f56d9", offset: 0 },
      { color: "#f04438", offset: 1 },
    ],
  }}
  onValueChange={setValue}
/>

{/* or reach it through the picker's Gradient tab, which ships by default */}
<ColorPicker value={value} onValueChange={setValue} />`;

function GradientStory() {
  const [value, setValue] = React.useState<ColorPickerValue>(GRADIENT);
  const gradient = value.kind === "gradient" ? value : GRADIENT;

  return (
    <ExampleBlock
      title="GradientPicker — direction, stops, and the ramp"
      description="Drag either endpoint in the square to aim the gradient; the dashed guide follows because both handles are a VIEW of one angle. Press an empty spot on the rail to add a stop — it arrives in the colour the ramp already shows there, so adding one changes nothing until you move it. Drag a thumb past its neighbour and the list reorders, because a stop's offset is its identity."
      code={GRADIENT_CODE}
    >
      <div className="grid w-full gap-6 lg:grid-cols-2">
        <Card padding="none" className="w-80 max-w-full">
          <GradientPicker value={gradient} onValueChange={setValue} />
        </Card>
        <div className="flex min-w-0 flex-col gap-3">
          <div className="h-40 w-full rounded-lg ring-1 ring-on-color ring-inset" style={{ background: toCss(value) }} />
          <p className="font-mono text-xs break-all text-tertiary">{toCss(value)}</p>
        </div>
      </div>
    </ExampleBlock>
  );
}

const FADE_STOPS = [
  { color: "#7f56d9", offset: 0 },
  { color: "#7f56d900", offset: 1 },
];

const FADE_CODE = `{/* a ramp fades OUT through an 8-digit hex stop: the same colour at alpha 00.
    SAME hue at both ends is what makes it read as a fade — a different hue at 00 washes
    through grey on the way, because a browser interpolates the colour and the alpha together */}
<GradientPicker
  value={{
    kind: "gradient",
    type: "linear",
    angle: 90,
    stops: [
      { color: "#7f56d9", offset: 0 },
      { color: "#7f56d900", offset: 1 },
    ],
  }}
  onValueChange={setValue}
/>

{/* the checkerboard is the CALLER's — a ramp that fades out is only legible over something */}
<div className="bg-[repeating-linear-gradient(45deg,var(--color-bg-secondary)_0_12px,var(--color-bg-tertiary)_12px_24px)]">
  {/* \`background\`, NEVER \`backgroundColor\` — a gradient is a background-IMAGE, and the colour
      longhand drops it silently, which leaves the PREVIOUS colour painting */}
  <div className="h-40 rounded-lg" style={{ background: toCss(value) }} />
</div>`;

/* The ONE place a fade-to-transparent ramp is authored. It used to be what the panel SEEDED on the
 * first Gradient press, so every gradient anyone met read as one colour dissolving; the seed now
 * turns the hue instead (`convertKind`), which leaves the fade as a choice a story makes on purpose
 * — and it is worth a story, because the two-stop shape that produces it is not obvious. */
function FadeToTransparentStory() {
  const [value, setValue] = React.useState<GradientValue>({ kind: "gradient", type: "linear", angle: 90, stops: FADE_STOPS });

  return (
    <ExampleBlock
      title="Fading out — the stop that carries alpha"
      description="A ramp reaches transparent the same way a solid does: an 8-digit hex stop. Keep BOTH ends on the same hue and it reads as the colour thinning out; give the transparent end a different hue and the middle washes through grey, because a browser interpolates colour and alpha together rather than hiding one behind the other. This is the one authored translucent ramp on the page — the Gradient tab seeds two opaque colours now, so a fade is something you ask for."
      code={FADE_CODE}
    >
      <div className="grid w-full gap-6 lg:grid-cols-2">
        <Card padding="none" className="w-80 max-w-full">
          <GradientPicker value={value} onValueChange={setValue} />
        </Card>
        <div className="flex min-w-0 flex-col gap-3">
          {/* the checkerboard is a convention rather than a colour role, which is why it is a
              literal in both themes and does not invert in dark */}
          <div className="rounded-lg bg-[repeating-linear-gradient(45deg,var(--color-bg-secondary)_0_12px,var(--color-bg-tertiary)_12px_24px)]">
            <div className="h-40 w-full rounded-lg ring-1 ring-on-color ring-inset" style={{ background: toCss(value) }} />
          </div>
          <p className="font-mono text-xs break-all text-tertiary">{toCss(value)}</p>
        </div>
      </div>
    </ExampleBlock>
  );
}

/* ONE table drives the rendered row and the shown snippet, the same way TOKEN_SPEC does — a saved
 * palette is DATA, and printing data a reader cannot see would teach the shape wrong. */
const SAVED_GRADIENTS: readonly GradientSwatch[] = [
  {
    gradient: {
      kind: "gradient",
      type: "linear",
      angle: 90,
      stops: [
        { color: "#f79009", offset: 0 },
        { color: "#f04438", offset: 1 },
      ],
    },
    label: "Sunset",
  },
  {
    gradient: {
      kind: "gradient",
      type: "linear",
      angle: 45,
      stops: [
        { color: "#0ba5ec", offset: 0 },
        { color: "#7f56d9", offset: 1 },
      ],
    },
    label: "Ocean",
  },
  {
    gradient: {
      kind: "gradient",
      type: "radial",
      angle: 0,
      stops: [
        { color: "#12b76a", offset: 0 },
        { color: "#101828", offset: 1 },
      ],
    },
    label: "Moss",
  },
];

const stopSource = (stops: readonly { color: string; offset: number }[]) => stops.map((s) => `{ color: "${s.color}", offset: ${s.offset} }`).join(", ");

const gradientSource = (g: GradientValue) => `{ kind: "gradient", type: "${g.type}", angle: ${g.angle}, stops: [${stopSource(g.stops)}] }`;

const SAVED_GRADIENT_CODE = `const [saved, setSaved] = React.useState([
${SAVED_GRADIENTS.map((s) => `  { gradient: ${gradientSource(s.gradient)}, label: "${s.label}" },`).join("\n")}
]);

{/* the gradient body's own saved row — a swatch is a whole VALUE here, not a colour */}
<GradientPicker
  value={value}
  onValueChange={setValue}
  swatches={saved}
  onAddSwatch={(gradient) => setSaved((s) => (s.some((x) => toCss(x.gradient) === toCss(gradient)) ? s : [...s, { gradient, label: toCss(gradient) }]))}
/>

{/* or through the panel, where it is a SECOND list beside the colour one */}
<ColorPicker value={value} onValueChange={setValue} swatches={colors} gradientSwatches={saved} />`;

function SavedGradientStory() {
  const [value, setValue] = React.useState<GradientValue>({ ...GRADIENT, type: "linear" });
  // The palette is the CALLER's state — the whole point of the prop pair — so the demo holds it for
  // real rather than no-op-ing Add, which would render a dead preview.
  const [saved, setSaved] = React.useState<readonly GradientSwatch[]>(SAVED_GRADIENTS);

  return (
    <ExampleBlock
      title="Saved gradients — a second list, not a wider one"
      description="A saved gradient is a whole value — type, angle and every stop — so it travels in its own `gradientSwatches` prop and its chip is a BAR rather than a dot: a ramp has a direction and two ends, and a circle crops both. Pick one and the entire value is replaced, labels included; press Add to save the ramp in force. Matching is on the canonical CSS, so a swatch declared end-first still lights up for the gradient it produced — and a `var()` inside a stop paints natively but only becomes pickable once it resolves."
      code={SAVED_GRADIENT_CODE}
    >
      <div className="grid w-full gap-6 lg:grid-cols-2">
        <Card padding="none" className="w-80 max-w-full">
          <GradientPicker
            value={value}
            onValueChange={setValue}
            swatches={saved}
            onAddSwatch={(gradient) =>
              setSaved((s) => (s.some((x) => toCss(x.gradient) === toCss(gradient)) ? s : [...s, { gradient, label: toCss(gradient) }]))
            }
          />
        </Card>
        <div className="flex min-w-0 flex-col gap-3">
          <div className="h-40 w-full rounded-lg ring-1 ring-on-color ring-inset" style={{ background: toCss(value) }} />
          <p className="font-mono text-xs break-all text-tertiary">{toCss(value)}</p>
          <p className="text-sm text-tertiary">
            {saved.length} saved — persistence is yours, a cookie rather than <code className="font-mono text-xs">localStorage</code>.
          </p>
        </div>
      </div>
    </ExampleBlock>
  );
}

const GRADIENT_TYPES = ["linear", "radial", "angular", "diamond"] as const;

function GradientTypesReference() {
  return (
    <ExampleBlock
      title="Every gradient type"
      description="Linear, radial, angular and diamond. `diamond` has no CSS primitive — it serializes as a `closest-side` radial, which is the standard approximation and the shape a design tool exports it as; `parseCss` reads that keyword back as `diamond`, which is the only thing that distinguishes the two on the way in. Each cell is a real picker seeded to the labelled type, so its own dropdown will take it elsewhere — the label names where the cell STARTED."
      code={`{/* the four members, each over the same two stops */}
${GRADIENT_TYPES.map(
  (type) => `<GradientPicker
  value={{ kind: "gradient", type: "${type}", angle: 90, stops: [
    { color: "#7f56d9", offset: 0 },
    { color: "#f04438", offset: 1 },
  ] }}
  onValueChange={setValue}
/>`
).join("\n\n")}`}
    >
      <div className="grid w-full gap-6 sm:grid-cols-2">
        {GRADIENT_TYPES.map((type) => (
          <Row key={type} label={type}>
            <Card padding="none" className="w-80 max-w-full">
              <LiveGradient type={type} />
            </Card>
          </Row>
        ))}
      </div>
    </ExampleBlock>
  );
}
