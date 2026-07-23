import { Box, Camera, Building2, Bot, User, Settings, LogOut } from "lucide-react";
import * as React from "react";

import { Avatar, AvatarAddButton, AvatarGroup, AvatarLabelGroup, AvatarProfilePhoto, DropdownMenu } from "../../src";
import { CodeBlock } from "../ui/CodeBlock";
import { ControlPanel } from "../ui/controls/ControlPanel";
import { ControlSelect } from "../ui/controls/ControlSelect";
import { ControlTextInput } from "../ui/controls/ControlTextInput";
import { Field } from "../ui/controls/Field";
import { SegmentedControl } from "../ui/controls/SegmentedControl";
import { ExampleBlock } from "../ui/ExampleBlock";
import { PageHeader } from "../ui/PageHeader";

import type { AvatarSize } from "../../src";

/* ---------------------------------------------------------------- shared data */

const SIZES_ALL = ["xxs", "xs", "sm", "md", "lg", "xl", "2xl"] as const;

const PEOPLE = [
  { name: "Olivia Rhye", img: 1, email: "olivia@untitledui.com" },
  { name: "Phoenix Baker", img: 12, email: "phoenix@untitledui.com" },
  { name: "Lana Steiner", img: 5, email: "lana@untitledui.com" },
  { name: "Demi Wilkinson", img: 9, email: "demi@untitledui.com" },
  { name: "Candice Wu", img: 20, email: "candice@untitledui.com" },
  { name: "Natali Craig", img: 16, email: "natali@untitledui.com" },
  { name: "Drew Cano", img: 33, email: "drew@untitledui.com" },
  { name: "Orlando Diggs", img: 68, email: "orlando@untitledui.com" },
  { name: "Andi Lane", img: 47, email: "andi@untitledui.com" },
] as const;

const photo = (img: number) => `https://i.pravatar.cc/150?img=${img}`;

const BROKEN_SRC = "https://invalid.example/broken.jpg";

/** A configurable badge node for the bottom-right slot. The slot itself forces
 *  no background, so the node fully controls its look — here a branded tile. */
function companyMark() {
  return (
    <span className="flex size-full items-center justify-center bg-bg-brand text-fg-on-brand">
      <Box className="size-3/4" />
    </span>
  );
}

const NUMS = ["1", "2", "3", "4", "5", "6", "7", "8", "9"] as const;

/** Custom placeholder-icon options for the playgrounds (lucide). */
const ICON_OPTIONS = [
  { value: "user", label: "User (default)" },
  { value: "building", label: "Building2" },
  { value: "camera", label: "Camera" },
  { value: "bot", label: "Bot" },
] as const;

type IconKey = (typeof ICON_OPTIONS)[number]["value"];

const ICON_ELEMENT: Record<Exclude<IconKey, "user">, React.ReactNode> = {
  building: <Building2 />,
  camera: <Camera />,
  bot: <Bot />,
};

const ICON_NAME: Record<Exclude<IconKey, "user">, string> = {
  building: "Building2",
  camera: "Camera",
  bot: "Bot",
};

/* ---------------------------------------------------------------- category heading */

function Category({ title, description }: { title: string; description?: string }) {
  return (
    <div className="flex flex-col gap-1 border-t border-border pt-10">
      <h2 className="text-xl font-semibold text-fg">{title}</h2>
      {description ? <p className="text-sm text-fg-muted">{description}</p> : null}
    </div>
  );
}

/* ---------------------------------------------------------------- Avatar playground */

type AvatarIndicator = "none" | "online" | "offline" | "verified" | "company" | "count";

type AvatarCfg = {
  size: AvatarSize;
  shape: "circle" | "square";
  type: "image" | "initials" | "icon";
  icon: IconKey;
  border: boolean;
  indicator: AvatarIndicator;
  count: number;
  name: string;
  src: string;
};

const AVATAR_INDICATOR_OPTIONS = [
  { value: "none", label: "None" },
  { value: "online", label: "Online" },
  { value: "offline", label: "Offline" },
  { value: "verified", label: "Verified" },
  { value: "company", label: "Company" },
  { value: "count", label: "Count" },
] as const;

const SHAPE_OPTIONS = [
  { value: "circle", label: "Circle" },
  { value: "square", label: "Square" },
] as const;

const TYPE_OPTIONS = [
  { value: "image", label: "Photo" },
  { value: "initials", label: "Initials" },
  { value: "icon", label: "Icon" },
] as const;

const ON_OFF = [
  { value: "off", label: "Off" },
  { value: "on", label: "On" },
] as const;

function buildAvatarCode(c: AvatarCfg): string {
  const p: string[] = [];
  if (c.size !== "md") p.push(`size="${c.size}"`);
  if (c.shape === "square") p.push(`shape="square"`);
  if (c.type === "image") {
    p.push(`src="${c.src}"`, `name="${c.name}"`);
  } else if (c.type === "initials") {
    p.push(`name="${c.name}"`);
  }
  if (c.type === "icon" && c.icon !== "user") p.push(`placeholderIcon={<${ICON_NAME[c.icon]} />}`);
  if (c.border) p.push("border");
  switch (c.indicator) {
    case "online":
    case "offline": {
      p.push(`status="${c.indicator}"`);
      break;
    }
    case "verified": {
      p.push("verified");
      break;
    }
    case "company": {
      p.push("badge={<CompanyMark />}");
      break;
    }
    case "count": {
      p.push(`count={${c.count}}`);
      break;
    }
  }
  if (p.length === 0) return "<Avatar />";
  return `<Avatar\n${p.map((s) => `  ${s}`).join("\n")}\n/>`;
}

function AvatarPlayground() {
  const [cfg, setCfg] = React.useState<AvatarCfg>({
    size: "md",
    shape: "circle",
    type: "image",
    icon: "user",
    border: false,
    indicator: "none",
    count: 4,
    name: "Olivia Rhye",
    src: photo(1),
  });

  function set<K extends keyof AvatarCfg>(key: K, value: AvatarCfg[K]) {
    setCfg((c) => ({ ...c, [key]: value }));
  }

  const isStatus = cfg.indicator === "online" || cfg.indicator === "offline";

  const preview = (
    <Avatar
      size={cfg.size}
      shape={cfg.shape}
      src={cfg.type === "image" ? cfg.src : undefined}
      name={cfg.type === "icon" ? undefined : cfg.name}
      placeholderIcon={cfg.type === "icon" && cfg.icon !== "user" ? ICON_ELEMENT[cfg.icon] : undefined}
      border={cfg.border}
      status={isStatus ? (cfg.indicator as "online" | "offline") : undefined}
      verified={cfg.indicator === "verified"}
      badge={cfg.indicator === "company" ? companyMark() : undefined}
      count={cfg.indicator === "count" ? cfg.count : undefined}
    />
  );

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h3 className="text-lg font-semibold text-fg">Avatar playground</h3>
        <p className="text-sm text-fg-muted">Configure one avatar and copy the code.</p>
      </div>

      <div className="grid gap-6 rounded-xl border border-border bg-bg-subtle p-6 sm:grid-cols-[minmax(0,1fr)_280px]">
        <div className="flex min-h-[200px] items-center justify-center rounded-lg border border-border bg-bg">{preview}</div>

        <ControlPanel>
          <ControlSelect label="Size" value={cfg.size} options={SIZES_ALL} onChange={(v) => set("size", v)} />
          <Field label="Shape">
            <SegmentedControl aria-label="Shape" value={cfg.shape} options={SHAPE_OPTIONS} onChange={(v) => set("shape", v)} />
          </Field>
          <Field label="Type">
            <SegmentedControl aria-label="Type" value={cfg.type} options={TYPE_OPTIONS} onChange={(v) => set("type", v)} />
          </Field>
          {cfg.type === "icon" ? <ControlSelect label="Icon" value={cfg.icon} options={ICON_OPTIONS} onChange={(v) => set("icon", v)} /> : null}
          <Field label="Border frame">
            <SegmentedControl aria-label="Border frame" value={cfg.border ? "on" : "off"} options={ON_OFF} onChange={(v) => set("border", v === "on")} />
          </Field>
          <ControlSelect
            label="Indicator (one bottom-right slot)"
            value={cfg.indicator}
            options={AVATAR_INDICATOR_OPTIONS}
            onChange={(v) => set("indicator", v)}
          />
          {cfg.indicator === "count" ? (
            <ControlSelect label="Count" value={String(cfg.count)} options={NUMS} onChange={(v) => set("count", Number(v))} />
          ) : null}
          {cfg.type !== "icon" ? <ControlTextInput label="Name" value={cfg.name} onChange={(v) => set("name", v)} /> : null}
          {cfg.type === "image" ? <ControlTextInput label="Image URL" value={cfg.src} onChange={(v) => set("src", v)} /> : null}
        </ControlPanel>
      </div>

      <CodeBlock code={buildAvatarCode(cfg)} />
    </section>
  );
}

/* ---------------------------------------------------------------- AvatarGroup playground */

type GroupCfg = {
  size: AvatarSize;
  shape: "circle" | "square";
  spacing: "normal" | "tight";
  count: number;
  max: number;
};

const SPACING_OPTIONS = [
  { value: "normal", label: "Normal" },
  { value: "tight", label: "Tight" },
] as const;

function buildGroupCode(c: GroupCfg): string {
  const attrs: string[] = [];
  if (c.size !== "md") attrs.push(`size="${c.size}"`);
  if (c.shape === "square") attrs.push(`shape="square"`);
  if (c.spacing === "tight") attrs.push(`spacing="tight"`);
  if (c.max < c.count) attrs.push(`max={${c.max}}`);
  const open = attrs.length > 0 ? `<AvatarGroup ${attrs.join(" ")}>` : "<AvatarGroup>";
  const rows = PEOPLE.slice(0, c.count).map((p) => `  <Avatar src="${photo(p.img)}" name="${p.name}" />`);
  return `${open}\n${rows.join("\n")}\n</AvatarGroup>`;
}

function GroupPlayground() {
  const [cfg, setCfg] = React.useState<GroupCfg>({
    size: "md",
    shape: "circle",
    spacing: "normal",
    count: 7,
    max: 5,
  });

  function set<K extends keyof GroupCfg>(key: K, value: GroupCfg[K]) {
    setCfg((c) => ({ ...c, [key]: value }));
  }

  const preview = (
    <AvatarGroup size={cfg.size} shape={cfg.shape} spacing={cfg.spacing} max={cfg.max < cfg.count ? cfg.max : undefined} aria-label="Team members">
      {PEOPLE.slice(0, cfg.count).map((p) => (
        <Avatar key={p.img} src={photo(p.img)} name={p.name} />
      ))}
    </AvatarGroup>
  );

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h3 className="text-lg font-semibold text-fg">Avatar group playground</h3>
        <p className="text-sm text-fg-muted">
          Stack overlapping avatars; the overflow collapses into a “+N” tile. When Max ≥ Avatars, no “+N” tile renders — the group simply shows everyone.
        </p>
      </div>

      <div className="grid gap-6 rounded-xl border border-border bg-bg-subtle p-6 sm:grid-cols-[minmax(0,1fr)_280px]">
        <div className="flex min-h-[160px] items-center justify-center rounded-lg border border-border bg-bg">{preview}</div>

        <ControlPanel>
          <ControlSelect label="Size" value={cfg.size} options={SIZES_ALL} onChange={(v) => set("size", v)} />
          <Field label="Shape">
            <SegmentedControl aria-label="Shape" value={cfg.shape} options={SHAPE_OPTIONS} onChange={(v) => set("shape", v)} />
          </Field>
          <Field label="Spacing">
            <SegmentedControl aria-label="Spacing" value={cfg.spacing} options={SPACING_OPTIONS} onChange={(v) => set("spacing", v)} />
          </Field>
          <ControlSelect label="Avatars" value={String(cfg.count)} options={NUMS} onChange={(v) => set("count", Number(v))} />
          <ControlSelect label="Max visible" value={String(cfg.max)} options={NUMS} onChange={(v) => set("max", Number(v))} />
        </ControlPanel>
      </div>

      <CodeBlock code={buildGroupCode(cfg)} />
    </section>
  );
}

/* ---------------------------------------------------------------- AvatarLabelGroup playground */

type LabelIndicator = "none" | "online" | "offline" | "verified";

type LabelCfg = {
  size: "sm" | "md" | "lg";
  shape: "circle" | "square";
  title: string;
  subtitle: string;
  indicator: LabelIndicator;
  src: string;
};

const LABEL_SIZE_OPTIONS = [
  { value: "sm", label: "sm" },
  { value: "md", label: "md" },
  { value: "lg", label: "lg" },
] as const;

const LABEL_INDICATOR_OPTIONS = [
  { value: "none", label: "None" },
  { value: "online", label: "Online" },
  { value: "offline", label: "Offline" },
  { value: "verified", label: "Verified" },
] as const;

function buildLabelCode(c: LabelCfg): string {
  const p: string[] = [`title="${c.title}"`];
  if (c.subtitle) p.push(`subtitle="${c.subtitle}"`);
  if (c.size !== "md") p.push(`size="${c.size}"`);
  if (c.shape === "square") p.push(`shape="square"`);
  if (c.src) p.push(`src="${c.src}"`);
  if (c.indicator === "online" || c.indicator === "offline") p.push(`status="${c.indicator}"`);
  else if (c.indicator === "verified") p.push("verified");
  return `<AvatarLabelGroup\n${p.map((s) => `  ${s}`).join("\n")}\n/>`;
}

function LabelPlayground() {
  const [cfg, setCfg] = React.useState<LabelCfg>({
    size: "md",
    shape: "circle",
    title: "Olivia Rhye",
    subtitle: "olivia@untitledui.com",
    indicator: "none",
    src: photo(1),
  });

  function set<K extends keyof LabelCfg>(key: K, value: LabelCfg[K]) {
    setCfg((c) => ({ ...c, [key]: value }));
  }

  const isStatus = cfg.indicator === "online" || cfg.indicator === "offline";

  const preview = (
    <AvatarLabelGroup
      size={cfg.size}
      shape={cfg.shape}
      title={cfg.title}
      subtitle={cfg.subtitle || undefined}
      src={cfg.src || undefined}
      status={isStatus ? (cfg.indicator as "online" | "offline") : undefined}
      verified={cfg.indicator === "verified"}
    />
  );

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h3 className="text-lg font-semibold text-fg">Avatar label group playground</h3>
        <p className="text-sm text-fg-muted">A profile block: avatar + title + subtitle. Clear the Image URL to see the initials fallback.</p>
      </div>

      <div className="grid gap-6 rounded-xl border border-border bg-bg-subtle p-6 sm:grid-cols-[minmax(0,1fr)_280px]">
        <div className="flex min-h-[160px] items-center justify-center rounded-lg border border-border bg-bg">{preview}</div>

        <ControlPanel>
          <Field label="Size">
            <SegmentedControl aria-label="Size" value={cfg.size} options={LABEL_SIZE_OPTIONS} onChange={(v) => set("size", v)} />
          </Field>
          <Field label="Shape">
            <SegmentedControl aria-label="Shape" value={cfg.shape} options={SHAPE_OPTIONS} onChange={(v) => set("shape", v)} />
          </Field>
          <ControlTextInput label="Title" value={cfg.title} onChange={(v) => set("title", v)} />
          <ControlTextInput label="Subtitle" value={cfg.subtitle} onChange={(v) => set("subtitle", v)} />
          <ControlSelect label="Indicator" value={cfg.indicator} options={LABEL_INDICATOR_OPTIONS} onChange={(v) => set("indicator", v)} />
          <ControlTextInput label="Image URL" value={cfg.src} onChange={(v) => set("src", v)} />
        </ControlPanel>
      </div>

      <CodeBlock code={buildLabelCode(cfg)} />
    </section>
  );
}

/* ---------------------------------------------------------------- AvatarProfilePhoto playground */

type ProfileCfg = {
  size: "sm" | "md" | "lg";
  shape: "circle" | "square";
  type: "image" | "initials" | "icon";
  icon: IconKey;
  indicator: AvatarIndicator;
  name: string;
  src: string;
};

function buildProfileCode(c: ProfileCfg): string {
  const p: string[] = [];
  if (c.size !== "md") p.push(`size="${c.size}"`);
  if (c.shape === "square") p.push(`shape="square"`);
  if (c.type === "image") {
    p.push(`src="${c.src}"`, `name="${c.name}"`);
  } else if (c.type === "initials") {
    p.push(`name="${c.name}"`);
  }
  if (c.type === "icon" && c.icon !== "user") p.push(`placeholderIcon={<${ICON_NAME[c.icon]} />}`);
  switch (c.indicator) {
    case "online":
    case "offline": {
      p.push(`status="${c.indicator}"`);
      break;
    }
    case "verified": {
      p.push("verified");
      break;
    }
    case "company": {
      p.push("badge={<CompanyMark />}");
      break;
    }
    default: {
      break;
    }
  }
  if (p.length === 0) return "<AvatarProfilePhoto />";
  return `<AvatarProfilePhoto\n${p.map((s) => `  ${s}`).join("\n")}\n/>`;
}

const PROFILE_INDICATOR_OPTIONS = [
  { value: "none", label: "None" },
  { value: "online", label: "Online" },
  { value: "offline", label: "Offline" },
  { value: "verified", label: "Verified" },
  { value: "company", label: "Company" },
] as const;

function ProfilePlayground() {
  const [cfg, setCfg] = React.useState<ProfileCfg>({
    size: "md",
    shape: "circle",
    type: "image",
    icon: "user",
    indicator: "none",
    name: "Olivia Rhye",
    src: photo(1),
  });

  function set<K extends keyof ProfileCfg>(key: K, value: ProfileCfg[K]) {
    setCfg((c) => ({ ...c, [key]: value }));
  }

  const isStatus = cfg.indicator === "online" || cfg.indicator === "offline";

  const preview = (
    <AvatarProfilePhoto
      size={cfg.size}
      shape={cfg.shape}
      src={cfg.type === "image" ? cfg.src : undefined}
      name={cfg.type === "icon" ? undefined : cfg.name}
      placeholderIcon={cfg.type === "icon" && cfg.icon !== "user" ? ICON_ELEMENT[cfg.icon] : undefined}
      status={isStatus ? (cfg.indicator as "online" | "offline") : undefined}
      verified={cfg.indicator === "verified"}
      badge={cfg.indicator === "company" ? companyMark() : undefined}
    />
  );

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h3 className="text-lg font-semibold text-fg">Profile photo playground</h3>
        <p className="text-sm text-fg-muted">The larger profile treatment (72 / 96 / 160px) — white frame ring + inner photo circle, same indicator slot.</p>
      </div>

      <div className="grid gap-6 rounded-xl border border-border bg-bg-subtle p-6 sm:grid-cols-[minmax(0,1fr)_280px]">
        <div className="flex min-h-[220px] items-center justify-center rounded-lg border border-border bg-bg">{preview}</div>

        <ControlPanel>
          <Field label="Size">
            <SegmentedControl aria-label="Size" value={cfg.size} options={LABEL_SIZE_OPTIONS} onChange={(v) => set("size", v)} />
          </Field>
          <Field label="Shape">
            <SegmentedControl aria-label="Shape" value={cfg.shape} options={SHAPE_OPTIONS} onChange={(v) => set("shape", v)} />
          </Field>
          <Field label="Type">
            <SegmentedControl aria-label="Type" value={cfg.type} options={TYPE_OPTIONS} onChange={(v) => set("type", v)} />
          </Field>
          {cfg.type === "icon" ? <ControlSelect label="Icon" value={cfg.icon} options={ICON_OPTIONS} onChange={(v) => set("icon", v)} /> : null}
          <ControlSelect label="Indicator" value={cfg.indicator} options={PROFILE_INDICATOR_OPTIONS} onChange={(v) => set("indicator", v)} />
          {cfg.type !== "icon" ? <ControlTextInput label="Name" value={cfg.name} onChange={(v) => set("name", v)} /> : null}
          {cfg.type === "image" ? <ControlTextInput label="Image URL" value={cfg.src} onChange={(v) => set("src", v)} /> : null}
        </ControlPanel>
      </div>

      <CodeBlock code={buildProfileCode(cfg)} />
    </section>
  );
}

/* ---------------------------------------------------------------- showcase rows */

const BADGE_ROW = [
  { size: "sm", img: 5, name: "Lana Steiner" },
  { size: "md", img: 9, name: "Demi Wilkinson" },
  { size: "lg", img: 20, name: "Candice Wu" },
  { size: "xl", img: 16, name: "Natali Craig" },
  { size: "2xl", img: 33, name: "Drew Cano" },
] as const;

const VERIFIED_ROW = [
  { size: "sm", img: 68, name: "Orlando Diggs" },
  { size: "md", img: 47, name: "Andi Lane" },
  { size: "lg", img: 44, name: "Kate Morrison" },
  { size: "xl", img: 1, name: "Olivia Rhye" },
  { size: "2xl", img: 12, name: "Phoenix Baker" },
] as const;

/** Cycle of custom placeholder icons — one size row demos both axes at once. */
const CUSTOM_ICON_CYCLE = [<Building2 key="b" />, <Camera key="c" />, <Bot key="o" />] as const;

/* ---------------------------------------------------------------- killer demo */

function ProjectMembersCard() {
  return (
    <div className="w-full max-w-2xl rounded-xl border border-border bg-bg p-6 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-6">
        <div className="flex flex-col gap-5">
          <AvatarLabelGroup size="lg" src={photo(1)} title="Olivia Rhye" subtitle="olivia@untitledui.com" verified />
          <div className="flex items-center gap-3">
            <AvatarGroup aria-label="Project members" max={5} spacing="tight">
              {PEOPLE.slice(0, 4).map((p) => (
                <Avatar key={p.img} src={photo(p.img)} name={p.name} />
              ))}
              <Avatar src={BROKEN_SRC} name="Kate Morrison" />
              {PEOPLE.slice(5).map((p) => (
                <Avatar key={p.img} src={photo(p.img)} name={p.name} />
              ))}
            </AvatarGroup>
            <AvatarAddButton size="md" title="Add member" />
          </div>
        </div>
        <AvatarProfilePhoto size="md" src={photo(1)} name="Olivia Rhye" status="online" />
      </div>

      <div className="mt-6 flex flex-wrap gap-x-8 gap-y-4 border-t border-border pt-5">
        <AvatarLabelGroup size="sm" src={photo(12)} title="Phoenix Baker" subtitle="Online now" status="online" />
        <AvatarLabelGroup size="sm" src={photo(5)} title="Lana Steiner" subtitle="Online now" status="online" />
        <AvatarLabelGroup size="sm" src={photo(9)} title="Demi Wilkinson" subtitle="Online now" status="online" />
      </div>
    </div>
  );
}

const PROJECT_MEMBERS_CODE = `<div className="rounded-xl border border-border bg-bg p-6 shadow-sm">
  {/* owner */}
  <AvatarLabelGroup size="lg" src={olivia} title="Olivia Rhye" subtitle="olivia@untitledui.com" verified />

  {/* members — one broken src falls back to initials inside the stack */}
  <AvatarGroup aria-label="Project members" max={5} spacing="tight">
    {members.map((m) => (
      <Avatar key={m.src} src={m.src} name={m.name} />
    ))}
  </AvatarGroup>
  <AvatarAddButton size="md" title="Add member" />

  {/* right rail */}
  <AvatarProfilePhoto size="md" src={olivia} name="Olivia Rhye" status="online" />

  {/* footer */}
  <AvatarLabelGroup size="sm" src={phoenix} title="Phoenix Baker" subtitle="Online now" status="online" />
  <AvatarLabelGroup size="sm" src={lana} title="Lana Steiner" subtitle="Online now" status="online" />
  <AvatarLabelGroup size="sm" src={demi} title="Demi Wilkinson" subtitle="Online now" status="online" />
</div>`;

/* ---------------------------------------------------------------- page */

export function AvatarPage() {
  return (
    <div className="flex flex-col gap-12">
      <PageHeader
        title="Avatar"
        description="A user image with automatic initials/icon fallback, seven sizes, two shapes, a single bottom-right indicator slot (presence dot · verified · custom badge · count), plus AvatarGroup, AvatarLabelGroup, AvatarProfilePhoto, and AvatarAddButton."
        importLine={'import { Avatar } from "jenosizeui"'}
      />

      <AvatarPlayground />

      <ExampleBlock
        hero
        title="Content & indicators at a glance"
        description="The distinct looks in one row: photo, derived initials, the placeholder icon, an online status dot, a verified tick, and a grouped stack with overflow count."
      >
        <Avatar size="lg" src={photo(1)} name="Olivia Rhye" />
        <Avatar size="lg" name="Phoenix Baker" />
        <Avatar size="lg" aria-label="Add a member" />
        <Avatar size="lg" src={photo(3)} name="Lana Steiner" status="online" />
        <Avatar size="lg" src={photo(5)} name="Demi Wilkinson" verified />
        <AvatarGroup size="lg" max={3} aria-label="Team members">
          <Avatar src={photo(6)} name="Candice Wu" />
          <Avatar src={photo(7)} name="Natali Craig" />
          <Avatar src={photo(8)} name="Drew Cano" />
          <Avatar src={photo(9)} name="Orlando Diggs" />
          <Avatar src={photo(10)} name="Kate Morrison" />
        </AvatarGroup>
      </ExampleBlock>

      <Category
        title="Sizes & content"
        description="Photo, derived initials, the default placeholder icon, custom icons, free-form placeholders, and the outer border frame."
      />

      <ExampleBlock
        title="Photo"
        description="An image avatar across all seven sizes."
        code={`{["xxs", "xs", "sm", "md", "lg", "xl", "2xl"].map((size) => (
  <Avatar key={size} size={size} src="https://i.pravatar.cc/150?img=1" name="Olivia Rhye" />
))}`}
      >
        {SIZES_ALL.map((s) => (
          <Avatar key={s} size={s} src={photo(1)} name="Olivia Rhye" />
        ))}
      </ExampleBlock>

      <ExampleBlock
        title="Initials"
        description="Fallback initials derived from the name. At xxs the box is too small for two legible letters, so it falls back to the icon while keeping the accessible name."
        code={`{["xxs", "xs", "sm", "md", "lg", "xl", "2xl"].map((size) => (
  <Avatar key={size} size={size} name="Phoenix Baker" />
))}`}
      >
        {SIZES_ALL.map((s) => (
          <Avatar key={s} size={s} name="Phoenix Baker" />
        ))}
      </ExampleBlock>

      <ExampleBlock
        title="Placeholder icon"
        description="The default user icon when there is no name or image."
        code={`{["xxs", "xs", "sm", "md", "lg", "xl", "2xl"].map((size) => (
  <Avatar key={size} size={size} />
))}`}
      >
        {SIZES_ALL.map((s) => (
          <Avatar key={s} size={s} />
        ))}
      </ExampleBlock>

      <ExampleBlock
        title="Custom placeholder icon"
        description="Override the fallback with any icon via placeholderIcon — one size row with varied icons demonstrates both axes."
        code={`{["xxs", "xs", "sm", "md", "lg", "xl", "2xl"].map((size, i) => (
  <Avatar key={size} size={size} placeholderIcon={[<Building2 />, <Camera />, <Bot />][i % 3]} />
))}`}
      >
        <div className="flex flex-wrap items-end gap-4">
          {SIZES_ALL.map((s, i) => (
            <Avatar key={s} size={s} placeholderIcon={CUSTOM_ICON_CYCLE[i % 3]} />
          ))}
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Free-form placeholder"
        description="placeholder replaces the entire fallback with any node (lowest priority — initials and placeholderIcon win). The node controls its own look."
        code={`<Avatar size="lg" placeholder={<span className="text-xl">🦊</span>} />
<Avatar size="lg" placeholder={<span className="flex size-full items-center justify-center bg-bg-brand text-sm font-semibold text-fg-on-brand">UI</span>} />`}
      >
        <div className="flex flex-wrap items-center gap-4">
          <Avatar size="lg" placeholder={<span className="text-xl">🦊</span>} />
          <Avatar
            size="lg"
            placeholder={<span className="flex size-full items-center justify-center bg-bg-brand text-sm font-semibold text-fg-on-brand">UI</span>}
          />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Border frame"
        description="border draws an outer hairline ring with per-size padding — the treatment AvatarLabelGroup applies automatically."
        code={`{["xxs", "xs", "sm", "md", "lg", "xl", "2xl"].map((size) => (
  <Avatar key={size} size={size} border src="https://i.pravatar.cc/150?img=1" name="Olivia Rhye" />
))}

<Avatar size="lg" border name="Phoenix Baker" />
<Avatar size="lg" border />`}
      >
        <div className="flex w-full flex-col gap-5">
          <div className="flex flex-wrap items-end gap-4">
            {SIZES_ALL.map((s) => (
              <Avatar key={s} size={s} border src={photo(1)} name="Olivia Rhye" />
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <Avatar size="lg" border name="Phoenix Baker" />
            <Avatar size="lg" border />
          </div>
        </div>
      </ExampleBlock>

      <Category title="Indicators" description="One bottom-right slot with precedence badge > verified > status > count." />

      <ExampleBlock
        title="Online"
        description="Green presence dot with Untitled UI's skeuomorphic sheen (radial highlights + top reflection), bottom-right."
        code={`{["xxs", "xs", "sm", "md", "lg", "xl", "2xl"].map((size) => (
  <Avatar key={size} size={size} src="https://i.pravatar.cc/150?img=20" name="Candice Wu" status="online" />
))}`}
      >
        {SIZES_ALL.map((s) => (
          <Avatar key={s} size={s} src={photo(20)} name="Candice Wu" status="online" />
        ))}
      </ExampleBlock>

      <ExampleBlock
        title="Offline"
        description="Neutral presence dot, bottom-right."
        code={`{["xxs", "xs", "sm", "md", "lg", "xl", "2xl"].map((size) => (
  <Avatar key={size} size={size} src="https://i.pravatar.cc/150?img=33" name="Drew Cano" status="offline" />
))}`}
      >
        {SIZES_ALL.map((s) => (
          <Avatar key={s} size={s} src={photo(33)} name="Drew Cano" status="offline" />
        ))}
      </ExampleBlock>

      <ExampleBlock
        title="Verified"
        description="A brand verification check in the bottom-right slot."
        code={`{[
  { size: "sm", src: "https://i.pravatar.cc/150?img=68", name: "Orlando Diggs" },
  { size: "md", src: "https://i.pravatar.cc/150?img=47", name: "Andi Lane" },
  { size: "lg", src: "https://i.pravatar.cc/150?img=44", name: "Kate Morrison" },
  { size: "xl", src: "https://i.pravatar.cc/150?img=1", name: "Olivia Rhye" },
  { size: "2xl", src: "https://i.pravatar.cc/150?img=12", name: "Phoenix Baker" },
].map((a) => (
  <Avatar key={a.src} size={a.size} src={a.src} name={a.name} verified />
))}`}
      >
        {VERIFIED_ROW.map((r) => (
          <Avatar key={r.size} size={r.size} src={photo(r.img)} name={r.name} verified />
        ))}
      </ExampleBlock>

      <ExampleBlock
        title="Company badge"
        description="A custom mark in the bottom-right slot (intended for sm and up)."
        code={`{[
  { size: "sm", src: "https://i.pravatar.cc/150?img=5", name: "Lana Steiner" },
  { size: "md", src: "https://i.pravatar.cc/150?img=9", name: "Demi Wilkinson" },
  { size: "lg", src: "https://i.pravatar.cc/150?img=20", name: "Candice Wu" },
  { size: "xl", src: "https://i.pravatar.cc/150?img=16", name: "Natali Craig" },
  { size: "2xl", src: "https://i.pravatar.cc/150?img=33", name: "Drew Cano" },
].map((a) => (
  <Avatar
    key={a.src}
    size={a.size}
    src={a.src}
    name={a.name}
    badge={
      <span className="flex size-full items-center justify-center bg-bg-brand text-fg-on-brand">
        <Box className="size-3/4" />
      </span>
    }
  />
))}`}
      >
        {BADGE_ROW.map((r) => (
          <Avatar key={r.size} size={r.size} src={photo(r.img)} name={r.name} badge={companyMark()} />
        ))}
      </ExampleBlock>

      <ExampleBlock
        title="Count"
        description="A fixed-size numeric micro-badge (e.g. unread notifications) — lowest priority in the slot."
        code={`<Avatar size="md" src="https://i.pravatar.cc/150?img=1" name="Olivia Rhye" count={2} />
<Avatar size="lg" name="Phoenix Baker" count={4} />
<Avatar size="xl" src="https://i.pravatar.cc/150?img=5" name="Lana Steiner" count={9} />`}
      >
        <div className="flex flex-wrap items-center gap-4">
          <Avatar size="md" src={photo(1)} name="Olivia Rhye" count={2} />
          <Avatar size="lg" name="Phoenix Baker" count={4} />
          <Avatar size="xl" src={photo(5)} name="Lana Steiner" count={9} />
        </div>
      </ExampleBlock>

      <Category title="Shape" description="The squared alternative (6px corners; indicators and fallbacks unchanged)." />

      <ExampleBlock
        title="Square"
        description="The square shape across all seven sizes — photo, initials, and icon fallback."
        code={`{["xxs", "xs", "sm", "md", "lg", "xl", "2xl"].map((size) => (
  <Avatar key={size} size={size} shape="square" src="https://i.pravatar.cc/150?img=1" name="Olivia Rhye" />
))}

{["xxs", "xs", "sm", "md", "lg", "xl", "2xl"].map((size) => (
  <Avatar key={size} size={size} shape="square" name="Phoenix Baker" />
))}

<Avatar size="lg" shape="square" />
<Avatar size="lg" shape="square" src="https://i.pravatar.cc/150?img=20" name="Candice Wu" status="online" />
<Avatar size="lg" shape="square" src="https://i.pravatar.cc/150?img=16" name="Natali Craig" verified />
<Avatar
  size="lg"
  shape="square"
  src="https://i.pravatar.cc/150?img=33"
  name="Drew Cano"
  badge={
    <span className="flex size-full items-center justify-center bg-bg-brand text-fg-on-brand">
      <Box className="size-3/4" />
    </span>
  }
/>`}
      >
        <div className="flex w-full flex-col gap-5">
          <div className="flex flex-wrap items-end gap-4">
            {SIZES_ALL.map((s) => (
              <Avatar key={s} size={s} shape="square" src={photo(1)} name="Olivia Rhye" />
            ))}
          </div>
          <div className="flex flex-wrap items-end gap-4">
            {SIZES_ALL.map((s) => (
              <Avatar key={s} size={s} shape="square" name="Phoenix Baker" />
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <Avatar size="lg" shape="square" />
            <Avatar size="lg" shape="square" src={photo(20)} name="Candice Wu" status="online" />
            <Avatar size="lg" shape="square" src={photo(16)} name="Natali Craig" verified />
            <Avatar size="lg" shape="square" src={photo(33)} name="Drew Cano" badge={companyMark()} />
          </div>
        </div>
      </ExampleBlock>

      <Category title="Edge cases & a11y" description="Image fallbacks, decorative images, focus rings, and interactive compositions." />

      <ExampleBlock
        title="Image fallback"
        description='When the image is missing or fails to load, the avatar falls back to initials (with a name) or the user icon (without) — never a broken-image glyph or a spurious gloss. Pass an explicit alt="" for a purely decorative image.'
        code={`<Avatar size="lg" src="https://invalid.example/broken.jpg" name="Olivia Rhye" />
<Avatar size="lg" src="https://invalid.example/broken.jpg" />
<Avatar size="lg" name="Phoenix Baker" />
<Avatar size="lg" />

{/* decorative: explicit empty alt, no accessible name */}
<Avatar size="lg" src="https://i.pravatar.cc/150?img=1" alt="" />`}
      >
        <div className="flex flex-wrap items-center gap-4">
          <Avatar size="lg" src={BROKEN_SRC} name="Olivia Rhye" />
          <Avatar size="lg" src={BROKEN_SRC} />
          <Avatar size="lg" name="Phoenix Baker" />
          <Avatar size="lg" />
          <Avatar size="lg" src={photo(1)} alt="" />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Focus & selection rings"
        description="focusable draws the focus-visible outline on the avatar itself when its wrapping link/button (marked group) is focused. For a persistent selection ring, use a layout-only className on the avatar."
        code={`{/* focus ring via the focusable prop (wrapper carries \`group\`) */}
{["sm", "md", "lg"].map((size) => (
  <button key={size} type="button" aria-label="Open Olivia Rhye's profile" className="group rounded-full outline-none">
    <Avatar size={size} focusable src="https://i.pravatar.cc/150?img=1" name="Olivia Rhye" />
  </button>
))}

{/* persistent selection ring via layout-only className */}
<Avatar size="lg" src="https://i.pravatar.cc/150?img=16" name="Natali Craig" className="ring-2 ring-bg-brand ring-offset-2 ring-offset-bg" />`}
      >
        <div className="flex flex-wrap items-center gap-4">
          {(["sm", "md", "lg"] as const).map((s) => (
            <button key={s} type="button" aria-label="Open Olivia Rhye's profile" className="group rounded-full outline-none">
              <Avatar size={s} focusable src={photo(1)} name="Olivia Rhye" />
            </button>
          ))}
          <span className="text-sm text-fg-muted">Tab to focus →</span>
          <Avatar size="lg" src={photo(16)} name="Natali Craig" className="ring-2 ring-bg-brand ring-offset-2 ring-offset-bg" />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Avatar as a menu trigger"
        description="The classic account-menu composition: a focusable avatar inside a DropdownMenu trigger."
        code={`<DropdownMenu.Root>
  <DropdownMenu.Trigger
    render={
      <button type="button" aria-label="Open account menu" className="group rounded-full outline-none">
        <Avatar size="md" focusable src="https://i.pravatar.cc/150?img=1" name="Olivia Rhye" status="online" />
      </button>
    }
  />
  <DropdownMenu.Content>
    <DropdownMenu.Item leadingIcon={<User />}>Profile</DropdownMenu.Item>
    <DropdownMenu.Item leadingIcon={<Settings />}>Settings</DropdownMenu.Item>
    <DropdownMenu.Separator />
    <DropdownMenu.Item variant="destructive" leadingIcon={<LogOut />}>Sign out</DropdownMenu.Item>
  </DropdownMenu.Content>
</DropdownMenu.Root>`}
      >
        <DropdownMenu.Root>
          <DropdownMenu.Trigger
            render={
              <button type="button" aria-label="Open account menu" className="group rounded-full outline-none">
                <Avatar size="md" focusable src={photo(1)} name="Olivia Rhye" status="online" />
              </button>
            }
          />
          <DropdownMenu.Content>
            <DropdownMenu.Item leadingIcon={<User />}>Profile</DropdownMenu.Item>
            <DropdownMenu.Item leadingIcon={<Settings />}>Settings</DropdownMenu.Item>
            <DropdownMenu.Separator />
            <DropdownMenu.Item variant="destructive" leadingIcon={<LogOut />}>
              Sign out
            </DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Root>
      </ExampleBlock>

      <Category title="Avatar group" description="Overlapping stacks with a “+N” overflow tile, mixed fallbacks, and the add-member button." />

      <GroupPlayground />

      <ExampleBlock
        title="Avatar group"
        description="Overlapping stack with an optional “+N” overflow tile."
        code={`const people = [
  { src: "https://i.pravatar.cc/150?img=1", name: "Olivia Rhye" },
  { src: "https://i.pravatar.cc/150?img=12", name: "Phoenix Baker" },
  { src: "https://i.pravatar.cc/150?img=5", name: "Lana Steiner" },
  { src: "https://i.pravatar.cc/150?img=9", name: "Demi Wilkinson" },
  { src: "https://i.pravatar.cc/150?img=20", name: "Candice Wu" },
  { src: "https://i.pravatar.cc/150?img=16", name: "Natali Craig" },
  { src: "https://i.pravatar.cc/150?img=33", name: "Drew Cano" },
  { src: "https://i.pravatar.cc/150?img=68", name: "Orlando Diggs" },
  { src: "https://i.pravatar.cc/150?img=47", name: "Andi Lane" },
];

<AvatarGroup aria-label="Project members">
  {people.slice(0, 5).map((p) => (
    <Avatar key={p.src} src={p.src} name={p.name} />
  ))}
</AvatarGroup>

<AvatarGroup aria-label="Project members" max={5}>
  {people.map((p) => (
    <Avatar key={p.src} src={p.src} name={p.name} />
  ))}
</AvatarGroup>

<AvatarGroup aria-label="Reviewers" size="lg" max={3}>
  {people.slice(0, 4).map((p) => (
    <Avatar key={p.src} src={p.src} name={p.name} />
  ))}
</AvatarGroup>`}
      >
        <div className="flex w-full flex-col gap-6">
          <AvatarGroup aria-label="Project members">
            {PEOPLE.slice(0, 5).map((p) => (
              <Avatar key={p.img} src={photo(p.img)} name={p.name} />
            ))}
          </AvatarGroup>
          <AvatarGroup aria-label="Project members" max={5}>
            {PEOPLE.map((p) => (
              <Avatar key={p.img} src={photo(p.img)} name={p.name} />
            ))}
          </AvatarGroup>
          <AvatarGroup aria-label="Reviewers" size="lg" max={3}>
            {PEOPLE.slice(0, 4).map((p) => (
              <Avatar key={p.img} src={photo(p.img)} name={p.name} />
            ))}
          </AvatarGroup>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Group spacing"
        description="Overlap density: normal (default) vs tight."
        code={`const people = [
  { src: "https://i.pravatar.cc/150?img=1", name: "Olivia Rhye" },
  { src: "https://i.pravatar.cc/150?img=12", name: "Phoenix Baker" },
  { src: "https://i.pravatar.cc/150?img=5", name: "Lana Steiner" },
  { src: "https://i.pravatar.cc/150?img=9", name: "Demi Wilkinson" },
  { src: "https://i.pravatar.cc/150?img=20", name: "Candice Wu" },
];

<AvatarGroup aria-label="Members, normal spacing" spacing="normal">
  {people.map((p) => (
    <Avatar key={p.src} src={p.src} name={p.name} />
  ))}
</AvatarGroup>

<AvatarGroup aria-label="Members, tight spacing" spacing="tight">
  {people.map((p) => (
    <Avatar key={p.src} src={p.src} name={p.name} />
  ))}
</AvatarGroup>`}
      >
        <div className="flex w-full flex-col gap-6">
          <div className="flex items-center gap-4">
            <span className="w-16 text-sm text-fg-muted">Normal</span>
            <AvatarGroup aria-label="Members, normal spacing" spacing="normal">
              {PEOPLE.slice(0, 5).map((p) => (
                <Avatar key={p.img} src={photo(p.img)} name={p.name} />
              ))}
            </AvatarGroup>
          </div>
          <div className="flex items-center gap-4">
            <span className="w-16 text-sm text-fg-muted">Tight</span>
            <AvatarGroup aria-label="Members, tight spacing" spacing="tight">
              {PEOPLE.slice(0, 5).map((p) => (
                <Avatar key={p.img} src={photo(p.img)} name={p.name} />
              ))}
            </AvatarGroup>
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Group — mixed fallbacks"
        description="Real-world data mixes photos, initials, icons — and a broken image (falls back to initials inside the stack). The “+N” tile visually matches the initials tiles."
        code={`<AvatarGroup aria-label="Task assignees" max={4}>
  <Avatar src="https://i.pravatar.cc/150?img=1" name="Olivia Rhye" />
  <Avatar src="https://invalid.example/broken.jpg" name="Kate Morrison" />
  <Avatar name="Phoenix Baker" />
  <Avatar name="Lana Steiner" />
  <Avatar />
  <Avatar src="https://i.pravatar.cc/150?img=9" name="Demi Wilkinson" />
</AvatarGroup>`}
      >
        <AvatarGroup aria-label="Task assignees" max={4}>
          <Avatar src={photo(1)} name="Olivia Rhye" />
          <Avatar src={BROKEN_SRC} name="Kate Morrison" />
          <Avatar name="Phoenix Baker" />
          <Avatar name="Lana Steiner" />
          <Avatar />
          <Avatar src={photo(9)} name="Demi Wilkinson" />
        </AvatarGroup>
      </ExampleBlock>

      <ExampleBlock
        title="Add button"
        description="AvatarAddButton — the dashed circular “add user” button (with tooltip) that closes a team composition. Three sizes matching the avatar boxes."
        code={`<AvatarAddButton size="xs" />
<AvatarAddButton size="sm" />
<AvatarAddButton size="md" />

{/* the canonical team + add member composition */}
<div className="flex items-center gap-2">
  <AvatarGroup aria-label="Team" spacing="tight">
    {people.slice(0, 4).map((p) => (
      <Avatar key={p.src} src={p.src} name={p.name} />
    ))}
  </AvatarGroup>
  <AvatarAddButton size="md" title="Add member" onClick={() => {}} />
</div>`}
      >
        <div className="flex w-full flex-col gap-6">
          <div className="flex flex-wrap items-center gap-4">
            <AvatarAddButton size="xs" />
            <AvatarAddButton size="sm" />
            <AvatarAddButton size="md" />
            <AvatarAddButton size="md" title="Invite teammate" />
            <AvatarAddButton size="md" disabled />
            <span className="text-sm text-fg-muted">xs · sm · md · custom tooltip · disabled</span>
          </div>
          <div className="flex items-center gap-2">
            <AvatarGroup aria-label="Team" spacing="tight">
              {PEOPLE.slice(0, 4).map((p) => (
                <Avatar key={p.img} src={photo(p.img)} name={p.name} />
              ))}
            </AvatarGroup>
            <AvatarAddButton size="md" title="Add member" />
          </div>
        </div>
      </ExampleBlock>

      <Category title="Avatar label group" description="Avatar + title + subtitle rows — the avatar always wears the border frame (UUI)." />

      <LabelPlayground />

      <ExampleBlock
        title="Avatar label group"
        description="Avatar paired with a title and optional subtitle; icon fallback via placeholderIcon; rich nodes allowed in both lines."
        code={`<AvatarLabelGroup size="sm" src="https://i.pravatar.cc/150?img=1" title="Olivia Rhye" subtitle="olivia@untitledui.com" />
<AvatarLabelGroup size="md" src="https://i.pravatar.cc/150?img=12" title="Phoenix Baker" subtitle="phoenix@untitledui.com" />
<AvatarLabelGroup size="lg" src="https://i.pravatar.cc/150?img=5" title="Lana Steiner" subtitle="lana@untitledui.com" />
<AvatarLabelGroup size="md" src="https://i.pravatar.cc/150?img=9" title="Demi Wilkinson" subtitle="demi@untitledui.com" status="online" />

{/* title-only (subtitle is optional) */}
<AvatarLabelGroup size="md" src="https://i.pravatar.cc/150?img=20" title="Candice Wu" />

{/* icon fallback (no image, no initials) */}
<AvatarLabelGroup size="md" title={<span>Acme Corp</span>} subtitle="12 members" placeholderIcon={<Building2 />} />

{/* rich subtitle node */}
<AvatarLabelGroup
  size="md"
  src="https://i.pravatar.cc/150?img=16"
  title="Natali Craig"
  subtitle={
    <span className="inline-flex items-center gap-1.5">
      Product Designer
      <span className="rounded-full bg-bg-brand-soft px-1.5 text-xs font-medium text-fg-brand">Admin</span>
    </span>
  }
/>`}
      >
        <div className="flex w-full flex-col gap-5">
          <AvatarLabelGroup size="sm" src={photo(1)} title="Olivia Rhye" subtitle="olivia@untitledui.com" />
          <AvatarLabelGroup size="md" src={photo(12)} title="Phoenix Baker" subtitle="phoenix@untitledui.com" />
          <AvatarLabelGroup size="lg" src={photo(5)} title="Lana Steiner" subtitle="lana@untitledui.com" />
          <AvatarLabelGroup size="md" src={photo(9)} title="Demi Wilkinson" subtitle="demi@untitledui.com" status="online" />
          <AvatarLabelGroup size="md" src={photo(20)} title="Candice Wu" />
          <AvatarLabelGroup size="md" title={<span>Acme Corp</span>} subtitle="12 members" placeholderIcon={<Building2 />} />
          <AvatarLabelGroup
            size="md"
            src={photo(16)}
            title="Natali Craig"
            subtitle={
              <span className="inline-flex items-center gap-1.5">
                Product Designer
                <span className="rounded-full bg-bg-brand-soft px-1.5 text-xs font-medium text-fg-brand">Admin</span>
              </span>
            }
          />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Label group — truncation"
        description="In a width-constrained container the subtitle truncates with an ellipsis; the title wraps (Untitled UI truncates only the subtitle)."
        code={`<div className="max-w-[220px] rounded-lg border border-border bg-bg p-3">
  <AvatarLabelGroup
    src="https://i.pravatar.cc/150?img=5"
    title="Alexandria Konstantinopoulous"
    subtitle="alexandria.konstantinopoulous@untitledui.com"
  />
</div>`}
      >
        <div className="w-full max-w-[220px] rounded-lg border border-border bg-bg p-3">
          <AvatarLabelGroup src={photo(5)} title="Alexandria Konstantinopoulous" subtitle="alexandria.konstantinopoulous@untitledui.com" />
        </div>
      </ExampleBlock>

      <Category title="Profile photo" description="The 72 / 96 / 160px profile treatment: page-background frame ring + inner photo circle with shadow." />

      <ProfilePlayground />

      <ExampleBlock
        title="Profile photo"
        description="White frame ring + inner photo circle; md/lg carry shadow-xl/2xl and heavier contrast weights."
        code={`<AvatarProfilePhoto size="sm" src="https://i.pravatar.cc/150?img=1" name="Olivia Rhye" />
<AvatarProfilePhoto size="md" src="https://i.pravatar.cc/150?img=12" name="Phoenix Baker" verified />
<AvatarProfilePhoto size="lg" src="https://i.pravatar.cc/150?img=5" name="Lana Steiner" status="online" />`}
      >
        <AvatarProfilePhoto size="sm" src={photo(1)} name="Olivia Rhye" />
        <AvatarProfilePhoto size="md" src={photo(12)} name="Phoenix Baker" verified />
        <AvatarProfilePhoto size="lg" src={photo(5)} name="Lana Steiner" status="online" />
      </ExampleBlock>

      <ExampleBlock
        title="Profile photo — fallbacks"
        description="Initials (display-scale type), the default placeholder, a custom upload icon, a broken image, and a badge. The frame padding widens around fallbacks (UUI)."
        code={`<AvatarProfilePhoto size="md" name="Phoenix Baker" />
<AvatarProfilePhoto size="md" />
<AvatarProfilePhoto size="md" placeholderIcon={<Camera />} />
<AvatarProfilePhoto size="md" src="https://invalid.example/broken.jpg" name="Olivia Rhye" />
<AvatarProfilePhoto
  size="md"
  src="https://i.pravatar.cc/150?img=68"
  name="Orlando Diggs"
  badge={
    <span className="flex size-full items-center justify-center bg-bg-brand text-fg-on-brand">
      <Box className="size-3/4" />
    </span>
  }
/>`}
      >
        <AvatarProfilePhoto size="md" name="Phoenix Baker" />
        <AvatarProfilePhoto size="md" />
        <AvatarProfilePhoto size="md" placeholderIcon={<Camera />} />
        <AvatarProfilePhoto size="md" src={BROKEN_SRC} name="Olivia Rhye" />
        <AvatarProfilePhoto size="md" src={photo(68)} name="Orlando Diggs" badge={companyMark()} />
      </ExampleBlock>

      <ExampleBlock
        title="Profile photo — square"
        description="The squared profile treatment (larger 2xl corner radius; a house extension — UUI profile photos are circle-only) across all three sizes."
        code={`<AvatarProfilePhoto size="sm" shape="square" src="https://i.pravatar.cc/150?img=1" name="Olivia Rhye" />
<AvatarProfilePhoto size="md" shape="square" src="https://i.pravatar.cc/150?img=12" name="Phoenix Baker" verified />
<AvatarProfilePhoto size="lg" shape="square" src="https://i.pravatar.cc/150?img=5" name="Lana Steiner" status="online" />`}
      >
        <AvatarProfilePhoto size="sm" shape="square" src={photo(1)} name="Olivia Rhye" />
        <AvatarProfilePhoto size="md" shape="square" src={photo(12)} name="Phoenix Baker" verified />
        <AvatarProfilePhoto size="lg" shape="square" src={photo(5)} name="Lana Steiner" status="online" />
      </ExampleBlock>

      <Category title="In context" description="One realistic card exercising the whole family at once." />

      <ExampleBlock
        title="Project members card"
        description="Owner (label group lg, verified) · member stack with a broken-src fallback and a “+N” tile · add-member button · profile photo rail · online footer rows."
        code={PROJECT_MEMBERS_CODE}
      >
        <ProjectMembersCard />
      </ExampleBlock>
    </div>
  );
}
