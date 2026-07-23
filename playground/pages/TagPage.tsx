import * as React from "react";

import { Tag, TagGroup, type TagDotColor, type TagSize } from "../../src";
import { CodeBlock } from "../ui/CodeBlock";
import { ControlPanel } from "../ui/controls/ControlPanel";
import { ControlSelect } from "../ui/controls/ControlSelect";
import { ControlTextInput } from "../ui/controls/ControlTextInput";
import { ControlToggle } from "../ui/controls/ControlToggle";
import { Field } from "../ui/controls/Field";
import { SegmentedControl } from "../ui/controls/SegmentedControl";
import { ExampleBlock } from "../ui/ExampleBlock";
import { PageHeader } from "../ui/PageHeader";

const AVATAR = "https://i.pravatar.cc/150?img=12";
const AVATAR_2 = "https://i.pravatar.cc/150?img=5";
const AVATAR_3 = "https://i.pravatar.cc/150?img=33";

const SIZE_OPTIONS = [
  { value: "sm", label: "sm" },
  { value: "md", label: "md" },
  { value: "lg", label: "lg" },
] as const;

const MODE_OPTIONS = [
  { value: "display", label: "display" },
  { value: "removable", label: "removable" },
  { value: "selectable", label: "selectable" },
] as const;

const LEADING_OPTIONS = [
  { value: "none", label: "none" },
  { value: "avatar", label: "avatar" },
  { value: "dot", label: "dot" },
] as const;

const DOT_COLORS = ["gray", "brand", "success", "warning", "error", "blue", "indigo", "purple", "pink", "orange", "teal"] as const;

type Mode = (typeof MODE_OPTIONS)[number]["value"];
type Leading = (typeof LEADING_OPTIONS)[number]["value"];

type Cfg = {
  mode: Mode;
  size: TagSize;
  leading: Leading;
  dotColor: TagDotColor;
  count: boolean;
  disabled: boolean;
  multiple: boolean;
  showCheck: boolean;
  loopFocus: boolean;
  label: string;
};

function leadingProps(c: Cfg): string {
  if (c.leading === "avatar") return ' avatarSrc="…"';
  if (c.leading === "dot") return c.dotColor === "success" ? " dot" : ` dot dotColor="${c.dotColor}"`;
  return "";
}

/* The returned string is example source code, so literal JSX braces
   (`options={filters}`) are intentional, not real interpolation. */
function buildCode(c: Cfg): string {
  if (c.mode === "selectable") {
    const groupSize = c.size !== "md" ? ` size="${c.size}"` : "";
    const multiple = c.multiple ? "" : " multiple={false}";
    const check = c.showCheck ? "" : " showCheck={false}";
    const loop = c.loopFocus ? "" : " loopFocus={false}";
    const dis = c.disabled ? " disabled" : "";
    const bind = "value={selected} onValueChange={setSelected}";
    // Data-first: `label` in the option becomes the pill content; leading/count map 1:1.
    const firstMeta = [
      c.leading === "avatar" ? 'avatarSrc: "…"' : "",
      c.leading === "dot" ? "dot: true" : "",
      c.leading === "dot" && c.dotColor !== "success" ? `dotColor: "${c.dotColor}"` : "",
      c.count ? "count: 8" : "",
    ]
      .filter(Boolean)
      .join(", ");
    const firstMetaStr = firstMeta ? `, ${firstMeta}` : "";
    return [
      "const filters = [",
      `  { value: "design", label: "${c.label}"${firstMetaStr} },`,
      `  { value: "research", label: "Research" },`,
      `  { value: "product", label: "Product" },`,
      "];",
      "",
      `<TagGroup aria-label="Filters"${groupSize}${multiple}${check}${loop}${dis} ${bind} options={filters} />`,
    ].join("\n");
  }

  const lead = leadingProps(c);
  const count = c.count ? " count={8}" : "";
  const size = c.size !== "md" ? ` size="${c.size}"` : "";
  const remove = c.mode === "removable" ? " onRemove={() => {}}" : "";
  const disabled = c.disabled ? " disabled" : "";
  return `<Tag${size}${lead}${count}${remove}${disabled}>${c.label}</Tag>`;
}

function TagPlayground() {
  const [cfg, setCfg] = React.useState<Cfg>({
    mode: "display",
    size: "md",
    leading: "none",
    dotColor: "success",
    count: false,
    disabled: false,
    multiple: true,
    showCheck: true,
    loopFocus: true,
    label: "Label",
  });
  const [selected, setSelected] = React.useState<string[]>(["design"]);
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
        <p className="text-sm text-fg-muted">Toggle the mode to see display, removable, and selectable tags.</p>
      </div>

      <div className="grid gap-6 rounded-xl border border-border bg-bg-subtle p-6 sm:grid-cols-[minmax(0,1fr)_280px]">
        <div className="flex min-h-[160px] items-center justify-center rounded-lg border border-border bg-bg p-6">
          {cfg.mode === "selectable" ? (
            <TagGroup
              aria-label="Filters"
              size={cfg.size}
              multiple={cfg.multiple}
              showCheck={cfg.showCheck}
              loopFocus={cfg.loopFocus}
              disabled={cfg.disabled}
              value={selected}
              onValueChange={setSelected}
              options={[
                { value: "design", label: cfg.label, avatarSrc, dot, dotColor: cfg.dotColor, count },
                { value: "research", label: "Research" },
                { value: "product", label: "Product" },
              ]}
            />
          ) : (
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
          )}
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
          {cfg.mode === "selectable" ? <ControlToggle label="Multiple" checked={cfg.multiple} onChange={(v) => set("multiple", v)} /> : null}
          {cfg.mode === "selectable" ? <ControlToggle label="Check" checked={cfg.showCheck} onChange={(v) => set("showCheck", v)} /> : null}
          {cfg.mode === "selectable" ? <ControlToggle label="Loop focus" checked={cfg.loopFocus} onChange={(v) => set("loopFocus", v)} /> : null}
        </ControlPanel>
      </div>

      <CodeBlock code={buildCode(cfg)} />
    </section>
  );
}

/* ---------------------------------------------------------------- selectable demos */

const FILTER_OPTIONS = [
  { value: "design", label: "Design" },
  { value: "research", label: "Research", count: 3 },
  { value: "product", label: "Product", dot: true },
  { value: "olivia", label: "Olivia", avatarSrc: AVATAR, avatarAlt: "Olivia Rhye" },
];

/** A small controlled data-first selectable group reused across the examples. */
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

/* ---------------------------------------------------------------- killer demo */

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

const SIZES = ["sm", "md", "lg"] as const;

export function TagPage() {
  return (
    <div className="flex flex-col gap-12">
      <PageHeader
        title="Tag"
        description="A neutral pill for labels, keywords, and filters. Display or removable via Tag; selectable (roving focus + aria-pressed + a persistent mini checkbox) via TagGroup. For semantic color, use Badge."
        importLine={'import { Tag, TagGroup } from "jenosizeui"'}
      />

      <TagPlayground />

      <ExampleBlock title="Sizes" description="A read-only pill in three sizes: sm · md (default) · lg.">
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
        title="Edge cases"
        description="Long label overflow, many wrapping tags, and removeExcludeFromTabOrder — the close buttons drop out of the tab order when a parent (e.g. TagInput) drives removal via Backspace."
      >
        <div className="flex w-full max-w-md flex-col gap-4">
          <div className="flex max-w-[220px]">
            <Tag onRemove={() => {}}>supercalifragilisticexpialidocious</Tag>
          </div>
          <div className="flex flex-wrap gap-2">
            {["alpha", "bravo", "charlie", "delta", "echo", "foxtrot", "golf", "hotel"].map((t) => (
              <Tag key={t} onRemove={() => {}}>
                {t}
              </Tag>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            {["skipped", "by", "tab"].map((t) => (
              <Tag key={t} onRemove={() => {}} removeExcludeFromTabOrder>
                {t}
              </Tag>
            ))}
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        hero
        title="Power showcase — team filter bar"
        description="A project-board filter strip, data-first: two controlled TagGroups (assignees with avatars + counts + a per-item disabled teammate on leave; statuses with dots) drive a live result count and a synced applied-filters row of removable Tags — removing a pill deselects the group item."
        code={TEAM_FILTER_CODE}
      >
        <TeamFilterBar />
      </ExampleBlock>
    </div>
  );
}
