import * as React from "react";

import { Card, cn, Avatar, AvatarAddButton, AvatarGroup, AvatarLabelGroup, AvatarProfilePhoto, DropdownMenu } from "../../src";
import { BoxIcon, BuildingIcon, CameraIcon, CpuIcon, LogOutIcon, SettingsIcon, UserIcon } from "../../src/entries/icons";
import { Category } from "../ui/Category";
import { CodeBlock } from "../ui/CodeBlock";
import { ControlPanel } from "../ui/controls/ControlPanel";
import { ControlSelect } from "../ui/controls/ControlSelect";
import { ControlTextInput } from "../ui/controls/ControlTextInput";
import { Field } from "../ui/controls/Field";
import { SegmentedControl } from "../ui/controls/SegmentedControl";
import { ExampleBlock } from "../ui/ExampleBlock";
import { LabelsBlock } from "../ui/LabelsBlock";
import { PageHeader } from "../ui/PageHeader";
import { StoryPlayground as StoryPlaygroundBase } from "../ui/StoryPlayground";

import type { AvatarSize } from "../../src";

/** This page's stage geometry, bound once so every story below stays consistent. */
function StoryPlayground({ stageClassName, ...props }: React.ComponentProps<typeof StoryPlaygroundBase>) {
  return <StoryPlaygroundBase stageClassName={cn("min-h-[200px] p-0", stageClassName)} {...props} />;
}

/* ---------------------------------------------------------------- shared data */

const SIZES_ALL = ["xxs", "xs", "sm", "md", "lg", "xl", "2xl"] as const;

const PEOPLE = [
  { name: "Olivia Rhye", img: 1, email: "olivia@example.com" },
  { name: "Phoenix Baker", img: 12, email: "phoenix@example.com" },
  { name: "Lana Steiner", img: 5, email: "lana@example.com" },
  { name: "Demi Wilkinson", img: 9, email: "demi@example.com" },
  { name: "Candice Wu", img: 20, email: "candice@example.com" },
  { name: "Natali Craig", img: 16, email: "natali@example.com" },
  { name: "Drew Cano", img: 33, email: "drew@example.com" },
  { name: "Orlando Diggs", img: 68, email: "orlando@example.com" },
  { name: "Andi Lane", img: 47, email: "andi@example.com" },
] as const;

const photo = (img: number) => `https://i.pravatar.cc/150?img=${img}`;

const BROKEN_SRC = "https://invalid.example/broken.jpg";

/** A configurable badge node for the bottom-right slot. The slot itself forces
 *  no background, so the node fully controls its look — here a branded tile. */
function companyMark() {
  return (
    <span className="flex size-full items-center justify-center bg-brand-solid text-fg-white">
      <BoxIcon className="size-3/4" />
    </span>
  );
}

const NUMS = ["1", "2", "3", "4", "5", "6", "7", "8", "9"] as const;

/** Custom placeholder-icon options for the playgrounds. */
const ICON_OPTIONS = [
  { value: "user", label: "User (default)" },
  { value: "building", label: "Building2" },
  { value: "camera", label: "Camera" },
  { value: "bot", label: "Bot" },
] as const;

type IconKey = (typeof ICON_OPTIONS)[number]["value"];

const ICON_ELEMENT: Record<Exclude<IconKey, "user">, React.ReactNode> = {
  building: <BuildingIcon />,
  camera: <CameraIcon />,
  bot: <CpuIcon />,
};

const ICON_NAME: Record<Exclude<IconKey, "user">, string> = {
  building: "BuildingIcon",
  camera: "CameraIcon",
  bot: "CpuIcon",
};

/* ---------------------------------------------------------------- category heading */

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
      p.push('badge={<span className="flex size-full items-center justify-center bg-brand-solid text-fg-white"><BoxIcon className="size-3/4" /></span>}');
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
        <h3 className="text-lg font-semibold text-primary">Avatar playground</h3>
        <p className="text-sm text-tertiary">Configure one avatar and copy the code.</p>
      </div>

      <Card variant="outlined" padding="lg" className="grid gap-6 sm:grid-cols-[minmax(0,1fr)_280px]">
        <Card variant="outlined" padding="none" className="flex min-h-[200px] items-center justify-center">
          {preview}
        </Card>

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
      </Card>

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
  total: string;
};

const SPACING_OPTIONS = [
  { value: "normal", label: "Normal" },
  { value: "tight", label: "Tight" },
] as const;

const TOTAL_OPTIONS = [
  { value: "auto", label: "Auto (from avatars)" },
  { value: "12", label: "12" },
  { value: "24", label: "24" },
  { value: "99", label: "99" },
] as const;

function buildGroupCode(c: GroupCfg): string {
  const attrs: string[] = [];
  if (c.size !== "md") attrs.push(`size="${c.size}"`);
  if (c.shape === "square") attrs.push(`shape="square"`);
  if (c.spacing === "tight") attrs.push(`spacing="tight"`);
  if (c.max < c.count) attrs.push(`max={${c.max}}`);
  if (c.total !== "auto") attrs.push(`total={${c.total}}`);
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
    total: "auto",
  });

  function set<K extends keyof GroupCfg>(key: K, value: GroupCfg[K]) {
    setCfg((c) => ({ ...c, [key]: value }));
  }

  const preview = (
    <AvatarGroup
      size={cfg.size}
      shape={cfg.shape}
      spacing={cfg.spacing}
      max={cfg.max < cfg.count ? cfg.max : undefined}
      total={cfg.total === "auto" ? undefined : Number(cfg.total)}
      aria-label="Team members"
    >
      {PEOPLE.slice(0, cfg.count).map((p) => (
        <Avatar key={p.img} src={photo(p.img)} name={p.name} />
      ))}
    </AvatarGroup>
  );

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h3 className="text-lg font-semibold text-primary">Avatar group playground</h3>
        <p className="text-sm text-tertiary">
          Stack overlapping avatars; the overflow collapses into a “+N” tile — <strong>click it to reveal the hidden people</strong>. Set{" "}
          <code className="rounded bg-tertiary px-1 text-xs">total</code> above the avatar count to represent a bigger group than you loaded (the “+N” then
          reads the total and, with no hidden avatars to show, stays static).
        </p>
      </div>

      <Card variant="outlined" padding="lg" className="grid gap-6 sm:grid-cols-[minmax(0,1fr)_280px]">
        <Card variant="outlined" padding="none" className="flex min-h-[160px] items-center justify-center">
          {preview}
        </Card>

        <ControlPanel>
          <ControlSelect label="Size" value={cfg.size} options={SIZES_ALL} onChange={(v) => set("size", v)} />
          <Field label="Shape">
            <SegmentedControl aria-label="Shape" value={cfg.shape} options={SHAPE_OPTIONS} onChange={(v) => set("shape", v)} />
          </Field>
          <Field label="Spacing">
            <SegmentedControl aria-label="Spacing" value={cfg.spacing} options={SPACING_OPTIONS} onChange={(v) => set("spacing", v)} />
          </Field>
          <ControlSelect label="Avatars (loaded)" value={String(cfg.count)} options={NUMS} onChange={(v) => set("count", Number(v))} />
          <ControlSelect label="Max visible" value={String(cfg.max)} options={NUMS} onChange={(v) => set("max", Number(v))} />
          <ControlSelect label="Total represented" value={cfg.total} options={TOTAL_OPTIONS} onChange={(v) => set("total", v)} />
        </ControlPanel>
      </Card>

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
    subtitle: "olivia@example.com",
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
        <h3 className="text-lg font-semibold text-primary">Avatar label group playground</h3>
        <p className="text-sm text-tertiary">A profile block: avatar + title + subtitle. Clear the Image URL to see the initials fallback.</p>
      </div>

      <Card variant="outlined" padding="lg" className="grid gap-6 sm:grid-cols-[minmax(0,1fr)_280px]">
        <Card variant="outlined" padding="none" className="flex min-h-[160px] items-center justify-center">
          {preview}
        </Card>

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
      </Card>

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
      p.push('badge={<span className="flex size-full items-center justify-center bg-brand-solid text-fg-white"><BoxIcon className="size-3/4" /></span>}');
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
        <h3 className="text-lg font-semibold text-primary">Profile photo playground</h3>
        <p className="text-sm text-tertiary">The larger profile treatment (72 / 96 / 160px) — white frame ring + inner photo circle, same indicator slot.</p>
      </div>

      <Card variant="outlined" padding="lg" className="grid gap-6 sm:grid-cols-[minmax(0,1fr)_280px]">
        <Card variant="outlined" padding="none" className="flex min-h-[220px] items-center justify-center">
          {preview}
        </Card>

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
      </Card>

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
const CUSTOM_ICON_CYCLE = [<BuildingIcon key="b" />, <CameraIcon key="c" />, <CpuIcon key="o" />] as const;

/* ---------------------------------------------------------------- killer demo */

function ProjectMembersCard() {
  return (
    <Card padding="lg" className="w-full max-w-2xl">
      <div className="flex flex-wrap items-start justify-between gap-6">
        <div className="flex flex-col gap-5">
          <AvatarLabelGroup size="lg" src={photo(1)} title="Olivia Rhye" subtitle="olivia@example.com" verified />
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

      <div className="mt-6 flex flex-wrap gap-x-8 gap-y-4 border-t border-secondary pt-5">
        <AvatarLabelGroup size="sm" src={photo(12)} title="Phoenix Baker" subtitle="Online now" status="online" />
        <AvatarLabelGroup size="sm" src={photo(5)} title="Lana Steiner" subtitle="Online now" status="online" />
        <AvatarLabelGroup size="sm" src={photo(9)} title="Demi Wilkinson" subtitle="Online now" status="online" />
      </div>
    </Card>
  );
}

const GLANCE_CODE = `{/* photo */}
<Avatar size="lg" src="https://i.pravatar.cc/150?img=1" name="Olivia Rhye" />

{/* derived initials — no image */}
<Avatar size="lg" name="Phoenix Baker" />

{/* placeholder icon — no image, no name */}
<Avatar size="lg" aria-label="Add a member" />

{/* online status dot */}
<Avatar size="lg" src="https://i.pravatar.cc/150?img=3" name="Lana Steiner" status="online" />

{/* verified tick */}
<Avatar size="lg" src="https://i.pravatar.cc/150?img=5" name="Demi Wilkinson" verified />

{/* grouped stack — overflow past max collapses into a "+N" count */}
<AvatarGroup size="lg" max={3} aria-label="Team members">
  <Avatar src="https://i.pravatar.cc/150?img=6" name="Candice Wu" />
  <Avatar src="https://i.pravatar.cc/150?img=7" name="Natali Craig" />
  <Avatar src="https://i.pravatar.cc/150?img=8" name="Drew Cano" />
  <Avatar src="https://i.pravatar.cc/150?img=9" name="Orlando Diggs" />
  <Avatar src="https://i.pravatar.cc/150?img=10" name="Kate Morrison" />
</AvatarGroup>`;

const PROJECT_MEMBERS_CODE = `<Card padding="lg" className="w-full max-w-2xl">
  {/* owner */}
  <AvatarLabelGroup size="lg" src={olivia} title="Olivia Rhye" subtitle="olivia@example.com" verified />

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

/* ---------------------------------------------------------------- behavioral story helpers */

/* Deterministic non-square sources (data-URI SVG — no network, so the visual-regression
 * baselines stay byte-stable). WIDE is a 2:1 landscape, TALL a 1:2 portrait — both prove
 * `object-cover` center-crops the source to fill the square/circle avatar box. */
const WIDE_SRC =
  "data:image/svg+xml," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="160"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7f56d9"/><stop offset="1" stop-color="#2e90fa"/></linearGradient></defs><rect width="320" height="160" fill="url(#g)"/><circle cx="160" cy="80" r="44" fill="#fff" fill-opacity="0.9"/></svg>`
  );
const TALL_SRC =
  "data:image/svg+xml," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="320"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#17b26a"/><stop offset="1" stop-color="#f79009"/></linearGradient></defs><rect width="160" height="320" fill="url(#g)"/><circle cx="80" cy="160" r="44" fill="#fff" fill-opacity="0.9"/></svg>`
  );

/* Shared shell so every behavioral story reads as ONE thing: a live preview + the controls
 * that drive it (+ an optional note/code). Keeps the story playgrounds visually consistent. */
/* -------- Loading playground: pick the load scenario, see + read what each means -------- */

type LoadScenario = "normal" | "lazy" | "broken";
const LOAD_OPTIONS = [
  { value: "normal", label: "Normal load" },
  { value: "lazy", label: "Lazy (loading=lazy)" },
  { value: "broken", label: "Broken → fallback" },
] as const;
const LOAD_NOTE: Record<LoadScenario, string> = {
  normal: "The image loads; the fallback held the box until it did — a 600 ms delay suppresses any flash for a cached image.",
  lazy: "imageProps={{ loading: 'lazy' }} defers the fetch until the avatar nears the viewport. Same fallback-holds-the-box behaviour.",
  broken: "A broken or missing src never shows a broken-image glyph — it stays on the initials fallback for good.",
};

function buildLoadingCode(scenario: LoadScenario): string {
  if (scenario === "broken")
    return `// A broken / missing src stays on the initials fallback — never a broken-image glyph.\n<Avatar size="2xl" src="${BROKEN_SRC}" name="Olivia Rhye" />`;
  if (scenario === "lazy") return `<Avatar\n  size="2xl"\n  src="${photo(1)}"\n  name="Olivia Rhye"\n  imageProps={{ loading: "lazy" }}\n/>`;
  return `<Avatar size="2xl" src="${photo(1)}" name="Olivia Rhye" />`;
}

function LoadingPlayground() {
  const [scenario, setScenario] = React.useState<LoadScenario>("normal");
  const [nonce, setNonce] = React.useState(0);
  const src = scenario === "broken" ? BROKEN_SRC : `${photo(1)}&r=${nonce}`;
  return (
    <StoryPlayground
      title="Loading playground"
      description="Pick a load scenario and read what happens; “Reload” refetches the image so you can watch the fallback hold the box during the load window."
      preview={
        <Avatar key={`${scenario}-${nonce}`} size="2xl" src={src} name="Olivia Rhye" imageProps={scenario === "lazy" ? { loading: "lazy" } : undefined} />
      }
      controls={
        <>
          <ControlSelect label="Scenario" value={scenario} options={LOAD_OPTIONS} onChange={(v) => setScenario(v)} />
          <button
            type="button"
            onClick={() => setNonce((n) => n + 1)}
            className="rounded-lg border border-secondary bg-primary px-3 py-2 text-sm font-semibold text-secondary transition-colors hover:bg-tertiary"
          >
            Reload image
          </button>
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-tertiary">{LOAD_NOTE[scenario]}</p>
          <CodeBlock code={buildLoadingCode(scenario)} />
        </div>
      }
    />
  );
}

/* -------- Object-fit playground: raw source → cropped result, per source + shape -------- */

const NONSQUARE_OPTIONS = [
  { value: "wide", label: "Landscape 2:1" },
  { value: "tall", label: "Portrait 1:2" },
] as const;

function buildNonSquareCode(url: string, shape: "circle" | "square"): string {
  const shapeProp = shape === "square" ? ` shape="square"` : "";
  return `// object-cover center-crops any source to fill the box — never distorted.\n<Avatar size="2xl"${shapeProp} src="${url}" name="Cropped source" />`;
}

function NonSquarePlayground() {
  const [source, setSource] = React.useState<"wide" | "tall">("wide");
  const [shape, setShape] = React.useState<"circle" | "square">("circle");
  const url = source === "wide" ? WIDE_SRC : TALL_SRC;
  return (
    <StoryPlayground
      title="Object-fit playground"
      description="object-cover center-crops any source to fill the box — never distorted. Compare the raw source with the cropped avatar for each source shape."
      preview={
        <div className="flex items-center gap-4">
          <figure className="flex flex-col items-center gap-1.5">
            <img src={url} alt="" className={source === "wide" ? "w-40 rounded-lg ring-1 ring-secondary" : "w-20 rounded-lg ring-1 ring-secondary"} />
            <figcaption className="text-xs text-tertiary">source</figcaption>
          </figure>
          <span aria-hidden="true" className="text-fg-quaternary">
            →
          </span>
          <Avatar size="2xl" shape={shape} src={url} name="Cropped source" />
        </div>
      }
      controls={
        <>
          <ControlSelect label="Source" value={source} options={NONSQUARE_OPTIONS} onChange={(v) => setSource(v)} />
          <Field label="Shape">
            <SegmentedControl aria-label="Shape" value={shape} options={SHAPE_OPTIONS} onChange={(v) => setShape(v)} />
          </Field>
        </>
      }
      footer={<CodeBlock code={buildNonSquareCode(url, shape)} />}
    />
  );
}

/* -------- Overflow & server-side playground: client reveal vs. server lazy-fetch -------- */

const OVERFLOW_MODE_OPTIONS = [
  { value: "client", label: "Client" },
  { value: "server", label: "Server" },
] as const;

/** The "database": the group's real, full membership. Client mode ships all of it up front;
 *  server mode ships only the first page and fetches the rest when "+N" is opened. */
const DB = PEOPLE;

/** Generate the JSX for the current overflow scenario — client (all loaded) vs. server (lazy). */
function buildOverflowCode(mode: "client" | "server", max: number): string {
  if (mode === "client") {
    const rows = DB.map((p) => `  <Avatar src="${photo(p.img)}" name="${p.name}" />`);
    return `// Everyone is already loaded — "+N" reveals them with no fetch.\n<AvatarGroup max={${max}} aria-label="Team members">\n${rows.join("\n")}\n</AvatarGroup>`;
  }
  return [
    "// Only the first page ships; total drives the count and onReveal fetches the rest.",
    "const [people, setPeople] = useState(firstPage); // e.g. 4 loaded",
    "const [revealing, setRevealing] = useState(false);",
    "",
    "<AvatarGroup",
    `  max={${max}}`,
    `  total={${DB.length}}          // real group size from the API`,
    "  revealing={revealing}",
    "  onReveal={async () => {     // fires when '+N' opens",
    "    if (people.length >= total) return; // fetch once",
    "    setRevealing(true);",
    "    setPeople(await api.fetchAll());",
    "    setRevealing(false);",
    "  }}",
    '  aria-label="Team members"',
    ">",
    "  {people.map((p) => (",
    "    <Avatar key={p.id} src={p.src} name={p.name} />",
    "  ))}",
    "</AvatarGroup>",
  ].join("\n");
}

function OverflowPlayground() {
  const [mode, setMode] = React.useState<"client" | "server">("server");
  const [max, setMax] = React.useState(4);
  const [fetched, setFetched] = React.useState(false);
  const [revealing, setRevealing] = React.useState(false);
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  React.useEffect(() => () => clearTimeout(timer.current), []);

  // Re-arm the server demo whenever the scenario changes, so "+N" fetches fresh.
  const resetServer = () => {
    clearTimeout(timer.current);
    setFetched(false);
    setRevealing(false);
  };

  // Server-side lazy reveal: on open, if the rest aren't loaded yet, fetch them (mocked 900 ms).
  const reveal = () => {
    if (fetched || revealing) return;
    setRevealing(true);
    timer.current = setTimeout(() => {
      setFetched(true);
      setRevealing(false);
    }, 900);
  };

  const isServer = mode === "server";
  // Client ships everyone; server ships only the first page until "+N" fetches the rest.
  const loaded = !isServer || fetched ? DB : DB.slice(0, max);

  return (
    <StoryPlayground
      title="Overflow & server-side playground"
      description={
        <>
          The “+N” collapses everyone past <code className="rounded bg-tertiary px-1 text-xs">max</code>. In <strong>client</strong> mode all avatars are
          already loaded, so “+N” reveals them instantly. In <strong>server</strong> mode only the first page ships;{" "}
          <code className="rounded bg-tertiary px-1 text-xs">total</code> drives the count and{" "}
          <code className="rounded bg-tertiary px-1 text-xs">onReveal</code> fetches the rest on open — watch the popover skeleton, then the people fill in.
        </>
      }
      preview={
        <AvatarGroup
          key={mode}
          aria-label="Team members"
          max={max}
          total={isServer ? DB.length : undefined}
          onReveal={isServer ? reveal : undefined}
          revealing={revealing}
        >
          {loaded.map((p) => (
            <Avatar key={p.img} src={photo(p.img)} name={p.name} />
          ))}
        </AvatarGroup>
      }
      controls={
        <>
          <Field label="Source">
            <SegmentedControl
              aria-label="Source"
              value={mode}
              options={OVERFLOW_MODE_OPTIONS}
              onChange={(v) => {
                setMode(v);
                resetServer();
              }}
            />
          </Field>
          <ControlSelect
            label="Max visible"
            value={String(max)}
            options={NUMS}
            onChange={(v) => {
              setMax(Number(v));
              resetServer();
            }}
          />
          {isServer ? (
            <button
              type="button"
              onClick={resetServer}
              disabled={!fetched && !revealing}
              className="rounded-lg border border-secondary bg-primary px-3 py-2 text-sm font-semibold text-secondary transition-colors hover:bg-tertiary disabled:opacity-50"
            >
              Reset (re-arm fetch)
            </button>
          ) : null}
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-tertiary">
            {isServer
              ? `Loaded ${loaded.length} of ${DB.length}. The +${Math.max(0, DB.length - max)} is backed by onReveal — clicking it ${fetched ? "already fetched the rest" : "fetches the remaining people, then shows them"}.`
              : `All ${DB.length} loaded up front — “+N” reveals the hidden ${Math.max(0, DB.length - max)} with no fetch.`}
          </p>
          <CodeBlock code={buildOverflowCode(mode, max)} />
        </div>
      }
    />
  );
}

/* ---------------------------------------------------------------- Fallback state playground */

type FallbackState = "photo" | "broken" | "initials" | "icon" | "custom-icon" | "placeholder";

const FALLBACK_OPTIONS = [
  { value: "photo", label: "Photo (loaded)" },
  { value: "broken", label: "Broken / missing image" },
  { value: "initials", label: "Initials (name, no image)" },
  { value: "icon", label: "Default icon (no name)" },
  { value: "custom-icon", label: "Custom placeholderIcon" },
  { value: "placeholder", label: "Free-form placeholder" },
] as const;

function fallbackAvatar(state: FallbackState) {
  switch (state) {
    case "photo": {
      return <Avatar size="2xl" src={photo(1)} name="Olivia Rhye" />;
    }
    case "broken": {
      return <Avatar size="2xl" src={BROKEN_SRC} name="Olivia Rhye" />;
    }
    case "initials": {
      return <Avatar size="2xl" name="Phoenix Baker" />;
    }
    case "icon": {
      return <Avatar size="2xl" />;
    }
    case "custom-icon": {
      return <Avatar size="2xl" placeholderIcon={<BuildingIcon />} />;
    }
    case "placeholder": {
      return <Avatar size="2xl" placeholder={<span className="text-display-sm">🦊</span>} />;
    }
  }
}

const FALLBACK_CODE: Record<FallbackState, string> = {
  photo: `<Avatar size="2xl" src="https://i.pravatar.cc/150?img=1" name="Olivia Rhye" /> {/* the loaded image wins */}`,
  broken: `<Avatar size="2xl" src="https://invalid.example/broken.jpg" name="Olivia Rhye" />
{/* image fails → falls straight through to the initials */}`,
  initials: `<Avatar size="2xl" name="Phoenix Baker" /> {/* no image → derived initials */}`,
  icon: `<Avatar size="2xl" /> {/* no image, no name → default user icon */}`,
  "custom-icon": `<Avatar size="2xl" placeholderIcon={<BuildingIcon />} /> {/* overrides the default icon */}`,
  placeholder: `<Avatar size="2xl" placeholder={<span className="text-display-sm">🦊</span>} /> {/* free-form node, lowest priority */}`,
};

/** Interactive fallback story: pick a scenario, see which fallback renders + the exact props
 *  that produce it — teaches the precedence chain instead of leaving the reader to decode a row
 *  of five static avatars. */
function FallbackPlayground() {
  const [state, setState] = React.useState<FallbackState>("initials");
  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h3 className="text-lg font-semibold text-primary">Fallback playground</h3>
        <p className="text-sm text-tertiary">
          Pick a scenario and watch which fallback renders. Precedence:{" "}
          <span className="font-medium text-primary">loaded image → initials (name) → placeholderIcon → placeholder → default user icon</span>. A broken or
          missing image falls straight through the chain.
        </p>
      </div>

      <Card variant="outlined" padding="lg" className="grid gap-6 sm:grid-cols-[minmax(0,1fr)_280px]">
        <Card variant="outlined" padding="none" className="flex min-h-[200px] items-center justify-center">
          {fallbackAvatar(state)}
        </Card>
        <ControlPanel>
          <ControlSelect label="Scenario" value={state} options={FALLBACK_OPTIONS} onChange={(v) => setState(v)} />
        </ControlPanel>
      </Card>

      <CodeBlock code={FALLBACK_CODE[state]} />
    </section>
  );
}

/* ---------------------------------------------------------------- page */

const AVATAR_LABELS_NOTE =
  "The verified tick, the “+3” overflow chip's spoken name, the online/offline status dot, and the fallback for an avatar with no name at all — none of the four is a prop you pass.";

const AVATAR_LABELS_CODE = `import { Avatar, AvatarGroup, JenosizeUIProvider } from "jenosize-ui";

{/* App-wide — where an i18n runtime plugs in. Every key is optional. */}
<JenosizeUIProvider
  labels={{
    avatar: {
      verified: "ยืนยันแล้ว",
      online: "ออนไลน์",
      offline: "ออฟไลน์",
      unknownName: "ไม่ทราบชื่อ",
      // A key with a hole in it is a function, so a language can order the words itself.
      overflowCount: (c) => \`อีก \${c.count} คน\`,
    },
  }}
>
  {children}
</JenosizeUIProvider>

{/* One instance, which outranks the provider because it is the more specific statement. */}
<AvatarGroup max={3} labels={{ overflowCount: (c) => \`+\${c.count}\` }}>
  <Avatar name="Ada Lovelace" verified />
</AvatarGroup>`;

export function AvatarPage() {
  return (
    <div className="flex flex-col gap-12">
      <PageHeader
        title="Avatar"
        description="A user image with automatic initials/icon fallback, seven sizes, two shapes, a single bottom-right indicator slot (presence dot · verified · custom badge · count), plus AvatarGroup, AvatarLabelGroup, AvatarProfilePhoto, and AvatarAddButton."
        importLine={'import { Avatar } from "jenosize-ui"'}
      />

      {/* ============================ KITCHEN-SINK PLAYGROUND ============================ */}
      <AvatarPlayground />

      {/* ================================= STORIES ====================================== */}
      <Category title="Stories" description="Avatar doing real work — the contexts it actually ships in, and how it behaves when reality gets messy." />

      <ExampleBlock
        hero
        title="At a glance"
        description="The distinct looks in one row: photo, derived initials, the placeholder icon, an online status dot, a verified tick, and a grouped stack with overflow count."
        code={GLANCE_CODE}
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

      <ExampleBlock
        title="Account menu"
        description="The classic account switcher: a focusable avatar as a DropdownMenu trigger. The status dot and focus ring do real work here."
        code={`<DropdownMenu
  trigger={
    <button type="button" aria-label="Open account menu" className="group rounded-full outline-none">
      <Avatar size="md" focusable src={olivia} name="Olivia Rhye" status="online" />
    </button>
  }
  items={[
    { label: "Profile", leading: <UserIcon /> },
    { label: "Settings", leading: <SettingsIcon /> },
    { separator: true },
    { label: "Sign out", leading: <LogOutIcon />, variant: "destructive" },
  ]}
/>`}
      >
        <DropdownMenu
          trigger={
            <button type="button" aria-label="Open account menu" className="group rounded-full outline-none">
              <Avatar size="md" focusable src={photo(1)} name="Olivia Rhye" status="online" />
            </button>
          }
          items={[
            { label: "Profile", leading: <UserIcon /> },
            { label: "Settings", leading: <SettingsIcon /> },
            { separator: true },
            { label: "Sign out", leading: <LogOutIcon />, variant: "destructive" },
          ]}
        />
      </ExampleBlock>

      <ExampleBlock
        title="Project members card"
        description="The whole family at once: owner (label group, verified) · member stack with a broken-src fallback and a “+N” tile · add-member button · profile-photo rail · online footer rows."
        code={PROJECT_MEMBERS_CODE}
      >
        <ProjectMembersCard />
      </ExampleBlock>

      {/* ============================ BEHAVIORAL (the rubric) =========================== */}
      <Category
        title="Under real-world conditions"
        description="The behaviours a variant grid never shows: empty data, a broken image, a non-square source, and the load window."
      />

      <FallbackPlayground />

      <NonSquarePlayground />

      <LoadingPlayground />

      <OverflowPlayground />

      <ExampleBlock
        title="Focus & selection rings"
        description="focusable draws the focus-visible outline on the avatar itself when its wrapping link/button (marked group) is focused. For a persistent selection ring, use a layout-only className."
        code={`{/* focusable — the avatar draws its own focus-visible ring when its wrapping button is focused */}
<button type="button" aria-label="Open profile" className="group rounded-full outline-none">
  <Avatar size="lg" focusable src="https://i.pravatar.cc/150?img=1" name="Olivia Rhye" />
</button>

{/* persistent selection ring — a layout-only className, not focusable */}
<Avatar size="lg" src="https://i.pravatar.cc/150?img=16" name="Natali Craig" className="ring-2 ring-bg-brand-solid ring-offset-2 ring-offset-bg-primary" />`}
      >
        <div className="flex flex-wrap items-center gap-4">
          {(["sm", "md", "lg"] as const).map((s) => (
            <button key={s} type="button" aria-label="Open Olivia Rhye's profile" className="group rounded-full outline-none">
              <Avatar size={s} focusable src={photo(1)} name="Olivia Rhye" />
            </button>
          ))}
          <span className="text-sm text-tertiary">Tab to focus →</span>
          <Avatar size="lg" src={photo(16)} name="Natali Craig" className="ring-2 ring-bg-brand-solid ring-offset-2 ring-offset-bg-primary" />
        </div>
      </ExampleBlock>

      {/* ============================== THE FAMILY ====================================== */}
      <Category title="The Avatar family" description="Group, label group, and profile photo — each with its own focused playground." />

      <GroupPlayground />
      <LabelPlayground />
      <ProfilePlayground />

      <ExampleBlock
        title="Add button"
        description="AvatarAddButton — the dashed circular “add user” button (with tooltip) that closes a team composition. Three sizes matching the avatar boxes."
      >
        <div className="flex flex-wrap items-center gap-4">
          <AvatarAddButton size="xs" />
          <AvatarAddButton size="sm" />
          <AvatarAddButton size="md" />
          <AvatarAddButton size="md" title="Invite teammate" />
          <AvatarAddButton size="md" disabled />
          <span className="text-sm text-tertiary">xs · sm · md · custom tooltip · disabled</span>
        </div>
      </ExampleBlock>

      {/* =============================== REFERENCE ====================================== */}
      <Category
        title="Reference"
        description="The exhaustive matrix — every size, content type, shape, and indicator. Coverage lives here so the stories above can stay focused."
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
  <Avatar key={size} size={size} placeholderIcon={[<BuildingIcon />, <CameraIcon />, <CpuIcon />][i % 3]} />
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
        code={`{/* any node — an emoji */}
<Avatar size="lg" placeholder={<span className="text-xl">🦊</span>} />

{/* a branded fill the node styles itself */}
<Avatar size="lg" placeholder={<span className="flex size-full items-center justify-center bg-brand-solid text-sm font-semibold text-fg-white">UI</span>} />`}
      >
        <div className="flex flex-wrap items-center gap-4">
          <Avatar size="lg" placeholder={<span className="text-xl">🦊</span>} />
          <Avatar
            size="lg"
            placeholder={<span className="flex size-full items-center justify-center bg-brand-solid text-sm font-semibold text-fg-white">UI</span>}
          />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Border frame"
        description="border draws an outer hairline ring with per-size padding — the treatment AvatarLabelGroup applies automatically."
        code={`{/* border + photo, across all seven sizes */}
{["xxs", "xs", "sm", "md", "lg", "xl", "2xl"].map((size) => (
  <Avatar key={size} size={size} border src="https://i.pravatar.cc/150?img=1" name="Olivia Rhye" />
))}

{/* border + initials */}
<Avatar size="lg" border name="Phoenix Baker" />

{/* border + icon fallback */}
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
      <span className="flex size-full items-center justify-center bg-brand-solid text-fg-white">
        <BoxIcon className="size-3/4" />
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
        code={`{/* photo + count */}
<Avatar size="md" src="https://i.pravatar.cc/150?img=1" name="Olivia Rhye" count={2} />

{/* initials + count */}
<Avatar size="lg" name="Phoenix Baker" count={4} />

{/* photo + larger count */}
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
        code={`{/* square + photo, across all seven sizes */}
{["xxs", "xs", "sm", "md", "lg", "xl", "2xl"].map((size) => (
  <Avatar key={size} size={size} shape="square" src="https://i.pravatar.cc/150?img=1" name="Olivia Rhye" />
))}

{/* square + initials, across all seven sizes */}
{["xxs", "xs", "sm", "md", "lg", "xl", "2xl"].map((size) => (
  <Avatar key={size} size={size} shape="square" name="Phoenix Baker" />
))}

{/* square + icon fallback */}
<Avatar size="lg" shape="square" />

{/* square + online status dot */}
<Avatar size="lg" shape="square" src="https://i.pravatar.cc/150?img=20" name="Candice Wu" status="online" />

{/* square + verified tick */}
<Avatar size="lg" shape="square" src="https://i.pravatar.cc/150?img=16" name="Natali Craig" verified />

{/* square + company badge */}
<Avatar
  size="lg"
  shape="square"
  src="https://i.pravatar.cc/150?img=33"
  name="Drew Cano"
  badge={
    <span className="flex size-full items-center justify-center bg-brand-solid text-fg-white">
      <BoxIcon className="size-3/4" />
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
      <LabelsBlock note={AVATAR_LABELS_NOTE} code={AVATAR_LABELS_CODE} />
    </div>
  );
}
