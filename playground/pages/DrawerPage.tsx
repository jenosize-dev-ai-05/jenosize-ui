import * as React from "react";

import {
  Badge,
  Button,
  ButtonUtility,
  Checkbox,
  Drawer,
  Input,
  OVERLAY_BACKDROPS,
  Switch,
  type DrawerSide,
  type DrawerSize,
  type OverlayBackdrop,
  type PanelDividers,
} from "../../src";
import { FunnelIcon, MenuIcon, ShoppingCartIcon, SlidersIcon, TrashIcon } from "../../src/entries/icons";
import { CodeBlock } from "../ui/CodeBlock";
import { ControlSelect } from "../ui/controls/ControlSelect";
import { ControlToggle } from "../ui/controls/ControlToggle";
import { Field } from "../ui/controls/Field";
import { SegmentedControl } from "../ui/controls/SegmentedControl";
import { ExampleBlock } from "../ui/ExampleBlock";
import { PageHeader } from "../ui/PageHeader";
import { StoryPlayground } from "../ui/StoryPlayground";

const SIDES: ReadonlyArray<{ value: DrawerSide; label: string }> = [
  { value: "left", label: "left" },
  { value: "right", label: "right" },
  { value: "top", label: "top" },
  { value: "bottom", label: "bottom" },
];

const SIZES: ReadonlyArray<{ value: DrawerSize; label: string }> = [
  { value: "sm", label: "sm" },
  { value: "md", label: "md" },
  { value: "lg", label: "lg" },
  { value: "fit", label: "fit" },
];

/** The library-wide rule vocabulary, plus the named off state. */
const DIVIDERS: ReadonlyArray<{ value: PanelDividers; label: string }> = [
  { value: "none", label: "none" },
  { value: "line", label: "line" },
  { value: "dot", label: "dot" },
  { value: "dashed", label: "dashed" },
];

/* ------------------------------------------------------------ kitchen sink */

type SinkState = {
  side: DrawerSide;
  size: DrawerSize;
  backdrop: OverlayBackdrop;
  showClose: boolean;
  dividers: PanelDividers;
  dismissible: boolean;
  description: boolean;
  footer: boolean;
};

function buildSinkCode(s: SinkState): string {
  const props = [
    `  trigger={<Button variant="secondary">Open drawer</Button>}`,
    s.side === "right" ? null : `  side="${s.side}"`,
    s.size === "md" ? null : `  size="${s.size}"`,
    s.backdrop === "scrim" ? null : `  backdrop="${s.backdrop}"`,
    s.showClose ? null : `  showClose={false}`,
    s.dividers === "line" ? null : `  dividers="${s.dividers}"`,
    s.dismissible ? null : `  dismissible={false}`,
    `  title="Filters"`,
    s.description ? `  description="Narrow down the result set."` : null,
    s.footer
      ? `  footer={(close) => (
    <>
      <Button variant="secondary" onClick={close}>
        Reset
      </Button>
      <Button onClick={close}>Apply</Button>
    </>
  )}`
      : null,
  ].filter(Boolean);

  return `<Drawer
${props.join("\n")}
>
  <p>Filter controls go here.</p>
</Drawer>`;
}

function KitchenSink() {
  const [s, setS] = React.useState<SinkState>({
    side: "right",
    size: "md",
    backdrop: "scrim",
    showClose: true,
    dividers: "line",
    dismissible: true,
    description: true,
    footer: true,
  });
  const set = <K extends keyof SinkState>(key: K, value: SinkState[K]) => setS((prev) => ({ ...prev, [key]: value }));

  return (
    <StoryPlayground
      title="Playground"
      description="Every prop on one panel. Open it, then swipe or drag the panel toward its own edge to dismiss — that gesture is what Base UI's Drawer primitive buys us over a stretched Dialog."
      preview={
        <Drawer
          trigger={<Button variant="secondary">Open drawer</Button>}
          side={s.side}
          size={s.size}
          backdrop={s.backdrop}
          showClose={s.showClose}
          dividers={s.dividers}
          dismissible={s.dismissible}
          title="Filters"
          description={s.description ? "Narrow down the result set." : undefined}
          footer={
            s.footer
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
          <p>Filter controls go here.</p>
        </Drawer>
      }
      controls={
        <>
          <Field label="side">
            <SegmentedControl value={s.side} onChange={(v) => set("side", v)} options={SIDES} />
          </Field>
          <Field label="size">
            <SegmentedControl value={s.size} onChange={(v) => set("size", v)} options={SIZES} />
          </Field>
          <ControlSelect
            label="backdrop"
            value={s.backdrop}
            options={OVERLAY_BACKDROPS}
            onChange={(v) => set("backdrop", v)}
            hint="`blur` trades the 50% curtain for a 20% wash ＋ a 6px frost — open the drawer to compare."
          />
          <ControlToggle label="showClose" checked={s.showClose} onChange={(v) => set("showClose", v)} />
          <ControlSelect label="dividers" value={s.dividers} options={DIVIDERS} onChange={(v) => set("dividers", v)} />
          <ControlToggle label="dismissible" checked={s.dismissible} onChange={(v) => set("dismissible", v)} />
          <ControlToggle label="description" checked={s.description} onChange={(v) => set("description", v)} />
          <ControlToggle label="footer" checked={s.footer} onChange={(v) => set("footer", v)} />
        </>
      }
      footer={<CodeBlock code={buildSinkCode(s)} />}
    />
  );
}

/* ---------------------------------------------------------------- stories */

const FILTERS_CODE = `<Drawer
  trigger={<Button variant="secondary" leading={<SlidersIcon />}>Filters</Button>}
  side="right"
  title="Filters"
  description="42 results match your current selection."
  footer={(close) => (
    <>
      <Button variant="secondary" onClick={close}>
        Reset
      </Button>
      <Button onClick={close}>Show results</Button>
    </>
  )}
>
  <div className="flex flex-col gap-5">
    <Input label="Keyword" placeholder="Search products" />

    {/* a checkbox cluster — the drawer body is a plain scroll region */}
    <fieldset className="flex flex-col gap-3">
      <legend className="pb-2 text-sm font-medium text-secondary">Availability</legend>
      <Checkbox label="In stock" defaultChecked />
      <Checkbox label="Pre-order" />
      <Checkbox label="Discontinued" />
    </fieldset>

    <Switch label="On sale only" hint="Hide full-price items" />
  </div>
</Drawer>`;

function FiltersStory() {
  return (
    <ExampleBlock
      title="Filter panel"
      description="The canonical right drawer: a form that needs room but shouldn't take the page away. The body scrolls on its own while the header and footer stay pinned."
      code={FILTERS_CODE}
      hero
    >
      <Drawer
        trigger={
          // data-hero-open: the gallery clicks this, waits for the portal, and shoots
          // the panel — an overlay's only meaningful visual is its OPEN state, so a
          // screenshot of the closed trigger would be a useless gallery image.
          <Button data-hero-open="[role=dialog]" variant="secondary" leading={<SlidersIcon />}>
            Filters
          </Button>
        }
        side="right"
        title="Filters"
        description="42 results match your current selection."
        footer={(close) => (
          <>
            <Button variant="secondary" onClick={close}>
              Reset
            </Button>
            <Button onClick={close}>Show results</Button>
          </>
        )}
      >
        <div className="flex flex-col gap-5">
          <Input label="Keyword" placeholder="Search products" />
          <fieldset className="flex flex-col gap-3">
            <legend className="pb-2 text-sm font-medium text-secondary">Availability</legend>
            <Checkbox label="In stock" defaultChecked />
            <Checkbox label="Pre-order" />
            <Checkbox label="Discontinued" />
          </fieldset>
          <Switch label="On sale only" hint="Hide full-price items" />
        </div>
      </Drawer>
    </ExampleBlock>
  );
}

const MOBILE_NAV_CODE = `{/* The mobile navigation pattern: the Drawer owns the overlay,
    the SidebarNavigation owns the nav. \`className="p-0 md:p-0"\` hands the
    panel's padding to the sidebar so its rows stay full-bleed. */}
<Drawer
  side="left"
  size="md"
  showClose={false}
  aria-label="Navigation"
  trigger={<ButtonUtility icon={<MenuIcon />} tooltip="Open navigation" />}
  className="p-0 md:p-0"
>
  <nav className="flex flex-col gap-1 p-4">
    <a href="#dashboard" className="rounded-lg px-3 py-2 text-sm font-semibold text-primary">
      Dashboard
    </a>
    <a href="#projects" className="rounded-lg px-3 py-2 text-sm font-semibold text-tertiary">
      Projects
    </a>
    <a href="#settings" className="rounded-lg px-3 py-2 text-sm font-semibold text-tertiary">
      Settings
    </a>
  </nav>
</Drawer>`;

function MobileNavStory() {
  return (
    <ExampleBlock
      title="Left drawer — mobile navigation"
      description="What the component exists for. Pair it with a SidebarNavigation for the real thing; here it holds a bare nav so the snippet stays self-contained. Note showClose={false} — the backdrop, Esc, and the swipe gesture are enough, and a nav shouldn't spend a row on chrome."
      code={MOBILE_NAV_CODE}
    >
      <Drawer
        side="left"
        size="md"
        showClose={false}
        aria-label="Navigation"
        trigger={<ButtonUtility icon={<MenuIcon />} tooltip="Open navigation" />}
        className="p-0 md:p-0"
      >
        <nav className="flex flex-col gap-1 p-4">
          <a href="#dashboard" className="rounded-lg px-3 py-2 text-sm font-semibold text-primary">
            Dashboard
          </a>
          <a href="#projects" className="rounded-lg px-3 py-2 text-sm font-semibold text-tertiary">
            Projects
          </a>
          <a href="#settings" className="rounded-lg px-3 py-2 text-sm font-semibold text-tertiary">
            Settings
          </a>
        </nav>
      </Drawer>
    </ExampleBlock>
  );
}

const OVERFLOW_CODE = `{/* Long body — header and footer stay pinned while only the
    body scrolls, and the scroll-fade mask marks the cut edge. */}
<Drawer
  trigger={<Button variant="secondary" leading={<ShoppingCartIcon />}>Cart (24)</Button>}
  title="Your cart"
  description="24 items"
  footer={(close) => <Button onClick={close}>Checkout</Button>}
>
  <ul className="flex flex-col gap-3">
    {Array.from({ length: 24 }, (_, i) => (
      <li key={i} className="flex items-center justify-between gap-3 border-b border-secondary pb-3">
        <span className="text-sm text-primary">Item {i + 1}</span>
        <span className="text-sm font-medium text-tertiary">\${(i + 1) * 7}.00</span>
      </li>
    ))}
  </ul>
</Drawer>`;

function OverflowStory() {
  return (
    <ExampleBlock
      title="Overflowing body"
      description="The behaviour a variant grid never shows: when content exceeds the panel, only the body scrolls. Header and footer stay pinned, page scroll is locked, and the scroll-fade mask marks the cut edge."
      code={OVERFLOW_CODE}
    >
      <Drawer
        trigger={
          <Button variant="secondary" leading={<ShoppingCartIcon />}>
            Cart (24)
          </Button>
        }
        title="Your cart"
        description="24 items"
        footer={(close) => <Button onClick={close}>Checkout</Button>}
      >
        <ul className="flex flex-col gap-3">
          {Array.from({ length: 24 }, (_, i) => (
            <li key={i} className="flex items-center justify-between gap-3 border-b border-secondary pb-3">
              <span className="text-sm text-primary">Item {i + 1}</span>
              <span className="text-sm font-medium text-tertiary">${(i + 1) * 7}.00</span>
            </li>
          ))}
        </ul>
      </Drawer>
    </ExampleBlock>
  );
}

const CONTAINED_CODE = `{/* container — the drawer overlays ONE panel instead of the page.
    The container must be positioned and clip its own overflow; the
    panel, scrim, and swipe layer all become absolute inside it.

    A contained drawer still traps focus, but it does NOT make the rest
    of the page inert or lock body scroll — it owns a region, not the
    screen, so the surrounding app stays live behind it. */}
function InspectorPanel() {
  const [panel, setPanel] = useState(null);

  return (
    <section ref={setPanel} className="relative overflow-hidden rounded-lg border">
      <header>
        <h3>Orders</h3>
        <Drawer
          container={panel}
          side="right"
          size="sm"
          title="Order #4021"
          description="Placed 2 hours ago by Olivia Rhye."
          trigger={<Button variant="secondary" leading={<SlidersIcon />}>Inspect</Button>}
        >
          <p>Line items, payment, and fulfilment for this order.</p>
        </Drawer>
      </header>

      <table>{/* … the panel's own content, still scrollable … */}</table>
    </section>
  );
}`;

function ContainedStory() {
  // Callback ref, not useRef: the container element does not exist on the first
  // render, and a plain ref would hand the drawer `null` and portal to the body.
  const [panel, setPanel] = React.useState<HTMLElement | null>(null);

  return (
    <ExampleBlock
      title="Contained — a drawer over one panel"
      description="Open it and watch the page around the card stay live: the scrim stops at the card's edge, the sidebar and header are still clickable, and body scroll is never locked. This is the inspector pattern — a detail panel that belongs to one region, not an overlay that takes the screen."
      code={CONTAINED_CODE}
    >
      <div className="flex w-full flex-col gap-3">
        {/* surface-ok: NOT a <Card> — this is the drawer's containment host. `relative` +
            `overflow-hidden` + the fixed height must sit on the very element `setPanel` measures,
            so the surface cannot move out to a wrapper. */}
        <section ref={setPanel} className="relative h-[320px] overflow-hidden rounded-lg border border-secondary bg-primary">
          <div className="flex items-center justify-between border-b border-secondary px-4 py-3">
            <p className="text-sm font-semibold text-primary">Orders</p>
            <Drawer
              container={panel}
              side="right"
              size="sm"
              title="Order #4021"
              description="Placed 2 hours ago by Olivia Rhye."
              trigger={
                <Button variant="secondary" size="sm" leading={<SlidersIcon />}>
                  Inspect
                </Button>
              }
              footer={(close) => (
                <Button variant="secondary" size="sm" onClick={close}>
                  Close
                </Button>
              )}
            >
              <p>Line items, payment, and fulfilment for this order — scoped to the panel it was opened from.</p>
            </Drawer>
          </div>
          <div className="flex flex-col divide-y divide-border-secondary">
            {["#4021 · Olivia Rhye", "#4020 · Phoenix Baker", "#4019 · Lana Steiner"].map((row) => (
              <p key={row} className="px-4 py-3 text-sm text-tertiary">
                {row}
              </p>
            ))}
          </div>
        </section>
        <p className="text-sm text-tertiary">This paragraph sits outside the container — it stays selectable while the drawer is open.</p>
      </div>
    </ExampleBlock>
  );
}

const NON_DISMISSIBLE_CODE = `{/* dismissible={false} — backdrop, swipe, and Esc are all disabled,
    so the panel can only be answered. The close icon and the footer's
    close() still work; they are the deliberate exits. */}
<Drawer
  trigger={<Button variant="secondary" color="error" leading={<TrashIcon />}>Delete workspace</Button>}
  side="bottom"
  size="sm"
  dismissible={false}
  title="Delete workspace"
  description="This removes every project and cannot be undone."
  footer={(close) => (
    <>
      <Button variant="secondary" onClick={close}>
        Cancel
      </Button>
      <Button color="error" onClick={close}>
        Delete
      </Button>
    </>
  )}
/>`;

function NonDismissibleStory() {
  return (
    <ExampleBlock
      title="Bottom sheet, non-dismissible"
      description="dismissible={false} closes off the backdrop, the swipe, and Esc — an answer is required. Note that for a genuinely blocking confirmation an AlertDialog carries the better role; this is here to show the state, not to recommend it."
      code={NON_DISMISSIBLE_CODE}
    >
      <Drawer
        trigger={
          <Button variant="secondary" color="error" leading={<TrashIcon />}>
            Delete workspace
          </Button>
        }
        side="bottom"
        size="sm"
        dismissible={false}
        title="Delete workspace"
        description="This removes every project and cannot be undone."
        footer={(close) => (
          <>
            <Button variant="secondary" onClick={close}>
              Cancel
            </Button>
            <Button color="error" onClick={close}>
              Delete
            </Button>
          </>
        )}
      />
    </ExampleBlock>
  );
}

/* -------------------------------------------------------------- reference */

const SIDES_CODE = `{/* left — navigation */}
<Drawer side="left" title="Left" trigger={<Button variant="secondary">left</Button>}>
  <p>Pinned to the inline-start edge, full height.</p>
</Drawer>

{/* right — the default; filters and detail panels */}
<Drawer side="right" title="Right" trigger={<Button variant="secondary">right</Button>}>
  <p>Pinned to the inline-end edge, full height.</p>
</Drawer>

{/* top — announcements, command surfaces */}
<Drawer side="top" title="Top" trigger={<Button variant="secondary">top</Button>}>
  <p>Pinned to the top edge, full width.</p>
</Drawer>

{/* bottom — mobile action sheets */}
<Drawer side="bottom" title="Bottom" trigger={<Button variant="secondary">bottom</Button>}>
  <p>Pinned to the bottom edge, full width.</p>
</Drawer>`;

const SIZES_CODE = `{/* sm — compact */}
<Drawer size="sm" title="Small" trigger={<Button variant="secondary">sm — 320px</Button>}>
  <p>Compact nav, a short action list.</p>
</Drawer>

{/* md — the default, Untitled UI's slideout width */}
<Drawer size="md" title="Medium" trigger={<Button variant="secondary">md — 400px</Button>}>
  <p>The default. Untitled UI's slideout width.</p>
</Drawer>

{/* lg — denser content */}
<Drawer size="lg" title="Large" trigger={<Button variant="secondary">lg — 512px</Button>}>
  <p>Denser content, multi-field forms.</p>
</Drawer>

{/* fit — the CHILD sets the width, so give it one that declares its own.
    Here a 280px column; with a <SidebarNavigation> it would be that component's w-70. */}
<Drawer size="fit" title="Fit" trigger={<Button variant="secondary">fit — the child's width</Button>}>
  <div className="w-70">
    <p>This column is w-70, so the panel is 280px.</p>
  </div>
</Drawer>`;

const CHROME_CODE = `{/* no dividers — one uniform gutter, no hairlines */}
<Drawer dividers="none" title="No dividers" description="Chrome and body share a gutter." trigger={<Button variant="secondary">dividers="none"</Button>}>
  <p>Body content.</p>
</Drawer>

{/* no close icon — dismiss by backdrop, Esc, or swipe */}
<Drawer showClose={false} title="No close icon" trigger={<Button variant="secondary">showClose={"{false}"}</Button>}>
  <p>Body content.</p>
</Drawer>

{/* chromeless — aria-label carries the accessible name */}
<Drawer aria-label="Chromeless panel" showClose={false} trigger={<Button variant="secondary">no header</Button>}>
  <p>Just a body. Give it an aria-label so it still has a name.</p>
</Drawer>`;

export function DrawerPage() {
  return (
    <div className="flex flex-col gap-14">
      <PageHeader
        title="Drawer"
        description="An edge-anchored, focus-trapping modal panel — the side-docked counterpart to Dialog, with the same flat API. Built on Base UI's Drawer primitive, so it gets swipe-to-dismiss and touch scroll locking for free."
        importLine={'import { Drawer } from "jenosize-ui"'}
      />

      <KitchenSink />

      <section className="flex flex-col gap-8">
        <div className="flex flex-col gap-1">
          <h2 className="text-xl font-semibold text-primary">Stories</h2>
          <p className="text-sm text-tertiary">What the drawer is for, and how it behaves under real conditions.</p>
        </div>
        <FiltersStory />
        <MobileNavStory />
        <ContainedStory />
        <OverflowStory />
        <NonDismissibleStory />
      </section>

      <section className="flex flex-col gap-8">
        <div className="flex flex-col gap-1">
          <h2 className="text-xl font-semibold text-primary">Reference</h2>
          <p className="text-sm text-tertiary">
            Every variant and state. Flip each block to <code className="text-primary">Code</code>, and use the per-block theme toggle to check dark.
          </p>
        </div>

        <ExampleBlock title="side" description="Which viewport edge the panel is pinned to. Also aims the swipe-to-dismiss gesture." code={SIDES_CODE}>
          <div className="flex flex-wrap gap-3">
            <Drawer side="left" title="Left" trigger={<Button variant="secondary">left</Button>}>
              <p>Pinned to the inline-start edge, full height.</p>
            </Drawer>
            <Drawer side="right" title="Right" trigger={<Button variant="secondary">right</Button>}>
              <p>Pinned to the inline-end edge, full height.</p>
            </Drawer>
            <Drawer side="top" title="Top" trigger={<Button variant="secondary">top</Button>}>
              <p>Pinned to the top edge, full width.</p>
            </Drawer>
            <Drawer side="bottom" title="Bottom" trigger={<Button variant="secondary">bottom</Button>}>
              <p>Pinned to the bottom edge, full width.</p>
            </Drawer>
          </div>
        </ExampleBlock>

        <ExampleBlock
          title="size"
          description="Thickness along the axis the panel does not fill — width for left/right, height for top/bottom. sm/md/lg grow to a cap; fit inverts it and shrinks to the child, for content that already declares its own size."
          code={SIZES_CODE}
        >
          <div className="flex flex-wrap gap-3">
            <Drawer size="sm" title="Small" trigger={<Button variant="secondary">sm — 320px</Button>}>
              <p>Compact nav, a short action list.</p>
            </Drawer>
            <Drawer size="md" title="Medium" trigger={<Button variant="secondary">md — 400px</Button>}>
              <p>The default. Untitled UI&apos;s slideout width.</p>
            </Drawer>
            <Drawer size="lg" title="Large" trigger={<Button variant="secondary">lg — 512px</Button>}>
              <p>Denser content, multi-field forms.</p>
            </Drawer>
            <Drawer size="fit" title="Fit" trigger={<Button variant="secondary">fit — the child&apos;s width</Button>}>
              <div className="w-70">
                <p>This column is w-70, so the panel is 280px.</p>
              </div>
            </Drawer>
          </div>
        </ExampleBlock>

        <ExampleBlock
          title="Chrome"
          description="dividers, showClose, and the chromeless case where aria-label carries the accessible name."
          code={CHROME_CODE}
        >
          <div className="flex flex-wrap gap-3">
            <Drawer
              dividers="none"
              title="No dividers"
              description="Chrome and body share a gutter."
              trigger={<Button variant="secondary">dividers=&quot;none&quot;</Button>}
            >
              <p>Body content.</p>
            </Drawer>
            <Drawer showClose={false} title="No close icon" trigger={<Button variant="secondary">showClose=false</Button>}>
              <p>Body content.</p>
            </Drawer>
            <Drawer aria-label="Chromeless panel" showClose={false} trigger={<Button variant="secondary">no header</Button>}>
              <p>Just a body. Give it an aria-label so it still has a name.</p>
            </Drawer>
          </div>
        </ExampleBlock>

        <ExampleBlock
          title="Composition"
          description="The panel is a plain surface — anything composes inside it. A Badge in the title row, a Filter icon in the trigger."
          code={`<Drawer
  trigger={<Button variant="secondary" leading={<FunnelIcon />}>Segments</Button>}
  title={
    <span className="flex items-center gap-2">
      Segments <Badge color="brand" size="sm">3 active</Badge>
    </span>
  }
>
  <p>Composed header content.</p>
</Drawer>`}
        >
          <Drawer
            trigger={
              <Button variant="secondary" leading={<FunnelIcon />}>
                Segments
              </Button>
            }
            title={
              <span className="flex items-center gap-2">
                Segments{" "}
                <Badge color="brand" size="sm">
                  3 active
                </Badge>
              </span>
            }
          >
            <p>Composed header content.</p>
          </Drawer>
        </ExampleBlock>
      </section>
    </div>
  );
}
