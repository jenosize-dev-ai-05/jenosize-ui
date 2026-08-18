import * as React from "react";

import {
  Badge,
  Button,
  Card,
  Checkbox,
  Indicator,
  Input,
  Popover,
  Select,
  cn,
  type PanelDividers,
  type PopoverAlign,
  type PopoverSide,
  type PopoverSize,
  type SelectOption,
} from "../../src";
import { CheckIcon, CopyIcon, FunnelIcon, InfoIcon, ShareIcon, SlidersIcon } from "../../src/entries/icons";
import { Category } from "../ui/Category";
import { CodeBlock } from "../ui/CodeBlock";
import { ControlPanel } from "../ui/controls/ControlPanel";
import { ControlSelect } from "../ui/controls/ControlSelect";
import { ControlToggle } from "../ui/controls/ControlToggle";
import { Field } from "../ui/controls/Field";
import { SegmentedControl } from "../ui/controls/SegmentedControl";
import { ExampleBlock } from "../ui/ExampleBlock";
import { PageHeader } from "../ui/PageHeader";
import { SectionNav } from "../ui/SectionNav";
import { StoryPlayground as StoryPlaygroundBase } from "../ui/StoryPlayground";

/** The library-wide rule vocabulary, plus the named off state. */
const DIVIDERS: PanelDividers[] = ["none", "line", "dot", "dashed"];

/** This page's stage geometry, bound once so every story below stays consistent. A popover is
 *  portaled and anchored, so each stage needs vertical room for the surface to open into. */
function StoryPlayground({ stageClassName, ...props }: React.ComponentProps<typeof StoryPlaygroundBase>) {
  return <StoryPlaygroundBase stageClassName={cn("min-h-[260px]", stageClassName)} {...props} />;
}

const SECTIONS = [
  { id: "playground", label: "Playground" },
  { id: "position", label: "Position" },
  { id: "chrome", label: "Chrome" },
  { id: "behaviour", label: "Behaviour" },
  { id: "why", label: "Why" },
  { id: "scenes", label: "Real screens" },
  { id: "reference", label: "Reference" },
] as const;

const SIDE_OPTIONS = ["top", "right", "bottom", "left"] as const satisfies readonly PopoverSide[];
const ALIGN_OPTIONS = ["start", "center", "end"] as const satisfies readonly PopoverAlign[];
const SIZE_OPTIONS = ["sm", "md", "lg", "panel"] as const satisfies readonly PopoverSize[];

/* What each value BOUNDS the surface to. `panel` is the ladder's off state with a real name: no house
 * cap on either axis, so the `w-max` surface hugs its content and only the viewport stops it. */
const SIZE_META: Record<PopoverSize, string> = {
  sm: "16rem",
  md: "20rem",
  lg: "24rem",
  panel: "content-width, viewport-bounded",
};

const STATUS_OPTIONS: SelectOption[] = [
  { value: "all", label: "All statuses" },
  { value: "active", label: "Active" },
  { value: "paused", label: "Paused" },
];

/* ============================================================================ */
/*  KITCHEN-SINK PLAYGROUND                                                     */
/* ============================================================================ */

interface Cfg {
  side: PopoverSide;
  align: PopoverAlign;
  sideOffset: number;
  size: PopoverSize;
  showClose: boolean;
  dividers: PanelDividers;
  modal: boolean;
  dismissible: boolean;
  description: boolean;
  footer: boolean;
}

function buildPopoverCode(c: Cfg): string {
  const attrs = [
    '  trigger={<Button variant="secondary">Filter</Button>}',
    ...(c.side === "bottom" ? [] : [`  side="${c.side}"`]),
    ...(c.align === "center" ? [] : [`  align="${c.align}"`]),
    ...(c.sideOffset === 8 ? [] : [`  sideOffset={${c.sideOffset}}`]),
    ...(c.size === "md" ? [] : [`  size="${c.size}"`]),
    ...(c.showClose ? ["  showClose"] : []),
    ...(c.dividers === "none" ? [] : [`  dividers="${c.dividers}"`]),
    ...(c.modal ? ["  modal"] : []),
    ...(c.dismissible ? [] : ["  dismissible={false}"]),
    '  title="Filter results"',
    ...(c.description ? ['  description="Narrow the list down."'] : []),
    ...(c.footer
      ? [
          "  footer={(close) => (",
          "    <>",
          '      <Button variant="secondary" onClick={close}>Reset</Button>',
          "      <Button onClick={close}>Apply</Button>",
          "    </>",
          "  )}",
        ]
      : []),
  ];
  const body = [
    '  <div className="flex flex-col gap-3 p-1">',
    '    <Select label="Status" options={[',
    '      { value: "all", label: "All statuses" },',
    '      { value: "active", label: "Active" },',
    '      { value: "paused", label: "Paused" },',
    '    ]} defaultValue="all" />',
    '    <Checkbox label="Only my items" />',
    "  </div>",
  ].join("\n");
  return ["<Popover", ...attrs, ">", body, "</Popover>"].join("\n");
}

function PopoverPlayground() {
  const [cfg, setCfg] = React.useState<Cfg>({
    side: "bottom",
    align: "center",
    sideOffset: 8,
    size: "md",
    showClose: false,
    dividers: "none",
    modal: false,
    dismissible: true,
    description: true,
    footer: true,
  });

  function set<K extends keyof Cfg>(key: K, value: Cfg[K]) {
    setCfg((c) => ({ ...c, [key]: value }));
  }

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h3 className="text-lg font-semibold text-primary">Popover playground</h3>
        <p className="text-sm text-tertiary">
          Configure the popover, open it from the trigger, and copy the code. A popover is portaled and anchored to its trigger, so the only way to see it is to
          open the real surface.
        </p>
      </div>

      <Card variant="outlined" padding="lg" className="grid gap-6 sm:grid-cols-[minmax(0,1fr)_280px]">
        <Card variant="outlined" padding="none" className="flex min-h-[300px] items-center justify-center">
          <Popover
            trigger={<Button variant="secondary">Filter</Button>}
            side={cfg.side}
            align={cfg.align}
            sideOffset={cfg.sideOffset}
            size={cfg.size}
            showClose={cfg.showClose}
            dividers={cfg.dividers}
            modal={cfg.modal}
            dismissible={cfg.dismissible}
            title="Filter results"
            description={cfg.description ? "Narrow the list down." : undefined}
            footer={
              cfg.footer
                ? (close) => (
                    <>
                      <Button variant="secondary" onClick={close}>
                        Reset
                      </Button>
                      <Button onClick={close}>Apply</Button>
                    </>
                  )
                : undefined
            }
          >
            {/* p-1 keeps the controls' focus rings clear of the scroll clip. Kept in lockstep
                with `buildPopoverCode`'s body branch. */}
            <div className="flex flex-col gap-3 p-1">
              <Select label="Status" options={STATUS_OPTIONS} defaultValue="all" />
              <Checkbox label="Only my items" />
            </div>
          </Popover>
        </Card>

        <ControlPanel>
          <Field label="Side">
            <SegmentedControl aria-label="Side" value={cfg.side} options={SIDE_OPTIONS} onChange={(v) => set("side", v)} />
          </Field>
          <Field label="Align">
            <SegmentedControl aria-label="Align" value={cfg.align} options={ALIGN_OPTIONS} onChange={(v) => set("align", v)} />
          </Field>
          <Field label="Side offset" hint={`${cfg.sideOffset}px gap from the trigger`}>
            <SegmentedControl
              aria-label="Side offset"
              value={String(cfg.sideOffset)}
              options={["0", "4", "8", "16"]}
              onChange={(v) => set("sideOffset", Number(v))}
            />
          </Field>
          <Field label="Size" hint={cfg.size === "panel" ? SIZE_META.panel : `max-width ${SIZE_META[cfg.size]}`}>
            <SegmentedControl aria-label="Size" value={cfg.size} options={SIZE_OPTIONS} onChange={(v) => set("size", v)} />
          </Field>
          <ControlToggle label="Description" checked={cfg.description} onChange={(v) => set("description", v)} />
          <ControlToggle label="Footer actions" checked={cfg.footer} onChange={(v) => set("footer", v)} />
          <ControlToggle label="Show close icon" checked={cfg.showClose} onChange={(v) => set("showClose", v)} hint="off by default — Dialog's is on" />
          <ControlSelect label="Dividers" value={cfg.dividers} options={DIVIDERS} onChange={(v) => set("dividers", v)} />
          <ControlToggle label="Modal (trap focus)" checked={cfg.modal} onChange={(v) => set("modal", v)} hint="pair with the close icon" />
          <ControlToggle label="Dismissible (Esc / outside press)" checked={cfg.dismissible} onChange={(v) => set("dismissible", v)} />
        </ControlPanel>
      </Card>

      <CodeBlock code={buildPopoverCode(cfg)} />
    </section>
  );
}

/* ============================================================================ */
/*  POSITION                                                                    */
/* ============================================================================ */

function buildPositionCode(side: PopoverSide, align: PopoverAlign, offset: number): string {
  return [
    "<Popover",
    '  trigger={<Button variant="secondary">Open</Button>}',
    `  side="${side}"`,
    `  align="${align}"`,
    ...(offset === 8 ? [] : [`  sideOffset={${offset}}`]),
    '  size="sm"',
    '  title="Anchored"',
    ">",
    "  <p>",
    "    The surface flips to the opposite side when it would leave the viewport, so the value is a",
    "    preference — the resolved side lands on the popup as <code>data-side</code>.",
    "  </p>",
    "</Popover>",
  ].join("\n");
}

function PositionStory() {
  const [side, setSide] = React.useState<PopoverSide>("bottom");
  const [align, setAlign] = React.useState<PopoverAlign>("center");
  const [offset, setOffset] = React.useState(8);

  return (
    <StoryPlayground
      title="side + align — anchored, and it flips"
      description={
        <>
          Twelve placements from two props. Both are <strong>preferences</strong>: the positioner flips <code>side</code> and shifts <code>align</code> to keep
          the surface on screen, then reports where it landed as <code>data-side</code> / <code>data-align</code> — which is also what drives the 2px enter
          slide, so the motion always travels toward the trigger.
        </>
      }
      stageClassName="min-h-[320px]"
      preview={
        <Popover trigger={<Button variant="secondary">Open</Button>} side={side} align={align} sideOffset={offset} size="sm" title="Anchored">
          <p>
            The surface flips to the opposite side when it would leave the viewport, so the value is a preference — the resolved side lands on the popup as{" "}
            <code>data-side</code>.
          </p>
        </Popover>
      }
      controls={
        <>
          <Field label="Side">
            <SegmentedControl aria-label="Side" value={side} options={SIDE_OPTIONS} onChange={setSide} />
          </Field>
          <Field label="Align">
            <SegmentedControl aria-label="Align" value={align} options={ALIGN_OPTIONS} onChange={setAlign} />
          </Field>
          <Field label="Side offset">
            <SegmentedControl aria-label="Side offset" value={String(offset)} options={["0", "4", "8", "16"]} onChange={(v) => setOffset(Number(v))} />
          </Field>
        </>
      }
      footer={<CodeBlock code={buildPositionCode(side, align, offset)} />}
    />
  );
}

const COLLISION_CODE = `{/* Pinned to the right edge of a scroll box: side="right" has nowhere to go, so
    the positioner FLIPS to the left and reports data-side="left". Nothing to configure. */}
<div className="flex justify-end overflow-hidden">
  <Popover trigger={<Button variant="secondary">Prefers right</Button>} side="right" size="sm" title="Flipped">
    <p>There was no room on the right, so this opened on the left instead.</p>
  </Popover>
</div>`;

/* ============================================================================ */
/*  CHROME                                                                      */
/* ============================================================================ */

const CHROME_CODE = `{/* bare — the default: no close icon, no dividers, one block of content */}
<Popover trigger={<Button variant="secondary">Bare</Button>} size="sm" title="Storage">
  <p>You've used 8.2 GB of your 15 GB.</p>
</Popover>

{/* header slots — leading/trailing nodes keep their own a11y semantics */}
<Popover
  trigger={<Button variant="secondary">Header slots</Button>}
  size="sm"
  leading={<InfoIcon />}
  trailing={<Badge color="brand">Beta</Badge>}
  title="Usage insights"
  description="Refreshed hourly."
>
  <p>Trends across the last 30 days.</p>
</Popover>

{/* full chrome — opt back into Dialog's close icon and hairlines */}
<Popover
  trigger={<Button variant="secondary">Full chrome</Button>}
  size="sm"
  showClose
  dividers="line"
  title="Notifications"
  footer={(close) => <Button variant="secondary" onClick={close}>Done</Button>}
>
  <p>Two rules and a ✕ — useful when the body is long enough to section.</p>
</Popover>`;

const SIZE_CODE = `<Popover trigger={<Button variant="secondary">sm</Button>} size="sm" title="16rem">
  <p>A short list, a single stat, an info blurb.</p>
</Popover>

<Popover trigger={<Button variant="secondary">md</Button>} size="md" title="20rem">
  <p>The default. A filter, share, or detail panel.</p>
</Popover>

<Popover trigger={<Button variant="secondary">lg</Button>} size="lg" title="24rem">
  <p>A form fragment or a two-column control cluster.</p>
</Popover>

{/* panel — the ladder's off state: no house cap on either axis */}
<Popover trigger={<Button variant="secondary">panel</Button>} size="panel" title="content-width, viewport-bounded">
  <p>A calendar or a colour picker. The 24rem height cap would make their body scroll.</p>
</Popover>`;

/* ============================================================================ */
/*  BEHAVIOUR                                                                   */
/* ============================================================================ */

const SCROLL_PARAGRAPHS = [
  "Every workspace gets an audit log covering sign-ins, permission changes, and destructive actions.",
  "Entries are retained for 90 days on Team plans and 12 months on Enterprise, and can be streamed to your own sink.",
  "Exports are generated asynchronously; you'll get a notification when the archive is ready to download.",
  "Filtering by actor, resource, or action narrows the log before export, which keeps archives small.",
  "Retention is enforced server-side — deleting a workspace purges its log within 30 days.",
  "Enterprise workspaces can pin a legal hold, which suspends purging for the resources you name.",
];

const SCROLL_CODE = `{/* The surface caps at min(--available-height, 24rem). Overflow scrolls in the BODY,
    behind a fade mask, while the header and footer stay pinned — the mask never touches
    the popup itself, so the ring and the open/close slide are not faded. */}
<Popover
  trigger={<Button variant="secondary">Audit log</Button>}
  showClose
  dividers="line"
  title="Audit log retention"
  footer={(close) => <Button onClick={close}>Got it</Button>}
>
  <div className="flex flex-col gap-3">
    {paragraphs.map((p) => (
      <p key={p}>{p}</p>
    ))}
  </div>
</Popover>`;

const NON_MODAL_CODE = `{/* Non-modal (the default): no scrim, no scroll lock, and Tab LEAVES the popup — so the
    page behind stays usable and nothing is trapped behind a business-card-sized surface.
    Open this, then Tab: focus walks out into the input beside it. */}
<Popover trigger={<Button variant="secondary">Non-modal</Button>} size="sm" title="Tab walks out">
  <Checkbox label="A focusable inside" />
</Popover>
<Input aria-label="Reachable while the popover is open" placeholder="Tab reaches me" />

{/* modal traps focus and makes the background inert + aria-hidden. Still NO scrim —
    that is Dialog's job. Base UI arms the trap only when a close control renders inside
    the popup, so modal is paired with showClose. */}
<Popover trigger={<Button variant="secondary">Modal</Button>} size="sm" modal showClose title="Tab is trapped">
  <Checkbox label="A focusable inside" />
</Popover>`;

const DISMISS_CODE = `{/* dismissible={false} vetoes the GESTURES — Esc, outside press, Android's back gesture,
    focus-out — by close REASON, via an allowlist of explicit closes. An allowlist fails
    closed: naming the gestures instead would let a Base UI upgrade punch a new hole.
    The ✕ and the footer's close() are explicit, so they still work. */}
<Popover
  trigger={<Button variant="secondary">Staged filter</Button>}
  dismissible={false}
  showClose
  title="Unsaved filter"
  description="Esc and outside-press are vetoed; ✕ and Apply still close."
  footer={(close) => (
    <>
      <Button variant="secondary" onClick={close}>Discard</Button>
      <Button onClick={close}>Apply</Button>
    </>
  )}
>
  <Checkbox label="Only overdue" />
</Popover>`;

/* ============================================================================ */
/*  WHY                                                                         */
/* ============================================================================ */

const WHY_FLAT_CODE = `{/* Flat: every part of the surface is a prop. There is no Popover.Root / .Trigger /
    .Popup / .Close namespace to assemble, and no second way to write the same thing. */}
<Popover
  trigger={<Button variant="secondary">Share</Button>}
  align="end"
  title="Share this report"
  description="Anyone with the link can view."
  footer={(close) => <Button onClick={close}>Done</Button>}
>
  <p>Body content.</p>
</Popover>`;

const WHY_SURFACE_CODE = `{/* The FLOATING surface recipe — rounded-lg + shadow-lg + a 1px INSET ring, shared
    verbatim with the Select / Combobox / DropdownMenu popups. Deliberately NOT the
    in-flow <Card> recipe (rounded-xl + a layout border): a border grows the box 2px
    where ring-1 ring-inset does not, which is the defect that deleted Badge's
    modern variant. Two surfaces, two recipes, one place each. */}
<Popover trigger={<Button variant="secondary">Floating</Button>} size="sm" title="rounded-lg · shadow-lg · ring-inset">
  <p>Anchored surfaces share one edge with every other popup in the library.</p>
</Popover>`;

/* ============================================================================ */
/*  REAL SCREENS                                                                */
/* ============================================================================ */

const FILTER_SCENE_CODE = `{/* A toolbar filter — the popover's most common job. Non-modality is load-bearing:
    the table behind stays scrollable while the panel is open. */}
<div className="flex items-center gap-2">
  <Input aria-label="Search invoices" placeholder="Search invoices" className="max-w-56" />
  <Popover
    trigger={
      <Button variant="secondary" leading={<FunnelIcon />} trailing={<Badge seamless size="sm">2</Badge>}>
        Filters
      </Button>
    }
    align="end"
    title="Filters"
    footer={(close) => (
      <>
        <Button variant="secondary" onClick={close}>Reset</Button>
        <Button onClick={close}>Apply</Button>
      </>
    )}
  >
    <div className="flex flex-col gap-3 p-1">
      <Select label="Status" defaultValue="all" options={[
        { value: "all", label: "All statuses" },
        { value: "active", label: "Active" },
        { value: "paused", label: "Paused" },
      ]} />
      <Checkbox label="Overdue only" />
      <Checkbox label="Include archived" />
    </div>
  </Popover>
</div>`;

const OVERFLOW_SCENE_CODE = `{/* An overflow list — the shape a calendar's "+N more" uses. Every row is
    tab-reachable because the popover is non-modal, and Popover (not Dialog) is
    correct because three rows do not justify blanking the page. */}
<Popover
  trigger={<Button variant="secondary" size="sm">+3 more</Button>}
  side="bottom"
  align="start"
  size="sm"
  title="Wed, Aug 5"
>
  <ul className="flex flex-col gap-2">
    <li className="flex items-center gap-2"><Indicator color="brand" /> 09:00 Standup</li>
    <li className="flex items-center gap-2"><Indicator color="success" /> 11:30 Design review</li>
    <li className="flex items-center gap-2"><Indicator color="warning" /> 16:00 1:1 with Olivia</li>
  </ul>
</Popover>`;

function CopyLinkPopover() {
  const [copied, setCopied] = React.useState(false);
  React.useEffect(() => {
    if (!copied) return;
    const id = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(id);
  }, [copied]);

  return (
    <Popover
      trigger={
        <Button variant="secondary" leading={<ShareIcon />}>
          Share
        </Button>
      }
      align="end"
      title="Share this report"
      description="Anyone with the link can view."
    >
      <div className="flex items-end gap-2 p-1">
        <Input aria-label="Share link" readOnly value="https://app.example.com/r/9f2b" />
        <Button variant="secondary" leading={copied ? <CheckIcon /> : <CopyIcon />} onClick={() => setCopied(true)}>
          {copied ? "Copied" : "Copy"}
        </Button>
      </div>
    </Popover>
  );
}

const SHARE_SCENE_CODE = `const [copied, setCopied] = React.useState(false);

React.useEffect(() => {
  if (!copied) return;
  const id = setTimeout(() => setCopied(false), 1600);
  return () => clearTimeout(id);
}, [copied]);

<Popover
  trigger={<Button variant="secondary" leading={<ShareIcon />}>Share</Button>}
  align="end"
  title="Share this report"
  description="Anyone with the link can view."
>
  <div className="flex items-end gap-2 p-1">
    <Input aria-label="Share link" readOnly value="https://app.example.com/r/9f2b" />
    <Button variant="secondary" leading={copied ? <CheckIcon /> : <CopyIcon />} onClick={() => setCopied(true)}>
      {copied ? "Copied" : "Copy"}
    </Button>
  </div>
</Popover>`;

/* ============================================================================ */
/*  REFERENCE                                                                   */
/* ============================================================================ */

/** The exhaustive placement matrix: 4 sides × 3 aligns. Each cell opens the real surface. */
function PlacementMatrix() {
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {SIDE_OPTIONS.flatMap((side) =>
        ALIGN_OPTIONS.map((align) => (
          <Popover
            key={`${side}-${align}`}
            trigger={
              <Button variant="secondary" size="sm" fullWidth>
                {side} · {align}
              </Button>
            }
            side={side}
            align={align}
            size="sm"
            aria-label={`${side} ${align}`}
          >
            <p>
              side <code>{side}</code>, align <code>{align}</code>
            </p>
          </Popover>
        ))
      )}
    </div>
  );
}

const PLACEMENT_MATRIX_CODE = `{/* All 12 placements — 4 sides × 3 aligns. Collision handling may flip any of them. */}
{(["top", "right", "bottom", "left"] as const).flatMap((side) =>
  (["start", "center", "end"] as const).map((align) => (
    <Popover
      key={side + align}
      trigger={<Button variant="secondary" size="sm" fullWidth>{side} · {align}</Button>}
      side={side}
      align={align}
      size="sm"
      aria-label={side + " " + align}
    >
      <p>side <code>{side}</code>, align <code>{align}</code></p>
    </Popover>
  ))
)}`;

const CHROME_MATRIX_CODE = `{/* title only */}
<Popover trigger={<Button variant="secondary" size="sm">title</Button>} size="sm" title="Title only">
  <p>Body.</p>
</Popover>

{/* + description */}
<Popover trigger={<Button variant="secondary" size="sm">+ description</Button>} size="sm" title="Title" description="A supporting line.">
  <p>Body.</p>
</Popover>

{/* + leading and trailing header nodes */}
<Popover
  trigger={<Button variant="secondary" size="sm">+ slots</Button>}
  size="sm"
  leading={<InfoIcon />}
  trailing={<Badge color="brand">New</Badge>}
  title="Title"
>
  <p>Body.</p>
</Popover>

{/* + footer */}
<Popover
  trigger={<Button variant="secondary" size="sm">+ footer</Button>}
  size="sm"
  title="Title"
  footer={(close) => <Button size="sm" onClick={close}>Done</Button>}
>
  <p>Body.</p>
</Popover>

{/* + close icon and dividers */}
<Popover
  trigger={<Button variant="secondary" size="sm">+ close · dividers</Button>}
  size="sm"
  showClose
  dividers="line"
  title="Title"
  footer={(close) => <Button size="sm" onClick={close}>Done</Button>}
>
  <p>Body.</p>
</Popover>

{/* body only — named by aria-label, no header at all */}
<Popover trigger={<Button variant="secondary" size="sm">body only</Button>} size="sm" aria-label="Chromeless popover">
  <p>No header, no footer.</p>
</Popover>`;

const CONTROLLED_CODE = `{/* open is yours; trigger stays because it is what the surface anchors to (and what
    focus returns to on close). Reach for this when the opener is not the popover's own
    trigger — an async result, a shortcut, a row action. */}
const [open, setOpen] = React.useState(false);

<Popover
  open={open}
  onOpenChange={setOpen}
  trigger={<Button variant="secondary" leading={<SlidersIcon />}>Open from anywhere</Button>}
  size="sm"
  title="Controlled"
  footer={<Button variant="secondary" onClick={() => setOpen(false)}>Close from outside</Button>}
>
  <p>Driven entirely by your own state.</p>
</Popover>`;

/** `open` owned by the page, with `trigger` still supplied so the surface has an anchor —
 *  the controlled half of the API, which is what an async or open-from-anywhere flow needs. */
function ControlledDemo() {
  const [open, setOpen] = React.useState(false);
  return (
    <Popover
      open={open}
      onOpenChange={setOpen}
      trigger={
        <Button variant="secondary" leading={<SlidersIcon />}>
          Open from anywhere
        </Button>
      }
      size="sm"
      title="Controlled"
      footer={
        <Button variant="secondary" onClick={() => setOpen(false)}>
          Close from outside
        </Button>
      }
    >
      <p>Driven entirely by your own state.</p>
    </Popover>
  );
}

/* ============================================================================ */
/*  PAGE                                                                        */
/* ============================================================================ */

export function PopoverPage() {
  return (
    <div className="flex flex-col gap-10">
      <PageHeader
        title="Popover"
        description={
          <>An anchored, non-modal surface — Dialog's prop shape plus positioning, minus the modality. Flat: no compound parts, every slot is a prop.</>
        }
        importLine={'import { Popover } from "jenosize-ui"'}
      />

      <SectionNav sections={SECTIONS} />

      <section id="playground" className="flex scroll-mt-28 flex-col gap-10">
        <PopoverPlayground />
      </section>

      <section id="position" className="flex scroll-mt-28 flex-col gap-10">
        <Category title="Position" description="Where the surface sits, and what happens when it cannot." />
        <PositionStory />
        <ExampleBlock
          title="Collision handling is automatic"
          description={
            <>
              There is no <code>flip</code> / <code>sticky</code> / <code>collisionPadding</code> prop — four knobs to express one behaviour nobody has asked to
              change. Base UI keeps the surface on screen and tells you where it went.
            </>
          }
          code={COLLISION_CODE}
        >
          <div className="flex w-full justify-end overflow-hidden">
            <Popover trigger={<Button variant="secondary">Prefers right</Button>} side="right" size="sm" title="Flipped">
              <p>There was no room on the right, so this opened on the left instead.</p>
            </Popover>
          </div>
        </ExampleBlock>
      </section>

      <section id="chrome" className="flex scroll-mt-28 flex-col gap-10">
        <Category title="Chrome" description="The header/body/footer stack, and the size ladder." />
        <ExampleBlock
          title="From bare to full chrome"
          description={
            <>
              The defaults are deliberately quieter than <code>Dialog</code>'s: no ✕ and no hairlines. A popover dismisses on outside-press and sits beside its
              trigger, so an always-on ✕ across 200px is noise and two rules read as a fence rather than a section. Both are one prop away when the body earns
              them.
            </>
          }
          code={CHROME_CODE}
          hero
        >
          <div className="flex flex-wrap items-center gap-3">
            <Popover trigger={<Button variant="secondary">Bare</Button>} size="sm" title="Storage">
              <p>You&apos;ve used 8.2 GB of your 15 GB.</p>
            </Popover>

            <Popover
              trigger={<Button variant="secondary">Header slots</Button>}
              size="sm"
              leading={<InfoIcon />}
              trailing={<Badge color="brand">Beta</Badge>}
              title="Usage insights"
              description="Refreshed hourly."
            >
              <p>Trends across the last 30 days.</p>
            </Popover>

            <Popover
              trigger={<Button variant="secondary">Full chrome</Button>}
              size="sm"
              showClose
              dividers="line"
              title="Notifications"
              footer={(close) => (
                <Button variant="secondary" onClick={close}>
                  Done
                </Button>
              )}
            >
              <p>Two rules and a ✕ — useful when the body is long enough to section.</p>
            </Popover>
          </div>
        </ExampleBlock>

        <ExampleBlock
          title="size — popover scale, not dialog scale"
          description={
            <>
              <code>16rem · 20rem · 24rem</code>, each also capped at <code>min(--available-height, 24rem)</code> tall. Only the bounds move; padding, radius
              and elevation are fixed. Dialog&apos;s <code>max-w-sm/lg/2xl</code> ladder is the wrong order of magnitude for a surface anchored beside a button.{" "}
              <code>panel</code> is that ladder&apos;s off state with a real name — no house cap on either axis, for a surface whose own rows decide its size.
            </>
          }
          code={SIZE_CODE}
        >
          <div className="flex flex-wrap items-center gap-3">
            <Popover trigger={<Button variant="secondary">sm</Button>} size="sm" title="16rem">
              <p>A short list, a single stat, an info blurb.</p>
            </Popover>
            <Popover trigger={<Button variant="secondary">md</Button>} size="md" title="20rem">
              <p>The default. A filter, share, or detail panel.</p>
            </Popover>
            <Popover trigger={<Button variant="secondary">lg</Button>} size="lg" title="24rem">
              <p>A form fragment or a two-column control cluster.</p>
            </Popover>
            <Popover trigger={<Button variant="secondary">panel</Button>} size="panel" title="content-width, viewport-bounded">
              <p>A calendar or a colour picker. The 24rem height cap would make their body scroll.</p>
            </Popover>
          </div>
        </ExampleBlock>
      </section>

      <section id="behaviour" className="flex scroll-mt-28 flex-col gap-10">
        <Category title="Behaviour" description="What it does under real conditions — overflow, modality, and a vetoed dismissal." />

        <ExampleBlock
          title="A long body scrolls, the chrome stays pinned"
          description={
            <>
              The surface is capped at <code>min(--available-height, 24rem)</code> — the real viewport space for the resolved side, or 24rem, whichever is
              smaller. Overflow scrolls in the body behind a fade mask; the mask sits on the body and never on the popup, so the ring and the open/close slide
              are not faded with it.
            </>
          }
          code={SCROLL_CODE}
        >
          <Popover
            trigger={<Button variant="secondary">Audit log</Button>}
            showClose
            dividers="line"
            title="Audit log retention"
            footer={(close) => <Button onClick={close}>Got it</Button>}
          >
            <div className="flex flex-col gap-3">
              {SCROLL_PARAGRAPHS.map((para) => (
                <p key={para}>{para}</p>
              ))}
            </div>
          </Popover>
        </ExampleBlock>

        <ExampleBlock
          title="Non-modal by default — and what modal changes"
          description={
            <>
              Non-modal means no scrim, no scroll lock, and <strong>Tab leaves the popup</strong>. That is what makes a footer or a preset rail reachable with
              no focus trap. <code>modal</code> traps focus and makes the background inert and <code>aria-hidden</code> — but still draws{" "}
              <strong>no scrim</strong>; page-blanking is <code>Dialog</code>&apos;s job.
            </>
          }
          code={NON_MODAL_CODE}
        >
          <div className="flex w-full flex-wrap items-end gap-3">
            <Popover trigger={<Button variant="secondary">Non-modal</Button>} size="sm" title="Tab walks out">
              <Checkbox label="A focusable inside" />
            </Popover>
            <Input aria-label="Reachable while the popover is open" placeholder="Tab reaches me" className="max-w-48" />
            <Popover trigger={<Button variant="secondary">Modal</Button>} size="sm" modal showClose title="Tab is trapped">
              <Checkbox label="A focusable inside" />
            </Popover>
          </div>
        </ExampleBlock>

        <ExampleBlock
          title="dismissible={false} vetoes gestures, not explicit closes"
          description={
            <>
              The veto is by close <strong>reason</strong>, against an allowlist of explicit closes shared with <code>Dialog</code> and <code>Drawer</code>. An
              allowlist fails closed: naming the gestures instead would let a Base UI release that adds one punch straight through. Try Esc and an outside
              click, then the ✕.
            </>
          }
          code={DISMISS_CODE}
        >
          <Popover
            trigger={<Button variant="secondary">Staged filter</Button>}
            dismissible={false}
            showClose
            title="Unsaved filter"
            description="Esc and outside-press are vetoed; ✕ and Apply still close."
            footer={(close) => (
              <>
                <Button variant="secondary" onClick={close}>
                  Discard
                </Button>
                <Button onClick={close}>Apply</Button>
              </>
            )}
          >
            <Checkbox label="Only overdue" />
          </Popover>
        </ExampleBlock>
      </section>

      <section id="why" className="flex scroll-mt-28 flex-col gap-10">
        <Category title="Why it looks like this" description="The two decisions a reader will question." />

        <ExampleBlock
          title="Flat, with no compound parts"
          description={
            <>
              A parts namespace would unlock nothing here: there is no capability a <code>trigger</code> element plus node slots cannot express, so shipping
              both would only give two inconsistent ways to write the same surface. Closing is <code>onOpenChange(false)</code>, the ✕, a dismissal gesture, or
              the <code>close()</code> handed to a <code>footer</code> render-fn.
            </>
          }
          code={WHY_FLAT_CODE}
        >
          <Popover
            trigger={<Button variant="secondary">Share</Button>}
            align="end"
            title="Share this report"
            description="Anyone with the link can view."
            footer={(close) => <Button onClick={close}>Done</Button>}
          >
            <p>Body content.</p>
          </Popover>
        </ExampleBlock>

        <ExampleBlock
          title="A floating surface is a different recipe from a card"
          description={
            <>
              <code>rounded-lg</code> + <code>shadow-lg</code> + a 1px <em>inset</em> ring, shared verbatim with the Select / Combobox / DropdownMenu popups —
              not the in-flow <code>Card</code> recipe. A layout <code>border</code> grows the box 2px where <code>ring-1 ring-inset</code> does not, which is
              the defect that deleted Badge&apos;s <code>modern</code> variant.
            </>
          }
          code={WHY_SURFACE_CODE}
        >
          <Popover trigger={<Button variant="secondary">Floating</Button>} size="sm" title="rounded-lg · shadow-lg · ring-inset">
            <p>Anchored surfaces share one edge with every other popup in the library.</p>
          </Popover>
        </ExampleBlock>
      </section>

      <section id="scenes" className="flex scroll-mt-28 flex-col gap-10">
        <Category title="Real screens" description="The three jobs this component actually does." />

        <ExampleBlock
          title="A toolbar filter panel"
          description={
            <>
              The popover&apos;s most common job. Non-modality is load-bearing: the list behind stays scrollable while the panel is open, and the count chip on
              the trigger is a <code>&lt;Badge seamless&gt;</code> inheriting the button&apos;s colour.
            </>
          }
          code={FILTER_SCENE_CODE}
        >
          <div className="flex flex-wrap items-center gap-2">
            <Input aria-label="Search invoices" placeholder="Search invoices" className="max-w-56" />
            <Popover
              trigger={
                <Button
                  variant="secondary"
                  leading={<FunnelIcon />}
                  trailing={
                    <Badge seamless size="sm">
                      2
                    </Badge>
                  }
                >
                  Filters
                </Button>
              }
              align="end"
              title="Filters"
              footer={(close) => (
                <>
                  <Button variant="secondary" onClick={close}>
                    Reset
                  </Button>
                  <Button onClick={close}>Apply</Button>
                </>
              )}
            >
              <div className="flex flex-col gap-3 p-1">
                <Select label="Status" defaultValue="all" options={STATUS_OPTIONS} />
                <Checkbox label="Overdue only" />
                <Checkbox label="Include archived" />
              </div>
            </Popover>
          </div>
        </ExampleBlock>

        <ExampleBlock
          title="An overflow list — the calendar's “+N more”"
          description={
            <>
              A day cell that runs out of lanes shows a trigger which opens that day&apos;s full list. Every row stays tab-reachable because the surface is
              non-modal — and three rows never justify blanking the page, which is why this is not a <code>Dialog</code>.
            </>
          }
          code={OVERFLOW_SCENE_CODE}
        >
          <Popover
            trigger={
              <Button variant="secondary" size="sm">
                +3 more
              </Button>
            }
            side="bottom"
            align="start"
            size="sm"
            title="Wed, Aug 5"
          >
            <ul className="flex flex-col gap-2">
              <li className="flex items-center gap-2">
                <Indicator color="brand" /> 09:00 Standup
              </li>
              <li className="flex items-center gap-2">
                <Indicator color="success" /> 11:30 Design review
              </li>
              <li className="flex items-center gap-2">
                <Indicator color="warning" /> 16:00 1:1 with Olivia
              </li>
            </ul>
          </Popover>
        </ExampleBlock>

        <ExampleBlock
          title="A share sheet with a copy field"
          description="A read-only input plus a stateful copy button. The surface stays open after the copy, which is exactly the point — a Dialog would have thrown the page away for one click."
          code={SHARE_SCENE_CODE}
        >
          <CopyLinkPopover />
        </ExampleBlock>
      </section>

      <section id="reference" className="flex scroll-mt-28 flex-col gap-10">
        <Category title="Reference" description="The exhaustive appendix — every placement, every size, every chrome combination. Flip each block to dark." />

        <ExampleBlock title="Every placement — 4 sides × 3 aligns" code={PLACEMENT_MATRIX_CODE}>
          <PlacementMatrix />
        </ExampleBlock>

        <ExampleBlock title="Every size" code={SIZE_CODE}>
          <div className="flex flex-wrap items-center gap-3">
            {SIZE_OPTIONS.map((size) => (
              <Popover key={size} trigger={<Button variant="secondary">{size}</Button>} size={size} title={SIZE_META[size]}>
                <p>
                  {size === "panel" ? (
                    <>
                      <code>size=&quot;panel&quot;</code> lifts both house caps: the surface hugs its content and is bounded only by the viewport (&nbsp;
                      <code>--available-width</code> / <code>--available-height</code>&nbsp;). Take it for a calendar or a colour picker — the 24rem height cap
                      would make their body scroll.
                    </>
                  ) : (
                    <>
                      <code>size=&quot;{size}&quot;</code> caps the surface at {SIZE_META[size]}, and its height at <code>min(--available-height, 24rem)</code>.
                    </>
                  )}
                </p>
              </Popover>
            ))}
          </div>
        </ExampleBlock>

        <ExampleBlock title="Every chrome combination" code={CHROME_MATRIX_CODE}>
          <div className="flex flex-wrap items-center gap-3">
            <Popover
              trigger={
                <Button variant="secondary" size="sm">
                  title
                </Button>
              }
              size="sm"
              title="Title only"
            >
              <p>Body.</p>
            </Popover>

            <Popover
              trigger={
                <Button variant="secondary" size="sm">
                  + description
                </Button>
              }
              size="sm"
              title="Title"
              description="A supporting line."
            >
              <p>Body.</p>
            </Popover>

            <Popover
              trigger={
                <Button variant="secondary" size="sm">
                  + slots
                </Button>
              }
              size="sm"
              leading={<InfoIcon />}
              trailing={<Badge color="brand">New</Badge>}
              title="Title"
            >
              <p>Body.</p>
            </Popover>

            <Popover
              trigger={
                <Button variant="secondary" size="sm">
                  + footer
                </Button>
              }
              size="sm"
              title="Title"
              footer={(close) => (
                <Button size="sm" onClick={close}>
                  Done
                </Button>
              )}
            >
              <p>Body.</p>
            </Popover>

            <Popover
              trigger={
                <Button variant="secondary" size="sm">
                  + close · dividers
                </Button>
              }
              size="sm"
              showClose
              dividers="line"
              title="Title"
              footer={(close) => (
                <Button size="sm" onClick={close}>
                  Done
                </Button>
              )}
            >
              <p>Body.</p>
            </Popover>

            <Popover
              trigger={
                <Button variant="secondary" size="sm">
                  body only
                </Button>
              }
              size="sm"
              aria-label="Chromeless popover"
            >
              <p>No header, no footer.</p>
            </Popover>
          </div>
        </ExampleBlock>

        <ExampleBlock
          title="Controlled open state"
          description={
            <>
              Drive <code>open</code> yourself when the surface must open from somewhere else — an async result, a keyboard shortcut, a row action. Keep{" "}
              <code>trigger</code> anyway: it is what the surface anchors to, and Base UI still restores focus to it on close.
            </>
          }
          code={CONTROLLED_CODE}
        >
          <ControlledDemo />
        </ExampleBlock>
      </section>
    </div>
  );
}
