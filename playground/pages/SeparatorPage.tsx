import * as React from "react";

import {
  Avatar,
  Badge,
  Button,
  Card,
  Separator,
  type RuleTexture,
  type RuleTone,
  type RuleWeight,
  type SeparatorLength,
  type SeparatorOrientation,
} from "../../src";
import { BoldIcon, CopyIcon, ItalicIcon, Trash2Icon, UnderlineIcon } from "../../src/entries/icons";
import { Category } from "../ui/Category";
import { CodeBlock } from "../ui/CodeBlock";
import { ControlPanel } from "../ui/controls/ControlPanel";
import { ControlSelect } from "../ui/controls/ControlSelect";
import { ControlToggle } from "../ui/controls/ControlToggle";
import { ExampleBlock } from "../ui/ExampleBlock";
import { PageHeader } from "../ui/PageHeader";
import { StoryPlayground } from "../ui/StoryPlayground";

/* ---------------------------------------------------------------- vocabularies */

const ORIENTATIONS = [
  { value: "horizontal", label: "horizontal" },
  { value: "vertical", label: "vertical" },
] as const;

const TEXTURES = [
  { value: "line", label: "line" },
  { value: "dot", label: "dot" },
  { value: "dashed", label: "dashed" },
] as const;

const TONES = [
  { value: "default", label: "default — the hairline" },
  { value: "strong", label: "strong — the emphatic edge" },
] as const;

const WEIGHTS = [
  { value: "hairline", label: "hairline — 1px, the house default" },
  { value: "thick", label: "thick — 2px, a heavy break" },
] as const;

const LENGTHS = [
  { value: "sm", label: "sm — a 12px tick" },
  { value: "md", label: "md — the text line box" },
  { value: "full", label: "full — self-stretch" },
] as const;

/** A caption above a demo row, so a grid of near-identical rules says which is which. */
function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <span className="font-mono text-xs text-tertiary">{label}</span>
      {children}
    </div>
  );
}

/* ------------------------------------------------------------- kitchen sink */

interface Cfg {
  orientation: SeparatorOrientation;
  texture: RuleTexture;
  tone: RuleTone;
  weight: RuleWeight;
  length: SeparatorLength;
  decorative: boolean;
}

function buildKitchenCode(c: Cfg): string {
  const props = [
    c.orientation === "vertical" ? ' orientation="vertical"' : "",
    c.texture === "line" ? "" : ` texture="${c.texture}"`,
    c.tone === "default" ? "" : ` tone="${c.tone}"`,
    c.weight === "hairline" ? "" : ` weight="${c.weight}"`,
    // `length` only does anything on a vertical rule, so serializing it on a horizontal one would
    // show the reader a prop that does nothing — the code must reproduce the PREVIEW.
    c.orientation === "vertical" && c.length !== "md" ? ` length="${c.length}"` : "",
    c.decorative ? " decorative" : "",
  ].join("");
  const tag = `<Separator${props} />`;
  // A vertical rule's height comes from its PARENT — `length="full"` is literally `self-stretch`, so a
  // bare tag is not reproducible: paste it into a 20px line box and `full` renders as `md`. The row is
  // part of the answer here, so it is part of the shown code (the horizontal case elides it, because
  // `w-full` needs nothing from the host).
  if (c.orientation !== "vertical") return tag;
  return `<div className="flex h-16 items-center gap-4">
  <span className="text-sm text-secondary">Left</span>
  ${tag}
  <span className="text-sm text-secondary">Right</span>
</div>`;
}

/* What the sink is actually rendering, in words.
 *
 * Three of this component's axes are a 1-or-2 PIXEL step or a single ramp stop — `weight` (1px → 2px),
 * `tone` (one neutral step) and `length` on a short rule. A kitchen sink shows ONE configuration, so
 * there is nothing beside the rule to compare it against, and the honest complaint "I can't see any
 * diff" is about the STAGE, not the props: the control moves, the render changes by a pixel, and the
 * eye cannot bank it. The adjacent pairs live in the reference blocks below; here a derived readout
 * names the resolved geometry instead, so the control always visibly answers.
 *
 * Derived from the SAME `cfg` the preview renders from — never a hand-written line per combination,
 * which is how a caption drifts into lying about the thing above it. */
function describeRule(c: Cfg): string {
  // The dot branch NAMES the texture itself, because its geometry is the interesting part — so the
  // texture must not also be appended, or the line reads "2px dot dot" (it did).
  const geometry =
    c.texture === "dot"
      ? c.weight === "thick"
        ? "4px dot on a 10px pitch, in a 5px box"
        : "2px dot on a 5px pitch, in a 3px box"
      : `${c.weight === "thick" ? "2px" : "1px"} ${c.texture}`;
  const token = c.tone === "strong" ? "border-strong" : "border-secondary";
  const extent =
    c.orientation === "horizontal"
      ? "fills its line"
      : c.length === "sm"
        ? "12px tall"
        : c.length === "md"
          ? "20px tall — the text-sm line box"
          : "the row's full height (64px in this stage)";
  return `${geometry} · ${token} · ${extent}`;
}

function KitchenSink() {
  const [cfg, setCfg] = React.useState<Cfg>({
    orientation: "horizontal",
    texture: "line",
    tone: "default",
    weight: "hairline",
    length: "md",
    decorative: false,
  });
  const set = <K extends keyof Cfg>(key: K, value: Cfg[K]) => setCfg((c) => ({ ...c, [key]: value }));

  const rule = (
    <Separator orientation={cfg.orientation} texture={cfg.texture} tone={cfg.tone} weight={cfg.weight} length={cfg.length} decorative={cfg.decorative} />
  );

  return (
    <StoryPlayground
      title="Playground"
      description="Every prop, live. A horizontal rule fills its line; a vertical one takes its height from `length`, so switch orientation to see that control do anything."
      stageClassName="min-h-40"
      preview={
        cfg.orientation === "horizontal" ? (
          <div className="flex w-full max-w-sm flex-col gap-4">
            <span className="text-sm text-secondary">Above the rule</span>
            {rule}
            <span className="text-sm text-secondary">Below the rule</span>
            <span className="font-mono text-xs text-tertiary">{describeRule(cfg)}</span>
          </div>
        ) : (
          // `h-16` so the three lengths are three heights. The row used to take its height from the
          // 20px `text-sm` spans beside the rule, which made `full` (self-stretch → 20px) PIXEL-
          // IDENTICAL to `md` (h-5 → 20px): the control moved and nothing happened. `items-center`
          // is not fought by `full` — `self-stretch` is `align-self`, so it wins on the item alone.
          <div className="flex flex-col items-center gap-3">
            <div className="flex h-16 items-center gap-4">
              <span className="text-sm text-secondary">Left</span>
              {rule}
              <span className="text-sm text-secondary">Right</span>
            </div>
            <span className="font-mono text-xs text-tertiary">{describeRule(cfg)}</span>
          </div>
        )
      }
      controls={
        <ControlPanel>
          <ControlSelect label="orientation" value={cfg.orientation} options={ORIENTATIONS} onChange={(v) => set("orientation", v)} />
          <ControlSelect label="texture" value={cfg.texture} options={TEXTURES} onChange={(v) => set("texture", v)} />
          <ControlSelect label="tone" value={cfg.tone} options={TONES} onChange={(v) => set("tone", v)} />
          <ControlSelect
            label="weight"
            value={cfg.weight}
            options={WEIGHTS}
            onChange={(v) => set("weight", v)}
            hint="how much ink — the whole texture at 2x, dots and dashes included"
          />
          {/* `length` is the ONE prop here that does not apply in every state — a horizontal rule
              always fills its line, so the component ignores it. Disabled rather than hidden: hiding
              it makes the panel jump and teaches nothing, while a live control that changes nothing
              reads as a broken component. The hint says which it is. */}
          <ControlSelect
            label="length"
            value={cfg.length}
            options={LENGTHS}
            onChange={(v) => set("length", v)}
            disabled={cfg.orientation === "horizontal"}
            hint={
              cfg.orientation === "horizontal"
                ? "vertical only — a horizontal rule always fills its line"
                : "the rule's height; full needs a flex parent to stretch to"
            }
          />
          <ControlToggle
            label="decorative"
            checked={cfg.decorative}
            onChange={(v) => set("decorative", v)}
            hint="Hides it from screen readers — for a rule that punctuates one line rather than splitting two regions."
          />
        </ControlPanel>
      }
      footer={<CodeBlock code={buildKitchenCode(cfg)} />}
    />
  );
}

/* ------------------------------------------------------------------- stories */

const SETTINGS_CODE = `<Card>
  <div className="flex flex-col gap-1">
    <h3 className="text-sm font-semibold text-primary">Profile</h3>
    <p className="text-sm text-tertiary">Your name and photo, visible to your team.</p>
  </div>

  <Separator className="my-4" />

  <div className="flex flex-col gap-1">
    <h3 className="text-sm font-semibold text-primary">Notifications</h3>
    <p className="text-sm text-tertiary">How and when we reach you.</p>
  </div>

  {/* a quieter break between two settings that belong to the same group */}
  <Separator texture="dot" className="my-4" />

  <div className="flex flex-col gap-1">
    <h3 className="text-sm font-semibold text-primary">Email digest</h3>
    <p className="text-sm text-tertiary">A weekly summary instead of per-event mail.</p>
  </div>
</Card>`;

function Section({ title, body }: { title: string; body: string }) {
  return (
    <div className="flex flex-col gap-1">
      <h3 className="text-sm font-semibold text-primary">{title}</h3>
      <p className="text-sm text-tertiary">{body}</p>
    </div>
  );
}

function SettingsStory() {
  return (
    <ExampleBlock
      title="Sectioning a settings panel"
      description="The everyday job: a rule between two peer regions. Mixing `line` with `dot` gives two weights of separation — a major seam and a minor one — without introducing a second colour, because the texture changes the ink and never the token."
      code={SETTINGS_CODE}
      hero
    >
      <Card className="w-full max-w-md">
        <Section title="Profile" body="Your name and photo, visible to your team." />
        <Separator className="my-4" />
        <Section title="Notifications" body="How and when we reach you." />
        <Separator texture="dot" className="my-4" />
        <Section title="Email digest" body="A weekly summary instead of per-event mail." />
      </Card>
    </ExampleBlock>
  );
}

const TOOLBAR_CODE = `{/* length="full" — the rule takes the row's height, which is what a toolbar of
    equal-height controls wants */}
<Card padding="sm" className="w-fit">
  <div className="flex items-center gap-1">
    <Button variant="tertiary" size="sm" iconOnly leading={<BoldIcon />}>Bold</Button>
    <Button variant="tertiary" size="sm" iconOnly leading={<ItalicIcon />}>Italic</Button>
    <Button variant="tertiary" size="sm" iconOnly leading={<UnderlineIcon />}>Underline</Button>

    <Separator orientation="vertical" length="full" className="mx-1" />

    <Button variant="tertiary" size="sm" iconOnly leading={<CopyIcon />}>Duplicate</Button>
    <Button variant="tertiary" size="sm" color="error" iconOnly leading={<Trash2Icon />}>Delete</Button>
  </div>
</Card>`;

function ToolbarStory() {
  return (
    <ExampleBlock
      title="Grouping a toolbar"
      description={
        'A vertical rule separating two clusters of actions. `length="full"` is the deliberate opt-in to the row\'s height — the default `md` matches the text line box instead, because a rule taller than the content beside it stops reading as punctuation and starts reading as a table border.'
      }
      code={TOOLBAR_CODE}
    >
      <Card padding="sm" className="w-fit">
        <div className="flex items-center gap-1">
          <Button variant="tertiary" size="sm" iconOnly leading={<BoldIcon />}>
            Bold
          </Button>
          <Button variant="tertiary" size="sm" iconOnly leading={<ItalicIcon />}>
            Italic
          </Button>
          <Button variant="tertiary" size="sm" iconOnly leading={<UnderlineIcon />}>
            Underline
          </Button>
          <Separator orientation="vertical" length="full" className="mx-1" />
          <Button variant="tertiary" size="sm" iconOnly leading={<CopyIcon />}>
            Duplicate
          </Button>
          <Button variant="tertiary" size="sm" color="error" iconOnly leading={<Trash2Icon />}>
            Delete
          </Button>
        </div>
      </Card>
    </ExampleBlock>
  );
}

const META_CODE = `{/* decorative — this rule punctuates ONE sentence, so announcing "separator"
    between "2.4 MB" and "Complete" would be noise. tone="strong" because the
    default hairline disappears against the text it sits between.

    render={<span />} because Separator is a <div> by default, and a <div> is
    NOT a legal descendant of <p>. The flex parent blockifies the span, so the
    box is identical. */}
<p className="flex items-center gap-2 text-sm text-tertiary">
  report-q3.pdf
  <Separator orientation="vertical" length="sm" tone="strong" decorative render={<span />} />
  2.4 MB
  <Separator orientation="vertical" length="sm" tone="strong" decorative render={<span />} />
  Complete
</p>`;

function MetaStory() {
  const tick = <Separator orientation="vertical" length="sm" tone="strong" decorative render={<span />} />;
  return (
    <ExampleBlock
      title="Punctuating one line of meta text"
      description="The case where `decorative` is right: the rule is inside a single sentence, not between two regions. Both vertical rules the library ships internally (a file row's meta, a pager's metadata strip) are this shape — 12px, `strong`, and hidden from assistive tech. Note the `render={<span />}`: a separator is a `<div>`, which is not legal inside a `<p>`."
      code={META_CODE}
    >
      <p className="flex items-center gap-2 text-sm text-tertiary">
        report-q3.pdf
        {tick}
        2.4 MB
        {tick}
        Complete
      </p>
    </ExampleBlock>
  );
}

const LIST_CODE = `{/* render={<li />} — a <div> is not a legal child of <ul>, so the rule
    becomes the element the markup requires and keeps role="separator" */}
<Card padding="none" className="w-full max-w-xs">
  <ul className="flex flex-col p-2">
    <li className="px-2 py-1.5 text-sm text-secondary">Inbox</li>
    <li className="px-2 py-1.5 text-sm text-secondary">Drafts</li>

    <Separator render={<li />} className="my-1" />

    <li className="px-2 py-1.5 text-sm text-secondary">Archive</li>
    <li className="px-2 py-1.5 text-sm text-secondary">Trash</li>
  </ul>
</Card>`;

const MAIL_ROWS = { top: ["Inbox", "Drafts"], bottom: ["Archive", "Trash"] };

function MailRow({ label }: { label: string }) {
  return <li className="px-2 py-1.5 text-sm text-secondary">{label}</li>;
}

function ListStory() {
  return (
    <ExampleBlock
      title="Inside a list, as the element the markup demands"
      description="`render` is Base UI's polymorphism, and it is how a rule stays valid HTML: `render={<li />}` inside a `<ul>`, `render={<hr />}` in a document flow. There is no `as` prop anywhere in this library."
      code={LIST_CODE}
    >
      <Card padding="none" className="w-full max-w-xs">
        <ul className="flex flex-col p-2">
          {MAIL_ROWS.top.map((label) => (
            <MailRow key={label} label={label} />
          ))}
          <Separator render={<li />} className="my-1" />
          {MAIL_ROWS.bottom.map((label) => (
            <MailRow key={label} label={label} />
          ))}
        </ul>
      </Card>
    </ExampleBlock>
  );
}

const NARROW_CODE = `{/* A rule is FURNITURE: shrink-0 keeps it from being squeezed out of a
    tight flex row at exactly the density it exists to survive. */}
<div className="flex w-52 items-center gap-2 overflow-hidden">
  <Avatar size="xs" name="Olivia Rhye" />
  <span className="truncate text-sm text-secondary">Olivia Rhye</span>
  <Separator orientation="vertical" length="sm" tone="strong" decorative />
  <Badge size="sm" color="success">Active</Badge>
</div>`;

function NarrowStory() {
  return (
    <ExampleBlock
      title="Under pressure — a rule in a cramped row"
      description="The label truncates and the badge holds its size, but the rule stays exactly 1px wide. That is `shrink-0`, and it is why a hand-rolled `<div className='w-px'>` is not a substitute: a flex item with no shrink guard collapses first."
      code={NARROW_CODE}
    >
      <div className="flex w-52 items-center gap-2 overflow-hidden">
        <Avatar size="xs" name="Olivia Rhye" />
        <span className="truncate text-sm text-secondary">Olivia Rhye</span>
        <Separator orientation="vertical" length="sm" tone="strong" decorative />
        <Badge size="sm" color="success">
          Active
        </Badge>
      </div>
    </ExampleBlock>
  );
}

/* ----------------------------------------------------------------- reference */

const TEXTURE_CODE = `{/* line — the default; a solid hairline */}
<Separator />

{/* dot — 2px round dots on a 5px pitch; a quieter secondary break */}
<Separator texture="dot" />

{/* dashed — 3px on, 3px off */}
<Separator texture="dashed" />`;

const TONE_CODE = `{/* default — the library hairline (--color-border-secondary) */}
<Separator />

{/* strong — the emphatic edge (--color-border-strong) */}
<Separator tone="strong" />

{/* the case it exists for: a rule between two words, where the hairline
    is swallowed by the text on either side of it */}
<p className="flex items-center gap-2 text-sm text-tertiary">
  2.4 MB
  <Separator orientation="vertical" length="sm" tone="strong" decorative render={<span />} />
  Complete
</p>`;

const WEIGHT_CODE = `{/* hairline — 1px, what every rule in the library draws */}
<Separator />

{/* thick — 2px, the same texture at 2x */}
<Separator weight="thick" />

{/* dashed scales WITH the box, so the dash keeps its 3:1 aspect */}
<Separator texture="dashed" />
<Separator texture="dashed" weight="thick" />

{/* dot doubles the DOT and its pitch with it — 2px on a 5px
    stride becomes 4px on a 10px one */}
<Separator texture="dot" />
<Separator texture="dot" weight="thick" />`;

const ORIENTATION_CODE = `{/* horizontal — fills its line */}
<Separator />

{/* vertical — takes its height from length */}
<Separator orientation="vertical" />`;

const LENGTH_CODE = `{/* sm — a 12px tick, for a dense inline run */}
<Separator orientation="vertical" length="sm" />

{/* md — the text-sm line box */}
<Separator orientation="vertical" length="md" />

{/* full — self-stretch; needs a flex parent to stretch to */}
<Separator orientation="vertical" length="full" />`;

const A11Y_CODE = `{/* announced: role="separator" + aria-orientation */}
<Separator />

{/* hidden from AT, visually identical */}
<Separator decorative />`;

export function SeparatorPage() {
  return (
    <div className="flex flex-col gap-10">
      <PageHeader
        title="Separator"
        description="The visible rule between two peer contents — horizontal or vertical, in one of three textures. The public face of the paint every divider, nav separator and step connector in the library already draws with."
        importLine={'import { Separator } from "jenosize-ui";'}
      />

      <KitchenSink />

      <Category title="Stories" description="What a rule is actually for, and how it behaves when the layout squeezes it." />

      <SettingsStory />
      <ToolbarStory />
      <MetaStory />
      <ListStory />
      <NarrowStory />

      <Category title="Reference" description="Every prop on every axis, in light and dark." />

      <ExampleBlock
        title="texture"
        description="All three draw the SAME token — the texture changes the ink, never the colour. Never a CSS border-dotted/border-dashed: at hairline weight that is 1px squares with 1px gaps and renders as fuzz at fractional DPR, so the paint is a gradient with pinned geometry. `dot` is 3px on its thin axis (one px more than its own 2px dot — an exact fit loses an edge when the paint rect snaps to device pixels); the other two are 1px."
        code={TEXTURE_CODE}
      >
        <div className="flex w-full max-w-sm flex-col gap-6">
          <Row label='texture="line"'>
            <Separator />
          </Row>
          <Row label='texture="dot"'>
            <Separator texture="dot" />
          </Row>
          <Row label='texture="dashed"'>
            <Separator texture="dashed" />
          </Row>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="tone"
        description="Two WEIGHTS of one rule, never two colours — both draw a neutral, so a major and a minor seam can sit in the same panel without introducing a second hue. `default` is the library hairline (border-secondary); `strong` is the emphatic edge (border-strong — neutral-400, dark neutral-600). A rule carrying status rather than structure (a completed step's connector) publishes its own colour instead of widening this union."
        code={TONE_CODE}
      >
        {/* STACKED TIGHT, and the label sits beside the rule rather than above it. The two tones are
            one neutral ramp apart on a 1px line, so a 24px gap with a caption between them gave the
            eye nothing to compare — the pair has to be adjacent to read as a pair at all. */}
        <div className="flex w-full max-w-sm flex-col gap-8">
          <div className="flex flex-col gap-2">
            {(["default", "strong"] as const).map((t) => (
              <div key={t} className="flex items-center gap-3">
                <span className="w-14 shrink-0 font-mono text-xs text-tertiary">{t}</span>
                <Separator tone={t} />
              </div>
            ))}
          </div>
          {/* The use case, not a swatch: `strong` earns its name between two words, where the
              hairline is swallowed by the text on either side of it. */}
          <div className="flex flex-col gap-2">
            <span className="font-mono text-xs text-tertiary">in a dense inline run</span>
            {(["default", "strong"] as const).map((t) => (
              <p key={t} className="flex items-center gap-2 text-sm text-tertiary">
                2.4 MB
                <Separator orientation="vertical" length="sm" tone={t} decorative render={<span />} />
                Complete
              </p>
            ))}
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="weight"
        description="How much ink the rule lays down — `hairline` (the house default) or `thick`. The whole TEXTURE scales, not just the box, and every texture has both steps. `line` doubles to 2px. `dashed` doubles its dash and its gap (3px → 6px), because a 3px dash left in a 2px tall box keeps its duty cycle but collapses from a 3:1 aspect toward square and stops reading as a dash. `dot` doubles the DOT and its pitch with it (2px on a 5px stride → 4px on a 10px one) — for a dot the ink IS the dot. Its box goes 3px → 5px rather than 6, because a 4px dot in a 4px box measured clipped flat at DPR 1; one spare pixel is the same rule the hairline needed. This is the ONE axis `<Separator>` has that `dividers` / `connector` / a nav row's `texture` do not."
        code={WEIGHT_CODE}
      >
        <div className="flex w-full max-w-sm flex-col gap-8">
          {/* Stacked tight and labelled inline, same as `tone` — a 1px step against a 2px one needs to
              be adjacent to read as a step at all. */}
          {(["line", "dashed", "dot"] as const).map((texture) => (
            <div key={texture} className="flex flex-col gap-2">
              <span className="font-mono text-xs text-tertiary">texture=&quot;{texture}&quot;</span>
              {(["hairline", "thick"] as const).map((weight) => (
                <div key={weight} className="flex items-center gap-3">
                  <span className="w-16 shrink-0 font-mono text-xs text-tertiary">{weight}</span>
                  <Separator texture={texture} weight={weight} />
                </div>
              ))}
            </div>
          ))}
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="orientation"
        description="Which way the rule runs — and therefore which axis it separates. A horizontal rule is painted on the y axis, a vertical one on x, which is what makes a vertical dot rule dot DOWN its length instead of across its 2px width."
        code={ORIENTATION_CODE}
      >
        <div className="flex w-full max-w-sm flex-col gap-6">
          <Row label='orientation="horizontal"'>
            <Separator />
          </Row>
          <Row label='orientation="vertical"'>
            <div className="flex h-10 items-center">
              <Separator orientation="vertical" />
            </div>
          </Row>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="length (vertical only)"
        description="How tall a vertical rule stands. The component owns this rather than handing it to className, because self-stretch in a row of unequal-height children draws a rule taller than the text beside it. Ignored entirely when horizontal."
        code={LENGTH_CODE}
      >
        <div className="flex flex-col gap-6">
          <Row label='length="sm" — 12px'>
            <div className="flex h-10 items-center">
              <Separator orientation="vertical" length="sm" />
            </div>
          </Row>
          <Row label='length="md" — the text-sm line box'>
            <div className="flex h-10 items-center">
              <Separator orientation="vertical" length="md" />
            </div>
          </Row>
          <Row label='length="full" — self-stretch'>
            <div className="flex h-10 items-stretch">
              <Separator orientation="vertical" length="full" />
            </div>
          </Row>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Every texture on both axes"
        description="The full matrix. A vertical rule is not a rotated horizontal one — the dot pitch and the dash direction are both keyed to the axis, so each cell is its own entry in the paint table."
        code={`{/* horizontal */}
<Separator texture="line" />
<Separator texture="dot" />
<Separator texture="dashed" />

{/* vertical */}
<Separator orientation="vertical" texture="line" length="full" />
<Separator orientation="vertical" texture="dot" length="full" />
<Separator orientation="vertical" texture="dashed" length="full" />`}
      >
        <div className="flex flex-col gap-8">
          <div className="flex w-full max-w-sm flex-col gap-6">
            {TEXTURES.map((t) => (
              <Row key={t.value} label={`horizontal · ${t.value}`}>
                <Separator texture={t.value} />
              </Row>
            ))}
          </div>
          <div className="flex h-24 items-stretch gap-10">
            {TEXTURES.map((t) => (
              <div key={t.value} className="flex flex-col items-center gap-2">
                <span className="font-mono text-xs text-tertiary">vertical · {t.value}</span>
                <div className="flex flex-1 items-stretch">
                  <Separator orientation="vertical" texture={t.value} length="full" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="decorative"
        description="Visually identical; the difference is entirely in the accessibility tree. A rule between two REGIONS is structure and should be announced. A rule inside one line is punctuation, and announcing 'separator' mid-sentence is noise."
        code={A11Y_CODE}
      >
        <div className="flex w-full max-w-sm flex-col gap-6">
          <Row label="default — role=separator">
            <Separator />
          </Row>
          <Row label="decorative — aria-hidden">
            <Separator decorative />
          </Row>
        </div>
      </ExampleBlock>
    </div>
  );
}
