import * as React from "react";

import { Avatar, Badge, Button, Card, ScrollArea, type ScrollAreaAxis } from "../../src";
import { Category } from "../ui/Category";
import { CodeBlock } from "../ui/CodeBlock";
import { ControlToggle } from "../ui/controls/ControlToggle";
import { Field } from "../ui/controls/Field";
import { SegmentedControl } from "../ui/controls/SegmentedControl";
import { ExampleBlock } from "../ui/ExampleBlock";
import { PageHeader } from "../ui/PageHeader";
import { StoryPlayground } from "../ui/StoryPlayground";

const AXIS_OPTIONS = [
  { value: "vertical", label: "vertical" },
  { value: "horizontal", label: "horizontal" },
  { value: "both", label: "both" },
] as const;

/* ============================================================================ */
/*  KITCHEN-SINK PLAYGROUND                                                     */
/* ============================================================================ */

type Cfg = {
  axis: ScrollAreaAxis;
  fade: boolean;
  composite: boolean;
  overflows: boolean;
};

function buildScrollAreaCode(c: Cfg): string {
  // What an unset `fade` would derive to for this axis — `false` on `"both"`, `true` otherwise.
  const derivedFade = c.axis !== "both";
  const props = [
    c.axis === "vertical" ? "" : `axis="${c.axis}"`,
    // `fade` derives from `axis`, so serialize it only where it says something the default does not
    // — which for `axis="both"` is the TRUE case, and for a single axis is the false one.
    c.fade === derivedFade ? "" : `fade${c.fade ? "" : "={false}"}`,
    c.composite ? "composite" : "",
  ]
    .filter(Boolean)
    .join(" ");

  const rows = c.overflows ? 24 : 2;
  const width = c.axis === "vertical" ? "" : ' className="w-[48rem]"';
  const role = c.composite ? ' role="listbox" aria-label="Regions"' : "";
  const item = c.composite ? `<div role="option" aria-selected={false} className="py-1.5">` : `<p className="py-1.5">`;
  const close = c.composite ? "</div>" : "</p>";

  return `<ScrollArea${props ? ` ${props}` : ""} className="max-h-64">
  <div${role}${width} className="px-4 text-sm text-secondary">
    {Array.from({ length: ${rows} }, (_, i) => (
      ${item}Row {i + 1}${close}
    ))}
  </div>
</ScrollArea>`;
}

/** The preview and the code above are generated from the SAME `Cfg`, so they cannot drift. */
function PlaygroundPreview({ cfg }: { cfg: Cfg }) {
  const rows = cfg.overflows ? 24 : 2;
  return (
    <ScrollArea axis={cfg.axis} fade={cfg.fade} composite={cfg.composite} className="max-h-64 w-full">
      <div
        {...(cfg.composite ? { role: "listbox", "aria-label": "Regions" } : {})}
        className={cfg.axis === "vertical" ? "px-4 text-sm text-secondary" : "w-[48rem] px-4 text-sm text-secondary"}
      >
        {Array.from({ length: rows }, (_, i) =>
          cfg.composite ? (
            <div key={i} role="option" aria-selected={false} className="py-1.5">
              Row {i + 1}
            </div>
          ) : (
            <p key={i} className="py-1.5">
              Row {i + 1}
            </p>
          )
        )}
      </div>
    </ScrollArea>
  );
}

function ScrollAreaPlayground() {
  const [cfg, setCfg] = React.useState<Cfg>({ axis: "vertical", fade: true, composite: false, overflows: true });
  function set<K extends keyof Cfg>(key: K, value: Cfg[K]) {
    setCfg((c) => ({ ...c, [key]: value }));
  }

  return (
    <StoryPlayground
      title="Scroll area playground"
      description="Cap the height on the component, put the padding inside it, and the bar lands flush with the edge you capped — on every platform. Hover or scroll the stage to reveal it."
      preview={<PlaygroundPreview cfg={cfg} />}
      stageClassName="items-stretch"
      controls={
        <>
          <Field label="Axis">
            <SegmentedControl aria-label="Axis" value={cfg.axis} options={AXIS_OPTIONS} onChange={(v) => set("axis", v)} />
          </Field>
          <ControlToggle
            label="Fade the cut edge"
            hint="Unset it derives from axis — and derives OFF for both."
            checked={cfg.fade}
            onChange={(v) => set("fade", v)}
          />
          <ControlToggle
            label="Wraps a composite widget"
            hint="Drops the tab stop for a role=listbox child."
            checked={cfg.composite}
            onChange={(v) => set("composite", v)}
          />
          <ControlToggle
            label="Content overflows"
            hint="A region that fits mounts no bar at all."
            checked={cfg.overflows}
            onChange={(v) => set("overflows", v)}
          />
        </>
      }
      footer={<CodeBlock code={buildScrollAreaCode(cfg)} />}
    />
  );
}

/* ============================================================================ */
/*  STORIES                                                                     */
/* ============================================================================ */

const TERMS_CODE = `<Card title="Terms of service" description="Last updated 14 March" footer={<Button size="sm">Accept</Button>}>
  <ScrollArea className="max-h-56 -mx-4">
    <div className="space-y-3 px-4 text-sm text-secondary">
      {Array.from({ length: 8 }, (_, i) => (
        <p key={i}>
          Section {i + 1}. The service is provided on an as-is basis, and the bar you are
          reading against sits flush with the card's inner edge rather than 16px inside it.
        </p>
      ))}
    </div>
  </ScrollArea>
</Card>`;

function TermsStory() {
  return (
    <Card title="Terms of service" description="Last updated 14 March" footer={<Button size="sm">Accept</Button>} className="max-w-lg">
      <ScrollArea className="-mx-4 max-h-56">
        <div className="space-y-3 px-4 text-sm text-secondary">
          {Array.from({ length: 8 }, (_, i) => (
            <p key={i}>
              Section {i + 1}. The service is provided on an as-is basis, and the bar you are reading against sits flush with the card&rsquo;s inner edge rather
              than 16px inside it.
            </p>
          ))}
        </div>
      </ScrollArea>
    </Card>
  );
}

const GUTTER_CODE = `{/* ✅ the cap on the ScrollArea, the gutter INSIDE it — the bar is flush */}
<ScrollArea className="max-h-40">
  <div className="p-4">…</div>
</ScrollArea>

{/* ❌ the gutter on the parent — the bar is pushed 16px off the panel edge */}
<div className="p-4">
  <ScrollArea className="max-h-40">…</ScrollArea>
</div>`;

const ROSTER_CODE = `<ScrollArea composite className="max-h-64">
  <div role="listbox" aria-label="Teammates" className="px-2">
    {Array.from({ length: 12 }, (_, i) => (
      <div key={i} role="option" aria-selected={false} className="flex items-center gap-3 rounded-md px-2 py-2 hover:bg-secondary">
        <Avatar size="xs" name={\`Teammate \${i + 1}\`} />
        <span className="text-sm text-primary">Teammate {i + 1}</span>
        <Badge seamless size="sm" className="ml-auto">
          {i + 1}
        </Badge>
      </div>
    ))}
  </div>
</ScrollArea>`;

function RosterStory() {
  return (
    <ScrollArea composite className="max-h-64 w-full max-w-sm">
      <div role="listbox" aria-label="Teammates" className="px-2">
        {Array.from({ length: 12 }, (_, i) => (
          <div key={i} role="option" aria-selected={false} className="flex items-center gap-3 rounded-md px-2 py-2 hover:bg-secondary" tabIndex={-1}>
            <Avatar size="xs" name={`Teammate ${i + 1}`} />
            <span className="text-sm text-primary">Teammate {i + 1}</span>
            <Badge seamless size="sm" className="ml-auto">
              {i + 1}
            </Badge>
          </div>
        ))}
      </div>
    </ScrollArea>
  );
}

const JUMP_CODE = `const viewport = React.useRef<HTMLDivElement>(null);

<ScrollArea viewportRef={viewport} className="max-h-48">
  <div className="px-4 text-sm text-secondary">
    {Array.from({ length: 20 }, (_, i) => (
      <p key={i} className="py-1.5">Line {i + 1}</p>
    ))}
  </div>
</ScrollArea>

{/* className lands on a box that does NOT scroll — viewportRef is the only handle on scrollTop */}
<Button size="sm" variant="secondary" onClick={() => viewport.current?.scrollTo({ top: 0, behavior: "smooth" })}>
  Back to top
</Button>`;

function JumpStory() {
  const viewport = React.useRef<HTMLDivElement>(null);
  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <ScrollArea viewportRef={viewport} className="max-h-48">
        <div className="px-4 text-sm text-secondary">
          {Array.from({ length: 20 }, (_, i) => (
            <p key={i} className="py-1.5">
              Line {i + 1}
            </p>
          ))}
        </div>
      </ScrollArea>
      <Button size="sm" variant="secondary" className="self-start" onClick={() => viewport.current?.scrollTo({ top: 0, behavior: "smooth" })}>
        Back to top
      </Button>
    </div>
  );
}

/* ============================================================================ */
/*  PAGE                                                                        */
/* ============================================================================ */

export function ScrollAreaPage() {
  return (
    <div className="flex flex-col gap-12">
      <PageHeader
        title="Scroll area"
        description="One scrollbar on every platform — an overlay bar that takes zero layout width and sits flush with the box you capped."
        importLine={'import { ScrollArea } from "jenosize-ui"'}
      />

      <ScrollAreaPlayground />

      <Category title="Stories" description="What it is for, and how it behaves when the content fights back." />

      <ExampleBlock
        title="A card body that outgrows its card"
        description="The most common job: a fixed-height panel whose content is longer than the panel. The negative margin cancels the Card's gutter so the bar reaches the card's own edge, while the padding moves inside the scroller and travels with the text."
        code={TERMS_CODE}
        hero
      >
        <TermsStory />
      </ExampleBlock>

      <ExampleBlock
        title="Where the padding goes"
        description="The one mistake this component exists to prevent. A gutter on the PARENT insets the bar off the panel edge — that is how SidebarNavigation once shipped a bar floating 16px inside itself. A gutter inside the scroller scrolls with the content instead, so the last row clears the edge."
        code={GUTTER_CODE}
      >
        <div className="flex w-full flex-col gap-6 sm:flex-row">
          <div className="min-w-0 flex-1">
            <Badge color="success" size="sm" className="mb-2">
              gutter inside — flush
            </Badge>
            <Card variant="outlined" padding="none">
              <ScrollArea className="max-h-40">
                <div className="p-4 text-sm text-secondary">
                  {Array.from({ length: 12 }, (_, i) => (
                    <p key={i} className="py-1">
                      Row {i + 1}
                    </p>
                  ))}
                </div>
              </ScrollArea>
            </Card>
          </div>
          <div className="min-w-0 flex-1">
            <Badge color="error" size="sm" className="mb-2">
              gutter outside — inset by 16px
            </Badge>
            <Card variant="outlined" padding="md">
              <ScrollArea className="max-h-40">
                <div className="text-sm text-secondary">
                  {Array.from({ length: 12 }, (_, i) => (
                    <p key={i} className="py-1">
                      Row {i + 1}
                    </p>
                  ))}
                </div>
              </ScrollArea>
            </Card>
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Wrapping a widget you built yourself"
        description="A role=listbox owns its own keyboard model, and an interposed div[tabindex] fails aria-required-children. `composite` drops the tab stop and the wrapper role so the traversal reaches the rows."
        code={ROSTER_CODE}
      >
        <RosterStory />
      </ExampleBlock>

      <ExampleBlock
        title="Reaching the node that actually scrolls"
        description="className lands on the box the bars position against — which is not the box that scrolls. viewportRef is the only handle on scrollTop, and the right root for an IntersectionObserver."
        code={JUMP_CODE}
      >
        <JumpStory />
      </ExampleBlock>

      <Category title="Reference" description="Every prop, every axis, in light and dark." />

      <ExampleBlock
        title="Axis"
        description="vertical (default) · horizontal · both. One union, never a boolean pair — the members are mutually exclusive answers to one question, and `both` names the state a pair could only spell as setting both. `both` also renders the corner where the tracks meet."
        code={`{/* vertical — the default */}
<ScrollArea className="max-h-40">
  <div className="p-3">…</div>
</ScrollArea>

{/* horizontal — a wide row in a narrow column */}
<ScrollArea axis="horizontal" className="max-w-xs">
  <div className="w-[40rem] p-3">…</div>
</ScrollArea>

{/* both — a wide grid that is also tall */}
<ScrollArea axis="both" className="max-h-40 max-w-xs">
  <div className="w-[40rem] p-3">…</div>
</ScrollArea>`}
      >
        <div className="flex w-full flex-col gap-6 sm:flex-row">
          <Card variant="outlined" padding="none" className="min-w-0 flex-1">
            <ScrollArea className="max-h-40">
              <div className="p-3 text-sm text-secondary">
                {Array.from({ length: 12 }, (_, i) => (
                  <p key={i} className="py-1">
                    vertical {i + 1}
                  </p>
                ))}
              </div>
            </ScrollArea>
          </Card>
          <Card variant="outlined" padding="none" className="min-w-0 flex-1">
            {/* `h-full` only because this column is a stretched flex item: the bar attaches to the box
                you capped, so without it the bar would sit at the end of a one-line scroller, floating
                mid-card. Nothing to do with the axis. */}
            <ScrollArea axis="horizontal" className="h-full">
              <div className="w-[40rem] p-3 text-sm text-secondary">horizontal — one long row that runs past the right edge of its column</div>
            </ScrollArea>
          </Card>
          <Card variant="outlined" padding="none" className="min-w-0 flex-1">
            <ScrollArea axis="both" className="max-h-40">
              <div className="w-[40rem] p-3 text-sm text-secondary">
                {Array.from({ length: 12 }, (_, i) => (
                  <p key={i} className="py-1">
                    both — row {i + 1} runs past the right edge as well as the bottom
                  </p>
                ))}
              </div>
            </ScrollArea>
          </Card>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Fade"
        description="The mask is the PERSISTENT overflow cue — the bar only appears on hover or scroll, so the two do not say the same thing twice. Turn it off where content must not dim: a chart, a map, edge-to-edge imagery, where a gradient over the last row reads as a rendering fault."
        code={`{/* on — the default for a single axis */}
<ScrollArea className="max-h-32">
  <div className="p-3">…</div>
</ScrollArea>

{/* off — nothing dims at the cut edge */}
<ScrollArea fade={false} className="max-h-32">
  <div className="p-3">…</div>
</ScrollArea>`}
      >
        <div className="flex w-full flex-col gap-6 sm:flex-row">
          <Card variant="outlined" padding="none" className="min-w-0 flex-1">
            <ScrollArea className="max-h-32">
              <div className="p-3 text-sm text-secondary">
                {Array.from({ length: 10 }, (_, i) => (
                  <p key={i} className="py-1">
                    fade on — line {i + 1}
                  </p>
                ))}
              </div>
            </ScrollArea>
          </Card>
          <Card variant="outlined" padding="none" className="min-w-0 flex-1">
            <ScrollArea fade={false} className="max-h-32">
              <div className="p-3 text-sm text-secondary">
                {Array.from({ length: 10 }, (_, i) => (
                  <p key={i} className="py-1">
                    fade off — line {i + 1}
                  </p>
                ))}
              </div>
            </ScrollArea>
          </Card>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="A region that fits"
        description="No overflow means no bar mounts at all and no mask paints — the component costs nothing until it is needed, so it is safe to wrap content whose length you do not know."
        code={`<ScrollArea className="max-h-40">
  <div className="p-3 text-sm text-secondary">Two lines. Nothing to scroll.</div>
</ScrollArea>`}
      >
        <Card variant="outlined" padding="none" className="w-full max-w-sm">
          <ScrollArea className="max-h-40">
            <div className="p-3 text-sm text-secondary">
              Two lines. Nothing to scroll, so there is no bar and no fade — this box is indistinguishable from a plain div until the content grows.
            </div>
          </ScrollArea>
        </Card>
      </ExampleBlock>

      <ExampleBlock
        title="Capping with style"
        description="className is the normal way to cap the height. `style` is the escape hatch for a length only the runtime knows — the component applies no style of its own, so there is nothing to merge against."
        code={`<ScrollArea style={{ maxHeight: "9rem" }}>
  <div className="p-3">…</div>
</ScrollArea>`}
      >
        <Card variant="outlined" padding="none" className="w-full max-w-sm">
          <ScrollArea style={{ maxHeight: "9rem" }}>
            <div className="p-3 text-sm text-secondary">
              {Array.from({ length: 10 }, (_, i) => (
                <p key={i} className="py-1">
                  Capped at 9rem — line {i + 1}
                </p>
              ))}
            </div>
          </ScrollArea>
        </Card>
      </ExampleBlock>
    </div>
  );
}
