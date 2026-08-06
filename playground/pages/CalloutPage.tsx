import * as React from "react";

import {
  Badge,
  Button,
  Callout,
  Card,
  ILLUSTRATION_TYPES,
  Table,
  Tabs,
  useTable,
  type CalloutAction,
  type CalloutSize,
  type CalloutVisual,
  type IllustrationType,
  type SemanticColor,
  type TableColumns,
} from "../../src";
import { AlertCircleIcon, ArrowUpRightIcon, Inbox01Icon, PlusIcon, RefreshCw01Icon, SearchLgIcon, WifiOffIcon } from "../../src/entries/icons";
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
    <div className="flex w-full flex-col gap-2">
      <p className="font-mono text-xs text-tertiary">{label}</p>
      <Card variant="outlined" padding="none">
        {children}
      </Card>
    </div>
  );
}

const TONES: SemanticColor[] = ["neutral", "brand", "success", "warning", "error", "info"];
const SIZES: CalloutSize[] = ["sm", "md", "lg"];

/* ─────────────────────────────────────────────────────────────────────── page */

export function CalloutPage() {
  return (
    <div className="flex flex-col gap-16">
      <PageHeader
        title="Callout"
        description="The full-panel state block — the final, intended UI for a region with no content. One shape covers no-results, no-data-yet onboarding, request-failed and offline: a tone, honest copy, and one visual that is either a glyph or a page-scale drawing — not four components."
        importLine='import { Callout } from "jenosizeui"'
      />

      <KitchenSink />

      <section className="flex flex-col gap-10">
        <Category
          title="Stories"
          description="Where the block actually ships — a table body first, then the choice between its two visuals, the states it has to carry, and the copy it has to survive."
        />
        <TableEmptyStory />
        <WhichDrawingStory />
        <IllustrationStory />
        <WholeScreenStory />
        <OnboardingStory />
        <FailureStory />
        <WhereItLivesStory />
        <CopyStory />
      </section>

      <section className="flex flex-col gap-10">
        <Category
          divider="bottom"
          title="Reference"
          description="Every tone, illustration, size and action shape. Toggle the theme on each block — all of it is owed in light AND dark."
        />
        <TonesReference />
        <IllustrationsReference />
        <SizesReference />
        <ActionsReference />
        <MinimumReference />
      </section>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────── kitchen sink */

/* The visual is ONE choice: a glyph, a drawing, or nothing. `icon` and `illustration` are mutually
 * exclusive in the type, so the control is one select over both — a pair of selects could ask for a
 * combination the component refuses to compile. */
const ICONS = {
  Inbox: <Inbox01Icon />,
  Search: <SearchLgIcon />,
  AlertCircle: <AlertCircleIcon />,
  WifiOff: <WifiOffIcon />,
} satisfies Record<string, React.ReactNode>;

/* Each option names WHICH prop it sets, because the two halves of this list are two different props
 * and the select is the only place that is not obvious — `Inbox` and `cloud` look like peers. */
const VISUALS = ["none", ...Object.keys(ICONS).map((k) => `icon: ${k}`), ...ILLUSTRATION_TYPES.map((t) => `illustration: ${t}`)] as const;

type VisualKey = (typeof VISUALS)[number];

/** The visual AND its tone, because `tone` lives inside the same exclusive union: it tints the icon
 *  glyph, and a drawing has no tone axis for it to point at. Returning `CalloutVisual` is what makes
 *  that hold here — the select cannot spread a combination the component refuses to compile. */
function visualProps(visual: VisualKey, tone: SemanticColor): CalloutVisual {
  if (visual === "none") return { tone };
  const [kind, name] = visual.split(": ") as [string, string];
  return kind === "illustration" ? { illustration: name as IllustrationType } : { icon: ICONS[name as keyof typeof ICONS], tone };
}

const ACTION_SHAPES = {
  none: undefined,
  "one secondary": [{ label: "Clear filters", onClick: () => {} }],
  "one primary": [{ label: "Refresh", onClick: () => {}, leading: <RefreshCw01Icon />, variant: "primary" as const }],
  "primary + secondary": [
    { label: "Add member", onClick: () => {}, leading: <PlusIcon />, variant: "primary" as const },
    { label: "Import a CSV", onClick: () => {} },
  ],
  link: [{ label: "Read the docs", href: "#/components/callout", leading: <ArrowUpRightIcon /> }],
} satisfies Record<string, readonly CalloutAction[] | undefined>;

type ActionKey = keyof typeof ACTION_SHAPES;

const ACTION_SOURCE: Record<ActionKey, string | undefined> = {
  none: undefined,
  "one secondary": `[{ label: "Clear filters", onClick: () => {} }]`,
  "one primary": `[{ label: "Refresh", onClick: () => {}, leading: <RefreshCw01Icon />, variant: "primary" }]`,
  "primary + secondary": `[
    { label: "Add member", onClick: () => {}, leading: <PlusIcon />, variant: "primary" },
    { label: "Import a CSV", onClick: () => {} },
  ]`,
  link: `[{ label: "Read the docs", href: "/docs/callout", leading: <ArrowUpRightIcon /> }]`,
};

const WIDTHS = ["full", "520", "320"] as const;

function buildCalloutCode(state: { tone: SemanticColor; size: CalloutSize; title: string; description: string; visual: VisualKey; actions: ActionKey }) {
  const lines = ["<Callout"];
  const [kind, name] = state.visual === "none" ? [] : state.visual.split(": ");
  if (state.size !== "md") lines.push(`  size="${state.size}"`);
  if (kind === "illustration") lines.push(`  illustration="${name}"`);
  else if (kind === "icon") lines.push(`  icon={<${name} />}`);
  // `tone` is excluded from the illustration branch of the type, so it must not be printed there.
  if (state.tone !== "neutral" && kind !== "illustration") lines.push(`  tone="${state.tone}"`);
  lines.push(`  title="${state.title}"`);
  if (state.description) lines.push(`  description="${state.description}"`);
  const actions = ACTION_SOURCE[state.actions];
  if (actions) lines.push(`  actions={${actions}}`);
  lines.push("/>");
  return lines.join("\n");
}

function KitchenSink() {
  const [tone, setTone] = React.useState<SemanticColor>("neutral");
  const [size, setSize] = React.useState<CalloutSize>("md");
  const [title, setTitle] = React.useState("No approvals waiting");
  const [description, setDescription] = React.useState("New requests will show up here.");
  const [visual, setVisual] = React.useState<VisualKey>("icon: Inbox");
  const [actions, setActions] = React.useState<ActionKey>("one primary");
  const [widthKey, setWidthKey] = React.useState<(typeof WIDTHS)[number]>("full");

  return (
    <section className="flex flex-col gap-4">
      <Category divider="bottom" title="Playground" description="Every prop, live. Narrow the host to see the block stay centred and the copy re-wrap." />
      <Card variant="outlined" padding="lg" className="flex flex-col gap-6">
        <ControlPanel className="grid grid-cols-2 items-end gap-4 sm:grid-cols-4">
          <ControlSelect label="Tone" value={tone} options={TONES} onChange={setTone} />
          <ControlSelect label="Size" value={size} options={SIZES} onChange={setSize} />
          <ControlSelect label="Visual" value={visual} options={[...VISUALS]} onChange={setVisual} />
          <ControlSelect label="Actions" value={actions} options={Object.keys(ACTION_SHAPES) as ActionKey[]} onChange={setActions} />
          <ControlSelect label="Host width" value={widthKey} options={WIDTHS} onChange={setWidthKey} />
          <ControlTextInput label="Title" value={title} onChange={setTitle} />
          <ControlTextInput label="Description" value={description} onChange={setDescription} />
        </ControlPanel>

        <div className="flex justify-center">
          <Card
            variant="outlined"
            padding="none"
            className="flex min-h-[300px] w-full items-center justify-center"
            style={widthKey === "full" ? undefined : { maxWidth: `${widthKey}px` }}
          >
            <Callout size={size} {...visualProps(visual, tone)} title={title} description={description || undefined} actions={ACTION_SHAPES[actions]} />
          </Card>
        </div>
      </Card>
      <CodeBlock code={buildCalloutCode({ tone, size, title, description, visual, actions })} />
    </section>
  );
}

/* ───────────────────────────────────────────────────────────────── the stories */

interface Member {
  id: string;
  name: string;
  email: string;
  role: string;
}

const MEMBERS: Member[] = [
  { id: "m-1", name: "Amara Okafor", email: "amara.okafor@example.com", role: "Admin" },
  { id: "m-2", name: "Ben Whitfield", email: "ben.whitfield@example.com", role: "Member" },
  { id: "m-3", name: "Chloe Nakamura", email: "chloe.nakamura@example.com", role: "Viewer" },
  { id: "m-4", name: "Diego Ferreira", email: "diego.ferreira@example.com", role: "Member" },
  { id: "m-5", name: "Elin Sandberg", email: "elin.sandberg@example.com", role: "Admin" },
];

const MEMBER_COLUMNS: TableColumns<Member> = [
  { key: "name", header: "Name", sortable: true },
  { key: "email", header: "Email" },
  { key: "role", header: "Role" },
];

/** Hoisted so the "no rows" toggle hands `useTable` the same array every render. */
const NO_MEMBERS: Member[] = [];

/** What goes in `<Table empty>`: the built-in default, or a Callout you spell yourself. */
const EMPTY_SLOTS = ["default", "icon", "illustration"] as const;
type EmptySlot = (typeof EMPTY_SLOTS)[number];

const TABLE_EMPTY_INTRO = `const table = useTable({ rows, columns, getRowId: (row) => row.id });`;

/** Built from the SAME config the preview renders from, so the two cannot drift. */
function buildTableEmptyCode(state: { slot: EmptySlot; illustration: IllustrationType; size: CalloutSize }) {
  if (state.slot === "default") {
    return `${TABLE_EMPTY_INTRO}

{/* Table's empty slot IS a Callout — the default already splits the two
    messages, because "nothing matched" and "there is nothing here" are
    different sentences and only one of them can offer "Clear filters". */}
<Table table={table} title="Team members" toolbar={{ search: true }} />`;
  }

  const visual = state.slot === "illustration" ? `illustration="${state.illustration}"` : `icon={<Inbox01Icon />}`;

  return `${TABLE_EMPTY_INTRO}

{/* pass \`empty\` when your copy is more specific than the default's.
    ${
      state.slot === "illustration"
        ? "A drawing fits a table that IS the screen; in a card-sized\n    table it out-shouts the rows it is standing in for."
        : "A glyph is the card-scale visual — the usual pick for a table body."
    } */}
<Table
  table={table}
  title="Team members"
  toolbar={{ search: true }}
  empty={
    <Callout
      size="${state.size}"
      ${visual}
      title="No members yet"
      description="Invite someone and they will show up in this list."
      actions={[{ label: "Invite a member", onClick: () => {}, leading: <PlusIcon />, variant: "primary" }]}
    />
  }
/>`;
}

function TableEmptyStory() {
  const [hasRows, setHasRows] = React.useState(false);
  const [slot, setSlot] = React.useState<EmptySlot>("default");
  const [illustration, setIllustration] = React.useState<IllustrationType>("documents");
  const [size, setSize] = React.useState<CalloutSize>("sm");
  const rows = hasRows ? MEMBERS : NO_MEMBERS;
  const table = useTable({ rows, getRowId: (row) => row.id, columns: MEMBER_COLUMNS });

  return (
    <StoryPlayground
      title="A table body with nothing in it"
      description="This is where the block earns its keep. Empty the rows to see it; then type something that matches nothing in the search box and watch the message change — a filtered-to-empty table can offer “Clear filters”, an empty one has nothing to clear, and saying the wrong one is how an empty state reads as a bug. Swap the empty slot to compare the two visuals in the one host that most often gets it wrong: at sm the glyph sits inside the frame, while a drawing at md or lg starts standing in front of the table instead of inside it."
      layout="stack"
      bareStage
      controls={
        <>
          <ControlToggle label="Has rows" checked={hasRows} onChange={setHasRows} />
          <ControlSelect label="Empty slot" value={slot} options={[...EMPTY_SLOTS]} onChange={setSlot} />
          <ControlSelect label="Drawing" value={illustration} options={[...ILLUSTRATION_TYPES]} onChange={setIllustration} />
          <ControlSelect label="Size" value={size} options={SIZES} onChange={setSize} />
        </>
      }
      controlsClassName="grid grid-cols-2 items-end gap-4 sm:grid-cols-4"
      preview={
        <Table
          table={table}
          title="Team members"
          toolbar={{ search: { placeholder: "Search members" } }}
          empty={
            slot === "default" ? undefined : (
              <Callout
                size={size}
                {...(slot === "illustration" ? { illustration } : { icon: <Inbox01Icon /> })}
                title="No members yet"
                description="Invite someone and they will show up in this list."
                actions={[{ label: "Invite a member", onClick: () => {}, leading: <PlusIcon />, variant: "primary" }]}
              />
            )
          }
        />
      }
      footer={<CodeBlock code={buildTableEmptyCode({ slot, illustration, size })} />}
    />
  );
}

const ONBOARDING_CODE = `{/* first run: the tone is brand because this is an invitation, not a problem —
    and the primary action is the ONE thing you want pressed */}
<Callout
  tone="brand"
  icon={<PlusIcon />}
  title="Create your first project"
  description="Projects hold your boards, files and the people you share them with."
  actions={[
    { label: "New project", onClick: () => {}, leading: <PlusIcon />, variant: "primary" },
    { label: "Read the docs", href: "/docs/projects", leading: <ArrowUpRightIcon /> },
  ]}
/>`;

/* Each drawing means something. Picking one is picking the SITUATION, so a scenario here switches
 * the type, the tone, the copy and the actions together — swapping only the drawing would teach
 * that it is decoration, which is exactly the mistake. `cloud` appears twice on purpose: one
 * drawing carries two situations because the TONE, not the artwork, says which. */
interface Scenario {
  illustration: IllustrationType;
  title: string;
  description: string;
  actions: readonly CalloutAction[];
  /** Hand-written source for `actions`, so the shown code matches the rendered node. */
  actionsSource: string;
}

const SCENARIOS = {
  "nothing matched": {
    illustration: "cloud",
    title: "No results for “quarterly”",
    description: "Check the spelling, or clear the filters and start again.",
    actions: [{ label: "Clear filters", onClick: () => {} }],
    actionsSource: `[{ label: "Clear filters", onClick: () => {} }]`,
  },
  "nothing created yet": {
    illustration: "box",
    title: "Create your first project",
    description: "Projects hold your boards, files and the people you share them with.",
    actions: [{ label: "New project", onClick: () => {}, leading: <PlusIcon />, variant: "primary" }],
    actionsSource: `[{ label: "New project", onClick: () => {}, leading: <PlusIcon />, variant: "primary" }]`,
  },
  "no records": {
    illustration: "documents",
    title: "No invoices yet",
    description: "Your first invoice will appear here once a customer pays.",
    actions: [{ label: "Send an invoice", onClick: () => {}, variant: "primary" }],
    actionsSource: `[{ label: "Send an invoice", onClick: () => {}, variant: "primary" }]`,
  },
  "billing needs you": {
    illustration: "credit-card",
    title: "No payment method on file",
    description: "Add a card to keep your workspace active past the trial.",
    actions: [{ label: "Add a card", onClick: () => {}, variant: "primary" }],
    actionsSource: `[{ label: "Add a card", onClick: () => {}, variant: "primary" }]`,
  },
  "we can't reach it": {
    illustration: "cloud",
    title: "Can't reach the server",
    description: "The request timed out. This is usually temporary.",
    actions: [{ label: "Try again", onClick: () => {}, leading: <RefreshCw01Icon />, variant: "primary" }],
    actionsSource: `[{ label: "Try again", onClick: () => {}, leading: <RefreshCw01Icon />, variant: "primary" }]`,
  },
} satisfies Record<string, Scenario>;

type ScenarioKey = keyof typeof SCENARIOS;

function buildScenarioCode(key: ScenarioKey) {
  const s: Scenario = SCENARIOS[key];
  return `{/* ${key} */}
<Callout
  illustration="${s.illustration}"
  size="lg"
  title="${s.title}"
  description="${s.description}"
  actions={${s.actionsSource}}
/>`;
}

/** Fan-out: every drawing, in the situation it exists for. */
function WhichDrawingStory() {
  const [key, setKey] = React.useState<ScenarioKey>("nothing matched");
  const s: Scenario = SCENARIOS[key];

  return (
    <StoryPlayground
      title="Which drawing says what"
      description="There are four drawings and they are not interchangeable — the picture is part of the sentence. Step through the situations: each one moves the drawing, the copy and the action together, because choosing “cloud” is choosing “we looked and found nothing”, not choosing a decoration. Note that cloud appears twice: one drawing carries both “nothing matched” and “we can’t reach it”, and the COPY is what tells them apart — a drawing has no tone axis, so the colour never was going to."
      layout="stack"
      stageClassName="min-h-[420px]"
      controls={
        <ControlPanel className="grid grid-cols-1 items-end gap-4 sm:grid-cols-3">
          <ControlSelect label="Situation" value={key} options={Object.keys(SCENARIOS) as ScenarioKey[]} onChange={setKey} />
        </ControlPanel>
      }
      preview={<Callout illustration={s.illustration} size="lg" title={s.title} description={s.description} actions={s.actions} />}
      footer={<CodeBlock code={buildScenarioCode(key)} />}
    />
  );
}

const ILLUSTRATION_STORY_CODE = `{/* page scale — the drawing carries it */}
<Callout
  illustration="cloud"
  size="lg"
  title="No results for “quarterly”"
  description="Check the spelling, or clear the filters and start again."
  actions={[{ label: "Clear filters", onClick: () => {} }]}
/>

{/* card scale — the glyph, because artwork out-shouts the panel around it */}
<Callout
  icon={<SearchLgIcon />}
  size="sm"
  title="No results for “quarterly”"
  description="Check the spelling."
  actions={[{ label: "Clear filters", onClick: () => {} }]}
/>`;

/** The second visual, and the rule for picking between them. */
function IllustrationStory() {
  return (
    <ExampleBlock
      title="A drawing instead of a glyph"
      description="`illustration` fills the same slot as `icon`, at page scale — a closed set of four drawings that take the block's own size and tone. Setting both is a type error: one slot, one occupant, so there is no precedence rule to remember. Reach for the drawing on a first run, a 404 or a whole empty tab; keep the glyph inside a card or a table body."
      code={ILLUSTRATION_STORY_CODE}
    >
      <div className="grid w-full gap-6 lg:grid-cols-2">
        <div className="flex flex-col gap-2">
          <p className="font-mono text-xs text-tertiary">illustration · lg</p>
          <Card variant="outlined" padding="none" className="flex items-center justify-center">
            <Callout
              illustration="cloud"
              size="lg"
              title="No results for “quarterly”"
              description="Check the spelling, or clear the filters and start again."
              actions={[{ label: "Clear filters", onClick: () => {} }]}
            />
          </Card>
        </div>

        <div className="flex flex-col gap-2">
          <p className="font-mono text-xs text-tertiary">icon · sm</p>
          <Card variant="outlined" padding="none" className="flex items-center justify-center">
            <Callout
              icon={<SearchLgIcon />}
              size="sm"
              title="No results for “quarterly”"
              description="Check the spelling."
              actions={[{ label: "Clear filters", onClick: () => {} }]}
            />
          </Card>
        </div>
      </div>
    </ExampleBlock>
  );
}

const WHOLE_SCREEN_CODE = `const files = [
  { id: "f-1", name: "amara-handoff.pdf", when: "edited 2h ago" },
  { id: "f-2", name: "ben-handoff.pdf", when: "edited 2h ago" },
];

{/* A tab whose whole body is empty. The block IS the screen, so it takes
    lg — and at lg the drawing is what the eye lands on, which is right,
    because there is nothing else on the page to land on. */}
<Tabs
  aria-label="Files"
  defaultValue="shared"
  items={[
    {
      value: "all",
      label: "All files",
      content: (
        <ul className="divide-y divide-border-secondary">
          {files.map((file) => (
            <li key={file.id} className="flex items-center justify-between gap-4 px-6 py-3">
              <span className="text-sm font-medium text-primary">{file.name}</span>
              <span className="text-sm text-tertiary">{file.when}</span>
            </li>
          ))}
        </ul>
      ),
    },
    {
      value: "shared",
      label: "Shared with me",
      content: (
        <Callout
          illustration="documents"
          size="lg"
          title="Nothing shared with you yet"
          description="When a teammate shares a file, it lands here."
          actions={[{ label: "Invite a teammate", onClick: () => {}, leading: <PlusIcon />, variant: "primary" }]}
        />
      ),
    },
  ]}
/>`;

/** The scale the drawing is actually for: a whole region with nothing else competing for the eye. */
const SHARED_FILES = [
  { id: "f-1", name: "amara-handoff.pdf", when: "edited 2h ago" },
  { id: "f-2", name: "ben-handoff.pdf", when: "edited 2h ago" },
];

function WholeScreenStory() {
  return (
    <ExampleBlock
      title="A whole region with nothing in it"
      description="The size rule from a card flips here. Inside a table body a drawing out-shouts the rows; filling a whole tab there is nothing to out-shout, so lg is right and the artwork carrying the screen is the point. Switch tabs to see the same panel with content in it — the empty state is the final, intended UI for that tab, not a placeholder."
      code={WHOLE_SCREEN_CODE}
    >
      <Card variant="outlined" padding="none" className="w-full">
        <Tabs
          aria-label="Files"
          defaultValue="shared"
          className="px-4 pt-2"
          items={[
            {
              value: "all",
              label: "All files",
              content: (
                <ul className="divide-y divide-border-secondary">
                  {SHARED_FILES.map((file) => (
                    <li key={file.id} className="flex items-center justify-between gap-4 px-6 py-3">
                      <span className="text-sm font-medium text-primary">{file.name}</span>
                      <span className="text-sm text-tertiary">{file.when}</span>
                    </li>
                  ))}
                </ul>
              ),
            },
            {
              value: "shared",
              label: "Shared with me",
              content: (
                <Callout
                  illustration="documents"
                  size="lg"
                  title="Nothing shared with you yet"
                  description="When a teammate shares a file, it lands here."
                  actions={[{ label: "Invite a teammate", onClick: () => {}, leading: <PlusIcon />, variant: "primary" }]}
                />
              ),
            },
          ]}
        />
      </Card>
    </ExampleBlock>
  );
}

function OnboardingStory() {
  const [created, setCreated] = React.useState(false);

  return (
    <ExampleBlock
      hero
      title="First run — an invitation, not a problem"
      description="An empty state before anything exists is onboarding: brand tone, a primary action that is the one thing you want pressed, and a secondary that is a plain link (an action with an href renders as an <a>, so it middle-clicks and copies like one). Press “New project” to see what it replaces."
      code={ONBOARDING_CODE}
    >
      <Card variant="outlined" padding="none" className="w-full">
        {created ? (
          <div className="flex flex-col gap-3 p-6">
            <div className="flex items-center gap-2">
              <p className="font-semibold text-primary">Projects</p>
              <Badge size="sm" color="success">
                1
              </Badge>
            </div>
            <Card variant="outlined" padding="md" className="flex items-center justify-between gap-4">
              <div className="flex flex-col">
                <span className="text-sm font-medium text-primary">Untitled project</span>
                <span className="text-sm text-tertiary">Created just now</span>
              </div>
              <Button size="sm" variant="secondary" onClick={() => setCreated(false)}>
                Undo
              </Button>
            </Card>
          </div>
        ) : (
          <Callout
            tone="brand"
            icon={<PlusIcon />}
            title="Create your first project"
            description="Projects hold your boards, files and the people you share them with."
            actions={[
              { label: "New project", onClick: () => setCreated(true), leading: <PlusIcon />, variant: "primary" },
              { label: "Read the docs", href: "#/components/callout", leading: <ArrowUpRightIcon /> },
            ]}
          />
        )}
      </Card>
    </ExampleBlock>
  );
}

const FAILURE_CODE = `const [state, setState] = useState("failed");

{state === "failed" ? (
  <Callout
    tone="error"
    icon={<AlertCircleIcon />}
    title="Couldn't load your activity"
    description="The request timed out. This is usually temporary."
    actions={[{ label: "Try again", onClick: retry, leading: <RefreshCw01Icon />, variant: "primary" }]}
  />
) : state === "offline" ? (
  <Callout
    tone="warning"
    icon={<WifiOffIcon />}
    title="You're offline"
    description="We'll retry automatically once the connection is back."
    actions={[{ label: "Retry now", onClick: retry, leading: <RefreshCw01Icon /> }]}
  />
) : (
  <ul className="divide-y divide-border-secondary">
    {activity.map((entry) => (
      <li key={entry.id} className="flex items-center justify-between gap-4 px-6 py-3">
        <span className="text-sm font-medium text-primary">{entry.name}</span>
        <span className="text-sm text-tertiary">{entry.when}</span>
      </li>
    ))}
  </ul>
)}`;

type FailureState = "failed" | "offline" | "loaded";

function FailureStory() {
  const [state, setState] = React.useState<FailureState>("failed");
  const [retrying, setRetrying] = React.useState(false);
  const timer = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  React.useEffect(() => () => clearTimeout(timer.current), []);

  const retry = () => {
    setRetrying(true);
    timer.current = setTimeout(() => {
      setRetrying(false);
      setState("loaded");
    }, 1200);
  };

  return (
    <StoryPlayground
      title="A failure is a state, not a crash"
      description="The same block carries the error. error tone for “the request broke — try again”, warning for “you're offline”, because one is our fault and the other is a condition that will pass. Press the action: it retries for real, and the block is replaced by the content it was standing in for."
      controls={
        <>
          <ControlSelect
            label="State"
            value={state}
            options={["failed", "offline", "loaded"] as FailureState[]}
            onChange={(next) => {
              setRetrying(false);
              setState(next);
            }}
          />
          <Button size="sm" variant="secondary" onClick={() => setState("failed")}>
            Break it again
          </Button>
        </>
      }
      stageClassName="min-h-[300px] p-0"
      preview={
        <div className="w-full">
          {state === "failed" ? (
            <Callout
              tone="error"
              icon={<AlertCircleIcon />}
              title="Couldn't load your activity"
              description={retrying ? "Retrying…" : "The request timed out. This is usually temporary."}
              actions={[{ label: retrying ? "Retrying…" : "Try again", onClick: retry, leading: <RefreshCw01Icon />, variant: "primary" }]}
            />
          ) : state === "offline" ? (
            <Callout
              tone="warning"
              icon={<WifiOffIcon />}
              title="You're offline"
              description={retrying ? "Retrying…" : "We'll retry automatically once the connection is back."}
              actions={[{ label: retrying ? "Retrying…" : "Retry now", onClick: retry, leading: <RefreshCw01Icon /> }]}
            />
          ) : (
            <ul className="divide-y divide-border-secondary">
              {MEMBERS.slice(0, 3).map((member) => (
                <li key={member.id} className="flex items-center justify-between gap-4 px-6 py-3">
                  <span className="text-sm font-medium text-primary">{member.name}</span>
                  <span className="text-sm text-tertiary">commented 2h ago</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      }
      footer={<CodeBlock code={FAILURE_CODE} />}
    />
  );
}

const HOSTS = [
  { key: "page", label: "A page body", size: "lg" as CalloutSize, width: undefined, note: "lg — the block IS the screen" },
  { key: "card", label: "A card panel", size: "md" as CalloutSize, width: 520, note: "md — the default, for a region inside a page" },
  { key: "rail", label: "A 320px rail", size: "sm" as CalloutSize, width: 320, note: "sm — a sidebar card, where py-16 would be most of the panel" },
] as const;

function WhereItLivesStory() {
  return (
    <ExampleBlock
      title="Pick the size from the host, not the message"
      description="The block is max-w-md and centres itself, so it never stretches — what changes with the host is the vertical air (py-10 · py-16 · py-20) and the type ramp, including the buttons: a lg page-level block must not hand back sm actions. At 320px nothing is clipped; the copy simply re-wraps."
      code={HOSTS.map(
        (h) =>
          `{/* ${h.note} */}\n<Callout size="${h.size}" icon={<Inbox01Icon />} title="No approvals waiting" description="New requests will show up here." actions={[{ label: "Refresh", onClick: () => {} }]} />`
      ).join("\n\n")}
    >
      <div className="flex w-full flex-col gap-6">
        {HOSTS.map((host) => (
          <div key={host.key} className="flex flex-col gap-2">
            <p className="text-xs font-medium text-tertiary">
              {host.label} — <span className="font-mono">size=&quot;{host.size}&quot;</span>
            </p>
            <div className="flex justify-center">
              <Card variant="outlined" padding="none" className="w-full" style={host.width ? { maxWidth: `${host.width}px` } : undefined}>
                <Callout
                  size={host.size}
                  icon={<Inbox01Icon />}
                  title="No approvals waiting"
                  description="New requests will show up here."
                  actions={[{ label: "Refresh", onClick: () => {} }]}
                />
              </Card>
            </div>
          </div>
        ))}
      </div>
    </ExampleBlock>
  );
}

function CopyStory() {
  return (
    <ExampleBlock
      title="What it does with the copy you actually have"
      description="The text column is capped tighter than the block itself, because a centred paragraph gets hard to read long before 448px — so a long description wraps early while the action row keeps the full width. Nothing truncates: an empty state that hides its own explanation has failed at its one job."
      code={`{/* the copy you wish you had */}
<Callout icon={<Inbox01Icon />} title="No approvals waiting" description="New requests will show up here." />

{/* the copy an actual product ships */}
<Callout
  icon={<SearchLgIcon />}
  title="No results for “quarterly revenue reconciliation — EMEA”"
  description="We searched every workspace you have access to, including archived projects and shared drives, and nothing matched. Try fewer words, or check whether the project was moved."
  actions={[{ label: "Clear search", onClick: () => {} }]}
/>`}
    >
      <div className="flex w-full flex-col gap-4">
        <Card variant="outlined" padding="none">
          <Callout size="sm" icon={<Inbox01Icon />} title="No approvals waiting" description="New requests will show up here." />
        </Card>
        <Card variant="outlined" padding="none">
          <Callout
            size="sm"
            icon={<SearchLgIcon />}
            title="No results for “quarterly revenue reconciliation — EMEA”"
            description="We searched every workspace you have access to, including archived projects and shared drives, and nothing matched. Try fewer words, or check whether the project was moved."
            actions={[{ label: "Clear search", onClick: () => {} }]}
          />
        </Card>
      </div>
    </ExampleBlock>
  );
}

/* ────────────────────────────────────────────────────────────────── reference */

function TonesReference() {
  return (
    <ExampleBlock
      title="Tones"
      description="The tone reaches the visual only — the copy stays neutral, so the message carries the meaning and not the colour. On an icon it reaches only the GLYPH: the box is ONE treatment for every tone (Untitled UI's featured-icon `modern` — a raised rounded square on bg-raised, so the elevation survives dark). The shape is not a function of the tone; it was once, and a circle for five tones beside a square for neutral read as two different kinds of object. On an illustration the same prop swaps every fill in the drawing — see the Illustrations block below."
      code={TONES.map((t) => `<Callout tone="${t}" icon={<AlertCircleIcon />} title="${t}" />`).join("\n\n")}
    >
      <div className="grid w-full gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {TONES.map((t) => (
          <Row key={t} label={`tone="${t}"`}>
            <Callout size="sm" tone={t} icon={<AlertCircleIcon />} title={t} />
          </Row>
        ))}
      </div>
    </ExampleBlock>
  );
}

const ILLUSTRATION_REFERENCE_CODE = `${ILLUSTRATION_TYPES.map(
  (t) => `<Callout illustration="${t}" title="Nothing here yet" description="Rows will appear once there is data." />`
).join("\n\n")}

{/* size is the BLOCK's — the drawing takes it, there is no second knob.
    \`tone\` is NOT here: a drawing has no tone axis, so the type excludes it. */}
<Callout illustration="cloud" size="lg" title="Couldn't load this" />`;

function IllustrationsReference() {
  return (
    <ExampleBlock
      title="Illustrations"
      description="The other visual: four drawings, exclusive with `icon` at the type level. They take the block's own size (sm→sm, md→md, lg→lg) and nothing else — `tone` is excluded here, because a drawing is always the reference gray and a prop with nothing to colour should not be spellable. The drawing's own matrix (type × size, both themes) lives on the Illustration page."
      code={ILLUSTRATION_REFERENCE_CODE}
    >
      <div className="flex w-full flex-col gap-4">
        <div className="grid w-full gap-4 sm:grid-cols-2">
          {ILLUSTRATION_TYPES.map((type) => (
            <Row key={type} label={`illustration="${type}"`}>
              <Callout size="sm" illustration={type} title="Nothing here yet" description="Rows will appear once there is data." />
            </Row>
          ))}
        </div>

        <div className="grid w-full gap-4 sm:grid-cols-2">
          <Row label='size="sm" — the drawing steps with the block'>
            <Callout size="sm" illustration="cloud" title="Couldn't load this" description="The request timed out." />
          </Row>
          <Row label='size="md" — same drawing, redrawn bigger'>
            <Callout size="md" illustration="cloud" title="Couldn't load this" description="The request timed out." />
          </Row>
        </div>
      </div>
    </ExampleBlock>
  );
}

function SizesReference() {
  return (
    <ExampleBlock
      title="Sizes"
      description="sm for a panel inside a card, md as the default, lg for a full page. The size drives the icon box (or the illustration), the type ramp, the vertical air AND the action buttons together — there is no separate knob for any of them."
      code={SIZES.map(
        (s) =>
          `<Callout size="${s}" icon={<Inbox01Icon />} title="Nothing here yet" description="Rows will appear once there is data." actions={[{ label: "Refresh", onClick: () => {} }]} />`
      ).join("\n\n")}
    >
      <div className="flex w-full flex-col gap-4">
        {SIZES.map((s) => (
          <Row key={s} label={`size="${s}"`}>
            <Callout
              size={s}
              icon={<Inbox01Icon />}
              title="Nothing here yet"
              description="Rows will appear once there is data."
              actions={[{ label: "Refresh", onClick: () => {} }]}
            />
          </Row>
        ))}
      </div>
    </ExampleBlock>
  );
}

const ACTION_ROWS: ReadonlyArray<{ label: string; key: ActionKey }> = [
  { label: "actions={undefined} — the block is the whole message", key: "none" },
  { label: "one action — secondary is the default", key: "one secondary" },
  { label: 'variant: "primary" — the one thing you want pressed', key: "one primary" },
  { label: "two actions — primary first, secondary beside it", key: "primary + secondary" },
  { label: "href — renders an <a>, so it middle-clicks and copies", key: "link" },
];

function ActionsReference() {
  return (
    <ExampleBlock
      title="Actions"
      description="A bounded row of { label, onClick | href, leading?, variant? } — deliberately not a node slot, because an empty state offers a next step; it is not a layout surface. leading goes straight to the Button's own slot, so the caller owns the glyph's size and its a11y semantics."
      code={ACTION_ROWS.map((row) => {
        const source = ACTION_SOURCE[row.key];
        return `{/* ${row.label} */}\n<Callout icon={<Inbox01Icon />} title="Nothing here yet"${source ? ` actions={${source}}` : ""} />`;
      }).join("\n\n")}
    >
      <div className="flex w-full flex-col gap-4">
        {ACTION_ROWS.map((row) => (
          <Row key={row.key} label={row.label}>
            <Callout
              size="sm"
              icon={<Inbox01Icon />}
              title="Nothing here yet"
              description="Rows will appear once there is data."
              actions={ACTION_SHAPES[row.key]}
            />
          </Row>
        ))}
      </div>
    </ExampleBlock>
  );
}

function MinimumReference() {
  return (
    <ExampleBlock
      title="How little it can carry"
      description="Only title is required. Every other piece drops out cleanly — no reserved gap, no orphaned padding — so a one-line “Nothing here yet” inside a small card stays one line."
      code={`{/* the minimum */}
<Callout title="Nothing here yet" />

{/* no icon — the copy carries it alone */}
<Callout title="Nothing here yet" description="Rows will appear once there is data." />

{/* no description — a glyph and a headline */}
<Callout icon={<Inbox01Icon />} title="Nothing here yet" />`}
    >
      <div className="grid w-full gap-4 lg:grid-cols-3">
        <Row label="title only">
          <Callout size="sm" title="Nothing here yet" />
        </Row>
        <Row label="no icon">
          <Callout size="sm" title="Nothing here yet" description="Rows will appear once there is data." />
        </Row>
        <Row label="no description">
          <Callout size="sm" icon={<Inbox01Icon />} title="Nothing here yet" />
        </Row>
      </div>
    </ExampleBlock>
  );
}
