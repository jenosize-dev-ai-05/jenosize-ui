import * as React from "react";

import { Card, Avatar, Badge, Indicator, Tag, TagGroup, cn, type IndicatorColor, type OverflowMode, type TagSize } from "../../src";
import { FunnelPlusIcon } from "../../src/entries/icons";
import { Category } from "../ui/Category";
import { CodeBlock } from "../ui/CodeBlock";
import { ControlPanel } from "../ui/controls/ControlPanel";
import { ControlSelect } from "../ui/controls/ControlSelect";
import { ControlTextInput } from "../ui/controls/ControlTextInput";
import { ControlToggle } from "../ui/controls/ControlToggle";
import { Field } from "../ui/controls/Field";
import { SegmentedControl } from "../ui/controls/SegmentedControl";
import { ExampleBlock } from "../ui/ExampleBlock";
import { LabelsBlock } from "../ui/LabelsBlock";
import { PageHeader } from "../ui/PageHeader";
import { StoryPlayground as StoryPlaygroundBase } from "../ui/StoryPlayground";

/** This page's stage geometry, bound once so every story below stays consistent. */
function StoryPlayground({ stageClassName, ...props }: React.ComponentProps<typeof StoryPlaygroundBase>) {
  return <StoryPlaygroundBase stageClassName={cn("min-h-[200px]", stageClassName)} {...props} />;
}

/* ---------------------------------------------------------------- shared data */

const photo = (img: number) => `https://i.pravatar.cc/150?img=${img}`;

/** The count chip does NOT scale with its host — a `seamless` Badge only inherits the pill's COLOR.
 *  So the caller steps it: a tag is text-xs at sm/md and text-sm at lg, and Badge `sm`/`md` match. */
const countSize = (tag: TagSize) => (tag === "lg" ? "md" : "sm");

const AVATAR = photo(12);
const AVATAR_2 = photo(5);
const AVATAR_3 = photo(33);

const SIZES = ["sm", "md", "lg"] as const;

const DOT_COLORS = ["neutral", "brand", "success", "warning", "error", "info"] as const;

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

/* Shared shell so every story reads as ONE thing: a live preview + the controls that
 * drive it (+ an optional note/code). Mirrors AvatarPage's StoryPlayground. */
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
  color: IndicatorColor;
  count: boolean;
  disabled: boolean;
  label: string;
};

function buildCode(c: Cfg): string {
  const size = c.size !== "md" ? ` size="${c.size}"` : "";
  const lead =
    c.leading === "avatar"
      ? ' leading={<Avatar size="xxs" src="…" name="Olivia Rhye" alt="" />}'
      : c.leading === "dot"
        ? ` leading={<Indicator size="sm" color="${c.color}" />}`
        : "";
  const count = c.count ? ` trailing={<Badge seamless size="${countSize(c.size)}">8</Badge>}` : "";
  const remove = c.mode === "removable" ? " onRemove={() => {}}" : "";
  const disabled = c.disabled ? " disabled" : "";
  return `<Tag${size}${lead}${count}${remove}${disabled}>${c.label}</Tag>`;
}

function TagPlayground() {
  const [cfg, setCfg] = React.useState<Cfg>({
    mode: "removable",
    size: "md",
    leading: "none",
    color: "success",
    count: false,
    disabled: false,
    label: "Label",
  });
  function set<K extends keyof Cfg>(key: K, value: Cfg[K]) {
    setCfg((c) => ({ ...c, [key]: value }));
  }

  const leadingNode =
    cfg.leading === "avatar" ? (
      <Avatar size="xxs" src={AVATAR} name="Olivia Rhye" />
    ) : cfg.leading === "dot" ? (
      <Indicator size="sm" color={cfg.color} />
    ) : undefined;
  const trailingNode = cfg.count ? (
    <Badge seamless size={countSize(cfg.size)}>
      8
    </Badge>
  ) : undefined;

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h3 className="text-lg font-semibold text-primary">Tag playground</h3>
        <p className="text-sm text-tertiary">
          Configure one Tag — a display or removable pill — and copy the code. (Selectable pills live in the TagGroup playground below.)
        </p>
      </div>

      <Card variant="outlined" padding="lg" className="grid gap-6 sm:grid-cols-[minmax(0,1fr)_280px]">
        <Card variant="outlined" padding="lg" className="flex min-h-[160px] items-center justify-center">
          <Tag size={cfg.size} leading={leadingNode} trailing={trailingNode} disabled={cfg.disabled} onRemove={cfg.mode === "removable" ? () => {} : undefined}>
            {cfg.label}
          </Tag>
        </Card>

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
          {cfg.leading === "dot" ? <ControlSelect label="Dot color" value={cfg.color} options={DOT_COLORS} onChange={(v) => set("color", v)} /> : null}
          <ControlTextInput label="Label" value={cfg.label} onChange={(v) => set("label", v)} />
          <ControlToggle label="Count" checked={cfg.count} onChange={(v) => set("count", v)} />
          <ControlToggle label="Disabled" checked={cfg.disabled} onChange={(v) => set("disabled", v)} />
        </ControlPanel>
      </Card>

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
      <span className="text-sm font-medium text-primary">To</span>
      {/* surface-ok: NOT a <Card> — this mimics a FIELD SHELL, which layers a resting `border`
          UNDER a transparent ring that turns brand on focus. Card's edge is itself a `ring`, so the
          two collapse and tailwind-merge drops the resting edge entirely. */}
      <div className="flex min-h-11 flex-wrap items-center gap-2 rounded-lg border border-secondary bg-primary px-2.5 py-2 ring-1 ring-transparent focus-within:ring-brand">
        {to.map((r) => (
          <Tag
            key={r.value}
            leading={<Avatar size="xxs" src={r.src} name={r.label} alt="" />}
            onRemove={() => setTo((v) => v.filter((x) => x.value !== r.value))}
          >
            {r.label}
          </Tag>
        ))}
        <span className="px-1 text-sm text-tertiary">{to.length > 0 ? "Add another…" : "Add a recipient…"}</span>
      </div>
      {to.length === 0 ? (
        <button type="button" onClick={() => setTo(RECIPIENTS)} className="self-start text-sm font-medium text-brand-secondary hover:underline">
          Reset recipients
        </button>
      ) : null}
    </div>
  );
}

const RECIPIENTS_CODE = `const [to, setTo] = React.useState(recipients);

<div className="flex flex-wrap gap-2 rounded-lg border border-secondary …">
  {to.map((r) => (
    <Tag key={r.value} leading={<Avatar size="xxs" src={r.src} name={r.label} alt="" />} onRemove={() => setTo((v) => v.filter((x) => x.value !== r.value))}>
      {r.label}
    </Tag>
  ))}
  <span className="text-sm text-tertiary">Add a recipient…</span>
</div>`;

/* ---------------------------------------------------------------- story: filter bar (killer demo) */

// Raw data still carries the numbers + avatar/color metadata that the derived
// options + the applied-filters row + the result count all read from.
const PEOPLE_DATA = [
  { value: "olivia", label: "Olivia Rhye", avatarSrc: AVATAR, avatarAlt: "Olivia Rhye", count: 12 },
  { value: "amelia", label: "Amelia Wong", avatarSrc: AVATAR_2, avatarAlt: "Amelia Wong", count: 8 },
  { value: "noah", label: "Noah Pierre", avatarSrc: AVATAR_3, avatarAlt: "Noah Pierre", count: 3, disabled: true }, // on leave
];

const STATUS_DATA = [
  { value: "live", label: "Live", color: "success" as const, count: 24 },
  { value: "draft", label: "Draft", color: "neutral" as const, count: 41 },
];

const PEOPLE_OPTIONS = PEOPLE_DATA.map((p) => ({
  value: p.value,
  label: p.label,
  disabled: p.disabled,
  leading: <Avatar size="xxs" src={p.avatarSrc} name={p.avatarAlt} alt="" />,
  trailing: (
    <Badge seamless size="sm">
      {p.count}
    </Badge>
  ),
}));

const STATUS_OPTIONS = STATUS_DATA.map((s) => ({
  value: s.value,
  label: s.label,
  leading: <Indicator size="sm" color={s.color} />,
  trailing: (
    <Badge seamless size="sm">
      {s.count}
    </Badge>
  ),
}));

const TOTAL_TASKS = 88;

function TeamFilterBar() {
  const [people, setPeople] = React.useState<string[]>(["olivia", "amelia"]);
  const [statuses, setStatuses] = React.useState<string[]>(["live"]);

  const shown =
    PEOPLE_DATA.filter((p) => people.includes(p.value)).reduce((n, p) => n + p.count, 0) +
    STATUS_DATA.filter((s) => statuses.includes(s.value)).reduce((n, s) => n + s.count, 0);

  const applied: Array<{ value: string; label: string; leading?: React.ReactNode; onRemove: () => void }> = [
    ...PEOPLE_DATA.filter((p) => people.includes(p.value)).map((p) => ({
      value: p.value,
      label: p.label,
      leading: <Avatar size="xxs" src={p.avatarSrc} name={p.avatarAlt} alt="" />,
      onRemove: () => setPeople((v) => v.filter((x) => x !== p.value)),
    })),
    ...STATUS_DATA.filter((s) => statuses.includes(s.value)).map((s) => ({
      value: s.value,
      label: s.label,
      leading: <Indicator size="sm" color={s.color} />,
      onRemove: () => setStatuses((v) => v.filter((x) => x !== s.value)),
    })),
  ];

  return (
    <div className="flex w-full max-w-2xl flex-col gap-4">
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <span className="text-sm font-medium text-tertiary">Assignee</span>
          <TagGroup aria-label="Filter tasks by assignee" multiple value={people} onValueChange={setPeople} options={PEOPLE_OPTIONS} />
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <span className="text-sm font-medium text-tertiary">Status</span>
          <TagGroup aria-label="Filter tasks by status" multiple value={statuses} onValueChange={setStatuses} options={STATUS_OPTIONS} />
        </div>
      </div>

      <p className="text-sm text-tertiary">
        Showing <span className="font-medium text-primary">{Math.min(shown, TOTAL_TASKS)}</span> of {TOTAL_TASKS} tasks
      </p>

      {applied.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2 border-t border-secondary pt-3">
          <span className="text-xs font-medium text-quaternary uppercase">Applied</span>
          {applied.map((f) => (
            <Tag key={f.value} leading={f.leading} onRemove={f.onRemove}>
              {f.label}
            </Tag>
          ))}
        </div>
      ) : null}
    </div>
  );
}

const TEAM_FILTER_CODE = `const people = [
  { value: "olivia", label: "Olivia Rhye", leading: <Avatar size="xxs" src="…" name="Olivia Rhye" alt="" />, trailing: <Badge seamless size="sm">12</Badge> },
  { value: "amelia", label: "Amelia Wong", leading: <Avatar size="xxs" src="…" name="Amelia Wong" alt="" />, trailing: <Badge seamless size="sm">8</Badge> },
  { value: "noah",   label: "Noah Pierre", leading: <Avatar size="xxs" src="…" name="Noah Pierre" alt="" />, trailing: <Badge seamless size="sm">3</Badge>, disabled: true }, // on leave
];
const statuses = [
  { value: "live",  label: "Live",  leading: <Indicator size="sm" color="success" />, trailing: <Badge seamless size="sm">24</Badge> },
  { value: "draft", label: "Draft", leading: <Indicator size="sm" color="neutral" />, trailing: <Badge seamless size="sm">41</Badge> },
];

<TagGroup aria-label="Filter tasks by assignee" multiple value={selectedPeople} onValueChange={setSelectedPeople} options={people} />
<TagGroup aria-label="Filter tasks by status" multiple value={selectedStatuses} onValueChange={setSelectedStatuses} options={statuses} />

{/* applied-filters row stays in sync — removing a pill deselects the group item */}
{selectedPeople.map((key) => (
  <Tag key={key} leading={<Avatar size="xxs" src="…" name={labelOf(key)} alt="" />} onRemove={() => setSelectedPeople((v) => v.filter((x) => x !== key))}>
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

/** The selectable-interaction story's rows, hoisted so the preview and the shown snippet render from
 *  ONE source. `as const` is not decoration: it is what gives `TagGroup`'s `value`/`onValueChange`
 *  their narrow union (`"design" | "research" | "product"`) instead of `string` — see
 *  docs/type-safety-policy.md. (The family playground below has its own richer `filterOptions`.) */
const SELECTABLE_OPTIONS = [
  { value: "design", label: "Design" },
  { value: "research", label: "Research" },
  { value: "product", label: "Product" },
] as const;

type SelectableValue = (typeof SELECTABLE_OPTIONS)[number]["value"];

function buildInteractionCode(mode: Interaction): string {
  if (mode === "display") {
    return [
      "<Tag>Design</Tag>",
      '<Tag leading={<Indicator size="sm" color="success" />}>Live</Tag>',
      `<Tag trailing={<Badge seamless size="sm">8</Badge>}>Backlog</Tag>`,
    ].join("\n");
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
  const [picked, setPicked] = React.useState<SelectableValue[]>(["design"]);

  const preview =
    mode === "display" ? (
      <div className="flex flex-wrap items-center gap-2">
        <Tag>Design</Tag>
        <Tag leading={<Indicator size="sm" color="success" />}>Live</Tag>
        <Tag
          trailing={
            <Badge seamless size="sm">
              8
            </Badge>
          }
        >
          Backlog
        </Tag>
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
          <span className="text-sm text-tertiary">All removed — reset to try again.</span>
        )}
      </div>
    ) : (
      <TagGroup aria-label="Selectable interaction demo" multiple value={picked} onValueChange={setPicked} options={SELECTABLE_OPTIONS} />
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
              className="rounded-lg border border-secondary bg-primary px-3 py-2 text-sm font-semibold text-secondary transition-colors hover:bg-tertiary"
            >
              Reset chips
            </button>
          ) : null}
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-tertiary">{INTERACTION_NOTE[mode]}</p>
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

/** How the ROW of pills handles too many of them — distinct from the library's per-label
 *  `OverflowMode` (`visible`/`truncate`/`wrap`), which is about one pill's own text. */
type RowOverflow = (typeof OVERFLOW_OPTIONS)[number]["value"];

function buildOverflowCode(count: number, width: Width, behaviour: RowOverflow): string {
  const layout = behaviour === "wrap" ? "flex flex-wrap gap-2" : "flex gap-2 overflow-x-auto";
  const container = `${WIDTH_CLASS[width]} w-full rounded-lg border border-dashed border-secondary bg-primary p-3 ${layout}`;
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
  const [behaviour, setBehaviour] = React.useState<RowOverflow>("wrap");
  const tags = KEYWORDS.slice(0, count);

  return (
    <StoryPlayground
      title="Overflow & quantity"
      description="By DEFAULT a Tag pill is whitespace-nowrap and is not truncated — the CONTAINER decides what happens when they run out of room. Compare wrapping onto new lines with a single scrolling row (the next story covers the opt-in wrap / truncate props)."
      preview={
        <div
          className={cn(
            WIDTH_CLASS[width],
            "w-full rounded-lg border border-dashed border-secondary bg-primary p-3",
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
          <p className="text-sm text-tertiary">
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
  { value: "visible", label: "visible" },
  { value: "truncate", label: "truncate" },
  { value: "wrap", label: "wrap" },
] as const;

type LabelMode = OverflowMode;

const LABEL_MODE_NOTE: Record<LabelMode, string> = {
  visible:
    'Default: overflow="visible" keeps whitespace-nowrap. The pill grows to fit and overflows a narrow container (kept readable here by a scrolling box) — no wrap, no ellipsis.',
  truncate:
    'overflow="truncate" keeps the label on one line and clips it with an … ellipsis at the container\'s edge — a fixed-height pill for table cells / tight rows.',
  wrap: 'overflow="wrap" lets the label flow onto multiple lines; the leading slot, count, and close X stay vertically centered against the taller pill.',
};

function buildLongLabelCode(mode: LabelMode, label: string, width: Width): string {
  const base = `${WIDTH_CLASS[width]} w-full rounded-lg border border-dashed border-secondary bg-primary p-3`;
  const container = mode === "visible" ? `${base} overflow-x-auto` : base;
  const flag = mode === "visible" ? "" : ` overflow="${mode}"`;
  const cls = mode === "visible" ? "" : ' className="max-w-full"';
  return [
    `<div className="${container}">`,
    `  <Tag onRemove={() => {}} trailing={<Badge seamless size="sm">4</Badge>}${flag}${cls}>`,
    `    ${label || "…"}`,
    "  </Tag>",
    "</div>",
  ].join("\n");
}

function LongLabelPlayground() {
  const [mode, setMode] = React.useState<LabelMode>("truncate");
  const [label, setLabel] = React.useState("supercalifragilisticexpialidocious longest tag label");
  const [width, setWidth] = React.useState<Width>("narrow");

  return (
    <StoryPlayground
      title="Long label — visible · truncate · wrap"
      description="A Tag's `overflow` defaults to `visible` — whitespace-nowrap, so it overflows. For unpredictable text, `wrap` lets it flow onto multiple lines and `truncate` clips it with an ellipsis — both need a bounded width (this container provides one)."
      preview={
        <div
          className={cn(WIDTH_CLASS[width], "w-full rounded-lg border border-dashed border-secondary bg-primary p-3", mode === "visible" && "overflow-x-auto")}
        >
          {/* An inline-flex pill isn't bounded by a block parent — `max-w-full` gives
              wrap/truncate a width to work against (see the Tag docs). */}
          <Tag
            onRemove={() => {}}
            trailing={
              <Badge seamless size="sm">
                4
              </Badge>
            }
            overflow={mode}
            className={mode === "visible" ? undefined : "max-w-full"}
          >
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
          <p className="text-sm text-tertiary">{LABEL_MODE_NOTE[mode]}</p>
          <CodeBlock code={buildLongLabelCode(mode, label, width)} />
        </div>
      }
    />
  );
}

/* ---------------------------------------------------------------- behavioral: empty */

const CATEGORY_OPTIONS = [
  { value: "design", label: "Design" },
  {
    value: "research",
    label: "Research",
    trailing: (
      <Badge seamless size="sm">
        3
      </Badge>
    ),
  },
  { value: "product", label: "Product", leading: <Indicator size="sm" color="success" /> },
  { value: "eng", label: "Engineering", leading: <Indicator size="sm" color="info" /> },
];

/** Serialised from the SAME `CATEGORY_OPTIONS` the preview renders from — inlined so the
 *  snippet stands on its own (no page-local const). */
const EMPTY_FILTER_CODE = `const categories = [
  { value: "design", label: "Design" },
  { value: "research", label: "Research", trailing: <Badge seamless size="sm">3</Badge> },
  { value: "product", label: "Product", leading: <Indicator size="sm" color="success" /> },
  { value: "eng", label: "Engineering", leading: <Indicator size="sm" color="info" /> },
];

const [selected, setSelected] = React.useState<string[]>([]);
const applied = categories.filter((o) => selected.includes(o.value));

<TagGroup aria-label="Filter by category" multiple value={selected} onValueChange={setSelected} options={categories} />

{applied.length > 0 ? (
  /* applied row — a removable Tag per selected category, same source of truth */
  <div className="flex flex-wrap items-center gap-2">
    <span className="text-xs font-medium text-quaternary uppercase">Applied</span>
    {applied.map((o) => (
      <Tag key={o.value} leading={o.leading} onRemove={() => setSelected((v) => v.filter((x) => x !== o.value))}>
        {o.label}
      </Tag>
    ))}
  </div>
) : (
  /* empty fallback — a labelled state instead of a bare gap */
  <div className="flex flex-col items-center gap-1 py-4 text-center">
    <FunnelPlusIcon className="size-5 text-fg-quaternary" aria-hidden="true" />
    <p className="text-sm font-medium text-primary">No filters applied</p>
    <p className="text-xs text-tertiary">Pick a tag above to narrow the list.</p>
  </div>
)}`;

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
          <div className="border-t border-secondary pt-4">
            {applied.length > 0 ? (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-quaternary uppercase">Applied</span>
                {applied.map((o) => (
                  <Tag key={o.value} leading={o.leading} onRemove={() => setSelected((v) => v.filter((x) => x !== o.value))}>
                    {o.label}
                  </Tag>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center gap-1 py-4 text-center">
                <FunnelPlusIcon className="size-5 text-fg-quaternary" aria-hidden="true" />
                <p className="text-sm font-medium text-primary">No filters applied</p>
                <p className="text-xs text-tertiary">Pick a tag above to narrow the list.</p>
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
            className="rounded-lg border border-secondary bg-primary px-3 py-2 text-sm font-semibold text-secondary transition-colors hover:bg-tertiary"
          >
            Select all
          </button>
          <button
            type="button"
            onClick={() => setSelected([])}
            disabled={selected.length === 0}
            className="rounded-lg border border-secondary bg-primary px-3 py-2 text-sm font-semibold text-secondary transition-colors hover:bg-tertiary disabled:cursor-not-allowed disabled:opacity-50"
          >
            Clear all
          </button>
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-tertiary">
            Removing the last chip returns to the empty state — the removable Tags and the TagGroup selection share one source of truth.
          </p>
          <CodeBlock code={EMPTY_FILTER_CODE} />
        </div>
      }
    />
  );
}

/* ---------------------------------------------------------------- family: TagGroup */

/** A factory, not a const, because of `countSize`: a `seamless` chip inherits the pill's COLOR but
 *  not its size, so a group rendered at `lg` must step its own count chip. Held as a const, the
 *  `sm` chip leaked into the `lg` rows of the sizes block below. */
const filterOptions = (size: TagSize = "md") => [
  { value: "design", label: "Design" },
  {
    value: "research",
    label: "Research",
    trailing: (
      <Badge seamless size={countSize(size)}>
        3
      </Badge>
    ),
  },
  { value: "product", label: "Product", leading: <Indicator size="sm" color="success" /> },
  { value: "olivia", label: "Olivia", leading: <Avatar size="xxs" src={AVATAR} name="Olivia Rhye" alt="" /> },
];

/** The family playground's data: `filterOptions` plus one deliberately long label whose
 *  per-option `className` supplies the bounded width `wrap` / `truncate` need to act on. */
const groupOptions = (size: TagSize = "md") => [
  ...filterOptions(size),
  { value: "platform", label: "Platform & developer experience", className: "max-w-[200px]" },
];

type GroupCfg = {
  size: TagSize;
  multiple: boolean;
  showCheck: boolean;
  loopFocus: boolean;
  disabled: boolean;
  labelMode: LabelMode;
};

function buildGroupCode(c: GroupCfg): string {
  const attrs = [
    c.size !== "md" ? `size="${c.size}"` : "",
    c.multiple ? "" : "multiple={false}",
    c.showCheck ? "" : "showCheck={false}",
    c.loopFocus ? "" : "loopFocus={false}",
    c.disabled ? "disabled" : "",
    c.labelMode === "wrap" ? "wrap" : c.labelMode === "truncate" ? "truncate" : "",
  ]
    .filter(Boolean)
    .join(" ");
  const head = attrs ? ` ${attrs}` : "";
  return [
    "const filters = [",
    '  { value: "design", label: "Design" },',
    // The chip's own size is serialized from the SAME `countSize` the preview steps it by, so the
    // shown code can't drift from a group the reader has switched to `lg`.
    `  { value: "research", label: "Research", trailing: <Badge seamless size="${countSize(c.size)}">3</Badge> },`,
    '  { value: "product", label: "Product", leading: <Indicator size="sm" color="success" /> },',
    '  { value: "olivia", label: "Olivia", leading: <Avatar size="xxs" src="…" name="Olivia Rhye" alt="" /> },',
    '  { value: "platform", label: "Platform & developer experience", className: "max-w-[200px]" },',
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
    labelMode: "visible",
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
        <h3 className="text-lg font-semibold text-primary">Tag group playground</h3>
        <p className="text-sm text-tertiary">
          The selectable sibling: a data-first group of toggle pills. Arrow keys move focus; Space/Enter toggles; every pill carries a persistent mini checkbox.
          The last option is deliberately long (bounded by its own <code>className</code>) so the group-level wrap / truncate axis has something to act on.
        </p>
      </div>

      <Card variant="outlined" padding="lg" className="grid gap-6 sm:grid-cols-[minmax(0,1fr)_280px]">
        <Card variant="outlined" padding="lg" className="flex min-h-[160px] items-center justify-center">
          <TagGroup
            aria-label="Filters"
            size={cfg.size}
            multiple={cfg.multiple}
            showCheck={cfg.showCheck}
            loopFocus={cfg.loopFocus}
            disabled={cfg.disabled}
            overflow={cfg.labelMode}
            value={selected}
            onValueChange={setSelected}
            options={groupOptions(cfg.size)}
          />
        </Card>

        <ControlPanel>
          <Field label="Size">
            <SegmentedControl aria-label="Size" value={cfg.size} options={SIZE_OPTIONS} onChange={(v) => set("size", v)} />
          </Field>
          <Field label="Label mode">
            <SegmentedControl aria-label="Label mode" value={cfg.labelMode} options={LABEL_MODE_OPTIONS} onChange={(v) => set("labelMode", v)} />
          </Field>
          <ControlToggle label="Multiple" checked={cfg.multiple} onChange={setMultiple} />
          <ControlToggle label="Check" checked={cfg.showCheck} onChange={(v) => set("showCheck", v)} />
          <ControlToggle label="Loop focus" checked={cfg.loopFocus} onChange={(v) => set("loopFocus", v)} />
          <ControlToggle label="Disabled" checked={cfg.disabled} onChange={(v) => set("disabled", v)} />
        </ControlPanel>
      </Card>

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
      options={filterOptions(size)}
    />
  );
}

const SELECTABLE_CODE = `const filters = [
  { value: "design", label: "Design" },
  { value: "research", label: "Research", trailing: <Badge seamless size="sm">3</Badge> },
  { value: "product", label: "Product", leading: <Indicator size="sm" color="success" /> },
  { value: "olivia", label: "Olivia", leading: <Avatar size="xxs" src="…" name="Olivia Rhye" alt="" /> },
];

<TagGroup aria-label="Filters" value={selected} onValueChange={setSelected} options={filters} />`;

/* ---------------------------------------------------------------- authored snippets (multi-example blocks) */

const GLANCE_CODE = `{/* plain label */}
<Tag>Label</Tag>

{/* removable pill */}
<Tag onRemove={() => {}}>react</Tag>

{/* leading avatar + a count */}
<Tag leading={<Avatar size="xxs" src="https://i.pravatar.cc/150?img=12" name="Olivia Rhye" alt="" />} trailing={<Badge seamless size="sm">5</Badge>}>
  Olivia
</Tag>

{/* status dot + a count */}
<Tag leading={<Indicator size="sm" color="success" />} trailing={<Badge seamless size="sm">12</Badge>}>
  Live
</Tag>

{/* selectable filter group */}
<TagGroup
  aria-label="Categories"
  defaultValue={["design"]}
  options={[
    { value: "design", label: "Design" },
    { value: "research", label: "Research" },
  ]}
/>`;

const LEADING_CODE = `{/* a 16px avatar in each size — \`name\` gives it an accessible name */}
{["sm", "md", "lg"].map((size) => (
  <Tag key={size} size={size} leading={<Avatar size="xxs" src="https://i.pravatar.cc/150?img=12" name="Olivia Rhye" alt="" />}>
    Olivia
  </Tag>
))}

{/* a broken image falls back to a user glyph */}
<Tag leading={<Avatar size="xxs" src="https://invalid.example/broken.jpg" name="Broken avatar" alt="" />}>Fallback</Tag>

{/* a status Indicator dot in each size — \`size="sm"\` is the 8px stop a tag wants */}
{["sm", "md", "lg"].map((size) => (
  <Tag key={size} size={size} leading={<Indicator size="sm" color="success" />}>
    Online
  </Tag>
))}

{/* the six Indicator colors */}
{["neutral", "brand", "success", "warning", "error", "info"].map((color) => (
  <Tag key={color} leading={<Indicator size="sm" color={color} />}>
    {color}
  </Tag>
))}`;

const COUNT_CODE = `{/* a trailing count in each size — the chip does NOT auto-scale: step it yourself */}
{(["sm", "md", "lg"] as const).map((size) => (
  <Tag key={size} size={size} trailing={<Badge seamless size={size === "lg" ? "md" : "sm"}>8</Badge>}>
    Label
  </Tag>
))}

{/* count beside a status dot */}
<Tag leading={<Indicator size="sm" color="success" />} trailing={<Badge seamless size="sm">12</Badge>}>
  Live
</Tag>

{/* count beside an avatar */}
<Tag leading={<Avatar size="xxs" src="https://i.pravatar.cc/150?img=12" name="Olivia" alt="" />} trailing={<Badge seamless size="sm">5</Badge>}>
  Olivia
</Tag>

{/* the chip stretches for large numbers */}
<Tag trailing={<Badge seamless size="sm">120</Badge>}>Backlog</Tag>`;

const REMOVABLE_CODE = `{/* removable in each size */}
{["sm", "md", "lg"].map((size) => (
  <Tag key={size} size={size} onRemove={() => {}}>
    react
  </Tag>
))}

{/* removable beside an avatar */}
<Tag leading={<Avatar size="xxs" src="https://i.pravatar.cc/150?img=12" name="Olivia" alt="" />} onRemove={() => {}}>
  Olivia
</Tag>

{/* removable with a count */}
<Tag trailing={<Badge seamless size="sm">3</Badge>} onRemove={() => {}}>
  typescript
</Tag>

{/* custom close-button label */}
<Tag onRemove={() => {}} removeLabel="Remove filter react">
  react (custom label)
</Tag>`;

const SELECTABLE_SIZES_CODE = `{(["sm", "md", "lg"] as const).map((size) => (
  <TagGroup
    key={size}
    aria-label="Filters"
    size={size}
    defaultValue={["design"]}
    options={[
      { value: "design", label: "Design" },
      // a seamless chip inherits the pill's COLOR, not its size — step it with the group
      { value: "research", label: "Research", trailing: <Badge seamless size={size === "lg" ? "md" : "sm"}>3</Badge> },
      { value: "product", label: "Product", leading: <Indicator size="sm" color="success" /> },
    ]}
  />
))}`;

const STATES_CODE = `{/* focus targets — Tab to see the ring on a pill and on the close X */}
<TagGroup aria-label="Filters" defaultValue={["design"]} options={filters} />
<Tag onRemove={() => {}}>focus the X</Tag>

{/* whole group disabled */}
<TagGroup aria-label="Filters" disabled defaultValue={["design"]} options={filters} />

{/* one disabled item inside a live group */}
<TagGroup
  aria-label="Filters with a disabled item"
  defaultValue={["design"]}
  options={[
    { value: "design", label: "Design" },
    { value: "research", label: "Research" },
    { value: "archived", label: "Archived", disabled: true },
  ]}
/>

{/* disabled display + removable pills (color stays; cursor-not-allowed) */}
<Tag disabled>Display</Tag>
<Tag disabled onRemove={() => {}}>Removable</Tag>
<Tag disabled leading={<Indicator size="sm" color="success" />} trailing={<Badge seamless size="sm">4</Badge>}>Slots</Tag>

{/* showCheck={false} — the house brand-tint selected look */}
<TagGroup aria-label="Filters" showCheck={false} defaultValue={["design", "product"]} options={filters} />

{/* showCheck={false} + disabled — no checkbox left to dim, so the pill itself dims */}
<TagGroup aria-label="Filters" showCheck={false} disabled defaultValue={["design", "product"]} options={filters} />`;

const GROUP_WRAP_CODE = `{/* group truncate — a per-option className supplies the bounded width truncate needs */}
<TagGroup
  aria-label="Filters"
  overflow="truncate"
  defaultValue={["platform"]}
  options={[
    { value: "design", label: "Design" },
    { value: "platform", label: "Platform & developer experience", className: "max-w-[160px]" },
  ]}
/>

{/* group wrap — with one option overriding back to truncate */}
<TagGroup
  aria-label="Filters"
  overflow="wrap"
  defaultValue={["platform"]}
  options={[
    { value: "design", label: "Design" },
    { value: "platform", label: "Platform & developer experience", className: "max-w-[160px]" },
    { value: "research", label: "Research & discovery workstream", overflow: "truncate", className: "max-w-[160px]" },
  ]}
/>`;

const TAB_ORDER_CODE = `{["skipped", "by", "tab"].map((t) => (
  <Tag key={t} onRemove={() => {}} removeExcludeFromTabOrder>
    {t}
  </Tag>
))}`;

/* ---------------------------------------------------------------- page */

const TAG_LABELS_NOTE =
  "A removable Tag's ✕ names the tag it removes, so a row of six is six distinct names rather than six identical “Remove”s. `removeGeneric` is the fallback for a tag whose label is a node rather than text.";

const TAG_LABELS_CODE = `import { JenosizeUIProvider, Tag } from "jenosize-ui";

<JenosizeUIProvider
  labels={{
    tag: {
      // The name says WHICH tag — that is the whole point of the ctx.
      remove: (c) => \`ลบ \${c.label}\`,
      // The fallback when the label is a node, so there is no text to name it by.
      removeGeneric: "ลบแท็ก",
    },
  }}
>
  {children}
</JenosizeUIProvider>

{/* \`removeLabel\` is per-instance CONTENT and outranks both tiers. */}
<Tag onRemove={() => {}} removeLabel="ลบแท็ก Design">Design</Tag>`;

export function TagPage() {
  return (
    <div className="flex flex-col gap-12">
      <PageHeader
        title="Tag"
        description="A neutral pill for labels, keywords, and filters. Display or removable via Tag; selectable (roving focus + aria-pressed + a persistent mini checkbox) via TagGroup. For semantic color, use Badge."
        importLine={'import { Tag, TagGroup } from "jenosize-ui"'}
      />

      {/* ============================ KITCHEN-SINK PLAYGROUND ============================ */}
      <TagPlayground />

      {/* ================================= STORIES ====================================== */}
      <Category title="Stories" description="Tag doing real work — the contexts it actually ships in, and how it behaves when the data gets messy." />

      <ExampleBlock
        hero
        title="At a glance"
        description="The distinct looks in one row: a plain label, a removable pill, a leading avatar with a count, a status dot, and a selectable filter group."
        code={GLANCE_CODE}
      >
        <Tag>Label</Tag>
        <Tag onRemove={() => {}}>react</Tag>
        <Tag
          leading={<Avatar size="xxs" src={AVATAR} name="Olivia Rhye" alt="" />}
          trailing={
            <Badge seamless size="sm">
              5
            </Badge>
          }
        >
          Olivia
        </Tag>
        <Tag
          leading={<Indicator size="sm" color="success" />}
          trailing={
            <Badge seamless size="sm">
              12
            </Badge>
          }
        >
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
        <TagGroup aria-label="Filters (uncontrolled)" defaultValue={["design"]} options={filterOptions()} />
      </ExampleBlock>

      <ExampleBlock
        title="Selectable — per-item metadata"
        description="Fold each item's display metadata into its options entry as leading/trailing nodes — one flat call renders the whole selectable set. TagGroup is options-only; there are no compound parts."
        code={`<TagGroup
  aria-label="Filters"
  defaultValue={["design"]}
  options={[
    { value: "design", label: "Design" },
    { value: "research", label: "Research", trailing: <Badge seamless size="sm">3</Badge> },
    { value: "product", label: "Product", leading: <Indicator size="sm" color="success" /> },
  ]}
/>`}
      >
        <TagGroup
          aria-label="Filters (per-item metadata)"
          defaultValue={["design"]}
          options={[
            { value: "design", label: "Design" },
            {
              value: "research",
              label: "Research",
              trailing: (
                <Badge seamless size="sm">
                  3
                </Badge>
              ),
            },
            { value: "product", label: "Product", leading: <Indicator size="sm" color="success" /> },
          ]}
        />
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
        description='Compose any node into leading — a 16px <Avatar size="xxs"> (name gives it an accessible name; a broken image falls back to a user glyph), or a status <Indicator size="sm"> dot (the 8px stop a tag wants) over the six colors.'
        code={LEADING_CODE}
      >
        <div className="flex w-full flex-col gap-4">
          <div className="flex flex-wrap items-end gap-4">
            {SIZES.map((s) => (
              <Tag key={s} size={s} leading={<Avatar size="xxs" src={AVATAR} name="Olivia Rhye" alt="" />}>
                Olivia
              </Tag>
            ))}
            <Tag leading={<Avatar size="xxs" src="https://invalid.example/broken.jpg" name="Broken avatar" alt="" />}>Fallback</Tag>
          </div>
          <div className="flex flex-wrap items-end gap-4">
            {SIZES.map((s) => (
              <Tag key={s} size={s} leading={<Indicator size="sm" color="success" />}>
                Online
              </Tag>
            ))}
          </div>
          <div className="flex flex-wrap items-end gap-4">
            {DOT_COLORS.map((c) => (
              <Tag key={c} leading={<Indicator size="sm" color={c} />}>
                {c}
              </Tag>
            ))}
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Count"
        description="A trailing seamless <Badge> inherits the pill's color as the count chip, with and without a leading slot — the badge stretches for large numbers."
        code={COUNT_CODE}
      >
        {SIZES.map((s) => (
          <Tag
            key={s}
            size={s}
            trailing={
              <Badge seamless size={countSize(s)}>
                {8}
              </Badge>
            }
          >
            Label
          </Tag>
        ))}
        <Tag
          leading={<Indicator size="sm" color="success" />}
          trailing={
            <Badge seamless size="sm">
              12
            </Badge>
          }
        >
          Live
        </Tag>
        <Tag
          leading={<Avatar size="xxs" src={AVATAR} name="Olivia" alt="" />}
          trailing={
            <Badge seamless size="sm">
              5
            </Badge>
          }
        >
          Olivia
        </Tag>
        <Tag
          trailing={
            <Badge seamless size="sm">
              120
            </Badge>
          }
        >
          Backlog
        </Tag>
      </ExampleBlock>

      <ExampleBlock
        title="Removable"
        description="Set onRemove to render a trailing close button (hover washes it; Tab + Enter works). The accessible name defaults to “Remove <label>” — override it with removeLabel, e.g. removeLabel=“Remove filter react” on the last pill."
        code={REMOVABLE_CODE}
      >
        {SIZES.map((s) => (
          <Tag key={s} size={s} onRemove={() => {}}>
            react
          </Tag>
        ))}
        <Tag leading={<Avatar size="xxs" src={AVATAR} name="Olivia" alt="" />} onRemove={() => {}}>
          Olivia
        </Tag>
        <Tag
          trailing={
            <Badge seamless size="sm">
              3
            </Badge>
          }
          onRemove={() => {}}
        >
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

      <ExampleBlock
        title="Selectable — sizes"
        description="Selectable groups honor the size axis (the mini checkbox scales too: 14 · 16 · 18px)."
        code={SELECTABLE_SIZES_CODE}
      >
        <div className="flex flex-col gap-4">
          {SIZES.map((s) => (
            <SelectableExample key={s} size={s} />
          ))}
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="States"
        description="Tab into the groups to see the 2px focus ring on the pill and on the close X. Disabled dims only the mini checkbox — the pill keeps full color and gains cursor-not-allowed (per UUI); with showCheck={false} there is no checkbox left to dim, so the pill itself dims instead. Rows: focus targets · disabled group · one disabled item in a live group · disabled display/removable · showCheck={false} house tint fallback · showCheck={false} + disabled."
        code={STATES_CODE}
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
            <Tag
              disabled
              leading={<Indicator size="sm" color="success" />}
              trailing={
                <Badge seamless size="sm">
                  4
                </Badge>
              }
            >
              Slots
            </Tag>
          </div>
          <SelectableExample showCheck={false} initial={["design", "product"]} />
          <SelectableExample showCheck={false} disabled initial={["design", "product"]} />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Selectable — wrap · truncate · per-option override"
        description="TagGroup takes the same label axis as Tag, as a group default each TagOption can override; a per-option className (layout only) supplies the bounded width truncate needs (wrap needs none). Rows: group truncate · group wrap with one option overriding back to truncate."
        code={GROUP_WRAP_CODE}
      >
        <div className="flex flex-col gap-4">
          <TagGroup
            aria-label="Filters (group truncate)"
            overflow="truncate"
            defaultValue={["platform"]}
            options={[
              { value: "design", label: "Design" },
              { value: "platform", label: "Platform & developer experience", className: "max-w-[160px]" },
            ]}
          />
          <TagGroup
            aria-label="Filters (group wrap, one option truncates)"
            overflow="wrap"
            defaultValue={["platform"]}
            options={[
              { value: "design", label: "Design" },
              { value: "platform", label: "Platform & developer experience", className: "max-w-[160px]" },
              { value: "research", label: "Research & discovery workstream", overflow: "truncate", className: "max-w-[160px]" },
            ]}
          />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Tab order"
        description="removeExcludeFromTabOrder takes the close buttons out of the tab order — used when a parent (e.g. TagInput) drives removal via Backspace instead."
        code={TAB_ORDER_CODE}
      >
        <div className="flex flex-wrap gap-2">
          {["skipped", "by", "tab"].map((t) => (
            <Tag key={t} onRemove={() => {}} removeExcludeFromTabOrder>
              {t}
            </Tag>
          ))}
        </div>
      </ExampleBlock>
      <LabelsBlock note={TAG_LABELS_NOTE} code={TAG_LABELS_CODE} />
    </div>
  );
}
