import { Bell, Building2, Check, Inbox, MessageSquare, Star } from "lucide-react";
import * as React from "react";

import { Avatar, Indicator, Tabs, type IndicatorShape, type IndicatorSize, type IndicatorTone, type TabItem } from "../../src";
import { CodeBlock } from "../ui/CodeBlock";
import { ControlPanel } from "../ui/controls/ControlPanel";
import { ControlSelect } from "../ui/controls/ControlSelect";
import { ControlToggle } from "../ui/controls/ControlToggle";
import { Field } from "../ui/controls/Field";
import { SegmentedControl } from "../ui/controls/SegmentedControl";
import { ExampleBlock } from "../ui/ExampleBlock";
import { PageHeader } from "../ui/PageHeader";

/* ---------------------------------------------------------------- shared shells */

function Category({ title, description }: { title: string; description?: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1 border-t border-border pt-10">
      <h2 className="text-xl font-semibold text-fg">{title}</h2>
      {description ? <p className="text-sm text-fg-muted">{description}</p> : null}
    </div>
  );
}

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
        <div className="flex min-h-[180px] items-center justify-center rounded-lg border border-border bg-bg">{preview}</div>
        <ControlPanel>{controls}</ControlPanel>
      </div>
      {footer}
    </section>
  );
}

/* tone now includes `info` (the verified blue) — the sixth, universal tone. */
const TONE_OPTIONS = [
  { value: "neutral", label: "Neutral" },
  { value: "brand", label: "Brand" },
  { value: "success", label: "Success" },
  { value: "warning", label: "Warning" },
  { value: "error", label: "Error" },
  { value: "info", label: "Info" },
] as const;

const SIZE_OPTIONS = [
  { value: "sm", label: "sm" },
  { value: "md", label: "md" },
  { value: "lg", label: "lg" },
] as const;

const CONTENT_OPTIONS = [
  { value: "dot", label: "Dot" },
  { value: "icon", label: "Icon" },
  { value: "count", label: "Count" },
] as const;

const SHAPE_OPTIONS = [
  { value: "round", label: "Round" },
  { value: "scalloped", label: "Scalloped" },
] as const;

const COUNT_OPTIONS = [
  { value: "3", label: "3" },
  { value: "9", label: "9" },
  { value: "42", label: "42" },
  { value: "128", label: "128" },
] as const;

/* Icon glyphs the playground can drop into the marker (all size-normalized by Indicator). */
const ICON_OPTIONS = [
  { value: "check", label: "Check (seal)" },
  { value: "building", label: "Building" },
  { value: "star", label: "Star" },
] as const;
type IconKey = (typeof ICON_OPTIONS)[number]["value"];
const ICON_NODE: Record<IconKey, React.ReactNode> = { check: <Check />, building: <Building2 />, star: <Star /> };
const ICON_CODE: Record<IconKey, string> = { check: "<Check />", building: "<Building2 />", star: "<Star />" };

/* Default fill per content — a bare dot idles neutral, a count is notification red, an icon leans brand. */
const DEFAULT_TONE = { dot: "neutral", icon: "brand", count: "error" } as const;

/* ============================================================================ */
/*  KITCHEN-SINK PLAYGROUND                                                     */
/* ============================================================================ */

type Content = "dot" | "icon" | "count";
type Cfg = {
  content: Content;
  icon: IconKey;
  shape: IndicatorShape;
  tone: IndicatorTone;
  size: IndicatorSize;
  raised: boolean;
  pulse: boolean;
  bordered: boolean;
  count: number;
};

function buildIndicatorCode(c: Cfg): string {
  const p: string[] = [];
  if (c.content === "icon") p.push(`icon={${ICON_CODE[c.icon]}}`);
  else if (c.content === "count") p.push(`count={${c.count}}`, "max={99}");
  if (c.content === "icon" && c.shape !== "round") p.push(`shape="${c.shape}"`);
  if (c.tone !== DEFAULT_TONE[c.content]) p.push(`color="${c.tone}"`);
  if (c.size !== "md") p.push(`size="${c.size}"`);
  if (c.content === "dot" && c.raised) p.push("raised");
  if (c.content === "dot" && c.pulse) p.push("pulse");
  if (c.bordered) p.push("bordered");
  return p.length > 3 ? `<Indicator\n${p.map((s) => `  ${s}`).join("\n")}\n/>` : `<Indicator ${p.join(" ")} />`;
}

function previewOf(c: Cfg) {
  return (
    <Indicator
      icon={c.content === "icon" ? ICON_NODE[c.icon] : undefined}
      count={c.content === "count" ? c.count : undefined}
      max={c.content === "count" ? 99 : undefined}
      shape={c.content === "icon" ? c.shape : "round"}
      color={c.tone}
      size={c.size}
      raised={c.content === "dot" && c.raised}
      pulse={c.content === "dot" && c.pulse}
      bordered={c.bordered}
    />
  );
}

function IndicatorPlayground() {
  const [cfg, setCfg] = React.useState<Cfg>({
    content: "icon",
    icon: "check",
    shape: "scalloped",
    tone: "info",
    size: "md",
    raised: false,
    pulse: false,
    bordered: false,
    count: 9,
  });

  function set<K extends keyof Cfg>(key: K, value: Cfg[K]) {
    setCfg((c) => ({ ...c, [key]: value }));
  }

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h3 className="text-lg font-semibold text-fg">Indicator playground</h3>
        <p className="text-sm text-fg-muted">
          Content (dot · icon · count), a shape (round · scalloped), and a tone are three orthogonal knobs — a verified seal is just{" "}
          <code className="rounded bg-bg-muted px-1 py-0.5 font-mono text-xs">shape=&quot;scalloped&quot; color=&quot;info&quot; icon</code>.
        </p>
      </div>

      <div className="grid gap-6 rounded-xl border border-border bg-bg-subtle p-6 sm:grid-cols-[minmax(0,1fr)_280px]">
        <div className="flex min-h-[180px] items-center justify-center rounded-lg border border-border bg-bg">
          {/* True size — an indicator is a small marker; no artificial zoom (it would lie about its scale). */}
          {previewOf(cfg)}
        </div>

        <ControlPanel>
          <Field label="Content">
            <SegmentedControl aria-label="Content" value={cfg.content} options={CONTENT_OPTIONS} onChange={(v) => set("content", v)} />
          </Field>
          {cfg.content === "icon" ? (
            <>
              <ControlSelect label="Icon" value={cfg.icon} options={ICON_OPTIONS} onChange={(v) => set("icon", v)} />
              <Field label="Shape">
                <SegmentedControl aria-label="Shape" value={cfg.shape} options={SHAPE_OPTIONS} onChange={(v) => set("shape", v)} />
              </Field>
            </>
          ) : null}
          {cfg.content === "count" ? (
            <ControlSelect label="Count" value={String(cfg.count)} options={COUNT_OPTIONS} onChange={(v) => set("count", Number(v))} />
          ) : null}
          <ControlSelect label="Tone" value={cfg.tone} options={TONE_OPTIONS} onChange={(v) => set("tone", v)} />
          <Field label="Size">
            <SegmentedControl aria-label="Size" value={cfg.size} options={SIZE_OPTIONS} onChange={(v) => set("size", v)} />
          </Field>
          {cfg.content === "dot" ? <ControlToggle label="Raised (skeuomorphic gloss)" checked={cfg.raised} onChange={(v) => set("raised", v)} /> : null}
          {cfg.content === "dot" ? <ControlToggle label="Pulse (live ring)" checked={cfg.pulse} onChange={(v) => set("pulse", v)} /> : null}
          <ControlToggle label="Bordered (contrast ring)" checked={cfg.bordered} onChange={(v) => set("bordered", v)} />
        </ControlPanel>
      </div>

      <CodeBlock code={buildIndicatorCode(cfg)} />
    </section>
  );
}

/* ============================================================================ */
/*  STORIES                                                                     */
/* ============================================================================ */

const STATUS_ROWS = [
  { name: "Design system", tone: "success", label: "Online", note: "All checks passing" },
  { name: "Marketing site", tone: "warning", label: "Degraded", note: "Elevated latency" },
  { name: "Billing API", tone: "error", label: "Down", note: "Investigating" },
  { name: "Docs", tone: "neutral", label: "Idle", note: "No recent traffic" },
] as const;

const STATUS_LIST_CODE = `{services.map((s) => (
  <li key={s.name} className="flex items-center gap-3">
    <Indicator color={s.tone} label={s.label} />
    <span>{s.name}</span>
  </li>
))}`;

function ServiceStatusList() {
  return (
    <ul className="flex w-full max-w-sm flex-col gap-3">
      {STATUS_ROWS.map((s) => (
        <li key={s.name} className="flex items-center gap-3">
          <Indicator color={s.tone} label={s.label} />
          <span className="text-sm font-medium text-fg">{s.name}</span>
          <span className="ml-auto text-xs text-fg-muted">{s.note}</span>
        </li>
      ))}
    </ul>
  );
}

const NAV_CODE = `{/* count overlaid on an icon button — bordered so it reads over the glyph */}
<button className="relative">
  <Bell />
  <Indicator count={5} bordered className="absolute -top-0.5 -right-0.5" />
</button>

{/* a brand dot in a tab's trailing slot */}
<Tabs items={[
  { value: "inbox", label: "Inbox", leading: <Inbox />, trailing: <Indicator color="brand" /> },
  { value: "chat", label: "Chat", leading: <MessageSquare /> },
]} />`;

function NavMarkersDemo() {
  const tabs: TabItem[] = [
    {
      value: "inbox",
      label: "Inbox",
      leading: <Inbox />,
      trailing: <Indicator color="brand" />,
      content: <p className="pt-1 text-sm text-fg-muted">3 new messages.</p>,
    },
    { value: "chat", label: "Chat", leading: <MessageSquare />, content: <p className="pt-1 text-sm text-fg-muted">No unread chats.</p> },
  ];
  return (
    <div className="flex w-full max-w-md flex-col items-start gap-6">
      <div className="flex items-center gap-4">
        <button
          type="button"
          aria-label="Notifications (5 unread)"
          className="relative rounded-lg p-2 text-fg-muted outline-none hover:bg-bg-muted focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Bell className="size-5" />
          <Indicator count={5} bordered className="absolute -top-0.5 -right-0.5" />
        </button>
        <span className="text-sm text-fg-muted">A count overlaid on an icon button</span>
      </div>
      <Tabs aria-label="Messages" items={tabs} className="w-full" />
    </div>
  );
}

/* ============================================================================ */
/*  BEHAVIORAL                                                                   */
/* ============================================================================ */

function buildPulseCode(pulse: boolean, tone: IndicatorTone): string {
  return `<Indicator color="${tone}"${pulse ? " pulse" : ""} />
${pulse ? "// pulse → an animate-ping ring for a live 'active now' status" : "// static — the default"}`;
}

function PulsePlayground() {
  const [pulse, setPulse] = React.useState(true);
  const [tone, setTone] = React.useState<IndicatorTone>("success");
  return (
    <StoryPlayground
      title="Pulse — a live status"
      description="A pulsing ring turns a status dot into a live 'active now / recording / streaming' affordance (Slack/Discord-style). Static by default; opt in with pulse — the two dots below show the difference at true size."
      preview={
        <div className="flex items-center gap-10">
          <div className="flex flex-col items-center gap-2">
            <Indicator color={tone} />
            <span className="text-xs text-fg-muted">static</span>
          </div>
          <div className="flex flex-col items-center gap-2">
            <Indicator color={tone} pulse={pulse} />
            <span className="text-xs text-fg-muted">{pulse ? "pulse" : "static"}</span>
          </div>
        </div>
      }
      controls={
        <>
          <ControlToggle label="Pulse" checked={pulse} onChange={setPulse} />
          <ControlSelect label="Tone" value={tone} options={TONE_OPTIONS} onChange={(v) => setTone(v)} />
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-fg-muted">{pulse ? "Live — the ring pings outward continuously." : "Static — a plain status dot."}</p>
          <CodeBlock code={buildPulseCode(pulse, tone)} />
        </div>
      }
    />
  );
}

function buildCountCode(count: number, max: number): string {
  return `<Indicator count={${count}}${max ? ` max={${max}}` : ""} />
// ${count > max && max ? `${count} clamps to "${max}+"` : count > 9 ? "multi-digit grows into a pill" : "one digit is a circle"}`;
}

const MAX_OPTIONS = [
  { value: "0", label: "none" },
  { value: "9", label: "9" },
  { value: "99", label: "99" },
] as const;

function CountPlayground() {
  const [count, setCount] = React.useState(128);
  const [max, setMax] = React.useState(99);
  const display = max && count > max ? `${max}+` : String(count);
  return (
    <StoryPlayground
      title="Count — overflow & pills"
      description="A single digit is a circle; two or more digits grow into a pill; max clamps to “N+”. The fill defaults to error (the notification convention) and is tone-overridable."
      preview={
        <div className="flex items-center gap-6">
          <Indicator count={count} max={max || undefined} />
          <span className="font-mono text-sm text-fg-muted">renders “{display}”</span>
        </div>
      }
      controls={
        <>
          <ControlSelect
            label="Count"
            value={String(count)}
            options={[...COUNT_OPTIONS, { value: "1200", label: "1200" }]}
            onChange={(v) => setCount(Number(v))}
          />
          <ControlSelect label="Max" value={String(max)} options={MAX_OPTIONS} onChange={(v) => setMax(Number(v))} />
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-fg-muted">
            {count > 9 ? "Multi-digit counts widen into a pill so they never clip." : "A one-digit count stays a clean circle."}
          </p>
          <CodeBlock code={buildCountCode(count, max)} />
        </div>
      }
    />
  );
}

const SURFACE_OPTIONS = [
  { value: "page", label: "Page (bg)" },
  { value: "subtle", label: "Subtle" },
  { value: "brand", label: "Brand" },
  { value: "photo", label: "Photo" },
] as const;
type Surface = (typeof SURFACE_OPTIONS)[number]["value"];
const SURFACE_CLASS: Record<Surface, string> = {
  page: "bg-bg",
  subtle: "bg-bg-subtle",
  brand: "bg-bg-brand",
  photo: "bg-[linear-gradient(135deg,#f97316,#a855f7,#0ea5e9)]",
};

function buildBorderedCode(bordered: boolean): string {
  return `<Indicator color="success"${bordered ? " bordered" : ""} />
// ${bordered ? "bordered → a page-bg cutout ring separates the marker from the surface" : "no ring — invisible against a busy surface"}`;
}

function BorderedPlayground() {
  const [bordered, setBordered] = React.useState(true);
  const [surface, setSurface] = React.useState<Surface>("photo");
  return (
    <StoryPlayground
      title="Bordered — reads on any surface"
      description="bordered is a contrast cutout: the ring is painted in the PAGE background, so it is invisible on a plain page (by design) but carves a clean gap when the marker sits over color or a photo. Change the surface to see it — it is not a colored outline."
      preview={
        <div className={`flex items-center gap-8 rounded-lg p-8 ${SURFACE_CLASS[surface]}`}>
          <div className="flex flex-col items-center gap-2">
            <Indicator color="success" size="lg" />
            <span className={`text-xs ${surface === "brand" || surface === "photo" ? "text-white/80" : "text-fg-muted"}`}>no ring</span>
          </div>
          <div className="flex flex-col items-center gap-2">
            <Indicator color="success" size="lg" bordered={bordered} />
            <span className={`text-xs ${surface === "brand" || surface === "photo" ? "text-white/80" : "text-fg-muted"}`}>
              {bordered ? "bordered" : "no ring"}
            </span>
          </div>
        </div>
      }
      controls={
        <>
          <ControlToggle label="Bordered" checked={bordered} onChange={setBordered} />
          <ControlSelect label="Surface" value={surface} options={SURFACE_OPTIONS} onChange={(v) => setSurface(v)} />
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-fg-muted">
            {surface === "page"
              ? "On the page background the cutout ring blends in — that is intended (a plain surface needs no separation)."
              : "Over color/photo the page-bg ring reads as a crisp gap around the marker."}
          </p>
          <CodeBlock code={buildBorderedCode(bordered)} />
        </div>
      }
    />
  );
}

/* ============================================================================ */
/*  REFERENCE                                                                    */
/* ============================================================================ */

const TONES: IndicatorTone[] = ["neutral", "brand", "success", "warning", "error", "info"];
const SIZES: IndicatorSize[] = ["sm", "md", "lg"];

/* ---------------------------------------------------------------- page */

export function IndicatorPage() {
  return (
    <div className="flex flex-col gap-12">
      <PageHeader
        title="Indicator"
        description="The small status/marker family in one primitive — content (a status dot, an icon, or a numeric count) × shape (round or scalloped) × tone. A verified seal is just a scalloped, info-toned icon. Composes into any corner or trailing slot; Avatar uses it under the hood."
        importLine={'import { Indicator } from "jenosizeui"'}
      />

      {/* ============================ KITCHEN-SINK ============================ */}
      <IndicatorPlayground />

      {/* ================================ STORIES ============================ */}
      <Category title="Stories" description="One marker, doing real work — status, notifications, and the corner slots on avatars." />

      <ExampleBlock
        hero
        title="Service status list"
        description="The most common use: a status dot per row, its meaning carried by a visually-hidden label (not color alone). Tone maps to semantic health — success / warning / error / neutral."
        code={STATUS_LIST_CODE}
      >
        <ServiceStatusList />
      </ExampleBlock>

      <ExampleBlock
        title="Notification markers"
        description="A count overlaid on an icon button (bordered so it reads over the glyph), and a brand dot in a tab's trailing slot — the same primitive that hand-rolled `<span className='rounded-full'>` dots used to fake."
        code={NAV_CODE}
      >
        <NavMarkersDemo />
      </ExampleBlock>

      <ExampleBlock
        title="On avatars (delegated)"
        description="Avatar keeps its ergonomic status / verified / badge / count props, but renders Indicator under the hood — so an avatar's corner marker and a standalone one share one token set, one size scale, and one a11y contract. The company badge is a bare glyph; Indicator supplies the fill and normalizes its size."
        code={`{/* status — a presence dot in the corner */}
<Avatar name="Olivia Rhye" size="lg" status="online" />

{/* verified — the scalloped info seal */}
<Avatar name="Phoenix Baker" size="lg" verified />

{/* badge — a company glyph (Indicator supplies the fill) */}
<Avatar name="Lana Steiner" size="lg" badge={<Building2 />} />

{/* count — a numeric overflow marker */}
<Avatar name="Demi Wilkinson" size="lg" count={5} />`}
      >
        <div className="flex flex-wrap items-center gap-6">
          <Avatar name="Olivia Rhye" size="lg" status="online" />
          <Avatar name="Phoenix Baker" size="lg" verified />
          <Avatar name="Lana Steiner" size="lg" badge={<Building2 />} />
          <Avatar name="Demi Wilkinson" size="lg" count={5} />
        </div>
      </ExampleBlock>

      {/* ============================== BEHAVIORAL =========================== */}
      <Category
        title="Under real-world conditions"
        description="The behaviours a static swatch never shows — a live pulse, numeric overflow, and the contrast cutout over color."
      />

      <PulsePlayground />
      <CountPlayground />
      <BorderedPlayground />

      {/* =============================== REFERENCE =========================== */}
      <Category
        title="Reference"
        description="The exhaustive matrix — content, shape, tones, and sizes. Coverage lives here so the stories above stay focused."
      />

      <ExampleBlock
        title="Content"
        description="dot · icon · count — the three content kinds (precedence count > icon > dot). A scalloped, info-toned check icon is the verified seal."
        code={`{/* dot — a bare status marker */}
<Indicator color="success" />

{/* icon — any glyph, size-normalized */}
<Indicator icon={<Star />} color="brand" />

{/* verified seal — a scalloped, info-toned check */}
<Indicator shape="scalloped" color="info" icon={<Check />} />

{/* count — a numeric marker */}
<Indicator count={9} />

{/* count overflow — clamps to "99+" */}
<Indicator count={128} max={99} />`}
      >
        <div className="flex items-center gap-8">
          <Indicator color="success" />
          <Indicator icon={<Star />} color="brand" />
          <Indicator shape="scalloped" color="info" icon={<Check />} />
          <Indicator count={9} />
          <Indicator count={128} max={99} />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Tones"
        description="The fill across all six tones — neutral · brand · success (the online token) · warning · error · info (the verified blue)."
        code={`<Indicator color="neutral" />

<Indicator color="brand" />

<Indicator color="success" />

<Indicator color="warning" />

<Indicator color="error" />

<Indicator color="info" />`}
      >
        <div className="flex items-center gap-8">
          {TONES.map((t) => (
            <Indicator key={t} color={t} />
          ))}
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Shape — round vs scalloped"
        description="The same icon + tone in both edge shapes; scalloped is Untitled UI's seal outline."
        code={`{/* check — round vs scalloped */}
<Indicator icon={<Check />} color="info" />
<Indicator icon={<Check />} color="info" shape="scalloped" />

{/* building — round vs scalloped */}
<Indicator icon={<Building2 />} color="brand" />
<Indicator icon={<Building2 />} color="brand" shape="scalloped" />`}
      >
        <div className="flex items-center gap-8">
          <Indicator icon={<Check />} color="info" />
          <Indicator icon={<Check />} color="info" shape="scalloped" />
          <Indicator icon={<Building2 />} color="brand" />
          <Indicator icon={<Building2 />} color="brand" shape="scalloped" />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Raised vs flat"
        description="raised adds Untitled UI's skeuomorphic gloss (used by Avatar presence); flat is the default for tabs / lists."
        code={`{/* flat — the default */}
<Indicator color="success" />

{/* raised — skeuomorphic gloss */}
<Indicator color="success" raised />

{/* raised + bordered — gloss with a contrast cutout ring */}
<Indicator color="success" raised bordered />`}
      >
        <div className="flex items-center gap-8">
          <Indicator color="success" />
          <Indicator color="success" raised />
          <Indicator color="success" raised bordered />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Sizes"
        description="sm · md · lg — the marker box and count text scale together."
        code={`{/* dot — sm · md · lg */}
<Indicator color="brand" size="sm" />
<Indicator color="brand" size="md" />
<Indicator color="brand" size="lg" />

{/* verified seal — sm · md · lg */}
<Indicator icon={<Check />} color="info" shape="scalloped" size="sm" />
<Indicator icon={<Check />} color="info" shape="scalloped" size="md" />
<Indicator icon={<Check />} color="info" shape="scalloped" size="lg" />

{/* count — sm · md · lg */}
<Indicator count={9} size="sm" />
<Indicator count={9} size="md" />
<Indicator count={9} size="lg" />`}
      >
        <div className="flex flex-col gap-6">
          <div className="flex items-center gap-8">
            {SIZES.map((s) => (
              <Indicator key={s} color="brand" size={s} />
            ))}
          </div>
          <div className="flex items-center gap-8">
            {SIZES.map((s) => (
              <Indicator key={s} icon={<Check />} color="info" shape="scalloped" size={s} />
            ))}
          </div>
          <div className="flex items-center gap-8">
            {SIZES.map((s) => (
              <Indicator key={s} count={9} size={s} />
            ))}
          </div>
        </div>
      </ExampleBlock>
    </div>
  );
}
