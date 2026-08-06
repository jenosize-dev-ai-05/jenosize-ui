import * as React from "react";

import {
  Card,
  cn,
  Avatar,
  AvatarLabelGroup,
  Badge,
  Button,
  ButtonUtility,
  DropdownMenu,
  Indicator,
  type DropdownMenuAlign,
  type DropdownMenuItem,
  type DropdownMenuSide,
  type DropdownMenuSize,
} from "../../src";
import {
  ArchiveIcon,
  BoxIcon,
  ChevronDownIcon,
  ChevronRightDoubleIcon,
  Cloud01Icon,
  Copy01Icon,
  CreditCard01Icon,
  DotsVerticalIcon,
  Download01Icon,
  EyeIcon,
  File02Icon,
  Flag01Icon,
  HelpCircleIcon,
  Keyboard01Icon,
  LayersThree01Icon,
  LifeBuoy01Icon,
  Link01Icon,
  LinkExternal01Icon,
  LogOut01Icon,
  Mail01Icon,
  MessageSquare01Icon,
  Moon01Icon,
  Pencil01Icon,
  PlusIcon,
  Settings01Icon,
  Share01Icon,
  Star01Icon,
  Trash01Icon,
  User01Icon,
  UserPlus01Icon,
  Users01Icon,
} from "../../src/entries/icons";
import { Category } from "../ui/Category";
import { CodeBlock } from "../ui/CodeBlock";
import { ControlPanel } from "../ui/controls/ControlPanel";
import { ControlSelect } from "../ui/controls/ControlSelect";
import { ControlToggle } from "../ui/controls/ControlToggle";
import { Field } from "../ui/controls/Field";
import { SegmentedControl } from "../ui/controls/SegmentedControl";
import { ExampleBlock } from "../ui/ExampleBlock";
import { PageHeader } from "../ui/PageHeader";
import { StoryPlayground as StoryPlaygroundBase } from "../ui/StoryPlayground";

/** This page's stage geometry, bound once so every story below stays consistent. */
function StoryPlayground({ stageClassName, ...props }: React.ComponentProps<typeof StoryPlaygroundBase>) {
  return <StoryPlaygroundBase stageClassName={cn("min-h-[220px]", stageClassName)} {...props} />;
}

/* ---------------------------------------------------------------- shared data */

const photo = (img: number) => `https://i.pravatar.cc/150?img=${img}`;

const SIZE_OPTIONS = [
  { value: "sm", label: "sm" },
  { value: "md", label: "md" },
  { value: "lg", label: "lg" },
] as const;

const SIDE_OPTIONS = [
  { value: "bottom", label: "Bottom" },
  { value: "top", label: "Top" },
  { value: "right", label: "Right" },
  { value: "left", label: "Left" },
] as const;

const ALIGN_OPTIONS = [
  { value: "start", label: "Start" },
  { value: "center", label: "Center" },
  { value: "end", label: "End" },
] as const;

const ALIGN_2_OPTIONS = [
  { value: "start", label: "Start" },
  { value: "end", label: "End" },
] as const;

const SIDE_ALIGN_DEMOS: ReadonlyArray<{ side: DropdownMenuSide; align: DropdownMenuAlign; label: string }> = [
  { side: "bottom", align: "start", label: "bottom · start" },
  { side: "bottom", align: "end", label: "bottom · end" },
  { side: "right", align: "start", label: "right · start" },
  { side: "top", align: "center", label: "top · center" },
];

/** A long, deterministic label list for the overflow story (no network, stable baselines). */
const TIMEZONES = [
  "Pacific/Honolulu (UTC−10)",
  "America/Anchorage (UTC−9)",
  "America/Los_Angeles (UTC−8)",
  "America/Denver (UTC−7)",
  "America/Chicago (UTC−6)",
  "America/New_York (UTC−5)",
  "America/Caracas (UTC−4)",
  "America/Sao_Paulo (UTC−3)",
  "Atlantic/South_Georgia (UTC−2)",
  "Atlantic/Azores (UTC−1)",
  "Europe/London (UTC+0)",
  "Europe/Paris (UTC+1)",
  "Europe/Athens (UTC+2)",
  "Europe/Moscow (UTC+3)",
  "Asia/Dubai (UTC+4)",
  "Asia/Karachi (UTC+5)",
  "Asia/Dhaka (UTC+6)",
  "Asia/Bangkok (UTC+7)",
  "Asia/Singapore (UTC+8)",
  "Asia/Tokyo (UTC+9)",
  "Australia/Sydney (UTC+10)",
  "Pacific/Noumea (UTC+11)",
  "Pacific/Auckland (UTC+12)",
  "Pacific/Apia (UTC+13)",
  "Pacific/Kiritimati (UTC+14)",
];

/** Same list, doubled with a city suffix, so the "60 rows" scenario has real content. */
const MANY_ZONES = [...TIMEZONES, ...TIMEZONES.map((tz) => `${tz} — summer time`), ...TIMEZONES.map((tz) => `${tz} — standard time`)];

/** A library `Button` used as the menu `trigger` (composed via Base UI's render). */
const chevron = (label: React.ReactNode, size?: DropdownMenuSize) => (
  <Button variant="secondary" size={size} trailing={<ChevronDownIcon />}>
    {label}
  </Button>
);

/** The canonical account actions, reused across the reference blocks. */
const ACCOUNT_ITEMS: DropdownMenuItem[] = [
  { label: "Profile", leading: <User01Icon />, shortcut: "⌘P" },
  { label: "Settings", leading: <Settings01Icon />, shortcut: "⌘S" },
  { separator: true },
  { label: "Sign out", leading: <LogOut01Icon />, variant: "destructive" },
];

const ACCOUNT_ITEMS_CODE = `const items = [
  { label: "Profile", leading: <User01Icon />, shortcut: "⌘P" },
  { label: "Settings", leading: <Settings01Icon />, shortcut: "⌘S" },
  { separator: true },
  { label: "Sign out", leading: <LogOut01Icon />, variant: "destructive" },
];`;

/** A plain item list (no icons) for the placement demos. */
const SIMPLE_ITEMS: DropdownMenuItem[] = [
  { label: "Back", shortcut: "⌘[" },
  { label: "Forward", shortcut: "⌘]" },
  { label: "Reload", shortcut: "⌘R" },
  { separator: true },
  { label: "Save as…", shortcut: "⌘S" },
];

const SIMPLE_ITEMS_CODE = `const items = [
  { label: "Back", shortcut: "⌘[" },
  { label: "Forward", shortcut: "⌘]" },
  { label: "Reload", shortcut: "⌘R" },
  { separator: true },
  { label: "Save as…", shortcut: "⌘S" },
];`;

/** Recursively builds an N-level chain of nested submenus — one builder, every level
 *  authored identically, proving the `items` union recurses to ANY depth via the same key. */
function deepMenu(level: number, max: number): DropdownMenuItem[] {
  if (level >= max) {
    return [{ label: `Level ${level} — bottom reached 🏁`, leading: <Flag01Icon />, variant: "destructive" }];
  }
  return [
    { label: `You are at level ${level}` },
    { separator: true },
    { label: `Go deeper → level ${level + 1}`, leading: <ChevronRightDoubleIcon />, items: deepMenu(level + 1, max) },
  ];
}

/* ---------------------------------------------------------------- shared shells */

/** One behavioral story = a live preview + the controls that drive it (+ note/code footer). */
/** Live-state readout under a preview — what the menu's stateful rows currently hold. */
function StateLine({ children }: { children: React.ReactNode }) {
  return <span className="font-mono text-xs text-tertiary">{children}</span>;
}

/* ---------------------------------------------------------------- code-gen helpers */

/** Indent a block of generated lines (used when nesting groups / submenus in the snippet). */
function indent(lines: string[], spaces = 2): string[] {
  const pad = " ".repeat(spaces);
  return lines.map((l) => pad + l);
}

/** One menu row, kept as a PAIR — the live item and the source that produces it — so a
 *  playground's preview and its generated snippet are serialized from the same config. */
type Row = { item: DropdownMenuItem; code: string[] };

/** Wrap `items={[…]}` around generated row code at the DropdownMenu prop indent. */
function itemsProp(rows: Row[]): string[] {
  return [
    "  items={[",
    ...indent(
      rows.flatMap((r) => r.code),
      4
    ),
    "  ]}",
  ];
}

/* ============================================================================ */
/*  KITCHEN-SINK PLAYGROUND — a control for every prop                          */
/* ============================================================================ */

type TriggerKind = "button" | "utility" | "avatar" | "text";

const TRIGGER_OPTIONS = [
  { value: "button", label: "Button + chevron" },
  { value: "utility", label: "⋮ ButtonUtility" },
  { value: "avatar", label: "Avatar" },
  { value: "text", label: "Bare text button" },
] as const;

const TRIGGER_CODE: Record<TriggerKind, string> = {
  button: '<Button variant="secondary" trailing={<ChevronDownIcon />}>Options</Button>',
  utility: '<ButtonUtility variant="tertiary" icon={<DotsVerticalIcon />} aria-label="Open menu" />',
  avatar:
    '<button type="button" aria-label="Open account menu" className="rounded-full outline-none"><Avatar size="sm" src={olivia} name="Olivia Rhye" status="online" /></button>',
  text: '<button type="button" className="text-sm font-semibold text-secondary outline-none">More</button>',
};

function triggerNode(kind: TriggerKind, size: DropdownMenuSize): React.ReactElement {
  switch (kind) {
    case "utility": {
      return <ButtonUtility variant="tertiary" icon={<DotsVerticalIcon />} aria-label="Open menu" />;
    }
    case "avatar": {
      return (
        <button type="button" aria-label="Open account menu" className="rounded-full outline-none">
          <Avatar size="sm" src={photo(47)} name="Olivia Rhye" status="online" />
        </button>
      );
    }
    case "text": {
      return (
        <button type="button" className="text-sm font-semibold text-secondary outline-none">
          More
        </button>
      );
    }
    default: {
      return chevron("Options", size);
    }
  }
}

type MenuCfg = {
  size: DropdownMenuSize;
  side: DropdownMenuSide;
  align: DropdownMenuAlign;
  trigger: TriggerKind;
  modal: boolean;
  controlled: boolean;
  wide: boolean;
  header: boolean;
  footer: boolean;
  icons: boolean;
  shortcuts: boolean;
  groups: boolean;
  submenu: boolean;
  checkbox: boolean;
  radio: boolean;
  disabled: boolean;
  destructive: boolean;
};

const HEADER_CODE = '<AvatarLabelGroup size="md" src={olivia} title="Olivia Rhye" subtitle="olivia@untitledui.com" status="online" />';
const FOOTER_CODE = '<Button variant="secondary" size="xs" className="w-full">Sign out</Button>';

const headerNode = <AvatarLabelGroup size="md" src={photo(47)} title="Olivia Rhye" subtitle="olivia@untitledui.com" status="online" />;
const footerNode = (
  <Button variant="secondary" size="xs" className="w-full">
    Sign out
  </Button>
);

/** Build the kitchen-sink rows — live items AND their source — from one config. */
function kitchenRows(cfg: MenuCfg, state: { dark: boolean; setDark: (v: boolean) => void; density: string; setDensity: (v: string) => void }): Row[] {
  // Optional fragments, emitted into BOTH the item object and its serialized twin.
  const L = (name: string) => (cfg.icons ? `, leading: <${name} />` : "");
  const S = (key: string) => (cfg.shortcuts ? `, shortcut: "${key}"` : "");
  const ic = (node: React.ReactNode) => (cfg.icons ? node : undefined);
  const sc = (key: string) => (cfg.shortcuts ? key : undefined);

  const account: Row[] = [
    { item: { label: "Profile", leading: ic(<User01Icon />), shortcut: sc("⌘P") }, code: [`{ label: "Profile"${L("User")}${S("⌘P")} },`] },
    { item: { label: "Settings", leading: ic(<Settings01Icon />), shortcut: sc("⌘S") }, code: [`{ label: "Settings"${L("Settings")}${S("⌘S")} },`] },
  ];

  const prefs: Row[] = [];
  if (cfg.checkbox) {
    prefs.push({
      item: { type: "checkbox", label: "Dark mode", leading: ic(<Moon01Icon />), checked: state.dark, onCheckedChange: state.setDark },
      code: [`{ type: "checkbox", label: "Dark mode"${L("Moon")}, checked: dark, onCheckedChange: setDark },`],
    });
  }
  if (cfg.radio) {
    prefs.push({
      item: {
        type: "radio",
        label: "Density",
        value: state.density,
        onValueChange: state.setDensity,
        options: [
          { value: "comfortable", label: "Comfortable" },
          { value: "compact", label: "Compact" },
        ],
      },
      code: [
        `{ type: "radio", label: "Density", value: density, onValueChange: setDensity, options: [`,
        `  { value: "comfortable", label: "Comfortable" },`,
        `  { value: "compact", label: "Compact" },`,
        `]},`,
      ],
    });
  }
  if (cfg.submenu) {
    prefs.push({
      item: {
        label: "Support",
        leading: ic(<LifeBuoy01Icon />),
        items: [
          { label: "Help center", leading: ic(<HelpCircleIcon />) },
          { label: "Contact support", leading: ic(<Mail01Icon />) },
        ],
      },
      code: [
        `{ label: "Support"${L("LifeBuoy")}, items: [`,
        `  { label: "Help center"${L("HelpCircle")} },`,
        `  { label: "Contact support"${L("Mail")} },`,
        `]},`,
      ],
    });
  }
  if (cfg.disabled) {
    prefs.push({
      item: { label: "Team settings (Pro)", leading: ic(<Users01Icon />), disabled: true },
      code: [`{ label: "Team settings (Pro)"${L("Users")}, disabled: true },`],
    });
  }

  const rows: Row[] = [];
  if (cfg.groups) {
    rows.push({
      item: { group: "Account", items: account.map((r) => r.item) },
      code: [`{ group: "Account", items: [`, ...indent(account.flatMap((r) => r.code)), `]},`],
    });
    if (prefs.length > 0) {
      rows.push({
        item: { group: "Preferences", items: prefs.map((r) => r.item) },
        code: [`{ group: "Preferences", items: [`, ...indent(prefs.flatMap((r) => r.code)), `]},`],
      });
    }
  } else {
    rows.push(...account, ...prefs);
  }

  rows.push(
    { item: { separator: true }, code: ["{ separator: true },"] },
    {
      item: { label: "Sign out", leading: ic(<LogOut01Icon />), variant: cfg.destructive ? "destructive" : "default" },
      code: [`{ label: "Sign out"${L("LogOut")}${cfg.destructive ? `, variant: "destructive"` : ""} },`],
    }
  );
  return rows;
}

function buildMenuCode(cfg: MenuCfg, rows: Row[]): string {
  const preamble: string[] = [];
  if (cfg.controlled) preamble.push("const [open, setOpen] = React.useState(false);");
  if (cfg.checkbox) preamble.push("const [dark, setDark] = React.useState(false);");
  if (cfg.radio) preamble.push('const [density, setDensity] = React.useState("comfortable");');

  const outside = cfg.controlled
    ? ['<Button variant="secondary" onClick={() => setOpen((o) => !o)}>', '  {open ? "Close" : "Open"} from outside', "</Button>", ""]
    : [];

  const menu = [
    "<DropdownMenu",
    `  trigger={${TRIGGER_CODE[cfg.trigger]}}`,
    ...(cfg.size !== "md" ? [`  size="${cfg.size}"`] : []),
    ...(cfg.side !== "bottom" ? [`  side="${cfg.side}"`] : []),
    ...(cfg.align !== "start" ? [`  align="${cfg.align}"`] : []),
    ...(cfg.controlled ? ["  open={open}", "  onOpenChange={setOpen}"] : []),
    ...(cfg.modal ? [] : ["  modal={false}"]),
    ...(cfg.wide ? ['  className="w-80"'] : []),
    ...(cfg.header ? [`  header={${HEADER_CODE}}`] : []),
    ...(cfg.footer ? [`  footer={${FOOTER_CODE}}`] : []),
    ...itemsProp(rows),
    "/>",
  ];

  return [...(preamble.length > 0 ? [...preamble, ""] : []), ...outside, ...menu].join("\n");
}

function DropdownMenuPlayground() {
  const [cfg, setCfg] = React.useState<MenuCfg>({
    size: "md",
    side: "bottom",
    align: "start",
    trigger: "button",
    modal: true,
    controlled: false,
    wide: false,
    header: false,
    footer: false,
    icons: true,
    shortcuts: true,
    groups: false,
    submenu: false,
    checkbox: false,
    radio: false,
    disabled: false,
    destructive: true,
  });
  const [open, setOpen] = React.useState(false);
  const [dark, setDark] = React.useState(false);
  const [density, setDensity] = React.useState("comfortable");

  function set<K extends keyof MenuCfg>(key: K, value: MenuCfg[K]) {
    setCfg((c) => ({ ...c, [key]: value }));
  }

  const rows = kitchenRows(cfg, { dark, setDark, density, setDensity });

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h3 className="text-lg font-semibold text-primary">Dropdown menu playground</h3>
        <p className="text-sm text-tertiary">
          Every prop in one place. The whole menu is the <code className="rounded bg-tertiary px-1 text-xs">items</code> array — flip the row kinds on to watch
          actions, a group heading, a checkbox row, a radio cluster, a submenu and a destructive row assemble into it. Click the trigger to open the popup.
        </p>
      </div>

      <Card variant="outlined" padding="lg" className="grid gap-6 sm:grid-cols-[minmax(0,1fr)_280px]">
        <Card variant="outlined" padding="lg" className="flex min-h-[240px] flex-col items-center justify-center gap-3">
          <div className="flex items-center gap-3">
            {cfg.controlled ? (
              <Button variant="secondary" onClick={() => setOpen((o) => !o)}>
                {open ? "Close" : "Open"} from outside
              </Button>
            ) : null}
            <DropdownMenu
              size={cfg.size}
              side={cfg.side}
              align={cfg.align}
              modal={cfg.modal}
              open={cfg.controlled ? open : undefined}
              onOpenChange={cfg.controlled ? setOpen : undefined}
              className={cfg.wide ? "w-80" : undefined}
              header={cfg.header ? headerNode : undefined}
              footer={cfg.footer ? footerNode : undefined}
              trigger={triggerNode(cfg.trigger, cfg.size)}
              items={rows.map((r) => r.item)}
            />
          </div>
          {cfg.checkbox || cfg.radio ? (
            <StateLine>
              {cfg.checkbox ? `dark: ${String(dark)}` : null}
              {cfg.checkbox && cfg.radio ? " · " : null}
              {cfg.radio ? `density: ${density}` : null}
            </StateLine>
          ) : null}
        </Card>

        <ControlPanel>
          <Field label="Size">
            <SegmentedControl aria-label="Size" value={cfg.size} options={SIZE_OPTIONS} onChange={(v) => set("size", v)} />
          </Field>
          <ControlSelect label="Trigger" value={cfg.trigger} options={TRIGGER_OPTIONS} onChange={(v) => set("trigger", v)} />
          <ControlSelect label="Side" value={cfg.side} options={SIDE_OPTIONS} onChange={(v) => set("side", v)} />
          <ControlSelect label="Align" value={cfg.align} options={ALIGN_OPTIONS} onChange={(v) => set("align", v)} />
          <ControlToggle label="Leading icons" checked={cfg.icons} onChange={(v) => set("icons", v)} />
          <ControlToggle label="Shortcut hints" checked={cfg.shortcuts} onChange={(v) => set("shortcuts", v)} />
          <ControlToggle label="Group headings" checked={cfg.groups} onChange={(v) => set("groups", v)} />
          <ControlToggle label="Checkbox row" checked={cfg.checkbox} onChange={(v) => set("checkbox", v)} />
          <ControlToggle label="Radio cluster" checked={cfg.radio} onChange={(v) => set("radio", v)} />
          <ControlToggle label="Submenu row" checked={cfg.submenu} onChange={(v) => set("submenu", v)} />
          <ControlToggle label="Disabled row" checked={cfg.disabled} onChange={(v) => set("disabled", v)} />
          <ControlToggle label="Destructive last row" checked={cfg.destructive} onChange={(v) => set("destructive", v)} />
          <ControlToggle label="Header slot (profile card)" checked={cfg.header} onChange={(v) => set("header", v)} />
          <ControlToggle label="Footer slot (action button)" checked={cfg.footer} onChange={(v) => set("footer", v)} />
          <ControlToggle label='Wide popup (className="w-80")' checked={cfg.wide} onChange={(v) => set("wide", v)} />
          <ControlToggle label="Controlled (open + onOpenChange)" checked={cfg.controlled} onChange={(v) => set("controlled", v)} />
          <ControlToggle label="Modal (focus trap + scroll lock)" checked={cfg.modal} onChange={(v) => set("modal", v)} />
        </ControlPanel>
      </Card>

      <CodeBlock code={buildMenuCode(cfg, rows)} />
    </section>
  );
}

/* ============================================================================ */
/*  STORIES — the menu doing real work                                          */
/* ============================================================================ */

/* -------- 1 · Account menu (the hero) --------------------------------------- */

const ACCOUNT_MENU_CODE = `const [darkMode, setDarkMode] = React.useState(false);

<DropdownMenu
  align="end"
  className="w-60"
  trigger={
    <button type="button" aria-label="Open account menu" className="rounded-full outline-none">
      <Avatar size="sm" src={olivia} name="Olivia Rhye" status="online" />
    </button>
  }
  {/* Pinned node slots — the flat analog of Dialog's title/footer. */}
  header={<AvatarLabelGroup size="md" src={olivia} title="Olivia Rhye" subtitle="olivia@untitledui.com" status="online" />}
  footer={<Button variant="secondary" size="xs" className="w-full">Sign out</Button>}
  items={[
    { label: "View profile", leading: <User01Icon />, shortcut: "⌘K→P" },
    { label: "Settings", leading: <Settings01Icon />, shortcut: "⌘S" },
    { type: "checkbox", label: "Dark mode", leading: <Moon01Icon />, checked: darkMode, onCheckedChange: setDarkMode },
    { separator: true },
    { label: "Changelog", leading: <LayersThree01Icon />, shortcut: "⌘⇧C" },
    { label: "Support", leading: <LifeBuoy01Icon />, items: [   // submenu (recursive items)
      { label: "Help center", leading: <HelpCircleIcon /> },
      { label: "Contact support", leading: <Mail01Icon /> },
      { label: "Send feedback", leading: <MessageSquare01Icon /> },
    ]},
    { label: "API", leading: <BoxIcon /> },
  ]}
/>`;

function AccountMenu() {
  const [darkMode, setDarkMode] = React.useState(false);
  return (
    <DropdownMenu
      align="end"
      className="w-60"
      trigger={
        // data-hero-open: the gallery clicks this, waits for the portal, and shoots the
        // open [role=menu] surface — a menu's only meaningful visual is the OPEN one.
        <button data-hero-open="[role=menu]" type="button" aria-label="Open account menu" className="rounded-full outline-none">
          <Avatar size="sm" src={photo(47)} name="Olivia Rhye" status="online" />
        </button>
      }
      header={<AvatarLabelGroup size="md" src={photo(47)} title="Olivia Rhye" subtitle="olivia@untitledui.com" status="online" />}
      footer={
        <Button variant="secondary" size="xs" className="w-full">
          Sign out
        </Button>
      }
      items={[
        { label: "View profile", leading: <User01Icon />, shortcut: "⌘K→P" },
        { label: "Settings", leading: <Settings01Icon />, shortcut: "⌘S" },
        { type: "checkbox", label: "Dark mode", leading: <Moon01Icon />, checked: darkMode, onCheckedChange: setDarkMode },
        { separator: true },
        { label: "Changelog", leading: <LayersThree01Icon />, shortcut: "⌘⇧C" },
        {
          label: "Support",
          leading: <LifeBuoy01Icon />,
          items: [
            { label: "Help center", leading: <HelpCircleIcon /> },
            { label: "Contact support", leading: <Mail01Icon /> },
            { label: "Send feedback", leading: <MessageSquare01Icon /> },
          ],
        },
        { label: "API", leading: <BoxIcon /> },
      ]}
    />
  );
}

/** The app-bar the account menu actually lives in — so the avatar trigger reads as a trigger. */
function AppBar() {
  return (
    <Card padding="none" className="flex w-full max-w-2xl items-center justify-between px-5 py-3">
      <div className="flex items-center gap-2">
        <span className="flex size-8 items-center justify-center rounded-lg bg-brand-solid text-fg-white">
          <BoxIcon className="size-4" />
        </span>
        <span className="text-sm font-semibold text-primary">Untitled UI</span>
      </div>
      <div className="flex items-center gap-3">
        <Button variant="secondary" size="sm" leading={<UserPlus01Icon />}>
          Invite
        </Button>
        <AccountMenu />
      </div>
    </Card>
  );
}

/* -------- 2 · Table row actions (mini-playground) --------------------------- */

const PROJECTS = [
  { name: "Website redesign", owner: "Olivia Rhye", img: 47, status: "Live" },
  { name: "Mobile app v2", owner: "Phoenix Baker", img: 12, status: "In review" },
  { name: "Brand guidelines", owner: "Lana Steiner", img: 5, status: "Draft" },
] as const;

type RowCfg = { trigger: "utility" | "button"; align: DropdownMenuAlign; size: DropdownMenuSize; destructive: boolean };

const ROW_TRIGGER_OPTIONS = [
  { value: "utility", label: "⋮ icon" },
  { value: "button", label: '"Actions" button' },
] as const;

/** Row-menu rows (live + source) — one config drives the table AND the snippet. */
function rowMenuRows(cfg: RowCfg): Row[] {
  const rows: Row[] = [
    {
      item: { label: "Open", leading: <LinkExternal01Icon />, href: "#/components/dropdown-menu" },
      code: [`{ label: "Open", leading: <LinkExternal01Icon />, href: project.url },`],
    },
    { item: { label: "Rename", leading: <Pencil01Icon /> }, code: [`{ label: "Rename", leading: <Pencil01Icon /> },`] },
    { item: { label: "Duplicate", leading: <Copy01Icon />, shortcut: "⌘D" }, code: [`{ label: "Duplicate", leading: <Copy01Icon />, shortcut: "⌘D" },`] },
    { item: { label: "Copy link", leading: <Link01Icon /> }, code: [`{ label: "Copy link", leading: <Link01Icon /> },`] },
    { item: { separator: true }, code: ["{ separator: true },"] },
    { item: { label: "Archive", leading: <ArchiveIcon /> }, code: [`{ label: "Archive", leading: <ArchiveIcon /> },`] },
  ];
  if (cfg.destructive) {
    rows.push({
      item: { label: "Delete", leading: <Trash01Icon />, shortcut: "⌘⌫", variant: "destructive" },
      code: [`{ label: "Delete", leading: <Trash01Icon />, shortcut: "⌘⌫", variant: "destructive" },`],
    });
  }
  return rows;
}

function buildRowMenuCode(cfg: RowCfg): string {
  const rows = rowMenuRows(cfg);
  const trigger =
    cfg.trigger === "utility"
      ? '<ButtonUtility variant="tertiary" icon={<DotsVerticalIcon />} aria-label={`Actions for ${project.name}`} />'
      : '<Button variant="secondary" size="sm" trailing={<ChevronDownIcon />}>Actions</Button>';
  return [
    "const projects = [",
    ...PROJECTS.map((p) => `  { name: "${p.name}", owner: "${p.owner}", status: "${p.status}" },`),
    "];",
    "",
    "{projects.map((project) => (",
    "  <tr key={project.name}>",
    "    <td>{project.name}</td>",
    "    <td>{project.owner}</td>",
    '    <td className="text-right">',
    "      <DropdownMenu",
    `        trigger={${trigger}}`,
    ...(cfg.size !== "md" ? [`        size="${cfg.size}"`] : []),
    ...(cfg.align !== "start" ? [`        align="${cfg.align}"`] : []),
    ...indent(itemsProp(rows), 6),
    "      />",
    "    </td>",
    "  </tr>",
    "))}",
  ].join("\n");
}

function RowActionsPlayground() {
  const [cfg, setCfg] = React.useState<RowCfg>({ trigger: "utility", align: "end", size: "md", destructive: true });

  function set<K extends keyof RowCfg>(key: K, value: RowCfg[K]) {
    setCfg((c) => ({ ...c, [key]: value }));
  }

  const items = rowMenuRows(cfg).map((r) => r.item);

  return (
    <StoryPlayground
      title="Table row actions"
      description={
        <>
          The overflow menu every data table needs: a compact ⋮ trigger pinned to the row's right edge, opening{" "}
          <code className="rounded bg-tertiary px-1 text-xs">align=&quot;end&quot;</code> so the popup hugs the table instead of spilling off it. Delete sits
          below a separator in the destructive tone. Drive the trigger, alignment and density here.
        </>
      }
      preview={
        <Card variant="outlined" padding="none" className="w-full max-w-xl overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="bg-secondary text-xs font-semibold text-tertiary">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Project</th>
                <th className="px-4 py-2.5 font-semibold">Owner</th>
                <th className="px-4 py-2.5 font-semibold">Status</th>
                <th className="px-4 py-2.5">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {PROJECTS.map((p) => (
                <tr key={p.name} className="border-t border-secondary">
                  <td className="px-4 py-3 font-medium text-primary">{p.name}</td>
                  <td className="px-4 py-3">
                    <span className="flex items-center gap-2 whitespace-nowrap text-tertiary">
                      <Avatar size="xs" src={photo(p.img)} name={p.owner} />
                      {p.owner}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <Badge size="sm" variant="outline" color={p.status === "Live" ? "success" : p.status === "In review" ? "warning" : "neutral"} dot>
                      {p.status}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <DropdownMenu
                      size={cfg.size}
                      align={cfg.align}
                      trigger={
                        cfg.trigger === "utility" ? (
                          <ButtonUtility variant="tertiary" icon={<DotsVerticalIcon />} aria-label={`Actions for ${p.name}`} />
                        ) : (
                          <Button variant="secondary" size="sm" trailing={<ChevronDownIcon />}>
                            Actions
                          </Button>
                        )
                      }
                      items={items}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      }
      controls={
        <>
          <ControlSelect label="Trigger" value={cfg.trigger} options={ROW_TRIGGER_OPTIONS} onChange={(v) => set("trigger", v)} />
          <Field label="Align">
            <SegmentedControl aria-label="Align" value={cfg.align} options={ALIGN_2_OPTIONS} onChange={(v) => set("align", v)} />
          </Field>
          <Field label="Size">
            <SegmentedControl aria-label="Size" value={cfg.size} options={SIZE_OPTIONS} onChange={(v) => set("size", v)} />
          </Field>
          <ControlToggle label="Destructive Delete row" checked={cfg.destructive} onChange={(v) => set("destructive", v)} />
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-tertiary">
            {cfg.align === "end"
              ? 'align="end" keeps the popup inside the table\'s right edge — the correct default for a right-pinned ⋮.'
              : 'align="start" grows the popup rightwards from the trigger, so it can overhang a right-pinned column.'}
          </p>
          <CodeBlock code={buildRowMenuCode(cfg)} />
        </div>
      }
    />
  );
}

/* -------- 3 · Document actions: submenu + destructive ----------------------- */

const DOC_ACTIONS_CODE = `<DropdownMenu
  align="end"
  trigger={<ButtonUtility variant="tertiary" icon={<DotsVerticalIcon />} aria-label="Document actions" />}
  items={[
    { label: "Rename", leading: <Pencil01Icon />, shortcut: "⌘R" },
    { label: "Duplicate", leading: <Copy01Icon />, shortcut: "⌘D" },

    {/* submenu — the SAME items key, one level down */}
    { label: "Share", leading: <Share01Icon />, items: [
      { label: "Copy link", leading: <Link01Icon /> },
      { label: "Email link", leading: <Mail01Icon /> },
      { separator: true },
      { label: "Invite teammates", leading: <Users01Icon />, items: [
        { label: "Olivia Rhye" },
        { label: "Phoenix Baker" },
      ]},
    ]},

    {/* a second submenu — export formats */}
    { label: "Export as", leading: <Download01Icon />, items: [
      { label: "PDF" }, { label: "CSV" }, { label: "JSON" },
    ]},

    {/* plan-gated: a disabled submenu never opens */}
    { label: "Version history (Pro)", leading: <Star01Icon />, disabled: true, items: [{ label: "Restore…" }] },

    { separator: true },

    {/* destructive — error text + icon, error-soft highlight on hover */}
    { label: "Delete document", leading: <Trash01Icon />, shortcut: "⌘⌫", variant: "destructive" },
  ]}
/>`;

const DOC_ACTION_ITEMS: DropdownMenuItem[] = [
  { label: "Rename", leading: <Pencil01Icon />, shortcut: "⌘R" },
  { label: "Duplicate", leading: <Copy01Icon />, shortcut: "⌘D" },
  {
    label: "Share",
    leading: <Share01Icon />,
    items: [
      { label: "Copy link", leading: <Link01Icon /> },
      { label: "Email link", leading: <Mail01Icon /> },
      { separator: true },
      { label: "Invite teammates", leading: <Users01Icon />, items: [{ label: "Olivia Rhye" }, { label: "Phoenix Baker" }] },
    ],
  },
  { label: "Export as", leading: <Download01Icon />, items: [{ label: "PDF" }, { label: "CSV" }, { label: "JSON" }] },
  { label: "Version history (Pro)", leading: <Star01Icon />, disabled: true, items: [{ label: "Restore…" }] },
  { separator: true },
  { label: "Delete document", leading: <Trash01Icon />, shortcut: "⌘⌫", variant: "destructive" },
];

function DocumentCard() {
  return (
    <Card className="flex w-full max-w-md items-center gap-3">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-brand-primary text-brand-secondary">
        <File02Icon className="size-5" />
      </span>
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-sm font-semibold text-primary">Q3 product strategy.pdf</span>
        <span className="text-xs text-tertiary">Edited 2 hours ago · 4.2 MB</span>
      </div>
      <DropdownMenu
        align="end"
        trigger={<ButtonUtility variant="tertiary" icon={<DotsVerticalIcon />} aria-label="Document actions" />}
        items={DOC_ACTION_ITEMS}
      />
    </Card>
  );
}

/* ============================================================================ */
/*  BEHAVIORAL — the rubric, each dimension its own interactive playground      */
/* ============================================================================ */

/* -------- Open & keyboard interaction --------------------------------------- */

type OpenMode = "uncontrolled" | "controlled" | "defaultOpen";

const OPEN_MODE_OPTIONS = [
  { value: "uncontrolled", label: "Uncontrolled" },
  { value: "controlled", label: "Controlled (open + onOpenChange)" },
  { value: "defaultOpen", label: "defaultOpen (mounts open)" },
] as const;

type OpenCfg = { mode: OpenMode; modal: boolean; stayOpen: boolean };

function buildOpenKeyboardCode(cfg: OpenCfg, rows: Row[]): string {
  const preamble = [
    "const [open, setOpen] = React.useState(false);",
    "const [clicks, setClicks] = React.useState(0);",
    "const bump = () => setClicks((n) => n + 1);",
    "",
  ];
  return [
    ...preamble,
    "<DropdownMenu",
    '  trigger={<Button variant="secondary" trailing={<ChevronDownIcon />}>File</Button>}',
    ...(cfg.mode === "controlled" ? ["  open={open}"] : []),
    ...(cfg.mode === "defaultOpen" ? ["  defaultOpen"] : []),
    "  onOpenChange={setOpen}",
    ...(cfg.modal ? [] : ["  modal={false}"]),
    ...itemsProp(rows),
    "/>",
  ].join("\n");
}

function OpenKeyboardPlayground() {
  const [cfg, setCfg] = React.useState<OpenCfg>({ mode: "uncontrolled", modal: true, stayOpen: false });
  const [open, setOpen] = React.useState(false);
  const [clicks, setClicks] = React.useState(0);
  // Remount key: switching INTO defaultOpen must mount a fresh instance to show the effect.
  const [nonce, setNonce] = React.useState(0);

  function set<K extends keyof OpenCfg>(key: K, value: OpenCfg[K]) {
    setCfg((c) => ({ ...c, [key]: value }));
    setNonce((n) => n + 1);
  }

  const bump = () => setClicks((n) => n + 1);
  const rows: Row[] = [
    { item: { label: "New file", leading: <PlusIcon />, shortcut: "⌘N" }, code: [`{ label: "New file", leading: <PlusIcon />, shortcut: "⌘N" },`] },
    {
      item: { label: "Duplicate", leading: <Copy01Icon />, shortcut: "⌘D", onClick: bump, closeOnClick: !cfg.stayOpen },
      code: [`{ label: "Duplicate", leading: <Copy01Icon />, shortcut: "⌘D", onClick: bump${cfg.stayOpen ? ", closeOnClick: false" : ""} },`],
    },
    { item: { label: "Rename", leading: <Pencil01Icon /> }, code: [`{ label: "Rename", leading: <Pencil01Icon /> },`] },
    { item: { separator: true }, code: ["{ separator: true },"] },
    {
      item: { label: "Move to trash", leading: <Trash01Icon />, variant: "destructive" },
      code: [`{ label: "Move to trash", leading: <Trash01Icon />, variant: "destructive" },`],
    },
  ];

  return (
    <StoryPlayground
      title="Open & keyboard interaction"
      description={
        <>
          A menu is a keyboard-first control. Open it with <kbd className="rounded bg-tertiary px-1 text-xs">Enter</kbd> /{" "}
          <kbd className="rounded bg-tertiary px-1 text-xs">Space</kbd> or <kbd className="rounded bg-tertiary px-1 text-xs">↓</kbd>, walk the rows with the
          arrows (Base UI moves real DOM focus, so the highlighted row also draws the 2px inset outline), jump with{" "}
          <kbd className="rounded bg-tertiary px-1 text-xs">Home</kbd>/<kbd className="rounded bg-tertiary px-1 text-xs">End</kbd>, type-ahead to a label, and
          close with <kbd className="rounded bg-tertiary px-1 text-xs">Esc</kbd> — focus returns to the trigger. Drive open-state ownership and the
          close-on-click contract here.
        </>
      }
      preview={
        <div className="flex flex-col items-center gap-3">
          <div className="flex items-center gap-3">
            {cfg.mode === "controlled" ? (
              <Button variant="secondary" onClick={() => setOpen((o) => !o)}>
                {open ? "Close" : "Open"} from outside
              </Button>
            ) : null}
            <DropdownMenu
              key={`${cfg.mode}-${nonce}`}
              trigger={chevron("File")}
              open={cfg.mode === "controlled" ? open : undefined}
              defaultOpen={cfg.mode === "defaultOpen" ? true : undefined}
              onOpenChange={setOpen}
              modal={cfg.modal}
              items={rows.map((r) => r.item)}
            />
          </div>
          <StateLine>
            open: {String(open)} · Duplicate clicked ×{clicks}
          </StateLine>
        </div>
      }
      controls={
        <>
          <ControlSelect label="Open state" value={cfg.mode} options={OPEN_MODE_OPTIONS} onChange={(v) => set("mode", v)} />
          <ControlToggle label="Modal (focus trap + scroll lock)" checked={cfg.modal} onChange={(v) => set("modal", v)} />
          <ControlToggle label="Duplicate stays open (closeOnClick: false)" checked={cfg.stayOpen} onChange={(v) => set("stayOpen", v)} />
          <button
            type="button"
            onClick={() => {
              setNonce((n) => n + 1);
              setClicks(0);
            }}
            className="rounded-lg border border-secondary bg-primary px-3 py-2 text-sm font-semibold text-secondary transition-colors hover:bg-tertiary"
          >
            Remount (re-arm defaultOpen)
          </button>
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-tertiary">
            {cfg.mode === "controlled"
              ? "Controlled: the menu only opens when your state says so — the outside button and the trigger both go through setOpen."
              : cfg.mode === "defaultOpen"
                ? "defaultOpen: the menu mounts already open, then owns its own state. Remount to see it again."
                : "Uncontrolled: the menu owns its open state; onOpenChange still reports every transition."}{" "}
            {cfg.stayOpen
              ? "Duplicate carries closeOnClick: false — click it repeatedly and the popup stays put (right for a repeatable action)."
              : "Duplicate closes the menu on click (the default)."}{" "}
            {cfg.modal ? "Modal: focus is trapped and the page behind is scroll-locked." : "Non-modal: no focus trap, and the page keeps scrolling while open."}
          </p>
          <CodeBlock code={buildOpenKeyboardCode(cfg, rows)} />
        </div>
      }
    />
  );
}

/* -------- Overflow & quantity ----------------------------------------------- */

type OverflowCfg = { count: number; longLabels: boolean; wide: boolean };

const COUNT_OPTIONS = [
  { value: "0", label: "0 — empty" },
  { value: "5", label: "5 — fits" },
  { value: "12", label: "12 — scrolls" },
  { value: "25", label: "25 — scrolls" },
  { value: "60", label: "60 — long scroll" },
] as const;

const LONG_ROWS: DropdownMenuItem[] = [
  { label: "Download quarterly financial report (PDF, 4.2 MB)", leading: <Download01Icon />, shortcut: "⌘⇧E" },
  { label: "Copy shareable link with view-only permissions", leading: <Link01Icon />, shortcut: "⌘L" },
  { label: "Short one", leading: <Copy01Icon /> },
];

function overflowItems(cfg: OverflowCfg): DropdownMenuItem[] {
  if (cfg.longLabels) return LONG_ROWS;
  return MANY_ZONES.slice(0, cfg.count).map((tz) => ({ label: tz }));
}

function buildOverflowCode(cfg: OverflowCfg): string {
  const width = cfg.wide ? ['  className="w-80"'] : [];
  if (cfg.longLabels) {
    return [
      "<DropdownMenu",
      '  trigger={<Button variant="secondary" trailing={<ChevronDownIcon />}>Export</Button>}',
      ...width,
      "  items={[",
      "    {/* the popup grows to the longest row, then the label ellipsizes at the 22rem cap */}",
      '    { label: "Download quarterly financial report (PDF, 4.2 MB)", leading: <Download01Icon />, shortcut: "⌘⇧E" },',
      '    { label: "Copy shareable link with view-only permissions", leading: <Link01Icon />, shortcut: "⌘L" },',
      '    { label: "Short one", leading: <Copy01Icon /> },',
      "  ]}",
      "/>",
    ].join("\n");
  }
  if (cfg.count === 0) {
    return [
      "{/* An empty items array renders a bare surface — there is no built-in empty",
      "    message, so compose one as a disabled row when a list can come back empty. */}",
      "<DropdownMenu",
      '  trigger={<Button variant="secondary" trailing={<ChevronDownIcon />}>Timezone</Button>}',
      ...width,
      "  items={[]}",
      "/>",
    ].join("\n");
  }
  return [
    `const zones = ["Pacific/Honolulu (UTC−10)", "America/Anchorage (UTC−9)", /* …${cfg.count} in total */];`,
    "",
    "<DropdownMenu",
    '  trigger={<Button variant="secondary" trailing={<ChevronDownIcon />}>Timezone</Button>}',
    ...width,
    "  items={zones.map((tz) => ({ label: tz }))}",
    "/>",
  ].join("\n");
}

function OverflowPlayground() {
  const [cfg, setCfg] = React.useState<OverflowCfg>({ count: 25, longLabels: false, wide: false });

  function set<K extends keyof OverflowCfg>(key: K, value: OverflowCfg[K]) {
    setCfg((c) => ({ ...c, [key]: value }));
  }

  const scrolls = !cfg.longLabels && cfg.count > 8;

  return (
    <StoryPlayground
      title="Overflow & quantity"
      description={
        <>
          Two directions of overflow. <strong>Vertically</strong>, the popup caps at Base UI's{" "}
          <code className="rounded bg-tertiary px-1 text-xs">--available-height</code> and the rows scroll inside an inner viewport, with a soft edge-fade
          masking whichever edge is clipped — the surface never grows past the viewport. <strong>Horizontally</strong>, the popup is content-width (
          <code className="rounded bg-tertiary px-1 text-xs">w-fit</code>): the widest row is the width, floored at 192px so a three-row menu still reads as a
          panel, and capped at <code className="rounded bg-tertiary px-1 text-xs">min(--available-width, 22rem)</code> — where a long label finally truncates
          with an ellipsis while its shortcut stays pinned right.
        </>
      }
      preview={
        <DropdownMenu
          className={cfg.wide ? "w-80" : undefined}
          trigger={chevron(cfg.longLabels ? "Export" : `Timezone (${cfg.count})`)}
          items={overflowItems(cfg)}
        />
      }
      controls={
        <>
          <ControlSelect label="Items" value={String(cfg.count)} options={COUNT_OPTIONS} onChange={(v) => set("count", Number(v))} />
          <ControlToggle label="Long labels (grow, then truncate)" checked={cfg.longLabels} onChange={(v) => set("longLabels", v)} />
          <ControlToggle label='Wide popup (className="w-80")' checked={cfg.wide} onChange={(v) => set("wide", v)} />
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-tertiary">
            {cfg.longLabels
              ? "Long labels: the popup grows to the longest row until the 22rem cap, then each row truncates to one line — the shortcut never gets pushed out. Pin a narrower width to force the ellipsis sooner."
              : cfg.count === 0
                ? "Zero rows renders a bare surface — DropdownMenu has no emptyMessage prop, so compose an empty state as a single disabled row."
                : scrolls
                  ? "This list outgrows the cap: scroll inside the popup and watch the fade appear at the clipped edge. Page scroll behind it is locked (modal)."
                  : "Five rows fit inside the cap — no scroll, no fade. Grow the count to push it past the available height."}
          </p>
          <CodeBlock code={buildOverflowCode(cfg)} />
        </div>
      }
    />
  );
}

/* -------- Disabled rows ------------------------------------------------------ */

type DisabledCfg = { action: boolean; submenu: boolean; option: boolean; destructive: boolean };

/** `disabled: true` fragment for the generated snippet (empty when the row stays active). */
const d = (on: boolean) => (on ? ", disabled: true" : "");

function disabledRows(cfg: DisabledCfg): Row[] {
  return [
    { item: { label: "Edit", leading: <Pencil01Icon /> }, code: [`{ label: "Edit", leading: <Pencil01Icon /> },`] },
    {
      item: { label: "Add to favorites (Pro)", leading: <Star01Icon />, disabled: cfg.action },
      code: [`{ label: "Add to favorites (Pro)", leading: <Star01Icon />${d(cfg.action)} },`],
    },
    {
      item: {
        label: "Export as (Pro)",
        leading: <Download01Icon />,
        disabled: cfg.submenu,
        items: [{ label: "PDF" }, { label: "CSV" }],
      },
      code: [`{ label: "Export as (Pro)", leading: <Download01Icon />${d(cfg.submenu)}, items: [`, `  { label: "PDF" },`, `  { label: "CSV" },`, `]},`],
    },
    {
      item: {
        type: "radio",
        label: "Visibility",
        defaultValue: "team",
        options: [
          { value: "team", label: "Team" },
          { value: "public", label: "Public (Pro)", disabled: cfg.option },
        ],
      },
      code: [
        `{ type: "radio", label: "Visibility", defaultValue: "team", options: [`,
        `  { value: "team", label: "Team" },`,
        `  { value: "public", label: "Public (Pro)"${d(cfg.option)} },`,
        `]},`,
      ],
    },
    { item: { separator: true }, code: ["{ separator: true },"] },
    {
      item: { label: "Delete", leading: <Trash01Icon />, variant: "destructive", disabled: cfg.destructive },
      code: [`{ label: "Delete", leading: <Trash01Icon />, variant: "destructive"${d(cfg.destructive)} },`],
    },
  ];
}

function DisabledPlayground() {
  const [cfg, setCfg] = React.useState<DisabledCfg>({ action: true, submenu: true, option: true, destructive: false });

  function set<K extends keyof DisabledCfg>(key: K, value: DisabledCfg[K]) {
    setCfg((c) => ({ ...c, [key]: value }));
  }

  const rows = disabledRows(cfg);
  const count = Object.values(cfg).filter(Boolean).length;

  return (
    <StoryPlayground
      title="Disabled rows"
      description="A plan-gated menu. Every row kind takes disabled — a plain action, a submenu (which then never opens, on hover or →), a single radio option, and a destructive row. Disabling keeps the row's own color and fades it to opacity-50 with a not-allowed cursor (the house rule — never a gray swap), and arrow keys still land on it so a screen reader can announce why it is unavailable."
      preview={
        <div>
          <DropdownMenu trigger={chevron("Actions")} items={rows.map((r) => r.item)} />
        </div>
      }
      controls={
        <>
          <ControlToggle label="Disable an action row" checked={cfg.action} onChange={(v) => set("action", v)} />
          <ControlToggle label="Disable the submenu" checked={cfg.submenu} onChange={(v) => set("submenu", v)} />
          <ControlToggle label="Disable a radio option" checked={cfg.option} onChange={(v) => set("option", v)} />
          <ControlToggle label="Disable the destructive row" checked={cfg.destructive} onChange={(v) => set("destructive", v)} />
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-tertiary">
            {count === 0
              ? "Nothing is gated — every row is active. Toggle a switch to see the faded, non-activatable state."
              : `${count} row${count === 1 ? "" : "s"} gated. Open the menu and arrow onto one: it highlights and takes focus, but Enter does nothing${cfg.submenu ? ", and the disabled submenu refuses to open" : ""}.`}
          </p>
          <CodeBlock
            code={["<DropdownMenu", '  trigger={<Button variant="secondary" trailing={<ChevronDownIcon />}>Actions</Button>}', ...itemsProp(rows), "/>"].join(
              "\n"
            )}
          />
        </div>
      }
    />
  );
}

/* -------- Checkbox rows ------------------------------------------------------ */

type CheckCfg = { indicator: "checkmark" | "checkbox"; icons: boolean; controlled: boolean; disabled: boolean };

const INDICATOR_OPTIONS = [
  { value: "checkmark", label: "Checkmark" },
  { value: "checkbox", label: "Checkbox box" },
] as const;

const CHECK_ROWS = [
  { key: "preview", label: "Show preview", icon: "Eye" },
  { key: "autosave", label: "Auto-save to cloud", icon: "Cloud" },
  { key: "wrap", label: "Word wrap", icon: "Layers" },
] as const;

const CHECK_ICON: Record<string, React.ReactNode> = { preview: <EyeIcon />, autosave: <Cloud01Icon />, wrap: <LayersThree01Icon /> };

function CheckboxPlayground() {
  const [cfg, setCfg] = React.useState<CheckCfg>({ indicator: "checkmark", icons: true, controlled: true, disabled: true });
  const [state, setState] = React.useState<Record<string, boolean>>({ preview: true, autosave: false, wrap: true });

  function set<K extends keyof CheckCfg>(key: K, value: CheckCfg[K]) {
    setCfg((c) => ({ ...c, [key]: value }));
  }

  const rows: Row[] = CHECK_ROWS.map((r) => {
    const lead = cfg.icons ? `, leading: <${r.icon} />` : "";
    const ind = cfg.indicator === "checkbox" ? `, selectionIndicator: "checkbox"` : "";
    const bind = cfg.controlled
      ? `, checked: state.${r.key}, onCheckedChange: (v) => set("${r.key}", v)`
      : `, defaultChecked: ${String(state[r.key] ?? false)}`;
    return {
      item: {
        type: "checkbox" as const,
        label: r.label,
        leading: cfg.icons ? CHECK_ICON[r.key] : undefined,
        selectionIndicator: cfg.indicator,
        checked: cfg.controlled ? (state[r.key] ?? false) : undefined,
        defaultChecked: cfg.controlled ? undefined : (state[r.key] ?? false),
        onCheckedChange: cfg.controlled ? (v: boolean) => setState((s) => ({ ...s, [r.key]: v })) : undefined,
      },
      code: [`{ type: "checkbox", label: "${r.label}"${lead}${ind}${bind} },`],
    };
  });

  if (cfg.disabled) {
    const lead = cfg.icons ? ", leading: <Cloud01Icon />" : "";
    const ind = cfg.indicator === "checkbox" ? `, selectionIndicator: "checkbox"` : "";
    rows.push({
      item: {
        type: "checkbox",
        label: "Sync across devices (Pro)",
        leading: cfg.icons ? <Cloud01Icon /> : undefined,
        selectionIndicator: cfg.indicator,
        disabled: true,
      },
      code: [`{ type: "checkbox", label: "Sync across devices (Pro)"${lead}${ind}, disabled: true },`],
    });
  }

  const on = CHECK_ROWS.filter((r) => state[r.key]).map((r) => r.label);

  return (
    <StoryPlayground
      title="Checkbox rows"
      description={
        <>
          <code className="rounded bg-tertiary px-1 text-xs">type: &quot;checkbox&quot;</code> rows are multi-select toggles that keep the menu open on click.
          The selection marker moves with the leading slot: with no icon it sits <strong>leading</strong>, with one it moves <strong>trailing</strong> — and its
          space is reserved while unchecked so rows never jump. Switch the marker between the brand checkmark and a real checkbox box.
        </>
      }
      preview={
        <div className="flex flex-col items-center gap-3">
          <DropdownMenu key={`${cfg.controlled}-${cfg.indicator}`} trigger={chevron("View options")} items={rows.map((r) => r.item)} />
          <StateLine>{on.length > 0 ? `on: ${on.join(", ")}` : "nothing enabled"}</StateLine>
        </div>
      }
      controls={
        <>
          <Field label="selectionIndicator">
            <SegmentedControl aria-label="Selection indicator" value={cfg.indicator} options={INDICATOR_OPTIONS} onChange={(v) => set("indicator", v)} />
          </Field>
          <ControlToggle label="Leading icons (marker moves trailing)" checked={cfg.icons} onChange={(v) => set("icons", v)} />
          <ControlToggle label="Controlled (checked + onCheckedChange)" checked={cfg.controlled} onChange={(v) => set("controlled", v)} />
          <ControlToggle label="Add a disabled row" checked={cfg.disabled} onChange={(v) => set("disabled", v)} />
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-tertiary">
            {cfg.controlled
              ? "Controlled: every toggle round-trips through your state, so the readout below the menu stays in sync."
              : "Uncontrolled: defaultChecked seeds each row and the menu owns the state from there — the readout no longer follows it."}{" "}
            {cfg.icons ? "With icons present the marker rides the trailing edge." : "With no icon the marker takes the leading slot."}
          </p>
          <CodeBlock
            code={[
              ...(cfg.controlled
                ? [
                    "const [state, setState] = React.useState({ preview: true, autosave: false, wrap: true });",
                    "const set = (key, value) => setState((s) => ({ ...s, [key]: value }));",
                    "",
                  ]
                : []),
              "<DropdownMenu",
              '  trigger={<Button variant="secondary" trailing={<ChevronDownIcon />}>View options</Button>}',
              ...itemsProp(rows),
              "/>",
            ].join("\n")}
          />
        </div>
      }
    />
  );
}

/* -------- Radio cluster ------------------------------------------------------ */

type RadioCfg = { controlled: boolean; heading: boolean; icons: boolean; disabled: boolean };

const SORTS = [
  { value: "name", label: "Name", icon: "FileText" },
  { value: "date", label: "Date modified", icon: "Layers" },
  { value: "size", label: "Size", icon: "Archive" },
] as const;

const SORT_ICON: Record<string, React.ReactNode> = { name: <File02Icon />, date: <LayersThree01Icon />, size: <ArchiveIcon /> };

function RadioPlayground() {
  const [cfg, setCfg] = React.useState<RadioCfg>({ controlled: true, heading: true, icons: false, disabled: true });
  const [sort, setSort] = React.useState("name");

  function set<K extends keyof RadioCfg>(key: K, value: RadioCfg[K]) {
    setCfg((c) => ({ ...c, [key]: value }));
  }

  const options: Array<{ value: string; label: string; leading?: React.ReactNode }> = SORTS.map((o) => ({
    value: o.value,
    label: o.label,
    leading: cfg.icons ? SORT_ICON[o.value] : undefined,
  }));
  const optionCode = SORTS.map((o) => `  { value: "${o.value}", label: "${o.label}"${cfg.icons ? `, leading: <${o.icon} />` : ""} },`);
  if (cfg.disabled) {
    options.push({ value: "owner", label: "Owner (Pro)", leading: undefined });
    optionCode.push(`  { value: "owner", label: "Owner (Pro)", disabled: true },`);
  }

  const rows: Row[] = [
    {
      item: {
        type: "radio",
        label: cfg.heading ? "Sort by" : undefined,
        value: cfg.controlled ? sort : undefined,
        defaultValue: cfg.controlled ? undefined : "name",
        onValueChange: cfg.controlled ? setSort : undefined,
        options: options.map((o, i) => ({ ...o, disabled: cfg.disabled && i === options.length - 1 })),
      },
      code: [
        `{ type: "radio"${cfg.heading ? `, label: "Sort by"` : ""}${cfg.controlled ? ", value: sort, onValueChange: setSort" : `, defaultValue: "name"`}, options: [`,
        ...optionCode,
        `]},`,
      ],
    },
  ];

  return (
    <StoryPlayground
      title="Radio cluster"
      description={
        <>
          A <code className="rounded bg-tertiary px-1 text-xs">type: &quot;radio&quot;</code> entry is a single-select cluster: exactly one option is checked,
          and the whole cluster shares one <code className="rounded bg-tertiary px-1 text-xs">value</code>. Like checkbox rows, the checkmark sits leading until
          a leading icon claims the slot. A disabled option stays reachable by arrow keys but can never be selected.
        </>
      }
      preview={
        <div className="flex flex-col items-center gap-3">
          <DropdownMenu key={String(cfg.controlled)} trigger={chevron("Sort by")} items={rows.map((r) => r.item)} />
          <StateLine>{cfg.controlled ? `value: ${sort}` : "uncontrolled — the menu owns the value"}</StateLine>
        </div>
      }
      controls={
        <>
          <ControlToggle label="Controlled (value + onValueChange)" checked={cfg.controlled} onChange={(v) => set("controlled", v)} />
          <ControlToggle label="Cluster heading (label)" checked={cfg.heading} onChange={(v) => set("heading", v)} />
          <ControlToggle label="Leading icons (checkmark moves trailing)" checked={cfg.icons} onChange={(v) => set("icons", v)} />
          <ControlToggle label="Add a disabled option" checked={cfg.disabled} onChange={(v) => set("disabled", v)} />
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-tertiary">
            {cfg.controlled
              ? `Controlled — the selection lives in your state (currently “${sort}”), so the trigger label or a table sort can read it.`
              : "Uncontrolled — defaultValue seeds the cluster and the menu keeps the value internally."}{" "}
            {cfg.heading
              ? "The label prop renders the cluster heading (a Menu.GroupLabel)."
              : "With no label the cluster renders bare, flush with its siblings."}
          </p>
          <CodeBlock
            code={[
              ...(cfg.controlled ? ['const [sort, setSort] = React.useState("name");', ""] : []),
              "<DropdownMenu",
              '  trigger={<Button variant="secondary" trailing={<ChevronDownIcon />}>Sort by</Button>}',
              ...itemsProp(rows),
              "/>",
            ].join("\n")}
          />
        </div>
      }
    />
  );
}

/* ============================================================================ */
/*  REFERENCE — the exhaustive matrix (appendix)                                */
/* ============================================================================ */

const TRIGGERS_CODE = `${ACCOUNT_ITEMS_CODE}

{/* Button — the default affordance, chevron trailing */}
<DropdownMenu trigger={<Button variant="secondary" trailing={<ChevronDownIcon />}>Button trigger</Button>} items={items} />

{/* Icon-only ⋮ overflow — compose a ButtonUtility (there is no built-in DotsTrigger) */}
<DropdownMenu align="end" trigger={<ButtonUtility variant="tertiary" icon={<DotsVerticalIcon />} aria-label="Row actions" />} items={items} />

{/* Avatar wrapped in a focusable button — the account-menu pattern */}
<DropdownMenu align="end" trigger={
  <button type="button" aria-label="Open account menu" className="rounded-full outline-none">
    <Avatar size="md" src="https://i.pravatar.cc/150?img=12" name="Phoenix Baker" />
  </button>
} items={items} />

{/* Bare text button — any element works; the menu composes onto it via Base UI's render */}
<DropdownMenu
  trigger={<button type="button" className="text-sm font-semibold text-secondary outline-none">Bare text trigger</button>}
  items={items}
/>`;

const ANATOMY_CODE = `items={[
  {/* leading icon + label + shortcut hint */}
  { label: "Profile", leading: <User01Icon />, shortcut: "⌘P" },

  {/* trailing node — any element (Badge, kbd, dot); renders after the shortcut */}
  { label: "Invite members", leading: <UserPlus01Icon />, trailing: <Badge size="sm" color="brand">New</Badge> },

  {/* leading status dot — the same Indicator the Avatar uses */}
  { label: "Olivia Rhye", leading: <Indicator size="sm" color="success" /> },

  {/* onClick — the menu closes on click unless closeOnClick is false */}
  { label: "Keyboard shortcuts", leading: <Keyboard01Icon />, shortcut: "⌘K", onClick: () => {} },

  {/* href — the row renders as an <a> */}
  { label: "Open docs", leading: <LinkExternal01Icon />, href: "https://www.untitledui.com" },

  {/* className — layout only, merged via cn() */}
  { label: "Roomier row", leading: <Users01Icon />, className: "py-3" },

  {/* variant: "destructive" — error text + icon, error-soft highlight */}
  { label: "Delete", leading: <Trash01Icon />, shortcut: "⌘⌫", variant: "destructive" },
]}`;

const ACTIVE_CODE = `items={[
  {/* idle rows — the branch's other destinations */}
  { label: "All employees", leading: <Users01Icon />, href: "/employee" },
  { label: "Create", leading: <UserPlus01Icon />, href: "/employee/create" },

  { separator: true },

  {/* active on a submenu — the branch HOLDING the current row. Same mark,
      but no aria-current: it is a path, not a destination, and only one
      element on a page may claim it. */}
  { label: "Contracts", leading: <File02Icon />, active: true, items: [
    { label: "Drafts", leading: <Pencil01Icon />, href: "/employee/contracts/drafts" },

    {/* active on an action row — where you ARE: brand fill + aria-current="page" */}
    { label: "Signed", leading: <ArchiveIcon />, href: "/employee/contracts/signed", active: true },
  ]},
]}`;

const GROUPS_CODE = `items={[
  {/* a titled cluster — the heading is aria-labelledby-wired */}
  { group: "My account", items: [
    { label: "Profile", leading: <User01Icon />, shortcut: "⌘P" },
    { label: "Billing", leading: <CreditCard01Icon />, shortcut: "⌘B" },
  ]},

  { separator: true },

  {/* a second cluster */}
  { group: "Team", items: [
    { label: "Invite users", leading: <UserPlus01Icon /> },
    { label: "Manage team", leading: <Users01Icon /> },
  ]},

  { separator: true },

  {/* an ungrouped row, divided from the clusters above */}
  { label: "Sign out", leading: <LogOut01Icon />, shortcut: "⇧⌘Q", variant: "destructive" },
]}`;

const DEEP_CODE = `// One recursive builder — every level is the same shape:
function deepMenu(level, max) {
  if (level >= max) return [{ label: \`Level \${level} — bottom reached\`, leading: <Flag01Icon />, variant: "destructive" }];
  return [
    { label: \`You are at level \${level}\` },
    { separator: true },
    { label: \`Go deeper → level \${level + 1}\`, leading: <ChevronRightDoubleIcon />, items: deepMenu(level + 1, max) },
  ];
}

<DropdownMenu trigger={<Button variant="secondary" trailing={<ChevronDownIcon />}>Dig 12 levels</Button>} items={deepMenu(1, 12)} />`;

const SLOTS_CODE = `{/* header — a pinned node above the item list, with a bottom hairline */}
<DropdownMenu
  className="w-60"
  trigger={<Button variant="secondary" trailing={<ChevronDownIcon />}>Header slot</Button>}
  header={<AvatarLabelGroup size="md" src="https://i.pravatar.cc/150?img=47" title="Olivia Rhye" subtitle="olivia@untitledui.com" />}
  items={[{ label: "View profile", leading: <User01Icon /> }, { label: "Settings", leading: <Settings01Icon /> }]}
/>

{/* footer — a pinned node below the item list, with a top hairline */}
<DropdownMenu
  className="w-60"
  trigger={<Button variant="secondary" trailing={<ChevronDownIcon />}>Footer slot</Button>}
  footer={<Button variant="secondary" size="xs" className="w-full">Sign out</Button>}
  items={[{ label: "View profile", leading: <User01Icon /> }, { label: "Settings", leading: <Settings01Icon /> }]}
/>`;

const PLACEMENT_CODE = `${SIMPLE_ITEMS_CODE}

{/* side + align — the edge the popup grows from, and its position along that edge */}
<DropdownMenu side="bottom" align="start" trigger={<Button variant="secondary" trailing={<ChevronDownIcon />}>bottom · start</Button>} items={items} />
<DropdownMenu side="bottom" align="end" trigger={<Button variant="secondary" trailing={<ChevronDownIcon />}>bottom · end</Button>} items={items} />
<DropdownMenu side="right" align="start" trigger={<Button variant="secondary" trailing={<ChevronDownIcon />}>right · start</Button>} items={items} />
<DropdownMenu side="top" align="center" trigger={<Button variant="secondary" trailing={<ChevronDownIcon />}>top · center</Button>} items={items} />

{/* width — the popup is content-width; pin or widen it through the layout-only className */}
<DropdownMenu className="w-80" trigger={<Button variant="secondary" trailing={<ChevronDownIcon />}>Wide (w-80)</Button>} items={items} />`;

/* ---------------------------------------------------------------- page */

export function DropdownMenuPage() {
  return (
    <div className="flex flex-col gap-12">
      <PageHeader
        title="Dropdown menu"
        description="An action menu triggered by a button, expressed as flat data: a `trigger` element plus an `items` array whose entries are actions, separators, groups, submenus (recursive), checkbox items, or a radio cluster — with leading icons, trailing shortcuts, a destructive tone, and pinned header/footer node slots. Three sizes, four sides, three alignments. Behavior + a11y from Base UI Menu; portalled surface."
        importLine={'import { DropdownMenu } from "jenosizeui"'}
      />

      {/* ============================ KITCHEN-SINK PLAYGROUND ============================ */}
      <DropdownMenuPlayground />

      {/* ================================= STORIES ====================================== */}
      <Category title="Stories" description="The menu doing real work — the three contexts it actually ships in, and how it behaves when reality gets messy." />

      <ExampleBlock
        hero
        title="Account menu (avatar trigger)"
        description="The canonical app-bar composition: an Avatar wrapped in a focusable button opens a w-60 menu whose header slot holds the profile card and whose footer slot holds Sign out — the flat analog of Dialog's node slots. Between them: icons, shortcuts, a Dark-mode checkbox row that keeps the menu open, and a Support submenu. Open it — this is the hero."
        code={ACCOUNT_MENU_CODE}
      >
        <div className="w-full">
          <AppBar />
        </div>
      </ExampleBlock>

      <RowActionsPlayground />

      <ExampleBlock
        title="Document actions (submenu + destructive)"
        description="A file card's ⋮ menu: two submenus (Share nests one level deeper into Invite teammates, Export as lists formats), a plan-gated submenu that never opens, and Delete isolated below a separator in the destructive tone — the shape almost every content app ships."
        code={DOC_ACTIONS_CODE}
      >
        <div className="w-full">
          <DocumentCard />
        </div>
      </ExampleBlock>

      {/* ============================ BEHAVIORAL (the rubric) =========================== */}
      <Category
        title="Under real-world conditions"
        description="The behaviours a variant grid never shows: how it opens and takes the keyboard, what a 60-row list does, what a gated row looks like, and how the two stateful row kinds hold their value. (Media resilience is N/A — a menu renders no intrinsic media; the empty case is covered as the 0-item scenario below.)"
      />

      <OpenKeyboardPlayground />

      <OverflowPlayground />

      <DisabledPlayground />

      <CheckboxPlayground />

      <RadioPlayground />

      {/* =============================== REFERENCE ====================================== */}
      <Category
        title="Reference"
        description="The exhaustive matrix — every size, trigger, item kind, slot and placement. DropdownMenu ships no sibling components, so there is no family section; coverage lives here so the stories above can stay focused."
      />

      <ExampleBlock
        title="Sizes"
        description="sm · md (default) · lg — drives item padding, text and icon size for the whole menu. md is the Untitled UI density (16px icons at a 2.25px stroke); sm/lg are house extrapolations. Open each to compare."
        code={`${ACCOUNT_ITEMS_CODE}

{(["sm", "md", "lg"]).map((size) => (
  <DropdownMenu
    key={size}
    size={size}
    trigger={<Button variant="secondary" size={size} trailing={<ChevronDownIcon />}>{size}</Button>}
    items={items}
  />
))}`}
      >
        {(["sm", "md", "lg"] as const).map((s) => (
          <DropdownMenu key={s} size={s} trigger={chevron(s.toUpperCase(), s)} items={ACCOUNT_ITEMS} />
        ))}
      </ExampleBlock>

      <ExampleBlock
        title="Trigger patterns"
        description="Anything can open a menu via the trigger prop: a Button (render-composed); a compact ButtonUtility ⋮ for table-row overflow; an Avatar wrapped in a focusable button; or a bare text button. The trigger is any element — the menu composes onto it."
        code={TRIGGERS_CODE}
      >
        <DropdownMenu trigger={chevron("Button trigger")} items={ACCOUNT_ITEMS} />

        <DropdownMenu align="end" trigger={<ButtonUtility variant="tertiary" icon={<DotsVerticalIcon />} aria-label="Row actions" />} items={ACCOUNT_ITEMS} />

        <DropdownMenu
          align="end"
          trigger={
            <button type="button" aria-label="Open account menu" className="rounded-full outline-none">
              <Avatar size="md" src={photo(12)} name="Phoenix Baker" />
            </button>
          }
          items={ACCOUNT_ITEMS}
        />

        <DropdownMenu
          trigger={
            <button type="button" className="text-sm font-semibold text-secondary outline-none">
              Bare text trigger
            </button>
          }
          items={SIMPLE_ITEMS}
        />
      </ExampleBlock>

      <ExampleBlock
        title="Item anatomy"
        description="One action row = leading (fg-quaternary) + semibold label + shortcut (fg-subtle) + a free-form trailing node, plus the behavior props onClick / href / closeOnClick and a layout-only className. Status dots ride the leading slot; badges ride trailing. Every row kind accepts disabled."
        code={ANATOMY_CODE}
      >
        <div>
          <DropdownMenu
            className="w-72"
            trigger={chevron("Anatomy")}
            items={[
              { label: "Profile", leading: <User01Icon />, shortcut: "⌘P" },
              {
                label: "Invite members",
                leading: <UserPlus01Icon />,
                trailing: (
                  <Badge size="sm" color="brand">
                    New
                  </Badge>
                ),
              },
              { label: "Olivia Rhye", leading: <Indicator size="sm" color="success" /> },
              { label: "Keyboard shortcuts", leading: <Keyboard01Icon />, shortcut: "⌘K", onClick: () => {} },
              { label: "Open docs", leading: <LinkExternal01Icon />, href: "https://www.untitledui.com" },
              { label: "Roomier row", leading: <Users01Icon />, className: "py-3" },
              { separator: true },
              { label: "Delete", leading: <Trash01Icon />, shortcut: "⌘⌫", variant: "destructive" },
            ]}
          />
        </div>

        <div>
          <DropdownMenu
            trigger={chevron("Edit")}
            items={[
              { label: "Duplicate", leading: <Copy01Icon />, shortcut: "⌘D" },
              { label: "Rename", leading: <Pencil01Icon /> },
              { separator: true },
              { label: "Delete", leading: <Trash01Icon />, shortcut: "⌘⌫", variant: "destructive" },
            ]}
          />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="The current destination (active)"
        description='active marks the row you are already on — brand fill, brand label and icon, plus aria-current="page". It survives hover and keyboard highlight (the fill steps up instead of falling back to the neutral one), and a submenu carrying it keeps the mark the whole time it is open, so the path to the current row stays readable a level down. This is where you are, not what you picked — for the latter use a checkbox or radio row. It is what a collapsed <SidebarNavigation> branch uses when its children fly out as this menu.'
        code={ACTIVE_CODE}
      >
        <DropdownMenu
          trigger={chevron("Employee")}
          items={[
            { label: "All employees", leading: <Users01Icon />, href: "#/components/dropdown-menu" },
            { label: "Create", leading: <UserPlus01Icon />, href: "#/components/dropdown-menu" },
            { separator: true },
            {
              label: "Contracts",
              leading: <File02Icon />,
              active: true,
              items: [
                { label: "Drafts", leading: <Pencil01Icon />, href: "#/components/dropdown-menu" },
                { label: "Signed", leading: <ArchiveIcon />, href: "#/components/dropdown-menu", active: true },
              ],
            },
          ]}
        />
      </ExampleBlock>

      <ExampleBlock
        title="Groups & separators"
        description="A { group, items } entry sections related actions under an aria-labelledby-wired heading; a { separator: true } entry divides distinct clusters. Both nest anywhere in the tree."
        code={GROUPS_CODE}
      >
        <DropdownMenu
          trigger={chevron("Workspace")}
          items={[
            {
              group: "My account",
              items: [
                { label: "Profile", leading: <User01Icon />, shortcut: "⌘P" },
                { label: "Billing", leading: <CreditCard01Icon />, shortcut: "⌘B" },
              ],
            },
            { separator: true },
            {
              group: "Team",
              items: [
                { label: "Invite users", leading: <UserPlus01Icon /> },
                { label: "Manage team", leading: <Users01Icon /> },
              ],
            },
            { separator: true },
            { label: "Sign out", leading: <LogOut01Icon />, shortcut: "⇧⌘Q", variant: "destructive" },
          ]}
        />
      </ExampleBlock>

      <ExampleBlock
        title="Submenus (multi-level)"
        description="An entry with nested items becomes a submenu — recursive to any depth via the same items key. Submenus open on the right, top-aligned, overlapping the parent by 6px (the Untitled UI offset). Hover or press → to open; ← closes."
        code={`items={[
  { label: "New file", leading: <PlusIcon />, shortcut: "⌘N" },
  { separator: true },

  {/* level 1 */}
  { label: "Share", leading: <Share01Icon />, items: [
    { label: "Email link", leading: <Mail01Icon /> },

    {/* level 2 — the same key, one level deeper */}
    { label: "Invite teammates", leading: <Users01Icon />, items: [
      { label: "Olivia Rhye" },
      { label: "Phoenix Baker" },
    ]},
  ]},

  {/* a disabled submenu never opens */}
  { label: "Favorites (Pro)", leading: <Star01Icon />, disabled: true, items: [{ label: "Starred" }] },
]}`}
      >
        <DropdownMenu
          trigger={chevron("File")}
          items={[
            { label: "New file", leading: <PlusIcon />, shortcut: "⌘N" },
            { label: "Duplicate", leading: <Copy01Icon /> },
            { separator: true },
            {
              label: "Share",
              leading: <Share01Icon />,
              items: [
                { label: "Email link", leading: <Mail01Icon /> },
                { label: "Message", leading: <MessageSquare01Icon /> },
                { separator: true },
                {
                  label: "Invite teammates",
                  leading: <Users01Icon />,
                  items: [{ label: "Olivia Rhye" }, { label: "Phoenix Baker" }, { label: "Lana Steiner" }],
                },
              ],
            },
            { label: "Export as", leading: <Download01Icon />, items: [{ label: "PDF" }, { label: "CSV" }, { label: "JSON" }] },
            { label: "Favorites (Pro)", leading: <Star01Icon />, disabled: true, items: [{ label: "Starred files" }] },
          ]}
        />
      </ExampleBlock>

      <ExampleBlock
        title="Deep nesting (12 levels)"
        description="Because items is a single recursive union, a submenu nests to ANY depth with no special API — each level is authored exactly like the first. This chain runs twelve popups deep from one recursive builder. Hover “Go deeper →” to descend all the way to the 🏁 bottom. (Real menus should stop at ~2 levels; this just proves the recursion holds.)"
        code={DEEP_CODE}
      >
        <div>
          <DropdownMenu trigger={chevron("Dig 12 levels")} items={deepMenu(1, 12)} />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Selection rows (checkbox · radio)"
        description='The two stateful row kinds side by side, in every marker treatment: a checkmark checkbox list, the selectionIndicator="checkbox" box variant, and a radio cluster — each with an icon-bearing row so the leading↔trailing marker swap is visible.'
        code={`{/* checkbox rows — brand checkmark (marker moves trailing when a row has an icon) */}
<DropdownMenu
  trigger={<Button variant="secondary" trailing={<ChevronDownIcon />}>Checkmark</Button>}
  items={[
    { type: "checkbox", label: "Show preview", leading: <EyeIcon />, defaultChecked: true },
    { type: "checkbox", label: "Word wrap", defaultChecked: true },
    { type: "checkbox", label: "Sync (requires plan)", disabled: true },
  ]}
/>

{/* selectionIndicator: "checkbox" — a real checkbox box per row */}
<DropdownMenu
  trigger={<Button variant="secondary" trailing={<ChevronDownIcon />}>Assignees</Button>}
  items={[
    { type: "checkbox", selectionIndicator: "checkbox", label: "Olivia Rhye", defaultChecked: true },
    { type: "checkbox", selectionIndicator: "checkbox", label: "Phoenix Baker" },
    { type: "checkbox", selectionIndicator: "checkbox", label: "Lana Steiner", defaultChecked: true },
  ]}
/>

{/* radio cluster — one value across the options, with an optional heading */}
<DropdownMenu
  trigger={<Button variant="secondary" trailing={<ChevronDownIcon />}>Density</Button>}
  items={[
    { type: "radio", label: "Density", defaultValue: "comfortable", options: [
      { value: "comfortable", label: "Comfortable" },
      { value: "compact", label: "Compact" },
    ]},
  ]}
/>`}
      >
        <DropdownMenu
          trigger={chevron("Checkmark")}
          items={[
            { type: "checkbox", label: "Show preview", leading: <EyeIcon />, defaultChecked: true },
            { type: "checkbox", label: "Word wrap", defaultChecked: true },
            { type: "checkbox", label: "Sync (requires plan)", disabled: true },
          ]}
        />
        <DropdownMenu
          trigger={chevron("Assignees")}
          items={[
            { type: "checkbox", selectionIndicator: "checkbox", label: "Olivia Rhye", defaultChecked: true },
            { type: "checkbox", selectionIndicator: "checkbox", label: "Phoenix Baker" },
            { type: "checkbox", selectionIndicator: "checkbox", label: "Lana Steiner", defaultChecked: true },
          ]}
        />
        <DropdownMenu
          trigger={chevron("Density")}
          items={[
            {
              type: "radio",
              label: "Density",
              defaultValue: "comfortable",
              options: [
                { value: "comfortable", label: "Comfortable" },
                { value: "compact", label: "Compact" },
              ],
            },
          ]}
        />
      </ExampleBlock>

      <ExampleBlock
        title="Header & footer slots"
        description="Two pinned node slots frame the item list: header renders above it with a bottom hairline, footer below it with a top hairline. Both stay put while the rows scroll, and a framed popup clips them to the rounded corners."
        code={SLOTS_CODE}
      >
        <DropdownMenu
          className="w-60"
          trigger={chevron("Header slot")}
          header={<AvatarLabelGroup size="md" src={photo(47)} title="Olivia Rhye" subtitle="olivia@untitledui.com" />}
          items={[
            { label: "View profile", leading: <User01Icon /> },
            { label: "Settings", leading: <Settings01Icon /> },
          ]}
        />
        <DropdownMenu
          className="w-60"
          trigger={chevron("Footer slot")}
          footer={
            <Button variant="secondary" size="xs" className="w-full">
              Sign out
            </Button>
          }
          items={[
            { label: "View profile", leading: <User01Icon /> },
            { label: "Settings", leading: <Settings01Icon /> },
          ]}
        />
      </ExampleBlock>

      <ExampleBlock
        title="Placement & width"
        description="side picks the edge the popup grows from (8px offset from the trigger); align positions it along that edge. Placement is collision-aware and flips when there is no room. The popup is content-width by default (w-fit, floored at 192px, capped at min(--available-width, 22rem)); pin or widen it through the layout-only className."
        code={PLACEMENT_CODE}
      >
        {SIDE_ALIGN_DEMOS.map((d) => (
          <DropdownMenu key={d.label} side={d.side} align={d.align} trigger={chevron(d.label)} items={SIMPLE_ITEMS} />
        ))}
        <DropdownMenu className="w-80" trigger={chevron("Wide (w-80)")} items={SIMPLE_ITEMS} />
      </ExampleBlock>

      <ExampleBlock
        title="Controlled & modal"
        description="open + onOpenChange drive the menu from anywhere (defaultOpen seeds an uncontrolled one). modal={false} drops the focus trap + background scroll-lock, so the page keeps scrolling while the menu is open."
        code={`${SIMPLE_ITEMS_CODE}

{/* controlled — drive open from anywhere */}
const [open, setOpen] = React.useState(false);

<Button variant="secondary" onClick={() => setOpen((o) => !o)}>
  {open ? "Close menu" : "Open menu"} from outside
</Button>
<DropdownMenu
  open={open}
  onOpenChange={setOpen}
  trigger={<Button variant="secondary" trailing={<ChevronDownIcon />}>Controlled</Button>}
  items={items}
/>

{/* non-modal — no focus trap or scroll-lock */}
<DropdownMenu modal={false} trigger={<Button variant="secondary" trailing={<ChevronDownIcon />}>Non-modal</Button>} items={items} />`}
      >
        <ControlledMenu />
        <DropdownMenu modal={false} trigger={chevron("Non-modal")} items={SIMPLE_ITEMS} />
      </ExampleBlock>
    </div>
  );
}

/** Reference demo: the menu's open state owned by the page, toggled from outside the trigger. */
function ControlledMenu() {
  const [open, setOpen] = React.useState(false);
  return (
    <div className="flex items-center gap-3">
      <Button variant="secondary" onClick={() => setOpen((o) => !o)}>
        {open ? "Close menu" : "Open menu"} from outside
      </Button>
      <DropdownMenu open={open} onOpenChange={setOpen} trigger={chevron("Controlled")} items={SIMPLE_ITEMS} />
    </div>
  );
}
