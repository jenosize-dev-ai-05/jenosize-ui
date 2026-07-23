import { FilterX } from "lucide-react";
import * as React from "react";

import { Tag, TagGroup, cn, type TagDotColor, type TagSize } from "../../src";
import { CodeBlock } from "../ui/CodeBlock";
import { ControlPanel } from "../ui/controls/ControlPanel";
import { ControlSelect } from "../ui/controls/ControlSelect";
import { ControlTextInput } from "../ui/controls/ControlTextInput";
import { ControlToggle } from "../ui/controls/ControlToggle";
import { Field } from "../ui/controls/Field";
import { SegmentedControl } from "../ui/controls/SegmentedControl";
import { ExampleBlock } from "../ui/ExampleBlock";
import { PageHeader } from "../ui/PageHeader";

/* ---------------------------------------------------------------- shared data */

const photo = (img: number) => `https://i.pravatar.cc/150?img=${img}`;

const AVATAR = photo(12);
const AVATAR_2 = photo(5);
const AVATAR_3 = photo(33);

const SIZES = ["sm", "md", "lg"] as const;

const DOT_COLORS = ["gray", "brand", "success", "warning", "error", "blue", "indigo", "purple", "pink", "orange", "teal"] as const;

const SIZE_OPTIONS = [
  { value: "sm", label: "sm" },
  { value: "md", label: "md" },
  { value: "lg", label: "lg" },
] as const;

const LEADING_OPTIONS = [
  { value: "none", label: "none" },
  { value: "avatar", label: "avatar" },
  { value: "dot", label: "dot" },
] as const;

type Leading = (typeof LEADING_OPTIONS)[number]["value"];

/* ---------------------------------------------------------------- category heading */

function Category({ title, description }: { title: string; description?: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1 border-t border-border pt-10">
      <h2 className="text-xl font-semibold text-fg">{title}</h2>
      {description ? <p className="text-sm text-fg-muted">{description}</p> : null}
    </div>
  );
}

/* Shared shell so every story reads as ONE thing: a live preview + the controls that
 * drive it (+ an optional note/code). Mirrors AvatarPage's StoryPlayground. */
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
        <div className="flex min-h-[200px] items-center justify-center rounded-lg border border-border bg-bg p-6">{preview}</div>
        <ControlPanel>{controls}</ControlPanel>
      </div>
      {footer}
    </section>
  );
}

/* ---------------------------------------------------------------- kitchen-sink: Tag */

const MODE_OPTIONS = [
  { value: "display", label: "display" },
  { value: "removable", label: "removable" },
] as const;

type Mode = (typeof MODE_OPTIONS)[number]["value"];

type Cfg = {
  mode: Mode;
  size: TagSize;
  leading: Leading;
  dotColor: TagDotColor;
  count: boolean;
  disabled: boolean;
  label: string;
};

function buildCode(c: Cfg): string {
  const size = c.size !== "md" ? ` size="${c.size}"` : "";
  const lead = c.leading === "avatar" ? ' avatarSrc="…"' : c.leading === "dot" ? (c.dotColor === "success" ? " dot" : ` dot dotColor="${c.dotColor}"`) : "";
  const count = c.count ? " count={8}" : "";
  const remove = c.mode === "removable" ? " onRemove={() => {}}" : "";
  const disabled = c.disabled ? " disabled" : "";
  return `<Tag${size}${lead}${count}${remove}${disabled}>${c.label}</Tag>`;
}

function TagPlayground() {
  const [cfg, setCfg] = React.useState<Cfg>({
    mode: "removable",
    size: "md",
    leading: "none",
    dotColor: "success",
    count: false,
    disabled: false,
    label: "Label",
  });
  function set<K extends keyof Cfg>(key: K, value: Cfg[K]) {
    setCfg((c) => ({ ...c, [key]: value }));
  }

  const avatarSrc = cfg.leading === "avatar" ? AVATAR : undefined;
  const dot = cfg.leading === "dot";
  const count = cfg.count ? 8 : undefined;

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h3 className="text-lg font-semibold text-fg">Tag playground</h3>
        <p className="text-sm text-fg-muted">
          Configure one Tag — a display or removable pill — and copy the code. (Selectable pills live in the TagGroup playground below.)
        </p>
      </div>

      <div className="grid gap-6 rounded-xl border border-border bg-bg-subtle p-6 sm:grid-cols-[minmax(0,1fr)_280px]">
        <div className="flex min-h-[160px] items-center justify-center rounded-lg border border-border bg-bg p-6">
          <Tag
            size={cfg.size}
            avatarSrc={avatarSrc}
            dot={dot}
            dotColor={cfg.dotColor}
            count={count}
            disabled={cfg.disabled}
            onRemove={cfg.mode === "removable" ? () => {} : undefined}
            data-fidelity="default"
          >
            {cfg.label}
          </Tag>
        </div>

        <ControlPanel>
          <Field label="Mode">
            <SegmentedControl aria-label="Mode" value={cfg.mode} options={MODE_OPTIONS} onChange={(v) => set("mode", v)} />
          </Field>
          <Field label="Size">
            <SegmentedControl aria-label="Size" value={cfg.size} options={SIZE_OPTIONS} onChange={(v) => set("size", v)} />
          </Field>
          <Field label="Leading">
            <SegmentedControl aria-label="Leading" value={cfg.leading} options={LEADING_OPTIONS} onChange={(v) => set("leading", v)} />
          </Field>
          {cfg.leading === "dot" ? <ControlSelect label="Dot color" value={cfg.dotColor} options={DOT_COLORS} onChange={(v) => set("dotColor", v)} /> : null}
          <ControlTextInput label="Label" value={cfg.label} onChange={(v) => set("label", v)} />
          <ControlToggle label="Count" checked={cfg.count} onChange={(v) => set("count", v)} />
          <ControlToggle label="Disabled" checked={cfg.disabled} onChange={(v) => set("disabled", v)} />
        </ControlPanel>
      </div>

      <CodeBlock code={buildCode(cfg)} />
    </section>
  );
}

/* ---------------------------------------------------------------- story: recipients field */

const RECIPIENTS = [
  { value: "olivia", label: "Olivia Rhye", src: AVATAR },
  { value: "phoenix", label: "Phoenix Baker", src: AVATAR_2 },
  { value: "lana", label: "Lana Steiner", src: AVATAR_3 },
  { value: "demi", label: "Demi Wilkinson", src: photo(9) },
];

function RecipientsField() {
  const [to, setTo] = React.useState(RECIPIENTS);
  return (
    <div className="flex w-full max-w-lg flex-col gap-2">
      <span className="text-sm font-medium text-fg">To</span>
      <div className="flex min-h-11 flex-wrap items-center gap-2 rounded-lg border border-border bg-bg px-2.5 py-2 ring-1 ring-transparent focus-within:ring-border-brand">
        {to.map((r) => (
          <Tag key={r.value} avatarSrc={r.src} avatarAlt={r.label} onRemove={() => setTo((v) => v.filter((x) => x.value !== r.value))}>
            {r.label}
          </Tag>
        ))}
        <span className="px-1 text-sm text-fg-muted">{to.length > 0 ? "Add another…" : "Add a recipient…"}</span>
      </div>
      {to.length === 0 ? (
        <button type="button" onClick={() => setTo(RECIPIENTS)} className="self-start text-sm font-medium text-fg-brand hover:underline">
          Reset recipients
        </button>
      ) : null}
    </div>
  );
}

const RECIPIENTS_CODE = `const [to, setTo] = React.useState(recipients);

<div className="flex flex-wrap gap-2 rounded-lg border border-border …">
  {to.map((r) => (
    <Tag key={r.value} avatarSrc={r.src} avatarAlt={r.label} onRemove={() => setTo((v) => v.filter((x) => x.value !== r.value))}>
      {r.label}
    </Tag>
  ))}
  <span className="text-sm text-fg-muted">Add a recipient…</span>
</div>`;

/* ---------------------------------------------------------------- story: filter bar (killer demo) */

const PEOPLE_OPTIONS = [
  { value: "olivia", label: "Olivia Rhye", avatarSrc: AVATAR, avatarAlt: "Olivia Rhye", count: 12 },
  { value: "amelia", label: "Amelia Wong", avatarSrc: AVATAR_2, avatarAlt: "Amelia Wong", count: 8 },
  { value: "noah", label: "Noah Pierre", avatarSrc: AVATAR_3, avatarAlt: "Noah Pierre", count: 3, disabled: true }, // on leave
];

const STATUS_OPTIONS = [
  { value: "live", label: "Live", dot: true, count: 24 },
  { value: "draft", label: "Draft", dotColor: "gray" as const, dot: true, count: 41 },
];

const TOTAL_TASKS = 88;

function TeamFilterBar() {
  const [people, setPeople] = React.useState<string[]>(["olivia", "amelia"]);
  const [statuses, setStatuses] = React.useState<string[]>(["live"]);

  const shown =
    PEOPLE_OPTIONS.filter((p) => people.includes(p.value)).reduce((n, p) => n + p.count, 0) +
    STATUS_OPTIONS.filter((s) => statuses.includes(s.value)).reduce((n, s) => n + s.count, 0);

  const applied: Array<{ value: string; label: string; avatarSrc?: string; avatarAlt?: string; dot?: boolean; dotColor?: TagDotColor; onRemove: () => void }> =
    [
      ...PEOPLE_OPTIONS.filter((p) => people.includes(p.value)).map((p) => ({
        ...p,
        onRemove: () => setPeople((v) => v.filter((x) => x !== p.value)),
      })),
      ...STATUS_OPTIONS.filter((s) => statuses.includes(s.value)).map((s) => ({
        ...s,
        onRemove: () => setStatuses((v) => v.filter((x) => x !== s.value)),
      })),
    ];

  return (
    <div className="flex w-full max-w-2xl flex-col gap-4">
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <span className="text-sm font-medium text-fg-muted">Assignee</span>
          <TagGroup aria-label="Filter tasks by assignee" multiple value={people} onValueChange={setPeople} options={PEOPLE_OPTIONS} />
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <span className="text-sm font-medium text-fg-muted">Status</span>
          <TagGroup aria-label="Filter tasks by status" multiple value={statuses} onValueChange={setStatuses} options={STATUS_OPTIONS} />
        </div>
      </div>

      <p className="text-sm text-fg-muted">
        Showing <span className="font-medium text-fg">{Math.min(shown, TOTAL_TASKS)}</span> of {TOTAL_TASKS} tasks
      </p>

      {applied.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
          <span className="text-xs font-medium text-fg-subtle uppercase">Applied</span>
          {applied.map((f) => (
            <Tag key={f.value} avatarSrc={f.avatarSrc} avatarAlt={f.avatarAlt} dot={f.dot} dotColor={f.dotColor} onRemove={f.onRemove}>
              {f.label}
            </Tag>
          ))}
        </div>
      ) : null}
    </div>
  );
}

const TEAM_FILTER_CODE = `const people = [
  { value: "olivia", label: "Olivia Rhye", avatarSrc: "…", count: 12 },
  { value: "amelia", label: "Amelia Wong", avatarSrc: "…", count: 8 },
  { value: "noah",   label: "Noah Pierre", avatarSrc: "…", count: 3, disabled: true }, // on leave
];
const statuses = [
  { value: "live",  label: "Live",  dot: true, count: 24 },
  { value: "draft", label: "Draft", dot: true, dotColor: "gray", count: 41 },
];

<TagGroup aria-label="Filter tasks by assignee" multiple value={selectedPeople} onValueChange={setSelectedPeople} options={people} />
<TagGroup aria-label="Filter tasks by status" multiple value={selectedStatuses} onValueChange={setSelectedStatuses} options={statuses} />

{/* applied-filters row stays in sync — removing a pill deselects the group item */}
{selectedPeople.map((key) => (
  <Tag key={key} avatarSrc="…" onRemove={() => setSelectedPeople((v) => v.filter((x) => x !== key))}>
    {labelOf(key)}
  </Tag>
))}`;

/* ---------------------------------------------------------------- behavioral: removable vs selectable */

const INTERACTION_OPTIONS = [
  { value: "display", label: "display" },
  { value: "removable", label: "removable" },
  { value: "selectable", label: "selectable" },
] as const;

type Interaction = (typeof INTERACTION_OPTIONS)[number]["value"];

const INTERACTION_NOTE: Record<Interaction, string> = {
  display: "A display Tag is a plain <span> — read-only, no focusable child. Use it to label, not to act.",
  removable: "onRemove renders a trailing close <button> as a SIBLING of the label. Click it, or Tab to it and press Enter/Space to remove the pill.",
  selectable:
    "A selectable pill IS a Base UI Toggle <button>. You can't nest a remove <button> inside another button, so a tag is removable OR selectable — never both. Selection is shown by the persistent mini-checkbox instead of a close X.",
};

function buildInteractionCode(mode: Interaction): string {
  if (mode === "display") {
    return ["<Tag>Design</Tag>", "<Tag dot>Live</Tag>", "<Tag count={8}>Backlog</Tag>"].join("\n");
  }
  if (mode === "removable") {
    return [
      'const [chips, setChips] = React.useState(["Design", "Research", "Product"]);',
      "",
      "{chips.map((c) => (",
      "  <Tag key={c} onRemove={() => setChips((v) => v.filter((x) => x !== c))}>",
      "    {c}",
      "  </Tag>",
      "))}",
    ].join("\n");
  }
  return [
    "const filters = [",
    '  { value: "design", label: "Design" },',
    '  { value: "research", label: "Research" },',
    '  { value: "product", label: "Product" },',
    "];",
    "",
    '<TagGroup aria-label="Selectable interaction demo" multiple value={picked} onValueChange={setPicked} options={filters} />',
  ].join("\n");
}

function RemovableInteractionPlayground() {
  const [mode, setMode] = React.useState<Interaction>("removable");
  const [chips, setChips] = React.useState(["Design", "Research", "Product"]);
  const [picked, setPicked] = React.useState<string[]>(["design"]);

  const preview =
    mode === "display" ? (
      <div className="flex flex-wrap items-center gap-2">
        <Tag>Design</Tag>
        <Tag dot>Live</Tag>
        <Tag count={8}>Backlog</Tag>
      </div>
    ) : mode === "removable" ? (
      <div className="flex flex-wrap items-center gap-2">
        {chips.length > 0 ? (
          chips.map((c) => (
            <Tag key={c} onRemove={() => setChips((v) => v.filter((x) => x !== c))}>
              {c}
            </Tag>
          ))
        ) : (
          <span className="text-sm text-fg-muted">All removed — reset to try again.</span>
        )}
      </div>
    ) : (
      <TagGroup
        aria-label="Selectable interaction demo"
        multiple
        value={picked}
        onValueChange={setPicked}
        options={[
          { value: "design", label: "Design" },
          { value: "research", label: "Research" },
          { value: "product", label: "Product" },
        ]}
      />
    );

  return (
    <StoryPlayground
      title="Removable vs selectable"
      description="Tag has two interactive modes and they can't combine — switch between them to see the affordance change, and why."
      preview={preview}
      controls={
        <>
          <Field label="Interaction">
            <SegmentedControl aria-label="Interaction" value={mode} options={INTERACTION_OPTIONS} onChange={(v) => setMode(v)} />
          </Field>
          {mode === "removable" && chips.length < 3 ? (
            <button
              type="button"
              onClick={() => setChips(["Design", "Research", "Product"])}
              className="rounded-lg border border-border bg-bg px-3 py-2 text-sm font-semibold text-fg-secondary transition-colors hover:bg-bg-muted"
            >
              Reset chips
            </button>
          ) : null}
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-fg-muted">{INTERACTION_NOTE[mode]}</p>
          <CodeBlock code={buildInteractionCode(mode)} />
        </div>
      }
    />
  );
}

/* ---------------------------------------------------------------- behavioral: overflow / quantity */

const KEYWORDS = [
  "react",
  "typescript",
  "tailwind",
  "node",
  "graphql",
  "vite",
  "eslint",
  "prettier",
  "vitest",
  "storybook",
  "docker",
  "figma",
  "redux",
  "next",
] as const;

const COUNT_OPTIONS = [
  { value: "3", label: "3" },
  { value: "6", label: "6" },
  { value: "9", label: "9" },
  { value: "14", label: "14" },
] as const;

const WIDTH_OPTIONS = [
  { value: "narrow", label: "Narrow" },
  { value: "medium", label: "Medium" },
  { value: "wide", label: "Wide" },
] as const;

type Width = (typeof WIDTH_OPTIONS)[number]["value"];

const WIDTH_CLASS: Record<Width, string> = {
  narrow: "max-w-[220px]",
  medium: "max-w-md",
  wide: "max-w-2xl",
};

const OVERFLOW_OPTIONS = [
  { value: "wrap", label: "Wrap" },
  { value: "scroll", label: "Scroll" },
] as const;

type OverflowMode = (typeof OVERFLOW_OPTIONS)[number]["value"];

function buildOverflowCode(count: number, width: Width, behaviour: OverflowMode): string {
  const layout = behaviour === "wrap" ? "flex flex-wrap gap-2" : "flex gap-2 overflow-x-auto";
  const container = `${WIDTH_CLASS[width]} w-full rounded-lg border border-dashed border-border bg-bg p-3 ${layout}`;
  const shown = KEYWORDS.slice(0, count);
  return [
    `const keywords = [${shown.map((k) => `"${k}"`).join(", ")}];`,
    "",
    `<div className="${container}">`,
    "  {keywords.map((t) => (",
    "    <Tag key={t} onRemove={() => {}}>",
    "      {t}",
    "    </Tag>",
    "  ))}",
    "</div>",
  ].join("\n");
}

function OverflowPlayground() {
  const [count, setCount] = React.useState(9);
  const [width, setWidth] = React.useState<Width>("medium");
  const [behaviour, setBehaviour] = React.useState<OverflowMode>("wrap");
  const tags = KEYWORDS.slice(0, count);

  return (
    <StoryPlayground
      title="Overflow & quantity"
      description="Tag pills are never truncated (whitespace-nowrap) — the CONTAINER decides what happens when they run out of room. Compare wrapping onto new lines with a single scrolling row."
      preview={
        <div
          className={cn(
            WIDTH_CLASS[width],
            "w-full rounded-lg border border-dashed border-border bg-bg p-3",
            behaviour === "wrap" ? "flex flex-wrap gap-2" : "flex gap-2 overflow-x-auto"
          )}
        >
          {tags.map((t) => (
            <Tag key={t} onRemove={() => {}}>
              {t}
            </Tag>
          ))}
        </div>
      }
      controls={
        <>
          <ControlSelect label="Tags" value={String(count)} options={COUNT_OPTIONS} onChange={(v) => setCount(Number(v))} />
          <Field label="Container width">
            <SegmentedControl aria-label="Container width" value={width} options={WIDTH_OPTIONS} onChange={(v) => setWidth(v)} />
          </Field>
          <Field label="Overflow">
            <SegmentedControl aria-label="Overflow" value={behaviour} options={OVERFLOW_OPTIONS} onChange={(v) => setBehaviour(v)} />
          </Field>
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-fg-muted">
            {behaviour === "wrap"
              ? "flex-wrap lets the tags flow onto new lines — the container grows taller as more are added."
              : "overflow-x-auto keeps one row and scrolls horizontally — the container height stays fixed."}
          </p>
          <CodeBlock code={buildOverflowCode(count, width, behaviour)} />
        </div>
      }
    />
  );
}

/* ---------------------------------------------------------------- behavioral: long label */

const LABEL_MODE_OPTIONS = [
  { value: "nowrap", label: "nowrap" },
  { value: "truncate", label: "truncate" },
  { value: "wrap", label: "wrap" },
] as const;

type LabelMode = (typeof LABEL_MODE_OPTIONS)[number]["value"];

const LABEL_MODE_NOTE: Record<LabelMode, string> = {
  nowrap: "Default: whitespace-nowrap. The pill grows to fit and overflows a narrow container (kept readable here by a scrolling box) — no wrap, no ellipsis.",
  truncate: "truncate keeps the label on one line and clips it with an … ellipsis at the container's edge — a fixed-height pill for table cells / tight rows.",
  wrap: "wrap lets the label flow onto multiple lines; the leading slot, count, and close X stay vertically centered against the taller pill.",
};

function buildLongLabelCode(mode: LabelMode, label: string, width: Width): string {
  const base = `${WIDTH_CLASS[width]} w-full rounded-lg border border-dashed border-border bg-bg p-3`;
  const container = mode === "nowrap" ? `${base} overflow-x-auto` : base;
  const flag = mode === "wrap" ? " wrap" : mode === "truncate" ? " truncate" : "";
  const cls = mode === "nowrap" ? "" : ' className="max-w-full"';
  return [`<div className="${container}">`, `  <Tag onRemove={() => {}} count={4}${flag}${cls}>`, `    ${label || "…"}`, "  </Tag>", "</div>"].join("\n");
}

function LongLabelPlayground() {
  const [mode, setMode] = React.useState<LabelMode>("truncate");
  const [label, setLabel] = React.useState("supercalifragilisticexpialidocious longest tag label");
  const [width, setWidth] = React.useState<Width>("narrow");

  return (
    <StoryPlayground
      title="Long label — nowrap · truncate · wrap"
      description="By default a Tag is whitespace-nowrap and overflows. For unpredictable text, wrap lets it flow onto multiple lines and truncate clips it with an ellipsis — both need a bounded width (this container provides one)."
      preview={
        <div className={cn(WIDTH_CLASS[width], "w-full rounded-lg border border-dashed border-border bg-bg p-3", mode === "nowrap" && "overflow-x-auto")}>
          {/* An inline-flex pill isn't bounded by a block parent — `max-w-full` gives
              wrap/truncate a width to work against (see the Tag docs). */}
          <Tag onRemove={() => {}} count={4} wrap={mode === "wrap"} truncate={mode === "truncate"} className={mode === "nowrap" ? undefined : "max-w-full"}>
            {label || "…"}
          </Tag>
        </div>
      }
      controls={
        <>
          <Field label="Label mode">
            <SegmentedControl aria-label="Label mode" value={mode} options={LABEL_MODE_OPTIONS} onChange={(v) => setMode(v)} />
          </Field>
          <ControlTextInput label="Label" value={label} onChange={setLabel} />
          <Field label="Container width">
            <SegmentedControl aria-label="Container width" value={width} options={WIDTH_OPTIONS} onChange={(v) => setWidth(v)} />
          </Field>
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-fg-muted">{LABEL_MODE_NOTE[mode]}</p>
          <CodeBlock code={buildLongLabelCode(mode, label, width)} />
        </div>
      }
    />
  );
}

/* ---------------------------------------------------------------- behavioral: empty */

const CATEGORY_OPTIONS = [
  { value: "design", label: "Design" },
  { value: "research", label: "Research", count: 3 },
  { value: "product", label: "Product", dot: true },
  { value: "eng", label: "Engineering", dotColor: "blue" as const, dot: true },
];

function EmptyFilterPlayground() {
  const [selected, setSelected] = React.useState<string[]>([]);
  const applied = CATEGORY_OPTIONS.filter((o) => selected.includes(o.value));

  return (
    <StoryPlayground
      title="Empty state"
      description="Deselect everything and the applied-filters row would collapse to a bare gap — so it falls back to a labelled empty state instead. Toggle the tags to move in and out of empty."
      preview={
        <div className="flex w-full max-w-md flex-col gap-4">
          <TagGroup aria-label="Filter by category" multiple value={selected} onValueChange={setSelected} options={CATEGORY_OPTIONS} />
          <div className="border-t border-border pt-4">
            {applied.length > 0 ? (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-fg-subtle uppercase">Applied</span>
                {applied.map((o) => (
                  <Tag key={o.value} dot={o.dot} dotColor={o.dotColor} onRemove={() => setSelected((v) => v.filter((x) => x !== o.value))}>
                    {o.label}
                  </Tag>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center gap-1 py-4 text-center">
                <FilterX className="size-5 text-fg-quaternary" aria-hidden="true" />
                <p className="text-sm font-medium text-fg">No filters applied</p>
                <p className="text-xs text-fg-muted">Pick a tag above to narrow the list.</p>
              </div>
            )}
          </div>
        </div>
      }
      controls={
        <>
          <button
            type="button"
            onClick={() => setSelected(CATEGORY_OPTIONS.map((o) => o.value))}
            className="rounded-lg border border-border bg-bg px-3 py-2 text-sm font-semibold text-fg-secondary transition-colors hover:bg-bg-muted"
          >
            Select all
          </button>
          <button
            type="button"
            onClick={() => setSelected([])}
            disabled={selected.length === 0}
            className="rounded-lg border border-border bg-bg px-3 py-2 text-sm font-semibold text-fg-secondary transition-colors hover:bg-bg-muted disabled:cursor-not-allowed disabled:opacity-50"
          >
            Clear all
          </button>
        </>
      }
      footer={
        <p className="text-sm text-fg-muted">
          Removing the last chip returns to the empty state — the removable Tags and the TagGroup selection share one source of truth.
        </p>
      }
    />
  );
}

/* ---------------------------------------------------------------- family: TagGroup */

const FILTER_OPTIONS = [
  { value: "design", label: "Design" },
  { value: "research", label: "Research", count: 3 },
  { value: "product", label: "Product", dot: true },
  { value: "olivia", label: "Olivia", avatarSrc: AVATAR, avatarAlt: "Olivia Rhye" },
];

type GroupCfg = {
  size: TagSize;
  multiple: boolean;
  showCheck: boolean;
  loopFocus: boolean;
  disabled: boolean;
};

function buildGroupCode(c: GroupCfg): string {
  const attrs = [
    c.size !== "md" ? `size="${c.size}"` : "",
    c.multiple ? "" : "multiple={false}",
    c.showCheck ? "" : "showCheck={false}",
    c.loopFocus ? "" : "loopFocus={false}",
    c.disabled ? "disabled" : "",
  ]
    .filter(Boolean)
    .join(" ");
  const head = attrs ? ` ${attrs}` : "";
  return [
    "const filters = [",
    '  { value: "design", label: "Design" },',
    '  { value: "research", label: "Research", count: 3 },',
    '  { value: "product", label: "Product", dot: true },',
    '  { value: "olivia", label: "Olivia", avatarSrc: "…", avatarAlt: "Olivia Rhye" },',
    "];",
    "",
    `<TagGroup aria-label="Filters"${head} value={selected} onValueChange={setSelected} options={filters} />`,
  ].join("\n");
}

function GroupPlayground() {
  const [cfg, setCfg] = React.useState<GroupCfg>({
    size: "md",
    multiple: true,
    showCheck: true,
    loopFocus: true,
    disabled: false,
  });
  const [selected, setSelected] = React.useState<string[]>(["design"]);
  function set<K extends keyof GroupCfg>(key: K, value: GroupCfg[K]) {
    setCfg((c) => ({ ...c, [key]: value }));
  }

  // Switching to single-select while several tags are picked would leave the group
  // in a state single mode can't represent (every pill pressed, so a click only ever
  // tries to reach an empty selection — which is disallowed — and nothing moves).
  // Collapse the selection to one when `multiple` turns off.
  const setMultiple = (v: boolean) => {
    set("multiple", v);
    if (!v) setSelected((sel) => (sel.length > 1 ? sel.slice(0, 1) : sel));
  };

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h3 className="text-lg font-semibold text-fg">Tag group playground</h3>
        <p className="text-sm text-fg-muted">
          The selectable sibling: a data-first group of toggle pills. Arrow keys move focus; Space/Enter toggles; every pill carries a persistent mini checkbox.
        </p>
      </div>

      <div className="grid gap-6 rounded-xl border border-border bg-bg-subtle p-6 sm:grid-cols-[minmax(0,1fr)_280px]">
        <div className="flex min-h-[160px] items-center justify-center rounded-lg border border-border bg-bg p-6">
          <TagGroup
            aria-label="Filters"
            size={cfg.size}
            multiple={cfg.multiple}
            showCheck={cfg.showCheck}
            loopFocus={cfg.loopFocus}
            disabled={cfg.disabled}
            value={selected}
            onValueChange={setSelected}
            options={FILTER_OPTIONS}
          />
        </div>

        <ControlPanel>
          <Field label="Size">
            <SegmentedControl aria-label="Size" value={cfg.size} options={SIZE_OPTIONS} onChange={(v) => set("size", v)} />
          </Field>
          <ControlToggle label="Multiple" checked={cfg.multiple} onChange={setMultiple} />
          <ControlToggle label="Check" checked={cfg.showCheck} onChange={(v) => set("showCheck", v)} />
          <ControlToggle label="Loop focus" checked={cfg.loopFocus} onChange={(v) => set("loopFocus", v)} />
          <ControlToggle label="Disabled" checked={cfg.disabled} onChange={(v) => set("disabled", v)} />
        </ControlPanel>
      </div>

      <CodeBlock code={buildGroupCode(cfg)} />
    </section>
  );
}

/* ---------------------------------------------------------------- reference helpers */

/** A small controlled data-first selectable group reused across the reference. */
function SelectableExample(props: { size?: TagSize; multiple?: boolean; disabled?: boolean; showCheck?: boolean; initial?: string[] }) {
  const { size = "md", multiple = true, disabled, showCheck = true, initial = ["design"] } = props;
  const [value, setValue] = React.useState<string[]>(initial);
  return (
    <TagGroup
      aria-label="Filters"
      size={size}
      multiple={multiple}
      showCheck={showCheck}
      disabled={disabled}
      value={value}
      onValueChange={setValue}
      options={FILTER_OPTIONS}
    />
  );
}

const SELECTABLE_CODE = `const filters = [
  { value: "design", label: "Design" },
  { value: "research", label: "Research", count: 3 },
  { value: "product", label: "Product", dot: true },
  { value: "olivia", label: "Olivia", avatarSrc: "…", avatarAlt: "Olivia Rhye" },
];

<TagGroup aria-label="Filters" value={selected} onValueChange={setSelected} options={filters} />`;

/* ---------------------------------------------------------------- page */

export function TagPage() {
  return (
    <div className="flex flex-col gap-12">
      <PageHeader
        title="Tag"
        description="A neutral pill for labels, keywords, and filters. Display or removable via Tag; selectable (roving focus + aria-pressed + a persistent mini checkbox) via TagGroup. For semantic color, use Badge."
        importLine={'import { Tag, TagGroup } from "jenosizeui"'}
      />

      {/* ============================ KITCHEN-SINK PLAYGROUND ============================ */}
      <TagPlayground />

      {/* ================================= STORIES ====================================== */}
      <Category title="Stories" description="Tag doing real work — the contexts it actually ships in, and how it behaves when the data gets messy." />

      <ExampleBlock
        hero
        title="At a glance"
        description="The distinct looks in one row: a plain label, a removable pill, a leading avatar with a count, a status dot, and a selectable filter group."
      >
        <Tag>Label</Tag>
        <Tag onRemove={() => {}}>react</Tag>
        <Tag avatarSrc={AVATAR} avatarAlt="Olivia Rhye" count={5}>
          Olivia
        </Tag>
        <Tag dot count={12}>
          Live
        </Tag>
        <TagGroup
          aria-label="Categories"
          defaultValue={["design"]}
          options={[
            { value: "design", label: "Design" },
            { value: "research", label: "Research" },
          ]}
        />
      </ExampleBlock>

      <ExampleBlock
        title="Recipients field"
        description="Removable Tags with leading avatars as recipient chips inside a composer — remove one with the close X, or Tab to it and press Enter. Clear them all to reset."
        code={RECIPIENTS_CODE}
      >
        <RecipientsField />
      </ExampleBlock>

      <ExampleBlock
        hero
        title="Team filter bar"
        description="A project-board filter strip, data-first: two controlled TagGroups (assignees with avatars + counts + a per-item disabled teammate on leave; statuses with dots) drive a live result count and a synced applied-filters row of removable Tags — removing a pill deselects the group item."
        code={TEAM_FILTER_CODE}
      >
        <TeamFilterBar />
      </ExampleBlock>

      {/* ============================ BEHAVIORAL (the rubric) =========================== */}
      <Category
        title="Under real-world conditions"
        description="The behaviours a variant grid never shows: the two interaction modes, overflow, an unbounded label, and an empty selection."
      />

      <RemovableInteractionPlayground />
      <OverflowPlayground />
      <LongLabelPlayground />
      <EmptyFilterPlayground />

      {/* ============================== THE FAMILY ====================================== */}
      <Category title="The Tag family" description="TagGroup — the selectable sibling — with its own fully-configurable playground." />

      <GroupPlayground />

      <ExampleBlock
        title="Selectable — single"
        description="multiple={false} keeps exactly one tag pressed — clicking the pressed tag keeps it selected (an empty selection is disallowed, per UUI)."
        code={`<TagGroup aria-label="Filters" multiple={false} value={selected} onValueChange={setSelected} options={filters} />`}
      >
        <SelectableExample multiple={false} initial={["research"]} />
      </ExampleBlock>

      <ExampleBlock
        title="Selectable — uncontrolled"
        description="Skip value/onValueChange and seed the selection with defaultValue — the group manages its own state."
        code={`<TagGroup aria-label="Filters" defaultValue={["design"]} options={filters} />`}
      >
        <TagGroup aria-label="Filters (uncontrolled)" defaultValue={["design"]} options={FILTER_OPTIONS} />
      </ExampleBlock>

      <ExampleBlock
        title="Selectable — compound escape hatch"
        description="When items need custom composition, drop to TagGroup.Item children (prefer options for plain value + label + metadata)."
        code={`<TagGroup aria-label="Filters" defaultValue={["design"]}>
  <TagGroup.Item value="design">Design</TagGroup.Item>
  <TagGroup.Item value="research" count={3}>Research</TagGroup.Item>
  <TagGroup.Item value="product" dot>Product</TagGroup.Item>
</TagGroup>`}
      >
        <TagGroup aria-label="Filters (compound)" defaultValue={["design"]}>
          <TagGroup.Item value="design">Design</TagGroup.Item>
          <TagGroup.Item value="research" count={3}>
            Research
          </TagGroup.Item>
          <TagGroup.Item value="product" dot>
            Product
          </TagGroup.Item>
        </TagGroup>
      </ExampleBlock>

      {/* =============================== REFERENCE ====================================== */}
      <Category
        title="Reference"
        description="The exhaustive matrix — every size, leading slot, color, and state. Coverage lives here so the stories above can stay focused."
      />

      <ExampleBlock
        title="Sizes"
        description="A read-only pill in three sizes: sm · md (default) · lg."
        code={`{["sm", "md", "lg"].map((size) => (
  <Tag key={size} size={size}>Label</Tag>
))}`}
      >
        {SIZES.map((s) => (
          <Tag key={s} size={s}>
            Label
          </Tag>
        ))}
      </ExampleBlock>

      <ExampleBlock
        title="Leading slots"
        description="A 16px leading avatar (avatarAlt names it for assistive tech; a broken image falls back to a user glyph), or a leading dot — success by default, recolorable via the constrained dotColor union."
      >
        <div className="flex w-full flex-col gap-4">
          <div className="flex flex-wrap items-end gap-4">
            {SIZES.map((s) => (
              <Tag key={s} size={s} avatarSrc={AVATAR} avatarAlt="Olivia Rhye">
                Olivia
              </Tag>
            ))}
            <Tag avatarSrc="https://invalid.example/broken.jpg" avatarAlt="Broken avatar">
              Fallback
            </Tag>
          </div>
          <div className="flex flex-wrap items-end gap-4">
            {SIZES.map((s) => (
              <Tag key={s} size={s} dot>
                Online
              </Tag>
            ))}
          </div>
          <div className="flex flex-wrap items-end gap-4">
            {DOT_COLORS.map((c) => (
              <Tag key={c} dot dotColor={c}>
                {c}
              </Tag>
            ))}
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock title="Count" description="A trailing count badge, with and without a leading slot — the badge stretches for large numbers.">
        {SIZES.map((s) => (
          <Tag key={s} size={s} count={8}>
            Label
          </Tag>
        ))}
        <Tag dot count={12}>
          Live
        </Tag>
        <Tag avatarSrc={AVATAR} count={5}>
          Olivia
        </Tag>
        <Tag count={120}>Backlog</Tag>
      </ExampleBlock>

      <ExampleBlock
        title="Removable"
        description="Set onRemove to render a trailing close button (hover washes it; Tab + Enter works). The accessible name defaults to “Remove <label>” — override it with removeLabel, e.g. removeLabel=“Remove filter react” on the last pill."
      >
        {SIZES.map((s) => (
          <Tag key={s} size={s} onRemove={() => {}}>
            react
          </Tag>
        ))}
        <Tag avatarSrc={AVATAR} onRemove={() => {}}>
          Olivia
        </Tag>
        <Tag count={3} onRemove={() => {}}>
          typescript
        </Tag>
        <Tag onRemove={() => {}} removeLabel="Remove filter react">
          react (custom label)
        </Tag>
      </ExampleBlock>

      <ExampleBlock
        title="Selectable — data-first options"
        description="Pass options to TagGroup (the canonical API): a group of toggles, multi-select by default. Arrow keys move focus; Space/Enter toggles; every pill carries a persistent mini checkbox that fills when selected."
        code={SELECTABLE_CODE}
      >
        <SelectableExample />
      </ExampleBlock>

      <ExampleBlock title="Selectable — sizes" description="Selectable groups honor the size axis (the mini checkbox scales too: 14 · 16 · 18px).">
        <div className="flex flex-col gap-4">
          {SIZES.map((s) => (
            <SelectableExample key={s} size={s} />
          ))}
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="States"
        description="Tab into the groups to see the 2px focus ring on the pill and on the close X. Disabled dims only the mini checkbox — the pill keeps full color and gains cursor-not-allowed (per UUI). Rows: focus targets · disabled group · one disabled item in a live group · disabled display/removable · showCheck={false} house tint fallback."
      >
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-end gap-4">
            <SelectableExample initial={["design"]} />
            <Tag onRemove={() => {}}>focus the X</Tag>
          </div>
          <SelectableExample disabled initial={["design"]} />
          <TagGroup
            aria-label="Filters with a disabled item"
            defaultValue={["design"]}
            options={[
              { value: "design", label: "Design" },
              { value: "research", label: "Research" },
              { value: "archived", label: "Archived", disabled: true },
            ]}
          />
          <div className="flex flex-wrap items-end gap-4">
            <Tag disabled>Display</Tag>
            <Tag disabled onRemove={() => {}}>
              Removable
            </Tag>
            <Tag disabled dot count={4}>
              Slots
            </Tag>
          </div>
          <SelectableExample showCheck={false} initial={["design", "product"]} />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Tab order"
        description="removeExcludeFromTabOrder takes the close buttons out of the tab order — used when a parent (e.g. TagInput) drives removal via Backspace instead."
      >
        <div className="flex flex-wrap gap-2">
          {["skipped", "by", "tab"].map((t) => (
            <Tag key={t} onRemove={() => {}} removeExcludeFromTabOrder>
              {t}
            </Tag>
          ))}
        </div>
      </ExampleBlock>
    </div>
  );
}
