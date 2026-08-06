import * as React from "react";

import { Button, Callout, Card, ILLUSTRATION_TYPES, Illustration, type IllustrationSize, type IllustrationType } from "../../src";
import { File02Icon } from "../../src/entries/icons";
import { Category } from "../ui/Category";
import { CodeBlock } from "../ui/CodeBlock";
import { ControlPanel } from "../ui/controls/ControlPanel";
import { ControlSelect } from "../ui/controls/ControlSelect";
import { ExampleBlock } from "../ui/ExampleBlock";
import { PageHeader } from "../ui/PageHeader";
import { StoryPlayground } from "../ui/StoryPlayground";

const SIZES: IllustrationSize[] = ["sm", "md", "lg"];
const TYPES: IllustrationType[] = [...ILLUSTRATION_TYPES];

/** A labelled example cell inside a reference block. */
function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex w-full flex-col gap-2">
      <p className="font-mono text-xs text-tertiary">{label}</p>
      <Card variant="outlined" padding="lg" className="flex min-h-40 items-center justify-center">
        {children}
      </Card>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────── page */

export function IllustrationPage() {
  return (
    <div className="flex flex-col gap-16">
      <PageHeader
        title="Illustration"
        description="The large, wordless drawing at the top of a state block — the page-scale alternative to a glyph. Four drawings, each hand-drawn three times over so a small one is a simpler picture rather than a shrunken one, and the whole palette inverts for dark in one place."
        importLine='import { Illustration } from "jenosizeui"'
      />

      <KitchenSink />

      <section className="flex flex-col gap-10">
        <Category
          title="Stories"
          description="Where a drawing earns its space — inside a state block, on a page that has nothing else on it, and at the size where you should have used a glyph instead."
        />
        <InCalloutStory />
        <NotFoundStory />
        <IconOrDrawingStory />
        <TwoOnAPageStory />
      </section>

      <section className="flex flex-col gap-10">
        <Category
          divider="bottom"
          title="Reference"
          description="Every type × size. Toggle the theme on each block — the whole palette inverts, so all of it is owed in light AND dark."
        />
        <TypesReference />
        <SizesReference />
        <PaletteReference />
      </section>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────── kitchen sink */

function buildIllustrationCode(state: { type: IllustrationType; size: IllustrationSize }) {
  const props = [`type="${state.type}"`];
  if (state.size !== "md") props.push(`size="${state.size}"`);
  return `<Illustration ${props.join(" ")} />`;
}

function KitchenSink() {
  const [type, setType] = React.useState<IllustrationType>("cloud");
  const [size, setSize] = React.useState<IllustrationSize>("md");

  return (
    <section className="flex flex-col gap-4">
      <Category
        divider="bottom"
        title="Playground"
        description="Every prop, live. Step through the sizes on one type — they are separate drawings, so the confetti and the shadow change, not just the scale."
      />
      <Card variant="outlined" padding="lg" className="flex flex-col gap-6">
        <ControlPanel className="grid grid-cols-2 items-end gap-4">
          <ControlSelect label="Type" value={type} options={TYPES} onChange={setType} />
          <ControlSelect label="Size" value={size} options={SIZES} onChange={setSize} />
        </ControlPanel>

        <Card variant="outlined" padding="none" className="flex min-h-[280px] items-center justify-center">
          <Illustration type={type} size={size} />
        </Card>
      </Card>
      <CodeBlock code={buildIllustrationCode({ type, size })} />
    </section>
  );
}

/* ───────────────────────────────────────────────────────────────── the stories */

function buildInCalloutCode(state: { type: IllustrationType }) {
  return `<Callout
  illustration="${state.type}"
  size="lg"
  title="No results for “quarterly”"
  description="Check the spelling, or clear the filters and start again."
  actions={[
    { label: "Clear filters", onClick: () => {} },
    { label: "New search", onClick: () => {}, variant: "primary" },
  ]}
/>`;
}

/** The job it exists for: a Callout hands over its own size, so there is nothing to wire. */
function InCalloutStory() {
  const [type, setType] = React.useState<IllustrationType>("cloud");

  return (
    <StoryPlayground
      title="Inside a Callout"
      description={
        <>
          The drawing is the same slot as <code>icon</code>, at page scale — so it is one prop, not a composition. The Callout maps its own size ladder straight
          across (<code>sm</code>→<code>sm</code>, …), which is why the block below never mentions <code>Illustration</code> at all. Setting both{" "}
          <code>icon</code> and <code>illustration</code> is a type error — one slot, one occupant — and so is <code>tone</code> beside an illustration, because
          a drawing has no tone axis to point it at.
        </>
      }
      layout="stack"
      stageClassName="min-h-[380px]"
      controls={
        <ControlPanel className="grid grid-cols-2 items-end gap-4">
          <ControlSelect label="Type" value={type} options={TYPES} onChange={setType} />
        </ControlPanel>
      }
      preview={
        <Callout
          illustration={type}
          size="lg"
          title="No results for “quarterly”"
          description="Check the spelling, or clear the filters and start again."
          actions={[
            { label: "Clear filters", onClick: () => {} },
            { label: "New search", onClick: () => {}, variant: "primary" },
          ]}
        />
      }
      footer={<CodeBlock code={buildInCalloutCode({ type })} />}
    />
  );
}

const NOT_FOUND_CODE = `// A 404 body: the drawing standalone, with your own layout around it.
<div className="mx-auto flex max-w-md flex-col items-center gap-6 py-16 text-center">
  <Illustration type="box" size="lg" />

  <div className="flex flex-col gap-2">
    <p className="text-display-xs font-semibold text-primary">We can't find that page</p>
    <p className="text-md text-tertiary">
      The link may be broken, or the page may have been moved.
    </p>
  </div>

  <Button variant="primary" render={<a href="/" />}>
    Back to dashboard
  </Button>
</div>`;

function NotFoundStory() {
  return (
    <ExampleBlock
      hero
      align="center"
      title="Standalone — a 404 body"
      description="The drawing is public in its own right. Outside a Callout it is just a sized box: compose your own copy and actions around it."
      code={NOT_FOUND_CODE}
    >
      <div className="mx-auto flex max-w-md flex-col items-center gap-6 py-16 text-center">
        <Illustration type="box" size="lg" />

        <div className="flex flex-col gap-2">
          <p className="text-display-xs font-semibold text-primary">We can&apos;t find that page</p>
          <p className="text-md text-tertiary">The link may be broken, or the page may have been moved.</p>
        </div>

        <Button variant="primary" render={<a href="#/components/illustration" />}>
          Back to dashboard
        </Button>
      </div>
    </ExampleBlock>
  );
}

const ICON_OR_DRAWING_CODE = `{/* page scale — the drawing */}
<Callout
  illustration="documents"
  size="lg"
  title="No invoices yet"
  description="Your first invoice will appear here once a customer pays."
/>

{/* card scale — the glyph, because artwork out-shouts the panel around it */}
<Callout
  icon={<File02Icon />}
  size="sm"
  title="No invoices yet"
  description="Your first invoice will appear here."
/>`;

function IconOrDrawingStory() {
  return (
    <ExampleBlock
      title="When a drawing is wrong"
      description="An illustration says the same thing as a glyph, louder. Inside a card or a table body that loudness is the bug — the artwork is bigger than the panel's own content, and the eye lands on it instead of the copy. Same message, two scales."
      code={ICON_OR_DRAWING_CODE}
    >
      <div className="grid w-full gap-6 lg:grid-cols-2">
        <div className="flex flex-col gap-2">
          <p className="font-mono text-xs text-tertiary">page scale — illustration</p>
          <Card variant="outlined" padding="none" className="flex items-center justify-center">
            <Callout illustration="documents" size="lg" title="No invoices yet" description="Your first invoice will appear here once a customer pays." />
          </Card>
        </div>

        <div className="flex flex-col gap-2">
          <p className="font-mono text-xs text-tertiary">card scale — icon</p>
          <Card variant="outlined" padding="none" className="flex items-center justify-center">
            <Callout icon={<File02Icon />} size="sm" title="No invoices yet" description="Your first invoice will appear here." />
          </Card>
        </div>
      </div>
    </ExampleBlock>
  );
}

const TWO_ON_A_PAGE_CODE = `{/* Both cells draw the SAME picture at the SAME size. Every filter, gradient
    and mask id is namespaced per render (useId), so the second one does not
    inherit the first one's shadow — which is exactly what happens when SVG
    ids are hardcoded, as the reference set does. */}
<Illustration type="documents" size="md" />
<Illustration type="documents" size="md" />`;

function TwoOnAPageStory() {
  return (
    <ExampleBlock
      title="Two of the same drawing, one page"
      description="SVG ids are document-global. Two copies of one drawing with hardcoded filter ids share a shadow, and the second silently inherits the first one's — so every def here is namespaced per render. Both cells below are the same drawing at the same size; if the ids collided, the right one would lose its gradients. This block is the regression test you can see."
      code={TWO_ON_A_PAGE_CODE}
    >
      <div className="flex flex-wrap items-center justify-center gap-8">
        <Illustration type="documents" size="md" />
        <Illustration type="documents" size="md" />
      </div>
    </ExampleBlock>
  );
}

/* ──────────────────────────────────────────────────────────────── the reference */

const TYPES_CODE = TYPES.map((type) => `<Illustration type="${type}" />`).join("\n");

function TypesReference() {
  return (
    <ExampleBlock
      title="Types"
      description="Four drawings, and deliberately only four — artwork is authored, not composed, so `type` is a closed union rather than a node slot."
      code={TYPES_CODE}
    >
      <div className="grid w-full gap-6 sm:grid-cols-2">
        {TYPES.map((type) => (
          <Row key={type} label={type}>
            <Illustration type={type} />
          </Row>
        ))}
      </div>
    </ExampleBlock>
  );
}

const SIZES_CODE = SIZES.map((size) => `<Illustration type="cloud" size="${size}" />`).join("\n");

function SizesReference() {
  return (
    <ExampleBlock
      title="Sizes"
      description="Not one drawing scaled: each step has its own viewBox, its own confetti, and its own shadow radii. Compare the dot count between sm and lg."
      code={SIZES_CODE}
    >
      <div className="grid w-full gap-6 sm:grid-cols-3">
        {SIZES.map((size) => (
          <Row key={size} label={size}>
            <Illustration type="cloud" size={size} />
          </Row>
        ))}
      </div>
    </ExampleBlock>
  );
}

const PALETTE_CODE = `{/* One palette, and no tone axis — the drawing is always the reference gray,
    as the source is. A drawing is not a status signal: the tone belongs to the
    copy and the actions beside it, and a red cloud says the same thing twice.
    (\`<Callout illustration>\` therefore excludes \`tone\` at the type level.) */}
<Illustration type="credit-card" />`;

function PaletteReference() {
  return (
    <ExampleBlock
      title="Palette"
      description="One palette, and no tone axis. The artwork names no colour of its own — it paints from four CSS variables, which is the whole reason the theme flip is a four-line edit rather than four re-drawn files. Toggle this block to dark and watch every step invert at once: 50/100/200/300 becomes 900/800/700/600."
      code={PALETTE_CODE}
    >
      <div className="grid w-full gap-6 sm:grid-cols-2">
        <Row label="--art-1 … --art-4">
          <Illustration type="credit-card" />
        </Row>
        <Row label="the same four steps, another drawing">
          <Illustration type="box" />
        </Row>
      </div>
    </ExampleBlock>
  );
}
