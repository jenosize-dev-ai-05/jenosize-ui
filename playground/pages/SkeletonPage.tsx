import * as React from "react";

import {
  AvatarLabelGroup,
  AvatarProfilePhoto,
  Badge,
  Button,
  Card,
  Skeleton,
  SkeletonText,
  Table,
  useTable,
  type SkeletonShape,
  type SkeletonTextSize,
} from "../../src";
import { Category } from "../ui/Category";
import { CodeBlock } from "../ui/CodeBlock";
import { ControlSelect } from "../ui/controls/ControlSelect";
import { Field } from "../ui/controls/Field";
import { SegmentedControl } from "../ui/controls/SegmentedControl";
import { ExampleBlock } from "../ui/ExampleBlock";
import { PageHeader } from "../ui/PageHeader";
import { StoryPlayground } from "../ui/StoryPlayground";

const SHAPE_OPTIONS = [
  { value: "bar", label: "bar" },
  { value: "circle", label: "circle" },
] as const;

const SIZE_OPTIONS = [
  { value: "sm", label: "sm" },
  { value: "md", label: "md" },
  { value: "lg", label: "lg" },
] as const;

const BOX_OPTIONS = [
  { value: "h-4 w-full", label: "h-4 w-full (a text line)" },
  { value: "h-4 w-32", label: "h-4 w-32 (a label)" },
  { value: "h-8 w-24", label: "h-8 w-24 (a button)" },
  { value: "size-10", label: "size-10 (an avatar)" },
  { value: "size-16", label: "size-16 (a thumbnail)" },
  { value: "h-32 w-full", label: "h-32 w-full (a chart)" },
] as const;

/* ============================================================================ */
/*  KITCHEN-SINK PLAYGROUND                                                     */
/* ============================================================================ */

type Cfg = {
  kind: "single" | "text";
  shape: SkeletonShape;
  box: string;
  lines: number;
  size: SkeletonTextSize;
};

const LINE_OPTIONS = [
  { value: "1", label: "1" },
  { value: "3", label: "3" },
  { value: "5", label: "5" },
  { value: "8", label: "8" },
] as const;

function buildSkeletonCode(c: Cfg): string {
  if (c.kind === "text") {
    const props = [c.lines === 3 ? "" : `lines={${c.lines}}`, c.size === "md" ? "" : `size="${c.size}"`].filter(Boolean).join(" ");
    return `<SkeletonText${props ? ` ${props}` : ""} />`;
  }
  const shape = c.shape === "bar" ? "" : ` shape="${c.shape}"`;
  return `<Skeleton${shape} className="${c.box}" />`;
}

function SkeletonPlayground() {
  const [cfg, setCfg] = React.useState<Cfg>({ kind: "single", shape: "bar", box: "h-4 w-32", lines: 3, size: "md" });

  function set<K extends keyof Cfg>(key: K, value: Cfg[K]) {
    setCfg((c) => ({ ...c, [key]: value }));
  }

  return (
    <StoryPlayground
      title="Skeleton playground"
      description={
        <>
          The library owns the <strong>rhythm</strong> — one pulse timing, one fill, one corner, one staggered width set. The caller owns the{" "}
          <strong>box</strong>, through <code className="rounded bg-tertiary px-1 py-0.5 font-mono text-xs">className</code>. A skeleton has no intrinsic size,
          so with no height class it collapses to nothing.
        </>
      }
      preview={
        // `aria-busy` belongs on the REGION, never on the bars — they are already aria-hidden.
        <div aria-busy="true" className="flex w-full max-w-sm justify-center">
          {cfg.kind === "text" ? <SkeletonText lines={cfg.lines} size={cfg.size} className="w-full" /> : <Skeleton shape={cfg.shape} className={cfg.box} />}
        </div>
      }
      controls={
        <>
          <Field label="Component">
            <SegmentedControl
              aria-label="Component"
              value={cfg.kind}
              options={[
                { value: "single", label: "Skeleton" },
                { value: "text", label: "SkeletonText" },
              ]}
              onChange={(v) => set("kind", v)}
            />
          </Field>
          {cfg.kind === "single" ? (
            <>
              <Field label="Shape">
                <SegmentedControl aria-label="Shape" value={cfg.shape} options={SHAPE_OPTIONS} onChange={(v) => set("shape", v)} />
              </Field>
              <ControlSelect label="Box (className)" value={cfg.box} options={BOX_OPTIONS} onChange={(v) => set("box", v)} />
            </>
          ) : (
            <>
              <ControlSelect label="Lines" value={String(cfg.lines)} options={LINE_OPTIONS} onChange={(v) => set("lines", Number(v))} />
              <Field label="Size">
                <SegmentedControl aria-label="Size" value={cfg.size} options={SIZE_OPTIONS} onChange={(v) => set("size", v)} />
              </Field>
            </>
          )}
        </>
      }
      footer={<CodeBlock code={buildSkeletonCode(cfg)} />}
    />
  );
}

/* ============================================================================ */
/*  STORIES                                                                     */
/* ============================================================================ */

const ARTICLE_CODE = `const [loading, setLoading] = React.useState(true);

<Card variant="outlined" padding="lg">
  {loading ? (
    <div aria-busy="true" className="flex flex-col gap-4">
      <Skeleton className="h-40 w-full" />
      <Skeleton className="h-5 w-2/3" />
      <SkeletonText lines={3} size="sm" />
      <div className="flex items-center gap-3">
        <Skeleton shape="circle" className="size-8" />
        <Skeleton className="h-3 w-28" />
      </div>
    </div>
  ) : (
    <article className="flex flex-col gap-4">
      <img src="/cover.jpg" alt="" className="h-40 w-full rounded-lg object-cover" />
      <h3 className="text-lg font-semibold text-primary">Designing for the pending state</h3>
      <p className="text-sm text-tertiary">…</p>
      <AvatarLabelGroup size="sm" title="Olivia Rhye" subtitle="2 min read" />
    </article>
  )}
</Card>`;

/* A stand-in for the article's cover image, so the story needs no network and no asset —
   the point of the block is the SHAPE the placeholder holds, not the photograph. */
function CoverArt() {
  return <div className="h-40 w-full rounded-lg bg-brand-primary" />;
}

function ArticleCardStory() {
  const [loading, setLoading] = React.useState(true);

  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <Card variant="outlined" padding="lg">
        {loading ? (
          <div aria-busy="true" className="flex flex-col gap-4">
            <Skeleton className="h-40 w-full" />
            <Skeleton className="h-5 w-2/3" />
            <SkeletonText lines={3} size="sm" />
            <div className="flex items-center gap-3">
              <Skeleton shape="circle" className="size-8" />
              <Skeleton className="h-3 w-28" />
            </div>
          </div>
        ) : (
          <article className="flex flex-col gap-4">
            <CoverArt />
            <h3 className="text-lg font-semibold text-primary">Designing for the pending state</h3>
            <p className="text-sm text-tertiary">
              A placeholder that matches the shape of what is coming tells the reader where to look. A spinner tells them to wait.
            </p>
            <AvatarLabelGroup size="sm" title="Olivia Rhye" subtitle="2 min read" />
          </article>
        )}
      </Card>

      <Button variant="secondary" size="sm" onClick={() => setLoading((v) => !v)}>
        {loading ? "Load the article" : "Back to loading"}
      </Button>
    </div>
  );
}

const COMMENTS_CODE = `<ul aria-busy="true" className="flex flex-col gap-5">
  {[0, 1, 2].map((i) => (
    <li key={i} className="flex gap-3">
      <Skeleton shape="circle" className="size-10 shrink-0" />
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <Skeleton className="h-3.5 w-32" />
        <SkeletonText lines={2} size="sm" />
      </div>
    </li>
  ))}
</ul>`;

function CommentListStory() {
  return (
    <ul aria-busy="true" className="flex w-full max-w-md flex-col gap-5">
      {[0, 1, 2].map((i) => (
        <li key={i} className="flex gap-3">
          <Skeleton shape="circle" className="size-10 shrink-0" />
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <Skeleton className="h-3.5 w-32" />
            <SkeletonText lines={2} size="sm" />
          </div>
        </li>
      ))}
    </ul>
  );
}

const STAT_TILES_CODE = `{/* A page-shaped skeleton is the APP's to compose — the library ships the block,
    not the building. Four stat tiles, each the shape of the tile that replaces it. */}
<div aria-busy="true" className="grid gap-4 sm:grid-cols-2">
  {["Revenue", "Orders", "Members", "Churn"].map((label) => (
    <Card key={label} variant="outlined" padding="lg">
      <div className="flex flex-col gap-3">
        <Skeleton className="h-3 w-20" />
        <Skeleton className="h-7 w-28" />
        <Skeleton className="h-3 w-16" />
      </div>
    </Card>
  ))}
</div>`;

function StatTilesStory() {
  return (
    <div aria-busy="true" className="grid w-full gap-4 sm:grid-cols-2">
      {["Revenue", "Orders", "Members", "Churn"].map((label) => (
        <Card key={label} variant="outlined" padding="lg">
          <div className="flex flex-col gap-3">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-7 w-28" />
            <Skeleton className="h-3 w-16" />
          </div>
        </Card>
      ))}
    </div>
  );
}

/* ============================================================================ */
/*  BUILT-IN LOADING STATES                                                     */
/* ============================================================================ */

const BUILT_IN_CODE = `{/* Each of these already KNOWS its own shape, because it derives it from data it
    owns — so the placeholder is a prop, not something the caller composes. */}
<AvatarLabelGroup title="Olivia Rhye" subtitle="olivia@untitledui.com" loading />

<AvatarProfilePhoto name="Olivia Rhye" size="sm" loading />

<Table
  table={useTable({ rows: [], columns: [{ key: "name", header: "Name" }, { key: "role", header: "Role" }] })}
  loading
  loadingRows={3}
/>`;

interface Person {
  id: string;
  name: string;
  role: string;
}

function BuiltInStory() {
  const table = useTable<Person>({
    rows: [],
    getRowId: (row) => row.id,
    columns: [
      { key: "name", header: "Name" },
      { key: "role", header: "Role" },
    ],
  });

  return (
    <div className="flex w-full flex-col gap-8">
      <div className="flex flex-wrap items-center gap-8">
        <AvatarLabelGroup title="Olivia Rhye" subtitle="olivia@untitledui.com" loading />
        <AvatarProfilePhoto name="Olivia Rhye" size="sm" loading />
      </div>
      <Card variant="outlined" padding="none">
        <Table table={table} loading loadingRows={3} />
      </Card>
    </div>
  );
}

const NOT_A_CARD_CODE = `{/* Card has NO \`loading\` prop, on purpose: its body is \`children\`, an opaque
    node, so it could only ever draw generic grey boxes — the exact thing a
    skeleton exists to avoid. Compose the shape as the card's children instead. */}
<Card variant="outlined" padding="lg">
  <div aria-busy="true" className="flex flex-col gap-3">
    <Skeleton className="h-3 w-20" />
    <Skeleton className="h-7 w-28" />
  </div>
</Card>`;

/* ============================================================================ */
/*  REFERENCE                                                                   */
/* ============================================================================ */

const SHAPES: readonly SkeletonShape[] = ["bar", "circle"];
const SIZES: readonly SkeletonTextSize[] = ["sm", "md", "lg"];

export function SkeletonPage() {
  return (
    <div className="flex flex-col gap-12">
      <PageHeader
        title="Skeleton"
        description="The loading placeholder. The library owns the rhythm — one pulse timing, one fill, one corner, one staggered width set — and the caller owns the box. Public because a page-shaped skeleton is the app's to compose; where a component already knows its own shape (Table, Tree, the avatar family), that stays a built-in `loading` prop rendering this same component."
        importLine={'import { Skeleton, SkeletonText } from "jenosize-ui"'}
      />

      {/* ============================ KITCHEN-SINK ============================ */}
      <SkeletonPlayground />

      {/* ================================ STORIES ============================ */}
      <Category
        title="Stories"
        description="A placeholder earns its keep by matching the shape of what is coming — so the eye lands in the right place and nothing jumps when the data does."
      />

      <ExampleBlock
        hero
        title="A card, pending then loaded"
        description="Toggle it. The placeholder holds the same blocks in the same order at the same sizes, which is the whole test: if the layout shifts when the data arrives, the skeleton was decoration."
        code={ARTICLE_CODE}
      >
        <ArticleCardStory />
      </ExampleBlock>

      <ExampleBlock
        title="A repeated row"
        description="A comment list — the case SkeletonText was extracted for. The staggered widths come from the library, so three rows read as three different comments rather than as a barcode."
        code={COMMENTS_CODE}
      >
        <CommentListStory />
      </ExampleBlock>

      <ExampleBlock
        title="A dashboard's stat tiles"
        description="The page-shaped case, composed in the app. There is no <StatCardsSkeleton /> in the library and there will not be — the library cannot know a page's blocks, so it ships the block and the app builds the building."
        code={STAT_TILES_CODE}
      >
        <StatTilesStory />
      </ExampleBlock>

      {/* =========================== BUILT-IN LOADING ========================= */}
      <Category
        title="Where loading is built in"
        description="A component earns a `loading` prop only when it already knows the shape of what is loading, because it derives that shape from data it owns. All of them render this same Skeleton, so there is one pulse and one corner library-wide."
      />

      <ExampleBlock
        title="Components that know their own shape"
        description="AvatarLabelGroup (size + shape + two lines), AvatarProfilePhoto (size + shape), and Table (its columns, plus loadingRows). Tree and SidebarNavigation do the same from node depth and nav rows."
        code={BUILT_IN_CODE}
      >
        <BuiltInStory />
      </ExampleBlock>

      <ExampleBlock
        title="…and one that deliberately doesn't"
        description="Card's body is `children`, an opaque node — a built-in loading state could only draw generic grey boxes. Compose the shape as the card's children instead; that is the story above."
        code={NOT_A_CARD_CODE}
      >
        <Card variant="outlined" padding="lg" className="w-full max-w-xs">
          <div aria-busy="true" className="flex flex-col gap-3">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-7 w-28" />
          </div>
        </Card>
      </ExampleBlock>

      {/* ============================== REFERENCE ============================= */}
      <Category
        title="Reference"
        description="Every shape, every size, and the two rules a caller can get wrong — all of it in light AND dark via the theme toggle."
      />

      <ExampleBlock
        title="Shapes"
        description="bar (rounded-lg) for text and boxes · circle (rounded-full) for an avatar or a dot. Everything else about the box is className."
        code={`{/* bar — the default */}
<Skeleton className="h-4 w-40" />

{/* circle — an avatar or a dot */}
<Skeleton shape="circle" className="size-10" />`}
      >
        <div className="flex items-center gap-8">
          {SHAPES.map((shape) => (
            <div key={shape} className="flex flex-col items-center gap-2">
              <Skeleton shape={shape} className={shape === "circle" ? "size-10" : "h-4 w-40"} />
              <span className="font-mono text-xs text-tertiary">{shape}</span>
            </div>
          ))}
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="SkeletonText sizes"
        description="sm (h-3) · md (h-4, the default) · lg (h-5) — the line height matching the text it stands in for. The widths are the library's fixed set, not a prop."
        code={`<SkeletonText size="sm" />

<SkeletonText size="md" />

<SkeletonText size="lg" />`}
      >
        <div className="flex w-full flex-col gap-6">
          {SIZES.map((size) => (
            <div key={size} className="flex flex-col gap-2">
              <span className="font-mono text-xs text-tertiary">size=&quot;{size}&quot;</span>
              <SkeletonText size={size} className="max-w-sm" />
            </div>
          ))}
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="lines"
        description="How many lines SkeletonText draws. An open number by necessity — a zero or negative value warns in dev (open the console) and clamps to an empty stack rather than rendering something wrong."
        code={`<SkeletonText lines={1} />

<SkeletonText lines={3} />  {/* the default */}

<SkeletonText lines={6} />`}
      >
        <div className="flex w-full flex-wrap gap-10">
          {[1, 3, 6].map((lines) => (
            <div key={lines} className="flex w-40 flex-col gap-2">
              <span className="font-mono text-xs text-tertiary">lines={lines}</span>
              <SkeletonText lines={lines} />
            </div>
          ))}
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="The box is className"
        description="A skeleton has no intrinsic size. Any sizing/spacing utility works, and a radius passed here wins over `shape` (tailwind-merge) — which is how AvatarGroup makes a square group reveal square placeholders."
        code={`<Skeleton className="h-4 w-full" />   {/* a text line */}
<Skeleton className="h-8 w-24" />     {/* a button */}
<Skeleton className="size-16" />      {/* a thumbnail */}
<Skeleton className="h-32 w-full" />  {/* a chart */}
<Skeleton className="rounded-md size-10" />  {/* a host's own corner */}`}
      >
        <div className="flex w-full max-w-md flex-col gap-4">
          <Skeleton className="h-4 w-full" />
          <div className="flex items-center gap-4">
            <Skeleton className="h-8 w-24" />
            <Skeleton className="size-16" />
            <Skeleton className="size-10 rounded-md" />
          </div>
          <Skeleton className="h-32 w-full" />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Accessibility — the region owes the aria-busy"
        description="Every bar is aria-hidden: a skeleton carries no accessible content, and announcing a dozen empty boxes is worse than announcing nothing. Put aria-busy on the region that is loading, so the state is announced once, in the right place. The pulse also yields to prefers-reduced-motion (WCAG 2.2.2) — the animation stops, the bar stays."
        code={`{/* ✅ the region carries aria-busy; the bars are already aria-hidden */}
<div aria-busy="true" className="flex items-center gap-3">
  <Skeleton shape="circle" className="size-10" />
  <Skeleton className="h-4 w-40" />
</div>

{/* ❌ never put aria-busy (or another aria-hidden) on the bar itself */}
<Skeleton aria-busy className="h-4 w-40" />`}
      >
        <div className="flex flex-col gap-4">
          <div aria-busy="true" className="flex items-center gap-3">
            <Skeleton shape="circle" className="size-10" />
            <Skeleton className="h-4 w-40" />
          </div>
          <Badge color="success" variant="subtle">
            aria-busy on the wrapper · aria-hidden on every bar
          </Badge>
        </div>
      </ExampleBlock>
    </div>
  );
}
