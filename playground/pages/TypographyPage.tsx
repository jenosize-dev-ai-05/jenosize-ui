import * as React from "react";

import { Card } from "../../src";
import { COUNTS, FONT_STACKS, TYPE_STEPS, type TypeStep } from "../foundations/tokens.generated";
import { Category } from "../ui/Category";
import { CodeBlock } from "../ui/CodeBlock";
import { Field } from "../ui/controls/Field";
import { SegmentedControl } from "../ui/controls/SegmentedControl";
import { ExampleBlock } from "../ui/ExampleBlock";
import { PageHeader } from "../ui/PageHeader";
import { SectionNav } from "../ui/SectionNav";
import { StoryPlayground } from "../ui/StoryPlayground";

/* Like ColorsPage: no step name, size or count is spelled here. `TYPE_STEPS` is generated from
 * `src/styles/theme.css`, so this page renders whatever the ladder actually declares — including
 * whether a step carries tracking, which is the axis most likely to be retuned. */

const SECTIONS = [
  { id: "specimen", label: "Specimen" },
  { id: "ladder", label: "The ladder" },
  { id: "weights", label: "Weights" },
  { id: "families", label: "Families" },
  { id: "reference", label: "Reference" },
] as const;

const SAMPLE = "Handgloves & Wafting — 0123";

/** A step is rendered by an inline `var()`, not an interpolated `text-${name}` class: Tailwind v4
 *  scans source text, so a built-up class name compiles to nothing at all. */
function stepStyle(step: TypeStep): React.CSSProperties {
  return {
    fontSize: `var(--text-${step.name})`,
    lineHeight: step.lineHeight ? `var(--text-${step.name}--line-height)` : undefined,
    letterSpacing: step.tracking ? `var(--text-${step.name}--letter-spacing)` : undefined,
  };
}

const WEIGHTS = [
  { value: 400, utility: "font-normal", use: "Body, captions, helper text" },
  { value: 500, utility: "font-medium", use: "Labels, buttons, table headers, nav" },
  { value: 600, utility: "font-semibold", use: "Titles and control labels" },
] as const;

/* ── Kitchen sink ──────────────────────────────────────────────────────────────────────────── */

const WEIGHT_OPTIONS = WEIGHTS.map((w) => ({ value: String(w.value), label: String(w.value) }));

const SPECIMEN_CODE = `// The ladder is spelled with real utilities — one per step, never built up.
<h1 className="text-display-sm font-semibold text-primary">Page title</h1>
<h2 className="text-xl font-semibold text-primary">Section title</h2>
<p className="text-md text-primary">Body copy.</p>
<p className="text-sm text-tertiary">Supporting copy.</p>
<span className="text-2xs font-semibold">12</span>`;

function Specimen() {
  const [weight, setWeight] = React.useState<string>(String(WEIGHTS[1].value));
  return (
    <StoryPlayground
      title="Specimen"
      description="Every declared step at one weight. Tracking is a property of the step, not of a named style — nobody has to remember a number."
      layout="stack"
      bareStage
      preview={
        <Card variant="outlined" padding="lg" className="flex w-full flex-col gap-4 overflow-x-auto">
          {TYPE_STEPS.map((step) => (
            <div key={step.name} className="flex min-w-0 items-baseline gap-4">
              <code className="w-32 shrink-0 font-mono text-xs text-quaternary">{step.utility}</code>
              <span className="min-w-0 truncate text-primary" style={{ ...stepStyle(step), fontWeight: Number(weight) }}>
                {SAMPLE}
              </span>
            </div>
          ))}
        </Card>
      }
      controls={
        <Field label="Weight">
          <SegmentedControl aria-label="Weight" value={weight} options={WEIGHT_OPTIONS} onChange={(v) => setWeight(v)} />
        </Field>
      }
      footer={<CodeBlock code={SPECIMEN_CODE} />}
    />
  );
}

/* ── The page ──────────────────────────────────────────────────────────────────────────────── */

export function TypographyPage() {
  const tracked = TYPE_STEPS.filter((s) => s.tracking && s.tracking !== "0em");
  const firstTracked = tracked[0];

  return (
    <div className="flex flex-col gap-12">
      <PageHeader
        title="Typography"
        description="One sans, one mono, three weights, and a size ladder whose names are Untitled UI's. Every value on this page is generated from theme.css."
        importLine={'@import "jenosize-ui/theme.css"'}
      />
      <SectionNav sections={SECTIONS} />

      <section id="specimen" className="scroll-mt-28">
        <Specimen />
      </section>

      <section id="ladder" className="scroll-mt-28">
        <Category
          title="The ladder"
          description={`${String(COUNTS.typeSteps)} steps. Sizes are literal rem — deliberately not a multiple of the spacing token, which would make the whole type scale move when an app retunes its gutters.`}
          divider="bottom"
        />
        <div className="mt-6">
          <ExampleBlock
            title="Tracking starts high, and only there"
            description="Steps below the display range carry an explicit zero rather than no value at all: a step with no letter-spacing leaves the property INHERITABLE, so a small step inside a tracked ancestor would pick its tracking up."
            code={`// Tracking belongs to the step. A named style inherits it and never restates it.
<h1 className="text-display-md">Tightened at 36px and above</h1>
<p className="text-sm">Explicitly 0em, so an ancestor's tracking cannot leak in</p>`}
          >
            <div className="flex w-full flex-col gap-3">
              {TYPE_STEPS.map((step) => (
                <div key={step.name} className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                  <code className="w-32 shrink-0 font-mono text-xs text-quaternary">{step.utility}</code>
                  <code className="w-40 shrink-0 font-mono text-xs text-tertiary">
                    {step.sizePx != null ? `${String(step.sizePx)}px` : step.size} / {step.lineHeightPx != null ? `${String(step.lineHeightPx)}px` : "—"}
                  </code>
                  <code className="font-mono text-xs text-quaternary">{step.tracking ?? "—"}</code>
                </div>
              ))}
            </div>
          </ExampleBlock>
        </div>
        {firstTracked ? (
          <p className="mt-4 text-sm text-tertiary">
            {String(tracked.length)} of {String(COUNTS.typeSteps)} steps carry tracking, starting at{" "}
            <code className="font-mono text-xs text-primary">{firstTracked.utility}</code> — everything below it is explicitly zero.
          </p>
        ) : null}
      </section>

      <section id="weights" className="scroll-mt-28">
        <Category
          title="Weights"
          description="Three, and no `--font-weight-*` tokens: the four we used to declare were byte-identical to Tailwind's, so all four were dead no-ops. The policy is the artifact, not the tokens."
        />
        <div className="mt-6">
          <ExampleBlock
            title="400 · 500 · 600"
            description="700 is reserved for rare display emphasis and currently has no caller. The 500/600 split carries the whole hierarchy, which is why the base rule's font-smoothing matters — it is part of what keeps the two distinguishable."
            code={`<p className="font-normal">Body</p>
<span className="font-medium">Label</span>
<h3 className="font-semibold">Title</h3>`}
          >
            <div className="flex w-full flex-col gap-3">
              {WEIGHTS.map((w) => (
                <div key={w.value} className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                  <code className="w-32 shrink-0 font-mono text-xs text-quaternary">{w.utility}</code>
                  <span className="text-lg text-primary" style={{ fontWeight: w.value }}>
                    {SAMPLE}
                  </span>
                  <span className="text-sm text-tertiary">{w.use}</span>
                </div>
              ))}
            </div>
          </ExampleBlock>
        </div>
      </section>

      <section id="families" className="scroll-mt-28">
        <Category
          title="Families"
          description="One sans and one mono. The library ships no @font-face — loading the faces is the app's job, and if you skip it the type still renders on system-ui, which is the failure mode worth knowing about."
        />
        <div className="mt-6 flex flex-col gap-4">
          {FONT_STACKS.map((f) => (
            <Card key={f.name} variant="outlined" padding="md" className="flex flex-col gap-2">
              <code className="font-mono text-xs text-quaternary">{f.name}</code>
              <span className="text-xl text-primary" style={{ fontFamily: `var(--${f.name})` }}>
                {SAMPLE}
              </span>
              <p className="font-mono text-xs break-words text-tertiary">{f.value}</p>
            </Card>
          ))}
        </div>
      </section>

      <section id="reference" className="scroll-mt-28">
        <Category title="Reference" description="The ladder as declared, with the utility each step compiles to." />
        <div className="mt-6">
          <Card padding="none" className="overflow-x-auto">
            <table className="w-full min-w-[34rem] text-left">
              <thead>
                <tr className="border-b border-secondary">
                  {["Utility", "Size", "Line height", "Ratio", "Tracking"].map((h) => (
                    <th key={h} className="px-3 py-2 text-xs font-semibold text-tertiary">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {TYPE_STEPS.map((step) => (
                  <tr key={step.name} className="border-b border-tertiary last:border-0">
                    <td className="px-3 py-1.5 font-mono text-xs text-primary">{step.utility}</td>
                    <td className="px-3 py-1.5 font-mono text-xs text-tertiary">{step.size}</td>
                    <td className="px-3 py-1.5 font-mono text-xs text-tertiary">{step.lineHeight ?? "—"}</td>
                    <td className="px-3 py-1.5 font-mono text-xs text-quaternary">
                      {step.sizePx && step.lineHeightPx ? (step.lineHeightPx / step.sizePx).toFixed(2) : "—"}
                    </td>
                    <td className="px-3 py-1.5 font-mono text-xs text-quaternary">{step.tracking ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </div>
      </section>
    </div>
  );
}
