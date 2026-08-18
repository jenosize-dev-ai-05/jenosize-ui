import * as React from "react";

import {
  Badge,
  Card,
  QrCode,
  Textarea,
  type QrCodeProps,
  type QrEcc,
  type QrLogoLimit,
  type QrEyeShape,
  type QrLogoShape,
  type QrLogoSize,
  type QrModuleShape,
} from "../../src";
import { LeafIcon, ZapIcon } from "../../src/entries/icons";
import { Category } from "../ui/Category";
import { CodeBlock } from "../ui/CodeBlock";
import { ControlSelect } from "../ui/controls/ControlSelect";
import { ControlTextInput } from "../ui/controls/ControlTextInput";
import { ControlToggle } from "../ui/controls/ControlToggle";
import { Field } from "../ui/controls/Field";
import { SegmentedControl } from "../ui/controls/SegmentedControl";
import { ExampleBlock } from "../ui/ExampleBlock";
import { LabelsBlock } from "../ui/LabelsBlock";
import { PageHeader } from "../ui/PageHeader";
import { StoryPlayground } from "../ui/StoryPlayground";

/** A real LIFF survey link, the shape both filed call sites pass. 45 chars ⇒ version 6 at level H. */
const SURVEY_URL = "https://liff.line.me/ajt-loyalty/survey/SV-01";

/** The kitchen sink's starting value — a link every reader recognises, so scanning it proves the code works. */
const DEMO_URL = "https://www.youtube.com/watch?v=dQw4w9WgXcQ";

/**
 * The level picker, with the two members a mark cannot ride on greyed out while one is selected.
 *
 * **The pair is illegal at the type now** (`QrLogoLimit`) and the mark is dropped at runtime, so this is
 * not the thing keeping the preview alive — it is what stops the panel offering a move that would have to
 * be corrected behind the reader's back. A control that silently un-does itself teaches nothing; a greyed
 * one with the reason in its hint teaches the rule.
 *
 * The sink had the pair reachable in two clicks for the component's whole life, because its two controls
 * were independent and the only guard was a dev warning — which is dev-only, and addresses the console
 * rather than the caller.
 */
const eccOptions = (hasLogo: boolean) =>
  [
    { value: "L", label: "L", disabled: hasLogo },
    { value: "M", label: "M", disabled: hasLogo },
    { value: "Q", label: "Q" },
    { value: "H", label: "H" },
  ] as const;

const ECC_RECOVERY: Record<QrEcc, string> = { L: "~7%", M: "~15%", Q: "~25%", H: "~30%" };

const MODULE_OPTIONS = [
  { value: "square", label: "square" },
  { value: "rounded", label: "rounded" },
  { value: "dot", label: "dot" },
] as const;

const EYE_OPTIONS = [
  { value: "square", label: "square" },
  { value: "rounded", label: "rounded" },
  { value: "circle", label: "circle" },
] as const;

/** LINE's own brand green — the code every Thai reader has scanned. 59% symbol contrast. */
const LINE_GREEN = "#06C755";

/** Measured symbol contrast (`1 − Y`), so the swatch hints are numbers rather than adjectives. */
const COLOR_OPTIONS = [
  { value: "#000000", label: "black", contrast: "100%" },
  { value: LINE_GREEN, label: "LINE green", contrast: "59%" },
  { value: "#1D4ED8", label: "blue", contrast: "94%" },
  { value: "#CCCCCC", label: "too light", contrast: "40% — warns" },
] as const;

/**
 * BOTH ends of the aspect band, from ONE mark: a four-value bar chart, standing up and lying down.
 *
 * Two reasons it is a chart rather than the `ACME` stencil wordmark this replaces. It is **wide by
 * nature**, which the aspect axis needs and a glyph cannot fake — the component fits the mark by its
 * NARROW axis, so a square catalogue icon dropped in a 2:1 hole letterboxes and the hole reads as an
 * empty band. And its **density** is the middle of the range `MONOGRAM` brackets: 9-wide ink on a
 * 13-unit pitch is neither the 0.9-module hairline a stroked line icon gives nor an 11-module blob.
 *
 * The `<text>` trap the wordmark existed to demonstrate is still real and still documented (see
 * `WIDE_MARK_CODE` and `docs/components/qr-code.md`) — it is a CALLER's trap, and it does not need a
 * demo on the page to be true. `<text>` measures by the FONT's box, never by the glyphs: the original
 * `Acme` reported a bbox of 31 × 13.6 for a 12px face whose cap height is ~8.4, so 38% of the mark's
 * height was leading and descender space, and the fit scaled that dead space up as if it were ink.
 *
 * `VALUES` is the load-bearing part of the pair: the same four numbers turned 90°, so the two entries
 * read as one idea rather than two unrelated drawings. Ink is exactly 0–48 by 0–24 (wide) and 0–12 by
 * 0–24 (tall) — bar 2 is the one that runs the full length on each, which is what makes each mark's
 * aspect exactly the 2 or the 0.5 it declares, so the fit lands on BOTH axes.
 */
const VALUES = [14, 24, 9, 19] as const;

/** Columns: 9 wide on a 13-unit pitch, grown up from a shared baseline at y = 24. */
const WIDE_BARS = (
  <>
    {VALUES.map((h, i) => (
      <rect key={i} x={i * 13} y={24 - h} width={9} height={h} rx={1.5} fill="currentColor" />
    ))}
  </>
);

/** The same four values turned: 4.5 tall on a 6.5-unit pitch, grown right from a shared axis at x = 0. */
const TALL_BARS = (
  <>
    {VALUES.map((v, i) => (
      <rect key={i} x={0} y={i * 6.5} width={v / 2} height={4.5} rx={1.5} fill="currentColor" />
    ))}
  </>
);

/**
 * A MONOGRAM — one path, `evenodd`, so the letter is a KNOCKOUT rather than a second colour.
 *
 * This is the shape a mark should be at this scale and the catalogue glyphs are not: a hole is ~11
 * modules across, and a 2px-stroke line icon puts a 0.9-module hairline into it, while a solid disc
 * puts a 11-module blob. Density is the axis this entry exists to show against `icon`.
 *
 * Straight-segment letterforms for the same reason `WIDE_BARS` is rects: a downloaded `.svg` carries no
 * font, and `<text>` measures by the font's box rather than by its glyphs.
 */
const MONOGRAM = (
  <path fillRule="evenodd" fill="currentColor" d="M0 12 A12 12 0 1 1 24 12 A12 12 0 1 1 0 12 Z M8 7 H16 V9.5 L11.5 14.5 H16 V17 H8 V14.5 L12.5 9.5 H8 Z" />
);

/**
 * A BRAND tile — the one mark that carries its own `fill` instead of inheriting the code's.
 *
 * `<g style={{ color: dark }}>` is what makes `currentColor` resolve to the code's own colour in a
 * downloaded file, so every other mark here tracks `color` automatically. An explicit `fill` opts out,
 * which is what a real brand tile needs: it is the same green whatever the code is painted.
 */
const BRAND_TILE = (
  <>
    <rect width="24" height="24" rx="6" fill="#06C755" />
    <path d="M9.5 7 L17.5 12 L9.5 17 Z" fill="#ffffff" />
  </>
);

/**
 * ONE table for the centre mark, read by the kitchen sink AND by the `logo` story: `value` is what the
 * preview passes to `logo`, `code` is the exact prop text the snippet prints. Two fields rather than an
 * identifier, because a caller's own artwork has no importable name — it has to be inlined into the
 * snippet, and `pnpm snippet:check` is right to insist on it.
 *
 * **Five marks, chosen so no two teach the same thing**: a catalogue glyph, a solid monogram, a
 * self-coloured brand tile, and both ends of the aspect band.
 *
 * It was eight, six of which were interchangeable lucide glyphs — `Zap`/`Leaf`/`Coffee`/`Heart`/
 * `Shield`/`Star` differ in nothing a `<QrCode>` cares about, so five of the six were a longer control
 * strip rather than more coverage. The axes that actually change what the component does are node kind,
 * INK DENSITY (a 2px-stroke glyph against a solid disc, at a hole ~11 modules across), whose colour
 * wins, and aspect. One entry each.
 */
const MARKS = {
  none: { label: "none", value: undefined, code: null },
  icon: { label: "Icon", value: <ZapIcon />, code: "logo={<ZapIcon />}" },
  monogram: {
    label: "Monogram — solid",
    value: { node: MONOGRAM },
    code: `logo={{
    node: (
      // ONE path with evenodd: the letter is a knockout, so the mark stays a single
      // colour and still reads at ~11 modules. A stroked glyph puts a hairline there.
      <path
        fillRule="evenodd"
        fill="currentColor"
        d="M0 12 A12 12 0 1 1 24 12 A12 12 0 1 1 0 12 Z M8 7 H16 V9.5 L11.5 14.5 H16 V17 H8 V14.5 L12.5 9.5 H8 Z"
      />
    ),
  }}`,
  },
  brand: {
    label: "Brand tile — own colour",
    value: { node: BRAND_TILE },
    code: `logo={{
    node: (
      // An explicit fill opts OUT of the code's colour. Every other mark here uses
      // currentColor, which the component resolves to the dark colour so the mark
      // tracks \`color\` — and still resolves in a downloaded .svg with no stylesheet.
      <>
        <rect width="24" height="24" rx="6" fill="#06C755" />
        <path d="M9.5 7 L17.5 12 L9.5 17 Z" fill="#ffffff" />
      </>
    ),
  }}`,
  },
  bars: {
    label: "Bar chart — aspect 2",
    value: { node: WIDE_BARS, aspect: 2 },
    code: `logo={{
    aspect: 2,
    node: (
      // Ink exactly 0–48 by 0–24, so the mark's aspect IS the 2 it declares and the
      // fit lands on both axes. A mark for a wide hole has to be wide by NATURE: the
      // component fits by the narrow axis, so a square glyph here would letterbox.
      <>
        <rect x="0" y="10" width="9" height="14" rx="1.5" fill="currentColor" />
        <rect x="13" y="0" width="9" height="24" rx="1.5" fill="currentColor" />
        <rect x="26" y="15" width="9" height="9" rx="1.5" fill="currentColor" />
        <rect x="39" y="5" width="9" height="19" rx="1.5" fill="currentColor" />
      </>
    ),
  }}`,
  },
  barsTall: {
    label: "Bar chart — aspect 0.5",
    value: { node: TALL_BARS, aspect: 0.5 },
    code: `logo={{
    aspect: 0.5,
    node: (
      // The same four values turned 90°, on a 12 × 24 grid.
      <>
        <rect x="0" y="0" width="7" height="4.5" rx="1.5" fill="currentColor" />
        <rect x="0" y="6.5" width="12" height="4.5" rx="1.5" fill="currentColor" />
        <rect x="0" y="13" width="4.5" height="4.5" rx="1.5" fill="currentColor" />
        <rect x="0" y="19.5" width="9.5" height="4.5" rx="1.5" fill="currentColor" />
      </>
    ),
  }}`,
  },
} as const;

type MarkKey = keyof typeof MARKS;

/* ============================================================================ */
/*  KITCHEN SINK                                                                */
/* ============================================================================ */

type Formats = "none" | "png" | "both";
type Width = "w-32" | "max-w-56" | "w-full";

interface Cfg {
  value: string;
  ecc: QrEcc;
  logo: MarkKey;
  logoSize: QrLogoSize;
  logoShape: QrLogoShape;
  color: (typeof COLOR_OPTIONS)[number]["value"];
  /** `"inherit"` is the absence of the prop — the cascade, not a colour. */
  eyeColor: (typeof COLOR_OPTIONS)[number]["value"] | "inherit";
  pupilColor: (typeof COLOR_OPTIONS)[number]["value"] | "inherit";
  modules: QrModuleShape;
  eyes: QrEyeShape;
  formats: Formats;
  pixelSize: "512" | "1024" | "2048";
  width: Width;
}

/** The ONE place the preview and the snippet agree on what a mark is, size included. */
function playgroundLogo(c: Cfg): QrCodeProps["logo"] {
  const mark = MARKS[c.logo];
  if (mark.value === undefined) return;
  // Only the non-defaults, so the preview and `withLogoFields` below add the same fields in the same order.
  const extra = {
    ...(c.logoSize !== "md" && { size: c.logoSize }),
    ...(c.logoShape !== "square" && { shape: c.logoShape }),
  };
  if (Object.keys(extra).length === 0) return mark.value;
  return typeof mark.value === "object" && "node" in mark.value ? { ...mark.value, ...extra } : { node: mark.value, ...extra };
}

/**
 * The sink's two constrained props, leaving the state as the ONE pair `QrLogoLimit` accepts.
 *
 * The panel already makes the illegal pair unreachable (L/M are greyed while a mark is selected, and
 * picking a mark at L/M raises the level), but a UI guard is a claim and this is the proof: the state is
 * two independent fields, the prop is a union, and this is the single place the two meet. The `"H"` branch
 * is unreachable through the controls — it is what a state restored from a URL or a stale `localStorage`
 * would land on, and it lands on the default rather than on a code that does not scan.
 */
function playgroundLimit(c: Cfg): QrLogoLimit {
  const logo = playgroundLogo(c);
  if (c.ecc === "L" || c.ecc === "M") return logo === undefined ? { ecc: c.ecc } : { ecc: "H", logo };
  return { ecc: c.ecc, logo };
}

/** The ONE source both the preview and the snippet render from, so the two cannot drift. */
function playgroundDownload(c: Cfg) {
  if (c.formats === "none") return false as const;
  const pixelSize = Number(c.pixelSize);
  return c.formats === "png" ? { fileName: "survey-01", pixelSize } : { formats: ["png", "svg"] as const, fileName: "survey-01", pixelSize };
}

/**
 * Rewrite a mark's snippet to carry the `logo` fields the controls set. The bare-node spellings become
 * the object form.
 *
 * **One helper taking a LIST, rather than one per field.** It was `withSize`, splicing a single string
 * into the literal; a second control means a second field, and a second splicer would be two functions
 * racing to edit the same text at the same offset. `playgroundLogo` builds the same fields in the same
 * order, which is what keeps the preview and the snippet the same call.
 */
function withLogoFields(code: string, fields: readonly string[]): string {
  if (fields.length === 0) return code;
  if (code.startsWith("logo={{")) return `logo={{${fields.map((f) => `\n    ${f},`).join("")}${code.slice("logo={{".length)}`;
  // `logo={<ZapIcon />}` → `logo={{ size: "lg", shape: "circle", node: <ZapIcon /> }}`
  return `logo={{ ${fields.join(", ")}, node: ${code.slice("logo={".length, -1)} }}`;
}

function buildQrCodeCode(c: Cfg): string {
  const props = [`value="${c.value}"`];
  // A snippet that spells out every default teaches that they must be spelled out.
  if (c.ecc !== "H") props.push(`ecc="${c.ecc}"`);
  const mark = MARKS[c.logo];
  if (mark.code !== null) {
    const fields = [...(c.logoSize === "md" ? [] : [`size: "${c.logoSize}"`]), ...(c.logoShape === "square" ? [] : [`shape: "${c.logoShape}"`])];
    props.push(withLogoFields(mark.code, fields));
  }
  if (c.color !== "#000000") props.push(`color="${c.color}"`);
  if (c.eyeColor !== "inherit") props.push(`eyeColor="${c.eyeColor}"`);
  if (c.pupilColor !== "inherit") props.push(`pupilColor="${c.pupilColor}"`);
  if (c.modules !== "square") props.push(`modules="${c.modules}"`);
  if (c.eyes !== "square") props.push(`eyes="${c.eyes}"`);
  if (c.formats !== "none") {
    const formats = c.formats === "both" ? `formats: ["png", "svg"], ` : "";
    const px = c.pixelSize === "1024" ? "" : `, pixelSize: ${c.pixelSize}`;
    props.push(`download={{ ${formats}fileName: "survey-01"${px} }}`);
  }
  props.push(`className="${c.width}"`);
  return `<QrCode\n  ${props.join("\n  ")}\n/>`;
}

function KitchenSink() {
  const [cfg, setCfg] = React.useState<Cfg>({
    value: DEMO_URL,
    ecc: "H",
    logo: "none",
    logoSize: "md",
    logoShape: "square",
    color: "#000000",
    eyeColor: "inherit",
    pupilColor: "inherit",
    modules: "square",
    eyes: "square",
    formats: "png",
    pixelSize: "1024",
    width: "max-w-56",
  });
  const set = <K extends keyof Cfg>(key: K, v: Cfg[K]) => setCfg((c) => ({ ...c, [key]: v }));
  const hasLogo = cfg.logo !== "none";

  return (
    <StoryPlayground
      title="Playground"
      description="Every prop at once. The code below reflects the live controls — including which defaults it can leave out."
      controls={
        <>
          <ControlTextInput label="Value" value={cfg.value} onChange={(v) => set("value", v)} />
          <Field
            label="Error correction"
            hint={
              hasLogo
                ? `Recovers ${ECC_RECOVERY[cfg.ecc]} of the code. L and M cannot carry a mark — the hole outspends what they recover, and the code stops scanning.`
                : `Recovers ${ECC_RECOVERY[cfg.ecc]} of the code. H is the default.`
            }
          >
            <SegmentedControl aria-label="Error correction" value={cfg.ecc} options={eccOptions(hasLogo)} onChange={(v) => set("ecc", v)} />
          </Field>
          <ControlSelect
            label="Logo"
            value={cfg.logo}
            hint="A centre mark, drawn inside the svg. It is FITTED to its box, so the size you author does not matter — only its aspect."
            options={Object.entries(MARKS).map(([value, m]) => ({ value: value as MarkKey, label: m.label }))}
            onChange={(v) =>
              // The other half of the guard: a mark picked while the level is L/M raises the level with it,
              // rather than leaving the preview on a code that does not scan.
              setCfg((c) => ({ ...c, logo: v, ecc: v !== "none" && (c.ecc === "L" || c.ecc === "M") ? "H" : c.ecc }))
            }
          />
          {/* `logo.size` and `logo.shape` are FIELDS OF `logo`, so with no mark there is no object for
              them to be fields of — they are absent, not disabled. That is the opposite call from
              `ControlSelect.disabled` (a prop the component still takes and ignores, where a greyed row
              says "exists, not right now"), and the difference is exactly that: these two do not exist
              until `logo` does. */}
          {hasLogo && (
            <>
              <Field
                label="Logo size"
                hint="Three measured steps. `lg` sometimes renders exactly what `md` does — a hole snaps to an odd module count, so the two collapse at some versions."
              >
                <SegmentedControl
                  aria-label="Logo size"
                  value={cfg.logoSize}
                  options={[
                    { value: "sm", label: "sm" },
                    { value: "md", label: "md" },
                    { value: "lg", label: "lg" },
                  ]}
                  onChange={(v) => set("logoSize", v)}
                />
              </Field>
              <Field
                label="Logo shape"
                hint="Cuts the hole as a box or a disc — a PILL at any aspect but 1. A disc erases ~21% fewer modules, so a round mark costs the code 11–20% fewer codewords at the same rendered size."
              >
                <SegmentedControl
                  aria-label="Logo shape"
                  value={cfg.logoShape}
                  options={[
                    { value: "square", label: "square" },
                    { value: "circle", label: "circle" },
                  ]}
                  onChange={(v) => set("logoShape", v)}
                />
              </Field>
            </>
          )}
          <ControlSelect
            label="Color"
            value={cfg.color}
            hint={`Symbol contrast ${COLOR_OPTIONS.find((o) => o.value === cfg.color)?.contrast}. The plate is always white.`}
            options={COLOR_OPTIONS.map((o) => ({ value: o.value, label: `${o.label} — ${o.value}` }))}
            onChange={(v) => set("color", v)}
          />
          <ControlSelect
            label="Eye color"
            value={cfg.eyeColor}
            hint="The three finder rings. Left alone it follows `color` — and the finders stay inside the module path."
            options={[
              { value: "inherit" as const, label: "inherit from color" },
              ...COLOR_OPTIONS.map((o) => ({ value: o.value, label: `${o.label} — ${o.value}` })),
            ]}
            onChange={(v) => set("eyeColor", v)}
          />
          <ControlSelect
            label="Pupil color"
            value={cfg.pupilColor}
            hint="The finders' 3×3 centres. Follows `eyeColor` unless named."
            options={[
              { value: "inherit" as const, label: "inherit from eyeColor" },
              ...COLOR_OPTIONS.map((o) => ({ value: o.value, label: `${o.label} — ${o.value}` })),
            ]}
            onChange={(v) => set("pupilColor", v)}
          />
          <Field label="Modules" hint="The shape every dark module is drawn as.">
            <SegmentedControl aria-label="Module shape" value={cfg.modules} options={MODULE_OPTIONS} onChange={(v) => set("modules", v)} />
          </Field>
          <Field
            label="Eyes"
            hint={
              cfg.modules === "square"
                ? "The corner of the three finder patterns."
                : "The corner only — a shaped `modules` always draws the finders solid, or they stop being findable."
            }
          >
            <SegmentedControl aria-label="Eye shape" value={cfg.eyes} options={EYE_OPTIONS} onChange={(v) => set("eyes", v)} />
          </Field>
          <Field label="Download formats">
            <SegmentedControl
              aria-label="Download formats"
              value={cfg.formats}
              options={[
                { value: "none", label: "off" },
                { value: "png", label: "png" },
                { value: "both", label: "png + svg" },
              ]}
              onChange={(v) => set("formats", v)}
            />
          </Field>
          <ControlSelect
            label="Download pixel size"
            value={cfg.pixelSize}
            disabled={cfg.formats === "none"}
            hint={cfg.formats === "none" ? "Only applies once a download is on." : "The PNG raster edge, snapped down to whole pixels per module."}
            options={[
              { value: "512", label: "512" },
              { value: "1024", label: "1024 (default)" },
              { value: "2048", label: "2048" },
            ]}
            onChange={(v) => set("pixelSize", v)}
          />
          <Field label="Class name" hint="There is no size prop — bound the WIDTH.">
            <SegmentedControl
              aria-label="Width"
              value={cfg.width}
              options={[
                { value: "w-32", label: "w-32" },
                { value: "max-w-56", label: "max-w-56" },
                { value: "w-full", label: "w-full" },
              ]}
              onChange={(v) => set("width", v)}
            />
          </Field>
        </>
      }
      footer={<CodeBlock code={buildQrCodeCode(cfg)} />}
      preview={
        <QrCode
          value={cfg.value}
          {...playgroundLimit(cfg)}
          color={cfg.color}
          eyeColor={cfg.eyeColor === "inherit" ? undefined : cfg.eyeColor}
          pupilColor={cfg.pupilColor === "inherit" ? undefined : cfg.pupilColor}
          modules={cfg.modules}
          eyes={cfg.eyes}
          download={playgroundDownload(cfg)}
          className={cfg.width}
        />
      }
    />
  );
}

/* ============================================================================ */
/*  STORY 1 — a survey code for a printed poster (P-54)                         */
/* ============================================================================ */

function SurveyPoster() {
  const [id, setId] = React.useState("SV-01");
  const url = `https://liff.line.me/ajt-loyalty/survey/${id}`;

  return (
    <StoryPlayground
      title="A survey code for a printed poster"
      description="The job this was filed for: one link per survey, printed and put up in-store. The destination is rendered as TEXT beside the code, because a sighted reader with no phone has no other way in — that is the page's copy, not the component's."
      controls={<ControlTextInput label="Survey id" value={id} onChange={setId} />}
      footer={
        <CodeBlock
          code={`{/* The code itself — level H by default, so it survives a scuff. */}
<QrCode
  value={\`https://liff.line.me/ajt-loyalty/survey/\${survey.id}\`}
  logo={<ZapIcon />}
  download={{ formats: ["png", "svg"], fileName: \`survey-\${survey.id}\` }}
  className="max-w-56"
/>

{/* The destination as text. The page owns this, and owns its truncation. */}
<p className="text-sm text-tertiary">{url}</p>`}
        />
      }
      preview={
        <Card className="flex max-w-sm flex-col items-center gap-4">
          <QrCode value={url} logo={<ZapIcon />} download={{ formats: ["png", "svg"], fileName: `survey-${id}` }} className="max-w-56" />
          <p className="w-full truncate text-center text-sm text-tertiary" title={url}>
            {url}
          </p>
        </Card>
      }
    />
  );
}

/* ============================================================================ */
/*  STORY 2 — an on-pack batch code (P-56)                                      */
/* ============================================================================ */

const ON_PACK_CODE = `<QrCode
  value={\`https://liff.line.me/ajt-loyalty/code/\${batch.id}\`}
  logo={<LeafIcon />}
  download={{ formats: ["png", "svg"], fileName: \`batch-\${batch.id}\` }}
  className="max-w-56"
/>`;

function OnPackBatch() {
  const url = "https://liff.line.me/ajt-loyalty/code/B-2415";

  return (
    <Card className="flex max-w-sm flex-col items-center gap-3">
      <QrCode value={url} logo={<LeafIcon />} download={{ formats: ["png", "svg"], fileName: "batch-B-2415" }} className="max-w-56" />
      <div className="flex flex-col items-center gap-1">
        <Badge color="neutral" size="sm">
          Batch B-2415
        </Badge>
        <p className="text-center text-xs text-tertiary">Printed on pack. Error correction level H, so a scuffed code still scans.</p>
      </div>
    </Card>
  );
}

/* ============================================================================ */
/*  STORY 3 — error correction, side by side                                    */
/* ============================================================================ */

const ECC_GRID_CODE = `<QrCode value={url} ecc="L" className="w-32" />

<QrCode value={url} ecc="M" className="w-32" />

<QrCode value={url} ecc="Q" className="w-32" />

<QrCode value={url} className="w-32" />`;

/** A payload long enough that the density trade is visible rather than theoretical. */
const DENSE_VALUE = `https://liff.line.me/ajt-loyalty/survey/SV-01?utm_source=in-store-poster&utm_medium=qr&utm_campaign=2026-q3-loyalty-refresh&ref=${"b".repeat(60)}`;

function EccGrid() {
  return (
    <div className="flex flex-wrap gap-6">
      {(["L", "M", "Q", "H"] as const).map((ecc) => (
        <div key={ecc} className="flex flex-col items-center gap-2">
          <QrCode value={DENSE_VALUE} ecc={ecc} className="w-32" />
          <p className="text-xs text-tertiary">
            <span className="font-medium text-secondary">{ecc}</span> · recovers {ECC_RECOVERY[ecc]}
            {ecc === "H" ? " · default" : ""}
          </p>
        </div>
      ))}
    </div>
  );
}

/* ============================================================================ */
/*  STORY — a branded code                                                      */
/* ============================================================================ */

const BRAND_CODE = `{/* A brand's own code: dark data, its colour at the corners, rounded modules and
    eyes, its mark in the middle. Every axis is a named member — no arbitrary styling. */}
<QrCode
  value="https://liff.line.me/ajt-loyalty/survey/SV-01"
  color="#111827"
  eyeColor="#06C755"
  modules="rounded"
  eyes="rounded"
  logo={{ node: <LeafIcon />, size: "lg" }}
  download={{ formats: ["png", "svg"], fileName: "add-friend" }}
  className="max-w-56"
/>`;

function BrandCode() {
  return (
    <div className="flex flex-wrap items-start gap-8">
      <QrCode
        value={SURVEY_URL}
        color="#111827"
        eyeColor={LINE_GREEN}
        modules="rounded"
        eyes="rounded"
        logo={{ node: <LeafIcon />, size: "lg" }}
        download={{ formats: ["png", "svg"], fileName: "add-friend" }}
        className="max-w-56"
      />
      <Card className="max-w-sm">
        <dl className="flex flex-col gap-3 text-sm">
          {[
            ["color", "#111827 — the data modules, near-black for the widest print margin"],
            ["eyeColor", `${LINE_GREEN} — the finder rings only. \`pupilColor\` follows it unless named, so the corners read as one mark`],
            ["modules", "rounded — inset to 85% of its cell, so every module keeps a gap"],
            ["eyes", "rounded — the corner only; the ring stays one module thick"],
            ["logo", 'a square mark at size "lg", fitted to its box so the ink fills it'],
          ].map(([prop, note]) => (
            <div key={prop} className="flex flex-col gap-0.5">
              <dt className="font-medium text-secondary">{prop}</dt>
              <dd className="text-tertiary">{note}</dd>
            </div>
          ))}
        </dl>
      </Card>
    </div>
  );
}

/* ============================================================================ */
/*  STORY — module × eye                                                        */
/* ============================================================================ */

const SHAPE_MATRIX_CODE = `{/* modules and eyes are two independent unions — all nine combinations are valid. */}
<QrCode value={url} className="w-28" />

<QrCode value={url} eyes="rounded" className="w-28" />

<QrCode value={url} modules="dot" eyes="circle" className="w-28" />`;

function ShapeMatrix() {
  return (
    <div className="flex flex-col gap-6">
      {MODULE_OPTIONS.map((m) => (
        <div key={m.value} className="flex flex-wrap items-start gap-6">
          {EYE_OPTIONS.map((e) => (
            <div key={e.value} className="flex flex-col items-center gap-2">
              <QrCode value={SURVEY_URL} modules={m.value} eyes={e.value} className="w-28" />
              <p className="text-xs text-tertiary">
                <span className="font-medium text-secondary">{m.value}</span> · {e.value}
              </p>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

/* ============================================================================ */
/*  STORY — the contrast floor                                                  */
/* ============================================================================ */

const CONTRAST_CODE = `{/* Symbol contrast is 1 − relative luminance, against the always-white plate. */}
<QrCode value={url} color="#06C755" className="w-32" />

{/* Below 45% this dev-warns. It still decodes from a screen — what it loses is
    the margin a camera needs on a matte label, at an angle, under warm light. */}
<QrCode value={url} color="#CCCCCC" className="w-32" />`;

function ContrastFloor() {
  return (
    <div className="flex flex-wrap gap-6">
      {COLOR_OPTIONS.map((c) => (
        <div key={c.value} className="flex flex-col items-center gap-2">
          <QrCode value={SURVEY_URL} color={c.value} className="w-32" />
          <p className="text-center text-xs text-tertiary">
            <span className="font-medium text-secondary">{c.label}</span>
            <br />
            {c.contrast}
          </p>
        </div>
      ))}
    </div>
  );
}

/* ============================================================================ */
/*  STORY — a wide centre mark                                                  */
/* ============================================================================ */

const WIDE_MARK_CODE = `{/* A bare node gets a SQUARE hole. \`{ node, aspect }\` re-shapes it to that
    ratio while holding its area, so a wider mark is also a shorter one and never
    covers more of the code. Clamped to 0.5–2: past that a version-3 code at level
    H is over its Reed–Solomon budget.

    The mark is FITTED to its box, so the size you author does not matter — only
    its aspect, which is what decides the hole's shape.

    A wide mark has to be wide by NATURE, not by arrangement: the fit is taken from
    the mark's NARROW axis, so a square glyph in a 2:1 hole letterboxes and the hole
    reads as an empty band.

    Which is also why a wordmark must be PATHS and never <text>: text measures by
    the font's box rather than by its glyphs, so a third of it is leading the fit
    would scale up as if it were ink — and a downloaded .svg carries no font
    either way. */}
<QrCode
  value={url}
  logo={{
    aspect: 2,
    node: (
      <>
        <rect x="0" y="10" width="9" height="14" rx="1.5" fill="currentColor" />
        <rect x="13" y="0" width="9" height="24" rx="1.5" fill="currentColor" />
        <rect x="26" y="15" width="9" height="9" rx="1.5" fill="currentColor" />
        <rect x="39" y="5" width="9" height="19" rx="1.5" fill="currentColor" />
      </>
    ),
  }}
  className="max-w-56"
/>`;

function WideMark() {
  return (
    <div className="flex flex-wrap items-start gap-6">
      {(
        [
          { key: "monogram", aspect: 1, label: "aspect 1 — the default square" },
          { key: "bars", aspect: 2, label: "aspect 2 — a wide mark" },
          { key: "barsTall", aspect: 0.5, label: "aspect 0.5 — the same mark, turned" },
        ] as const
      ).map(({ key, label }) => (
        <div key={key} className="flex flex-col items-center gap-2">
          <QrCode value={SURVEY_URL} color={LINE_GREEN} logo={MARKS[key].value} className="w-40" />
          <p className="text-xs text-tertiary">{label}</p>
        </div>
      ))}
    </div>
  );
}

const ROUND_MARK_CODE = `{/* A ROUND mark asks for a round hole. \`shape\` cuts it as a box or a disc
    — and a PILL at any aspect but 1, so it composes with a wide mark.

    It is not decoration. The hole is the only thing here that destroys codewords
    outright, and a disc erases π/4 ≈ 78.5% of the modules a square of the same
    width does: the same mark, at the same rendered size, costs the code 11–20%
    fewer codewords. The size steps do NOT grow to spend that back — it is banked
    as scan margin, which is what makes a round hole strictly safer than a square.

    Declare it when the artwork really is round: the overflow check measures a
    bounding BOX, and a box cannot tell round ink from square, so a square mark
    declared \`circle\` puts its corners where the code still lives. */}
<QrCode
  value={url}
  logo={{
    shape: "circle",
    node: (
      <path
        fillRule="evenodd"
        fill="currentColor"
        d="M0 12 A12 12 0 1 1 24 12 A12 12 0 1 1 0 12 Z M8 7 H16 V9.5 L11.5 14.5 H16 V17 H8 V14.5 L12.5 9.5 H8 Z"
      />
    ),
  }}
  className="max-w-56"
/>`;

/**
 * The disc monogram in both holes.
 *
 * The mark is the same size in each cell — that is the point, and it is why the labels quote codewords
 * rather than pixels. There is no soft-box step between them: a shallow radius on a white-on-white hole
 * flips no module at all until the hole is 13 modules wide, so it rendered as a third spelling of
 * `square`.
 */
function RoundMark() {
  return (
    <div className="flex flex-wrap items-start gap-6">
      {(
        [
          { shape: "square", label: "square — the default" },
          { shape: "circle", label: "circle — 11–20% fewer codewords" },
        ] as const
      ).map(({ shape, label }) => (
        <div key={shape} className="flex flex-col items-center gap-2">
          <QrCode value={SURVEY_URL} color={LINE_GREEN} logo={{ node: MONOGRAM, shape, size: "lg" }} className="w-40" />
          <p className="text-xs text-tertiary">{label}</p>
        </div>
      ))}
    </div>
  );
}

/* ============================================================================ */
/*  STORY 4 — the centre mark                                                   */
/* ============================================================================ */

function CentreMark() {
  const [mark, setMark] = React.useState<MarkKey>("icon");
  const [tiny, setTiny] = React.useState(false);
  const { value: glyph, code } = MARKS[mark];
  const value = tiny ? "SV-01" : SURVEY_URL;

  return (
    <StoryPlayground
      title="The centre mark"
      description="A mark is a node drawn INSIDE the svg, so it survives the download — anything positioned over a QR with CSS shows on screen and vanishes from the saved file. Prefer a SOLID, low-detail shape: at ~11 modules a 2px-stroke line glyph is the wrong thing, and these catalogue icons are the compromise a copy-pasteable snippet forces. Flip 'A tiny value' and read the console: at version 1 the hole covers the finder and format patterns, which no `ecc` recovers — so it warns rather than silently shrinking."
      controls={
        <>
          <Field label="Logo">
            <SegmentedControl
              aria-label="Centre mark"
              value={mark}
              options={[
                { value: "none", label: MARKS.none.label },
                { value: "icon", label: MARKS.icon.label },
                { value: "monogram", label: MARKS.monogram.label },
                { value: "brand", label: MARKS.brand.label },
              ]}
              onChange={setMark}
            />
          </Field>
          <ControlToggle label="A tiny value" hint="5 chars ⇒ version 1, too small to carry a mark at all." checked={tiny} onChange={setTiny} />
        </>
      }
      footer={
        <CodeBlock
          code={
            code === null
              ? `{/* No mark — the plate is unbroken. */}\n<QrCode value="${value}" className="max-w-56" />`
              : `{/* A solid, low-detail mark reads at ~11 modules. */}\n<QrCode\n  value="${value}"\n  ${code}\n  className="max-w-56"\n/>`
          }
        />
      }
      preview={<QrCode value={value} logo={glyph} className="max-w-56" />}
    />
  );
}

/* ============================================================================ */
/*  STORY 5 — the quiet zone is in the image                                    */
/* ============================================================================ */

const QUIET_ZONE_CODE = `{/* padding="none" hands the gutter to the child — the code sits flush to the
    card edge and STILL scans, because the four blank modules are drawn inside
    the svg. \`p-0\` cannot remove them; they are geometry, not styling. */}
<Card padding="none" className="w-40 overflow-hidden">
  <QrCode value={url} className="w-40" />
</Card>`;

/* ============================================================================ */
/*  STORY 6 — a value that will not fit                                         */
/* ============================================================================ */

function OverCapacity() {
  const [value, setValue] = React.useState(`https://liff.line.me/ajt-loyalty/survey/SV-01?ref=${"x".repeat(1150)}`);
  const bytes = new TextEncoder().encode(value).length;

  return (
    <StoryPlayground
      title="A value that will not fit"
      description="Level H holds 1,273 bytes. Type past it and the grid does not error — the plate goes empty, the accessible name falls back to 'QR code unavailable', the download buttons disable, and the console says which way to fix it. No red, no error panel: an over-long value is a caller bug, not a state a user is in."
      controls={
        <Field label="Value" hint={`${bytes} of 1,273 bytes at level H`}>
          <Textarea aria-label="Value" rows={5} value={value} onChange={(e) => setValue(e.target.value)} />
        </Field>
      }
      footer={
        <CodeBlock
          code={`{/* Past capacity: an empty plate and a dev warning, never a throw —
    a RangeError in render white-screens the page. */}
<QrCode value={tooLong} download={{ formats: ["png", "svg"] }} className="max-w-56" />`}
        />
      }
      preview={<QrCode value={value} download={{ formats: ["png", "svg"] }} className="max-w-56" />}
    />
  );
}

/* ============================================================================ */
/*  STORY 7 — it fills its box                                                  */
/* ============================================================================ */

const WIDTH_CODE = `{/* Bound the WIDTH — the svg keeps its own square. */}
<QrCode value={url} className="w-24" />

<QrCode value={url} className="w-40" />

<QrCode value={url} className="w-full" />

{/* ❌ size-56 constrains the whole STACK, download row included. */}`;

/* ============================================================================ */
/*  STORY 8 — a page of codes, without a page of components                     */
/* ============================================================================ */

const HEADLESS_CODE = `import { qrToPngBlob, qrToSvgString } from "jenosize-ui";

// A zip of batch codes: one blob per row, no DOM and no mounted component.
for (const batch of batches) {
  const blob = await qrToPngBlob(\`https://liff.line.me/ajt-loyalty/code/\${batch.id}\`, { pixelSize: 2048 });
  await zip.add(\`\${batch.id}.png\`, blob);
}

// On a server route — pure, synchronous, no canvas.
const svg = qrToSvgString(url, { ecc: "H" });

// NEITHER takes a \`logo\`: a ReactNode has no meaning outside React. Both THROW a
// RangeError past capacity, because a caller in a loop needs to know which row failed.`;

/* ============================================================================ */
/*  REFERENCE                                                                   */
/* ============================================================================ */

const REFERENCE_ECC_CODE = `{/* ecc × logo — the only axis, and the one decision that matters in print. */}

{/* Every level, bare. The grid densifies as recovery rises; the paint never changes. */}
<QrCode value={url} ecc="L" className="w-28" />
<QrCode value={url} ecc="M" className="w-28" />
<QrCode value={url} ecc="Q" className="w-28" />
<QrCode value={url} className="w-28" />

{/* …and with a mark, which only Q and H can carry. At L or M the hole costs more
    than the level recovers, so those two codes render perfectly and decode to
    nothing — they are not drawn here, and the component dev-warns if you write them. */}
<QrCode value={url} ecc="Q" logo={<ZapIcon />} className="w-28" />
<QrCode value={url} logo={<ZapIcon />} className="w-28" />`;

/**
 * Every level bare, then the two that can carry a mark.
 *
 * **L + `logo` and M + `logo` are deliberately absent.** They were here, drawn as ordinary cells, and
 * they do not decode — a reference grid that renders a dead code is how a reader learns to write the
 * combination the component warns about. Labelling them was the first fix and it was the wrong one: a
 * library should not ship a broken code even as a labelled specimen.
 *
 * The verdicts are pinned in `tests/visual/qr-decode.spec.ts` against zxing-wasm at this exact value, so
 * "Q and H carry a mark, L and M do not" fails there rather than going quietly stale here. It is a fact
 * about THIS value as much as about the level — `SURVEY_URL` is 45 characters, and at L a mark needs
 * roughly 120 before the code survives it. Full ladder: `docs/components/qr-code.md` § Error correction.
 */
// Typed as the levels a mark is LEGAL on, not as `QrEcc[]` — a widened annotation makes `<QrCode>` reject
// the map body, which is the type doing the same job this constant's comment does.
const ECC_WITH_MARK: readonly Extract<QrEcc, "Q" | "H">[] = ["Q", "H"];

function ReferenceEccMatrix() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end gap-6">
        {(["L", "M", "Q", "H"] as const).map((ecc) => (
          <div key={ecc} className="flex flex-col items-center gap-2">
            <QrCode value={SURVEY_URL} ecc={ecc} className="w-28" />
            <p className="text-xs text-tertiary">{ecc} · bare</p>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap items-end gap-6">
        {ECC_WITH_MARK.map((ecc) => (
          <div key={ecc} className="flex flex-col items-center gap-2">
            <QrCode value={SURVEY_URL} ecc={ecc} logo={<ZapIcon />} className="w-28" />
            <p className="text-xs text-tertiary">{ecc} + logo</p>
          </div>
        ))}
      </div>
    </div>
  );
}

const REFERENCE_SIZE_CODE = `{/* sm — a discreet mark on a dense code */}
<QrCode value={url} logo={{ node: <ZapIcon />, size: "sm" }} className="w-32" />

{/* md — the default, and what a bare node gets */}
<QrCode value={url} logo={<ZapIcon />} className="w-32" />

{/* lg — as large as a mark can safely be. On some versions it renders exactly
    what md does: a hole snaps to an odd module count, so the two collapse. */}
<QrCode value={url} logo={{ node: <ZapIcon />, size: "lg" }} className="w-32" />`;

/** Two versions, because the collapse is the thing a reader has to see to believe. */
function ReferenceSizeSteps() {
  return (
    <div className="flex flex-col gap-6">
      {[
        { label: "version 6", value: SURVEY_URL, note: "md and lg collapse onto one hole here" },
        { label: "version 7", value: `${SURVEY_URL}?utm_source=pack&utm_campaign=q3`, note: "three distinct steps" },
      ].map((row) => (
        <div key={row.label} className="flex flex-col gap-2">
          <p className="text-xs text-tertiary">
            {row.label} — {row.note}
          </p>
          <div className="flex flex-wrap items-end gap-6">
            {(["sm", "md", "lg"] as QrLogoSize[]).map((size) => (
              <div key={size} className="flex flex-col items-center gap-2">
                <QrCode value={row.value} logo={{ node: <ZapIcon />, size }} className="w-32" />
                <p className="text-xs text-tertiary">{size}</p>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

const REFERENCE_SHAPE_CODE = `{/* logo.shape × logo.aspect — one radius, taken from the hole's SHORT side,
    which is what makes "disc" and "pill" the same rule rather than two. */}

{/* square — the default, and what a bare node gets */}
<QrCode value={url} logo={{ node: mark, size: "lg" }} className="w-32" />

{/* circle — a disc at aspect 1 */}
<QrCode value={url} logo={{ node: mark, size: "lg", shape: "circle" }} className="w-32" />

{/* …and a PILL at any other aspect, which is the hole a wide mark wants */}
<QrCode value={url} logo={{ node: wideMark, size: "lg", aspect: 2, shape: "circle" }} className="w-32" />`;

/** Every shape at every aspect, so the pill is on the page rather than only in the prose. */
function ReferenceHoleShapes() {
  return (
    <div className="flex flex-col gap-6">
      {(
        [
          { aspect: 1, node: MONOGRAM, label: "aspect 1 — a disc" },
          { aspect: 2, node: WIDE_BARS, label: "aspect 2 — a pill, lying down" },
          { aspect: 0.5, node: TALL_BARS, label: "aspect 0.5 — a pill, standing up" },
        ] as const
      ).map((row) => (
        <div key={row.aspect} className="flex flex-col gap-2">
          <p className="text-xs text-tertiary">{row.label}</p>
          <div className="flex flex-wrap items-end gap-6">
            {(["square", "circle"] as QrLogoShape[]).map((shape) => (
              <div key={shape} className="flex flex-col items-center gap-2">
                <QrCode value={SURVEY_URL} logo={{ node: row.node, aspect: row.aspect, shape, size: "lg" }} className="w-32" />
                <p className="text-xs text-tertiary">{shape}</p>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

const REFERENCE_TINT_CODE = `{/* one colour — the finders stay inside the module path */}
<QrCode value={url} color="#111827" className="w-32" />

{/* eyeColor — the rings, and the pupils follow them */}
<QrCode value={url} color="#111827" eyeColor="#06C755" className="w-32" />

{/* pupilColor — named separately, so the symbol carries three colours */}
<QrCode value={url} color="#111827" eyeColor="#06C755" pupilColor="#111827" className="w-32" />

{/* the cascade collapsed: naming the same colour three times paints one path */}
<QrCode value={url} color="#06C755" eyeColor="#06C755" pupilColor="#06C755" className="w-32" />`;

function ReferenceTints() {
  const DARK = "#111827";
  const rows: { label: string; props: Pick<QrCodeProps, "color" | "eyeColor" | "pupilColor"> }[] = [
    { label: "color alone", props: { color: DARK } },
    { label: "+ eyeColor", props: { color: DARK, eyeColor: LINE_GREEN } },
    { label: "+ pupilColor", props: { color: DARK, eyeColor: LINE_GREEN, pupilColor: DARK } },
    { label: "all three equal", props: { color: LINE_GREEN, eyeColor: LINE_GREEN, pupilColor: LINE_GREEN } },
  ];
  return (
    <div className="flex flex-wrap items-end gap-6">
      {rows.map((row) => (
        <div key={row.label} className="flex flex-col items-center gap-2">
          <QrCode value={SURVEY_URL} {...row.props} className="w-32" />
          <p className="text-xs text-tertiary">{row.label}</p>
        </div>
      ))}
    </div>
  );
}

const REFERENCE_DOWNLOAD_CODE = `{/* off — the default. \`false\` is the named off state; \`download={{}}\` is a type error. */}
<QrCode value={url} className="w-32" />

{/* png alone — one button */}
<QrCode value={url} download={{ fileName: "qr" }} className="w-32" />

{/* both — one button per format, in the order given */}
<QrCode value={url} download={{ formats: ["png", "svg"] }} className="w-32" />`;

const REFERENCE_EDGE_CODE = `{/* An unencodable value — an empty plate, a fallback name, disabled buttons. */}
<QrCode value="" download={{ formats: ["png", "svg"] }} className="w-32" />

{/* A non-Latin value. The raster path is \`encodeURIComponent\`, not \`btoa\` — btoa
    throws InvalidCharacterError on any non-Latin1 codepoint, so this exact input is
    what a base64 data-URI would have failed on. */}
<QrCode value="https://jenosize.com/แบบสำรวจ/ความพึงพอใจ" className="w-32" />

{/* aria-label overrides the generated name AND removes the sr-only copy of the
    value, so it is not announced twice. */}
<QrCode value={url} aria-label="Survey SV-01" className="w-32" />`;

const QR_LABELS_NOTE =
  "Four keys. `name` is a Label<Ctx> — a sentence with a hole — and its ctx carries the value as an already-formatted display string, so a translator reorders words rather than reimplementing anything. `aria-label` is per-instance CONTENT and still outranks the table.";

const QR_LABELS_CODE = `import { JenosizeUIProvider, QrCode } from "jenosize-ui";

{/* App-wide: every code and every download button in the app. */}
<JenosizeUIProvider
  labels={{
    qrCode: {
      name: ({ value }) => \`คิวอาร์โค้ดสำหรับ \${value}\`,
      unavailable: "ไม่สามารถสร้างคิวอาร์โค้ด",
      downloadPng: "บันทึก PNG",
      downloadSvg: "บันทึก SVG",
    },
  }}
>
  {children}
</JenosizeUIProvider>

{/* Per instance — the more specific statement, so it wins. A key that takes a ctx
    also accepts a plain string, for a language that does not need the hole. */}
<QrCode value={url} labels={{ downloadPng: "เซฟรูป" }} download={{ formats: ["png"] }} />`;

/* ---------------------------------------------------------------- page */

export function QrCodePage() {
  return (
    <div className="flex flex-col gap-12">
      <PageHeader
        title="QR code"
        description="A QR code drawn as an SVG at print-grade error correction, with an optional centre mark, downloadable as PNG or SVG. The quiet zone and the black-on-white are functional geometry, not styling — a camera reads this, so neither is themed and neither is a prop."
        importLine={'import { QrCode } from "jenosize-ui"'}
      />

      <KitchenSink />

      {/* ================================ STORIES ============================ */}
      <Category
        title="Stories"
        description="The two jobs it was filed for, then the one decision that determines whether a printed code works, then how it fails."
      />

      <SurveyPoster />

      <ExampleBlock
        hero
        title="An on-pack batch code"
        description="One code per production batch, printed on packaging. Same component, different copy beside it — and the copy is the page's, because only the page knows what it is promising. This is the story the download spec clicks, so it keeps both formats and a mark."
        code={ON_PACK_CODE}
      >
        <OnPackBatch />
      </ExampleBlock>

      <ExampleBlock
        title="Error correction, side by side"
        description="One value, four levels. Higher recovery costs density: the same payload needs more modules, so at a fixed width each module gets smaller. For a bare URL that is free; for this 190-character one it is visible. A logo spends the same budget as physical damage, which is why H is the default."
        code={ECC_GRID_CODE}
      >
        <EccGrid />
      </ExampleBlock>

      <CentreMark />

      <ExampleBlock
        title="A branded code"
        description="Colour, module shape and eye shape, on the code they were added for. Every value is a member of a named union or a hex the component measures — there is no arbitrary styling, and the plate stays white because a camera reads it. Both downloads carry the whole thing."
        code={BRAND_CODE}
      >
        <BrandCode />
      </ExampleBlock>

      <ExampleBlock
        title="Module and eye shapes"
        description="Two independent unions, all nine combinations valid. One rule is not a preference: a shaped `modules` always draws the finder patterns solid, whatever `eyes` says — left in the module loop a finder gets built out of dots and stops producing the run ratio a detector scans for. Every square here decodes; the twelve that did not are why the rule exists."
        code={SHAPE_MATRIX_CODE}
      >
        <ShapeMatrix />
      </ExampleBlock>

      <ExampleBlock
        title="How dark a brand colour has to be"
        description="Symbol contrast — the ISO/IEC 15415 measure, `1 − relative luminance` against the white plate — not a WCAG ratio, which is calibrated for reading text on a screen and is harshest exactly where brand colours live. Below 45% the component dev-warns. It is a PRINT margin: the last code here still decodes from a screen, and loses its headroom on paper."
        code={CONTRAST_CODE}
      >
        <ContrastFloor />
      </ExampleBlock>

      <ExampleBlock
        title="A wide centre mark"
        description="A bare node gets a square hole; `{ node, aspect }` re-shapes it while holding its area, so a wider mark is a shorter one and never covers more of the code. Bounded to 0.5–2 by Reed–Solomon rather than by geometry — a codeword is taller than it is wide, so a wide hole shreds more of them than a square one of the same size."
        code={WIDE_MARK_CODE}
      >
        <WideMark />
      </ExampleBlock>

      <ExampleBlock
        title="A round centre mark"
        description="`{ node, shape }` cuts the hole as a box or a disc — a PILL at any aspect but 1, so it composes with a wide mark. A disc erases π/4 ≈ 78.5% of the modules a square of the same width does, so a round mark at the SAME rendered size costs the code 11–20% fewer codewords; the size steps do not grow to spend that back, so it is banked as scan margin. Swept over 1,080 decodes: nothing decodes worse than its square sibling, and 11 codes decode where the square one is dead."
        code={ROUND_MARK_CODE}
      >
        <RoundMark />
      </ExampleBlock>

      <ExampleBlock
        title="The quiet zone is in the image"
        description="Four blank modules on every side, always. A QR flush against a card edge does not scan — the scanner cannot find the finder patterns' boundary — so the margin is drawn INSIDE the svg where no call site can take it away. Here the card has no padding at all and the code still keeps its border."
        code={QUIET_ZONE_CODE}
      >
        <Card padding="none" className="w-40 overflow-hidden">
          <QrCode value={SURVEY_URL} className="w-40" />
        </Card>
      </ExampleBlock>

      <OverCapacity />

      <ExampleBlock
        title="It fills its box"
        description="There is no size prop. The svg is `w-full aspect-square`, so bound the WIDTH and it stays square. A `size-*` class would constrain the whole stack — the accessible name and the download row live under the code — which is why the PNG's resolution has its own name, `download.pixelSize`."
        code={WIDTH_CODE}
      >
        <div className="flex flex-wrap items-end gap-6">
          <QrCode value={SURVEY_URL} className="w-24" />
          <QrCode value={SURVEY_URL} className="w-40" />
          <div className="w-56">
            <QrCode value={SURVEY_URL} className="w-full" />
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="A page of codes, without a page of components"
        description="The headless half of the same feature, for P-56's batches: two functions that take a value and give back bytes. Use the component when there is a centre mark; use these when there is a loop and no DOM to spare."
        code={HEADLESS_CODE}
      >
        <CodeBlock code={HEADLESS_CODE} />
      </ExampleBlock>

      {/* =============================== REFERENCE =========================== */}
      <Category
        title="Reference"
        description="The exhaustive matrix — every level, with and without a mark, every download shape, and the edges. Coverage lives here so the stories stay focused."
      />

      <ExampleBlock
        title="ecc × logo"
        description="Every level bare, then the two that can carry a mark. The grid densifies as recovery rises; the paint never changes. `L` and `M` are missing from the second row on purpose — at this 45-character value the hole costs more than either level recovers, so those codes render perfectly and decode to nothing. `Q` is the floor for a marked code, `H` is the default, and the component dev-warns if you write the other two."
        code={REFERENCE_ECC_CODE}
      >
        <ReferenceEccMatrix />
      </ExampleBlock>

      <ExampleBlock
        title="logo.size"
        description="The three steps at two versions. They are not always three distinct footprints — a hole snaps to an odd module count, so `md` and `lg` collapse onto one at some versions. That is the cost of a step measured against a decoder rather than against the budget arithmetic: 30% kept them apart everywhere and produced codes that did not scan."
        code={REFERENCE_SIZE_CODE}
      >
        <ReferenceSizeSteps />
      </ExampleBlock>

      <ExampleBlock
        title="logo.shape × logo.aspect"
        description="One radius, taken from the hole's SHORT side — which is what makes `circle` a disc at aspect 1 and a pill at every other, rather than two separate rules. The mark's box does not move between cells in a row: a round hole is not a smaller hole, it is the same box with its corners given back to the code."
        code={REFERENCE_SHAPE_CODE}
      >
        <ReferenceHoleShapes />
      </ExampleBlock>

      <ExampleBlock
        title="color × eyeColor × pupilColor"
        description="The cascade is `pupilColor ?? eyeColor ?? color`, so one colour still paints everything. Naming a tint splits the finders into their own two paths, because one element carries one fill — and the comparison is on resolved colours, so the last code here is a single path again."
        code={REFERENCE_TINT_CODE}
      >
        <ReferenceTints />
      </ExampleBlock>

      <ExampleBlock title="download" description="All three shapes, so the button row's every state is on the page." code={REFERENCE_DOWNLOAD_CODE}>
        <div className="flex flex-wrap items-start gap-8">
          <QrCode value={SURVEY_URL} className="w-32" />
          <QrCode value={SURVEY_URL} download={{ fileName: "qr" }} className="w-32" />
          <QrCode value={SURVEY_URL} download={{ formats: ["png", "svg"] }} className="w-32" />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Edges"
        description="An unencodable value, a Thai payload, and an `aria-label` override. The Thai one is not decoration: it is the input a base64 data-URI would throw `InvalidCharacterError` on, which is why the raster path uses `encodeURIComponent`."
        code={REFERENCE_EDGE_CODE}
      >
        <div className="flex flex-wrap items-start gap-8">
          <QrCode value="" download={{ formats: ["png", "svg"] }} className="w-32" />
          <QrCode value="https://jenosize.com/แบบสำรวจ/ความพึงพอใจ" className="w-32" />
          <QrCode value={SURVEY_URL} aria-label="Survey SV-01" className="w-32" />
        </div>
      </ExampleBlock>

      <LabelsBlock note={QR_LABELS_NOTE} code={QR_LABELS_CODE} />
    </div>
  );
}
