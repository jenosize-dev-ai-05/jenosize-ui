import * as React from "react";

import {
  Button,
  Callout,
  Card,
  InlineBanner,
  Input,
  SEMANTIC_COLORS,
  Table,
  useTable,
  type BannerAnnounce,
  type InlineBannerAction,
  type SemanticColor,
  type TableColumns,
} from "../../src";
import { CopyIcon, DownloadIcon, MailIcon, RefreshCwIcon } from "../../src/entries/icons";
import { Category } from "../ui/Category";
import { CodeBlock } from "../ui/CodeBlock";
import { ControlPanel } from "../ui/controls/ControlPanel";
import { ControlSelect } from "../ui/controls/ControlSelect";
import { ControlTextInput } from "../ui/controls/ControlTextInput";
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

/* ─────────────────────────────────────────────────────────────────────── page */

export function InlineBannerPage() {
  return (
    <div className="flex flex-col gap-16">
      <PageHeader
        title="InlineBanner"
        description="The compact in-flow notice — a message ABOUT the content beside it. One tinted strip, left-aligned, ~60px: a form-level failure, a possible duplicate, a validation summary, a “this is still a proposal” note. It is the other half of a split Callout has been predicting since it shipped — that one REPLACES a region with no content, so it centres everything; this one sits beside content that is present."
        importLine='import { InlineBanner } from "jenosize-ui"'
      />

      <KitchenSink />

      <section className="flex flex-col gap-10">
        <Category
          title="Stories"
          description="Which of the two components this is, first — then the three places it actually ships, the member that teaches `announce`, and what it does under pressure."
        />
        <WhichOneStory />
        <SignInStory />
        <DuplicateStory />
        <ValidationSummaryStory />
        <FurnitureStory />
        <EveryToneStory />
        <OverflowStory />
        <CallerIconStory />
      </section>

      <section className="flex flex-col gap-10">
        <Category
          divider="bottom"
          title="Reference"
          description="Every tone × content shape, both states of `bordered`, every announce member, every action shape, and the edges. Toggle the theme on each block — all of it is owed in light AND dark."
        />
        <TonesReference />
        <BorderedReference />
        <AnnounceReference />
        <ActionsReference />
        <EdgesReference />
      </section>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────── kitchen sink */

/* `announce` has a fourth SELECTABLE value that is not a member of the union: `derived`, which means
 * "omit the prop". That is the real default and the common case, so the panel has to be able to show
 * it — a select over the three members alone would make the derived behaviour unreachable, which is
 * the one thing about this prop worth demonstrating. `buildInlineBannerCode` prints nothing while it
 * is on `derived`, so the snippet stays honest about which props the preview actually passes. */
const ANNOUNCE_KEYS = ["derived", "polite", "assertive", "off"] as const;
type AnnounceKey = (typeof ANNOUNCE_KEYS)[number];

const ACTION_SHAPES = {
  none: undefined,
  one: [{ label: "Review and merge", onClick: () => {} }],
  two: [
    { label: "Review and merge", onClick: () => {}, variant: "primary" as const },
    { label: "Not a duplicate", onClick: () => {}, variant: "tertiary" as const },
  ],
} satisfies Record<string, readonly InlineBannerAction[] | undefined>;

type ActionKey = keyof typeof ACTION_SHAPES;

/* Hand-written source, 1:1 with the live `ACTION_SHAPES` above. Two tables rather than a serializer
 * because the live one holds NODES and real handlers; keeping them adjacent is what stops the shown
 * code drifting from the rendered preview (AGENTS §9, rule (b) — the half a static gate can't prove). */
const ACTION_SOURCE: Record<ActionKey, string | undefined> = {
  none: undefined,
  one: `[{ label: "Review and merge", onClick: () => {} }]`,
  two: `[
    { label: "Review and merge", onClick: () => {}, variant: "primary" },
    { label: "Not a duplicate", onClick: () => {}, variant: "tertiary" },
  ]`,
};

function buildInlineBannerCode(state: {
  tone: SemanticColor;
  title: string;
  description: string;
  customIcon: boolean;
  announce: AnnounceKey;
  bordered: boolean;
  actions: ActionKey;
}) {
  const lines = ["<InlineBanner"];
  // Omit every default: `info` is the tone default, and `derived` IS the absence of `announce`.
  if (state.tone !== "info") lines.push(`  tone="${state.tone}"`);
  if (state.customIcon) lines.push(`  icon={<CopyIcon />}`);
  lines.push(`  title="${state.title}"`);
  if (state.description) lines.push(`  description="${state.description}"`);
  if (state.announce !== "derived") lines.push(`  announce="${state.announce}"`);
  if (state.bordered) lines.push(`  bordered`);
  const actions = ACTION_SOURCE[state.actions];
  if (actions) lines.push(`  actions={${actions}}`);
  lines.push("/>");
  return lines.join("\n");
}

function KitchenSink() {
  const [tone, setTone] = React.useState<SemanticColor>("warning");
  const [title, setTitle] = React.useState("Possible duplicate found");
  const [description, setDescription] = React.useState("A customer with this phone number already exists.");
  const [customIcon, setCustomIcon] = React.useState(false);
  const [announce, setAnnounce] = React.useState<AnnounceKey>("derived");
  const [bordered, setBordered] = React.useState(false);
  const [actions, setActions] = React.useState<ActionKey>("one");

  return (
    <section className="flex flex-col gap-4">
      <Category
        divider="bottom"
        title="Playground"
        description="Every prop, live. Switch the tone to watch the fill, the glyph and the derived politeness all move from one lookup — and note that the copy never takes the tint."
      />
      <Card variant="outlined" padding="lg" className="flex flex-col gap-6">
        <ControlPanel columns={4}>
          <ControlSelect label="Tone" value={tone} options={SEMANTIC_COLORS} onChange={setTone} />
          <ControlSelect
            label="Announce"
            value={announce}
            options={[...ANNOUNCE_KEYS]}
            onChange={setAnnounce}
            hint="`derived` omits the prop: error ⇒ alert, else status."
          />
          <ControlSelect label="Actions" value={actions} options={Object.keys(ACTION_SHAPES) as ActionKey[]} onChange={setActions} />
          <ControlToggle label="Custom icon" checked={customIcon} onChange={setCustomIcon} hint="Replaces the tone's glyph with an unsized <CopyIcon />." />
          <ControlToggle label="Bordered" checked={bordered} onChange={setBordered} hint="The tone's own hairline. Off in every tone by default." />
          <ControlTextInput label="Title" value={title} onChange={setTitle} />
          <ControlTextInput label="Description" value={description} onChange={setDescription} />
        </ControlPanel>

        <InlineBanner
          tone={tone}
          {...(customIcon ? { icon: <CopyIcon /> } : null)}
          title={title}
          description={description || undefined}
          {...(announce === "derived" ? null : { announce: announce as BannerAnnounce })}
          bordered={bordered}
          actions={ACTION_SHAPES[actions]}
        />
      </Card>
      <CodeBlock code={buildInlineBannerCode({ tone, title, description, customIcon, announce, bordered, actions })} />
    </section>
  );
}

/* ───────────────────────────────────────────────────────────────── the stories */

const WHICH_ONE_CODE = `{/* a message ABOUT the form below it — one tinted strip, ~60px */}
<InlineBanner
  tone="error"
  title="That code has expired"
  description="Request a new one and try again."
/>

{/* the SAME words in a Callout: a full-panel block that stands IN for absent
    content, so it centres everything and eats most of a screen. Correct when a
    region has nothing in it; wrong here, because the form is right there. */}
<Callout
  color="error"
  icon={<MailIcon />}
  title="That code has expired"
  description="Request a new one and try again."
/>`;

function WhichOneStory() {
  return (
    <ExampleBlock
      hero
      title="Which one is this?"
      description="The single most valuable thing on this page. Both blocks say the same words about the same problem; only one of them is a message about content that is present. Reaching for the right-hand shape is what put ~250px of centred empty-state above a sign-in form — and read as “this area is empty”, the one thing that was not true."
      code={WHICH_ONE_CODE}
    >
      <div className="grid w-full gap-6 lg:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-2">
          <p className="font-mono text-xs text-tertiary">InlineBanner — beside content</p>
          <InlineBanner tone="error" title="That code has expired" description="Request a new one and try again." />
        </div>
        <div className="flex min-w-0 flex-col gap-2">
          <p className="font-mono text-xs text-tertiary">Callout — instead of content</p>
          <Card variant="outlined" padding="none">
            <Callout color="error" icon={<MailIcon />} title="That code has expired" description="Request a new one and try again." />
          </Card>
        </div>
      </div>
    </ExampleBlock>
  );
}

const SIGN_IN_CODE = `{/* tone="error" derives role="alert", so a failure that appears AFTER the
    submit interrupts the screen reader — which is the whole point here. */}
{error ? <InlineBanner tone="error" title="Sign-in failed" description="That email and password don't match." /> : null}

<Input label="Email" type="email" defaultValue="amara.okafor@example.com" />
<Input label="Password" type="password" defaultValue="hunter2" />

<Button variant="primary" fullWidth onClick={() => setError(true)}>
  Sign in
</Button>
<Button variant="secondary" fullWidth>
  Continue with SSO
</Button>`;

function SignInStory() {
  const [failed, setFailed] = React.useState(true);

  return (
    <StoryPlayground
      title="A failed sign-in"
      description="The regression this component exists to fix. The strip costs ~60px, so the SSO button — the thing the failure is telling you to try instead — is still on screen. Toggle the failure off and on: nothing below it moves more than the strip's own height, where the panel-sized block pushed the whole form down a screen."
      controls={<ControlToggle label="Sign-in failed" checked={failed} onChange={setFailed} />}
      preview={
        <Card variant="outlined" padding="lg" className="flex w-full max-w-[400px] flex-col gap-4">
          <p className="text-lg font-semibold text-primary">Sign in</p>
          {failed ? <InlineBanner tone="error" title="Sign-in failed" description="That email and password don't match." /> : null}
          <Input label="Email" type="email" defaultValue="amara.okafor@example.com" />
          <Input label="Password" type="password" defaultValue="hunter2" />
          <Button variant="primary" fullWidth onClick={() => setFailed(true)}>
            Sign in
          </Button>
          <Button variant="secondary" fullWidth>
            Continue with SSO
          </Button>
        </Card>
      }
      footer={<CodeBlock code={SIGN_IN_CODE} />}
    />
  );
}

const DUPLICATE_CODE = `{/* the strip APPEARS as you type, which is when a polite live region earns its
    keep: role="status" (derived from tone="warning") announces it without
    interrupting, and the caller unmounts it when the condition ends. */}
{duplicate ? (
  <InlineBanner
    tone="warning"
    icon={<CopyIcon />}
    title="Possible duplicate found"
    description="A customer with this phone number already exists."
    actions={[{ label: "Review and merge", href: "/customers/812/merge" }]}
  />
) : null}

<Input label="Full name" defaultValue="Amara Okafor" />
<Input label="Phone" defaultValue="+66 81 234 5678" />`;

function DuplicateStory() {
  const [duplicate, setDuplicate] = React.useState(true);

  return (
    <StoryPlayground
      title="Possible duplicate found"
      description="A warning about a record you are in the middle of typing — the shape that renders on five pages at once downstream. It stays while the condition holds (a duplicate is still a duplicate after eight seconds, which is why this is not a toast) and carries the one action that resolves it. Toggle it to see the appearance a polite live region is for."
      controls={<ControlToggle label="Duplicate detected" checked={duplicate} onChange={setDuplicate} />}
      preview={
        <Card variant="outlined" padding="lg" className="flex w-full max-w-[520px] flex-col gap-4">
          <p className="text-lg font-semibold text-primary">New customer</p>
          {duplicate ? (
            <InlineBanner
              tone="warning"
              icon={<CopyIcon />}
              title="Possible duplicate found"
              description="A customer with this phone number already exists."
              actions={[{ label: "Review and merge", href: "/components/inline-banner" }]}
            />
          ) : null}
          <Input label="Full name" defaultValue="Amara Okafor" />
          <Input label="Phone" defaultValue="+66 81 234 5678" />
        </Card>
      }
      footer={<CodeBlock code={DUPLICATE_CODE} />}
    />
  );
}

interface Invoice {
  id: string;
  vendor: string;
  amount: string;
  status: string;
}

const INVOICES: Invoice[] = [
  { id: "inv-1", vendor: "Northwind Supply", amount: "฿ 48,200", status: "Missing tax ID" },
  { id: "inv-2", vendor: "Baseline Studio", amount: "฿ 12,000", status: "No PO reference" },
  { id: "inv-3", vendor: "Harbour Logistics", amount: "฿ 96,750", status: "Duplicate number" },
];

const INVOICE_COLUMNS: TableColumns<Invoice> = [
  { key: "vendor", header: "Vendor", sortable: true },
  { key: "amount", header: "Amount", align: "end" },
  { key: "status", header: "Problem" },
];

const VALIDATION_CODE = `{/* the one-line contract under pressure: three problems joined with " · "
    rather than wrapped into a paragraph. Longer than this and it wants to be
    a panel, not a strip. */}
<InlineBanner
  tone="error"
  title="3 rows can't be imported"
  description="Missing tax ID · No PO reference · Duplicate number"
  actions={[{ label: "Download the report", onClick: () => {}, leading: <DownloadIcon /> }]}
/>

<Table
  table={useTable({
    rows: [{ id: "inv-1", vendor: "Northwind Supply", amount: "฿ 48,200", status: "Missing tax ID" }],
    getRowId: (row) => row.id,
    columns: [
      { key: "vendor", header: "Vendor", sortable: true },
      { key: "amount", header: "Amount", align: "end" },
      { key: "status", header: "Problem" },
    ],
  })}
  title="Import preview"
/>`;

function ValidationSummaryStory() {
  const table = useTable({ rows: INVOICES, getRowId: (row) => row.id, columns: INVOICE_COLUMNS });

  return (
    <ExampleBlock
      title="A validation summary above a table"
      description="A summary belongs above the rows it summarises, not in place of them — the rows are the evidence. This is also the one-line description contract under real pressure: three problems joined with “ · ” instead of a wrapped paragraph."
      code={VALIDATION_CODE}
    >
      <div className="flex w-full min-w-0 flex-col gap-4">
        <InlineBanner
          tone="error"
          title="3 rows can't be imported"
          description="Missing tax ID · No PO reference · Duplicate number"
          actions={[{ label: "Download the report", onClick: () => {}, leading: <DownloadIcon /> }]}
        />
        <Table table={table} title="Import preview" />
      </div>
    </ExampleBlock>
  );
}

const FURNITURE_CODE = `{/* page furniture, not news: it was on screen before the reader arrived, so
    announcing it says nothing. announce="off" renders NO role at all — not an
    empty live region. */}
<InlineBanner
  announce="off"
  title="This is still a proposal"
  description="Numbers here are estimates and will change once the scope is signed off."
/>`;

function FurnitureStory() {
  return (
    <ExampleBlock
      title="Still a proposal — the strip that says nothing out loud"
      description="The story that teaches `announce=“off”`. Everything else on this page appears in response to something the reader did, which is exactly when a live region is worth having. This one is part of the page: present at first paint, read in document order like any other text, and announcing it a second time is noise. `off` is a real member for that, rather than an unspellable default."
      code={FURNITURE_CODE}
    >
      <InlineBanner announce="off" title="This is still a proposal" description="Numbers here are estimates and will change once the scope is signed off." />
    </ExampleBlock>
  );
}

const EVERY_TONE_CODE = `<InlineBanner tone="neutral" title="Neutral" description="An FYI with no hue to carry." />

<InlineBanner tone="brand" title="Brand" description="A product announcement." />

<InlineBanner tone="success" title="Success" description="Something finished the way you wanted." />

<InlineBanner tone="warning" title="Warning" description="Something needs a look before you continue." />

<InlineBanner tone="info" title="Info" description="Context you did not ask for but should have." />

<InlineBanner tone="error" title="Error" description="Something failed and is still failing." />`;

function EveryToneStory() {
  return (
    <ExampleBlock
      title="Every tone, in one column"
      description="What each one SAYS, before you pick. Three things move together from a single `WASH` lookup — the fill, the glyph and the derived politeness — and the copy stays neutral in all six, because the message carries the meaning rather than the colour. No row draws an edge here: the tint carries the tone and `rounded-xl` carries the bounds. Watch `neutral` in particular — it is the one tone with no hue, at 1.05:1 against the page, so a bare one reads as a tint rather than a box. That is what `bordered` is for, in the block below."
      code={EVERY_TONE_CODE}
    >
      <div className="flex w-full min-w-0 flex-col gap-3">
        {SEMANTIC_COLORS.map((tone) => (
          <InlineBanner key={tone} tone={tone} title={tone[0]!.toUpperCase() + tone.slice(1)} description={TONE_BLURB[tone]} />
        ))}
      </div>
    </ExampleBlock>
  );
}

const TONE_BLURB: Record<SemanticColor, string> = {
  neutral: "An FYI with no hue to carry.",
  brand: "A product announcement.",
  success: "Something finished the way you wanted.",
  warning: "Something needs a look before you continue.",
  error: "Something failed and is still failing.",
  info: "Context you did not ask for but should have.",
};

const OVERFLOW_WIDTHS = ["full", "560", "360", "280"] as const;

function buildOverflowCode(state: { long: boolean; actions: ActionKey }) {
  const title = state.long ? "We could not reconcile this invoice against any purchase order in the current period" : "Could not reconcile this invoice";
  const description = state.long
    ? "Missing tax ID · No PO reference · Duplicate invoice number · Vendor not in the approved list"
    : "No purchase order matched.";
  const lines = [`<InlineBanner`, `  tone="warning"`, `  title="${title}"`, `  description="${description}"`];
  const actions = ACTION_SOURCE[state.actions];
  if (actions) lines.push(`  actions={${actions}}`);
  lines.push("/>");
  return lines.join("\n");
}

function OverflowStory() {
  const [long, setLong] = React.useState(true);
  const [actions, setActions] = React.useState<ActionKey>("two");
  const [width, setWidth] = React.useState<(typeof OVERFLOW_WIDTHS)[number]>("360");

  const title = long ? "We could not reconcile this invoice against any purchase order in the current period" : "Could not reconcile this invoice";
  const description = long ? "Missing tax ID · No PO reference · Duplicate invoice number · Vendor not in the approved list" : "No purchase order matched.";

  return (
    <StoryPlayground
      title="Overflow and quantity"
      description="The behavioural row a variant grid never shows. Narrow the host and lengthen the copy: the title wraps rather than truncating (a notice that hides half its own message is worse than a tall one), the glyph stays pinned to the first line rather than centring against a three-line block, and the action row wraps instead of running off the edge."
      controls={
        <>
          <ControlToggle label="Long copy" checked={long} onChange={setLong} />
          <ControlSelect label="Actions" value={actions} options={Object.keys(ACTION_SHAPES) as ActionKey[]} onChange={setActions} />
          <ControlSelect label="Host width" value={width} options={[...OVERFLOW_WIDTHS]} onChange={setWidth} />
        </>
      }
      controlColumns={1}
      preview={
        <div className="w-full" style={width === "full" ? undefined : { maxWidth: `${width}px` }}>
          <InlineBanner tone="warning" title={title} description={description} actions={ACTION_SHAPES[actions]} />
        </div>
      }
      footer={<CodeBlock code={buildOverflowCode({ long, actions })} />}
    />
  );
}

const CALLER_ICON_CODE = `{/* the tone's own glyph — nothing passed */}
<InlineBanner tone="info" title="We sent you a link" description="Check your inbox to finish signing in." />

{/* an UNSIZED caller glyph. No className at the call site: the cap is a
    direct-child rule on the component's own wrapper, so it lands at the
    same 20px as the default. */}
<InlineBanner tone="info" icon={<MailIcon />} title="We sent you a link" description="Check your inbox to finish signing in." />`;

function CallerIconStory() {
  return (
    <ExampleBlock
      title="The caller's icon, unsized"
      description="Pass `icon` when a specific glyph says more than the tone's — a copy mark on a duplicate, an envelope on “we sent you a link”. It carries no size class, and it should not have to: the 20px cap is a direct-child rule on the component's own wrapper, so the two strips below are pixel-identical apart from the drawing."
      code={CALLER_ICON_CODE}
    >
      <div className="flex w-full min-w-0 flex-col gap-3">
        <InlineBanner tone="info" title="We sent you a link" description="Check your inbox to finish signing in." />
        <InlineBanner tone="info" icon={<MailIcon />} title="We sent you a link" description="Check your inbox to finish signing in." />
      </div>
    </ExampleBlock>
  );
}

/* ─────────────────────────────────────────────────────────────────── reference */

const TONES_CODE = `{/* title only */}
<InlineBanner tone="success" title="Import finished" />

{/* + description */}
<InlineBanner tone="success" title="Import finished" description="1,204 rows were added to the ledger." />

{/* + two actions */}
<InlineBanner
  tone="success"
  title="Import finished"
  description="1,204 rows were added to the ledger."
  actions={[
    { label: "View the ledger", onClick: () => {}, variant: "primary" },
    { label: "Undo", onClick: () => {}, variant: "tertiary" },
  ]}
/>`;

const CONTENT_SHAPES = ["title only", "+ description", "+ description + two actions"] as const;

function TonesReference() {
  return (
    <ExampleBlock
      title="Tones × content"
      description="All six tones against all three content shapes — the exhaustive grid the stories deliberately don't carry."
      code={TONES_CODE}
    >
      <div className="flex w-full min-w-0 flex-col gap-8">
        {CONTENT_SHAPES.map((shape) => (
          <Row key={shape} label={shape}>
            <div className="flex flex-col gap-3">
              {SEMANTIC_COLORS.map((tone) => (
                <InlineBanner
                  key={tone}
                  tone={tone}
                  title={`${tone[0]!.toUpperCase()}${tone.slice(1)} — import finished`}
                  description={shape === "title only" ? undefined : "1,204 rows were added to the ledger."}
                  actions={
                    shape === "+ description + two actions"
                      ? [
                          { label: "View the ledger", onClick: () => {}, variant: "primary" },
                          { label: "Undo", onClick: () => {}, variant: "tertiary" },
                        ]
                      : undefined
                  }
                />
              ))}
            </div>
          </Row>
        ))}
      </div>
    </ExampleBlock>
  );
}

const BORDERED_CODE = `{/* default — no edge in any tone, neutral included */}
<InlineBanner tone="neutral" title="Neutral, bare" description="The tint carries the tone; rounded-xl carries the bounds." />

{/* bordered — the tone's own hairline, an inset ring so the box does not grow */}
<InlineBanner bordered tone="neutral" title="Neutral, bordered" description="ring-secondary — the hairline every outlined Card draws." />

<InlineBanner bordered tone="error" title="Error, bordered" description="ring-utility-red-200 — SUBTLE's edge over the same soft tint." />`;

function BorderedReference() {
  return (
    <ExampleBlock
      title="bordered × tone"
      description="Both states of the prop against all six tones. The edge follows the FILL rather than a border role: the five hues take their `utility-<hue>-200` stop — `SUBTLE`'s hairline, over the same `-50` tints — while `neutral` takes `border-secondary`, because `bg-secondary` is a surface role. It is an inset `ring`, never a `border`, so a bordered strip and a bare one in the same column keep their copy on one grid — compare the two rows below, then toggle the theme."
      code={BORDERED_CODE}
    >
      <div className="flex w-full min-w-0 flex-col gap-8">
        {[false, true].map((bordered) => (
          <Row key={String(bordered)} label={bordered ? "bordered" : "default (no edge)"}>
            <div className="flex flex-col gap-3">
              {SEMANTIC_COLORS.map((tone) => (
                <InlineBanner key={tone} bordered={bordered} tone={tone} title={`${tone[0]!.toUpperCase()}${tone.slice(1)}`} description={TONE_BLURB[tone]} />
              ))}
            </div>
          </Row>
        ))}
      </div>
    </ExampleBlock>
  );
}

const ANNOUNCE_CODE = `{/* omitted — derived from tone. error is assertive, every other tone polite. */}
<InlineBanner tone="error" title="Derived from tone" description="Renders role=alert." />

{/* explicit polite: the same error, said quietly */}
<InlineBanner tone="error" announce="polite" title="Forced polite" description="Renders role=status." />

{/* explicit assertive: a non-error that does need to interrupt */}
<InlineBanner tone="info" announce="assertive" title="Forced assertive" description="Renders role=alert." />

{/* off: no role at all, not an empty live region */}
<InlineBanner tone="info" announce="off" title="Announce off" description="Renders no role attribute." />`;

/** The resolved role, printed beside each strip — a live region is otherwise invisible in a
 *  screenshot, and this appendix is the only place the three members sit side by side. */
const ANNOUNCE_ROWS: ReadonlyArray<{ label: string; tone: SemanticColor; announce?: BannerAnnounce; title: string }> = [
  { label: 'omitted, tone="error" → role="alert"', tone: "error", title: "Derived from tone" },
  { label: 'announce="polite" → role="status"', tone: "error", announce: "polite", title: "Forced polite" },
  { label: 'announce="assertive" → role="alert"', tone: "info", announce: "assertive", title: "Forced assertive" },
  { label: 'announce="off" → no role attribute', tone: "info", announce: "off", title: "Announce off" },
];

function AnnounceReference() {
  return (
    <ExampleBlock
      title="Announce"
      description="The three members plus the derived default, with the resolved role printed beside each — the only way a live region shows up in a screenshot. `off` renders no `role` at all rather than an empty region."
      code={ANNOUNCE_CODE}
    >
      <div className="flex w-full min-w-0 flex-col gap-6">
        {ANNOUNCE_ROWS.map((row) => (
          <Row key={row.label} label={row.label}>
            <InlineBanner
              tone={row.tone}
              {...(row.announce ? { announce: row.announce } : null)}
              title={row.title}
              description="Sign-in failed. Check the code and try again."
            />
          </Row>
        ))}
      </div>
    </ExampleBlock>
  );
}

const ACTIONS_CODE = `{/* onClick — a real <button> */}
<InlineBanner tone="neutral" title="An onClick action" actions={[{ label: "Retry", onClick: () => {} }]} />

{/* href — a real <a>, routed through the app's configured link component */}
<InlineBanner tone="neutral" title="An href action" actions={[{ label: "Open the record", href: "/customers/812" }]} />

{/* a leading node inside the action: handed straight to the Button's own slot */}
<InlineBanner tone="neutral" title="A leading node" actions={[{ label: "Try again", onClick: () => {}, leading: <RefreshCwIcon /> }]} />

{/* all three variants */}
<InlineBanner
  tone="neutral"
  title="Every variant"
  actions={[
    { label: "Primary", onClick: () => {}, variant: "primary" },
    { label: "Secondary", onClick: () => {} },
    { label: "Tertiary", onClick: () => {}, variant: "tertiary" },
  ]}
/>`;

function ActionsReference() {
  return (
    <ExampleBlock
      title="Action shapes"
      description="`actions` is a bounded array, not a node slot — which is what lets an `href` reach the app's configured link component and come out a real `<a>`. Its `leading` field is a node handed straight to the `Button`'s own slot; this component never renders it, so the caller keeps its size and its a11y semantics."
      code={ACTIONS_CODE}
    >
      <div className="flex w-full min-w-0 flex-col gap-6">
        <Row label="onClick — a real <button>">
          <InlineBanner tone="neutral" title="An onClick action" actions={[{ label: "Retry", onClick: () => {} }]} />
        </Row>
        <Row label="href — a real <a>">
          <InlineBanner tone="neutral" title="An href action" actions={[{ label: "Open the record", href: "/components/inline-banner" }]} />
        </Row>
        <Row label="leading node inside the action">
          <InlineBanner tone="neutral" title="A leading node" actions={[{ label: "Try again", onClick: () => {}, leading: <RefreshCwIcon /> }]} />
        </Row>
        <Row label="primary · secondary · tertiary">
          <InlineBanner
            tone="neutral"
            title="Every variant"
            actions={[
              { label: "Primary", onClick: () => {}, variant: "primary" },
              { label: "Secondary", onClick: () => {} },
              { label: "Tertiary", onClick: () => {}, variant: "tertiary" },
            ]}
          />
        </Row>
      </div>
    </ExampleBlock>
  );
}

const EDGES_CODE = `{/* the minimum: a title, and the tone's default glyph */}
<InlineBanner title="Nothing else passed" />

{/* an unbroken token — break-words wraps it rather than widening the strip */}
<InlineBanner
  tone="warning"
  title="reconciliation-report-2026-08-11-final-v3-APPROVED.xlsx"
  description="https://files.example.com/exports/reconciliation-report-2026-08-11-final-v3.xlsx"
/>

{/* a narrow column: the action row wraps, the glyph stays on the first line */}
<div className="w-72">
  <InlineBanner
    tone="error"
    title="Could not reconcile this invoice"
    description="No purchase order matched."
    actions={[
      { label: "Review and merge", onClick: () => {}, variant: "primary" },
      { label: "Not a duplicate", onClick: () => {}, variant: "tertiary" },
    ]}
  />
</div>`;

function EdgesReference() {
  return (
    <ExampleBlock title="Edges" description="The minimum call, an unbroken token, and a strip in a 288px column." code={EDGES_CODE}>
      <div className="flex w-full min-w-0 flex-col gap-6">
        <Row label="title only, default tone">
          <InlineBanner title="Nothing else passed" />
        </Row>
        <Row label="an unbroken token">
          <InlineBanner
            tone="warning"
            title="reconciliation-report-2026-08-11-final-v3-APPROVED.xlsx"
            description="https://files.example.com/exports/reconciliation-report-2026-08-11-final-v3.xlsx"
          />
        </Row>
        <Row label="a 288px column">
          <div className="w-72">
            <InlineBanner
              tone="error"
              title="Could not reconcile this invoice"
              description="No purchase order matched."
              actions={[
                { label: "Review and merge", onClick: () => {}, variant: "primary" },
                { label: "Not a duplicate", onClick: () => {}, variant: "tertiary" },
              ]}
            />
          </div>
        </Row>
      </div>
    </ExampleBlock>
  );
}
