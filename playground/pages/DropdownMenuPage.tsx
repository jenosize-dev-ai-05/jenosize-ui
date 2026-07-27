import {
  Box,
  ChevronDown,
  ChevronsRight,
  Cloud,
  Copy,
  CreditCard,
  Download,
  EllipsisVertical,
  Eye,
  Flag,
  HelpCircle,
  Keyboard,
  Layers,
  LifeBuoy,
  LogOut,
  Mail,
  MessageSquare,
  Moon,
  Pencil,
  Plus,
  Settings,
  Share2,
  Star,
  Trash2,
  User,
  UserPlus,
  Users,
} from "lucide-react";
import * as React from "react";

import {
  Avatar,
  AvatarLabelGroup,
  Button,
  ButtonUtility,
  DropdownMenu,
  Indicator,
  type DropdownMenuAlign,
  type DropdownMenuItem,
  type DropdownMenuSide,
  type DropdownMenuSize,
} from "../../src";
import { CodeBlock } from "../ui/CodeBlock";
import { ControlPanel } from "../ui/controls/ControlPanel";
import { ControlSelect } from "../ui/controls/ControlSelect";
import { ControlToggle } from "../ui/controls/ControlToggle";
import { Field } from "../ui/controls/Field";
import { SegmentedControl } from "../ui/controls/SegmentedControl";
import { ExampleBlock } from "../ui/ExampleBlock";
import { PageHeader } from "../ui/PageHeader";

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

const SIDE_ALIGN_DEMOS: ReadonlyArray<{ side: DropdownMenuSide; align: DropdownMenuAlign; label: string }> = [
  { side: "bottom", align: "start", label: "bottom · start" },
  { side: "bottom", align: "end", label: "bottom · end" },
  { side: "right", align: "start", label: "right · start" },
  { side: "top", align: "center", label: "top · center" },
];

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

/** A library `Button` used as the menu `trigger` (composed via Base UI's render). */
const chevron = (label: React.ReactNode, size?: DropdownMenuSize) => (
  <Button variant="secondary" size={size} trailing={<ChevronDown />}>
    {label}
  </Button>
);

/** The canonical account actions, reused across several menus. */
const ACCOUNT_ITEMS: DropdownMenuItem[] = [
  { label: "Profile", leading: <User />, shortcut: "⌘P" },
  { label: "Settings", leading: <Settings />, shortcut: "⌘S" },
  { separator: true },
  { label: "Sign out", leading: <LogOut />, variant: "destructive" },
];

/** A plain item list (no icons) for the placement demos. */
const SIMPLE_ITEMS: DropdownMenuItem[] = [
  { label: "Back", shortcut: "⌘[" },
  { label: "Forward", shortcut: "⌘]" },
  { label: "Reload", shortcut: "⌘R" },
  { separator: true },
  { label: "Save as…", shortcut: "⌘S" },
];

/** Leading presence dot — a status-toned `Indicator` (Untitled UI dropdown-button-advanced pattern). */
function StatusDot({ online = true }: { online?: boolean }) {
  return <Indicator size="sm" color={online ? "success" : "neutral"} className="shrink-0" />;
}

/** Recursively builds an N-level chain of nested submenus — one builder, every level
 *  authored identically, proving the `items` union recurses to ANY depth via the same key. */
function deepMenu(level: number, max: number): DropdownMenuItem[] {
  if (level >= max) {
    return [{ label: `Level ${level} — bottom reached 🏁`, leading: <Flag />, variant: "destructive" }];
  }
  return [
    { label: `You are at level ${level}` },
    { separator: true },
    { label: `Go deeper → level ${level + 1}`, leading: <ChevronsRight />, items: deepMenu(level + 1, max) },
  ];
}

/* ============================================================================ */
/*  KITCHEN-SINK PLAYGROUND                                                     */
/* ============================================================================ */

type MenuCfg = {
  size: DropdownMenuSize;
  side: DropdownMenuSide;
  align: DropdownMenuAlign;
  modal: boolean;
};

function buildMenuCode(c: MenuCfg): string {
  const props = [
    '  trigger={<Button variant="secondary" trailing={<ChevronDown />}>Options</Button>}',
    ...(c.size !== "md" ? [`  size="${c.size}"`] : []),
    ...(c.side !== "bottom" ? [`  side="${c.side}"`] : []),
    ...(c.align !== "start" ? [`  align="${c.align}"`] : []),
    ...(c.modal ? [] : ["  modal={false}"]),
  ];
  return [
    "<DropdownMenu",
    ...props,
    "  items={[",
    '    { label: "Profile", leading: <User />, shortcut: "⌘P" },',
    '    { label: "Settings", leading: <Settings /> },',
    "    { separator: true },",
    '    { label: "Sign out", leading: <LogOut />, variant: "destructive" },',
    "  ]}",
    "/>",
  ].join("\n");
}

function DropdownMenuPlayground() {
  const [cfg, setCfg] = React.useState<MenuCfg>({ size: "md", side: "bottom", align: "start", modal: true });

  function set<K extends keyof MenuCfg>(key: K, value: MenuCfg[K]) {
    setCfg((c) => ({ ...c, [key]: value }));
  }

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h3 className="text-lg font-semibold text-fg">Dropdown menu playground</h3>
        <p className="text-sm text-fg-muted">Configure one menu and copy the code. The whole menu is the `items` array; click the trigger to open the popup.</p>
      </div>

      <div className="grid gap-6 rounded-xl border border-border bg-bg-subtle p-6 sm:grid-cols-[minmax(0,1fr)_280px]">
        <div className="flex min-h-[220px] items-center justify-center rounded-lg border border-border bg-bg p-6">
          <DropdownMenu
            size={cfg.size}
            side={cfg.side}
            align={cfg.align}
            modal={cfg.modal}
            trigger={chevron("Options", cfg.size)}
            items={[
              { label: "Profile", leading: <User />, shortcut: "⌘P" },
              { label: "Settings", leading: <Settings /> },
              { separator: true },
              { label: "Sign out", leading: <LogOut />, variant: "destructive" },
            ]}
          />
        </div>

        <ControlPanel>
          <Field label="Size">
            <SegmentedControl aria-label="Size" value={cfg.size} options={SIZE_OPTIONS} onChange={(v) => set("size", v)} />
          </Field>
          <ControlSelect label="Side" value={cfg.side} options={SIDE_OPTIONS} onChange={(v) => set("side", v)} />
          <ControlSelect label="Align" value={cfg.align} options={ALIGN_OPTIONS} onChange={(v) => set("align", v)} />
          <ControlToggle label="Modal (focus trap + scroll lock)" checked={cfg.modal} onChange={(v) => set("modal", v)} />
        </ControlPanel>
      </div>

      <CodeBlock code={buildMenuCode(cfg)} />
    </section>
  );
}

/* ============================================================================ */
/*  STATEFUL DEMOS (checkbox / radio / controlled)                             */
/* ============================================================================ */

const CHECKBOX_CODE = `const [state, setState] = React.useState({ preview: true, autosave: false });

{/* check-mark rows — brand check trails a row that has an icon, leads one that doesn't */}
<DropdownMenu
  trigger={<Button variant="secondary" trailing={<ChevronDown />}>View options</Button>}
  items={[
    { group: "Editor", items: [
      { type: "checkbox", label: "Show preview", leading: <Eye />,
        checked: state.preview, onCheckedChange: (v) => setState((s) => ({ ...s, preview: v })) },
      { type: "checkbox", label: "Auto-save to cloud", leading: <Cloud />,
        checked: state.autosave, onCheckedChange: (v) => setState((s) => ({ ...s, autosave: v })) },
      { type: "checkbox", label: "Word wrap", defaultChecked: true },   // uncontrolled
      { type: "checkbox", label: "Sync (requires plan)", disabled: true },
    ]},
  ]}
/>

{/* selectionIndicator: "checkbox" — a real checkbox box per row */}
<DropdownMenu
  trigger={<Button variant="secondary" trailing={<ChevronDown />}>Assignees</Button>}
  items={[
    { group: "Assign to", items: [
      { type: "checkbox", selectionIndicator: "checkbox", label: "Olivia Rhye", checked: true },
      { type: "checkbox", selectionIndicator: "checkbox", label: "Phoenix Baker", checked: false },
      { type: "checkbox", selectionIndicator: "checkbox", label: "Lana Steiner", checked: true },
    ]},
  ]}
/>`;

function CheckboxMenu() {
  const [state, setState] = React.useState({ preview: true, autosave: false });
  return (
    <DropdownMenu
      trigger={chevron("View options")}
      items={[
        {
          group: "Editor",
          items: [
            {
              type: "checkbox",
              label: "Show preview",
              leading: <Eye />,
              checked: state.preview,
              onCheckedChange: (v) => setState((s) => ({ ...s, preview: v })),
            },
            {
              type: "checkbox",
              label: "Auto-save to cloud",
              leading: <Cloud />,
              checked: state.autosave,
              onCheckedChange: (v) => setState((s) => ({ ...s, autosave: v })),
            },
            { type: "checkbox", label: "Word wrap", defaultChecked: true },
            { type: "checkbox", label: "Sync (requires plan)", disabled: true },
          ],
        },
      ]}
    />
  );
}

const PEOPLE = { olivia: "Olivia Rhye", phoenix: "Phoenix Baker", lana: "Lana Steiner", demi: "Demi Wilkinson" } as const;

function CheckboxBoxMenu() {
  const [people, setPeople] = React.useState<Record<string, boolean>>({ olivia: true, phoenix: false, lana: true, demi: false });
  return (
    <DropdownMenu
      trigger={chevron("Assignees")}
      items={[
        {
          group: "Assign to",
          items: (Object.keys(PEOPLE) as Array<keyof typeof PEOPLE>).map((id) => ({
            type: "checkbox" as const,
            selectionIndicator: "checkbox" as const,
            label: PEOPLE[id],
            checked: people[id],
            onCheckedChange: (v: boolean) => setPeople((s) => ({ ...s, [id]: v })),
          })),
        },
      ]}
    />
  );
}

const RADIO_CODE = `const [sort, setSort] = React.useState("name");

{/* controlled — value + onValueChange */}
<DropdownMenu
  trigger={<Button variant="secondary" trailing={<ChevronDown />}>Sort by</Button>}
  items={[
    { type: "radio", label: "Sort by", value: sort, onValueChange: setSort, options: [
      { value: "name", label: "Name" },
      { value: "date", label: "Date modified" },
      { value: "size", label: "Size" },
      { value: "owner", label: "Owner (Pro)", disabled: true },
    ]},
  ]}
/>

{/* uncontrolled — seed the checked option with defaultValue */}
<DropdownMenu
  trigger={<Button variant="secondary" trailing={<ChevronDown />}>Density</Button>}
  items={[
    { type: "radio", label: "Density", defaultValue: "comfortable", options: [
      { value: "comfortable", label: "Comfortable" },
      { value: "compact", label: "Compact" },
    ]},
  ]}
/>`;

function RadioMenu() {
  const [sort, setSort] = React.useState("name");
  return (
    <DropdownMenu
      trigger={chevron("Sort by")}
      items={[
        {
          type: "radio",
          label: "Sort by",
          value: sort,
          onValueChange: setSort,
          options: [
            { value: "name", label: "Name" },
            { value: "date", label: "Date modified" },
            { value: "size", label: "Size" },
            { value: "owner", label: "Owner (Pro)", disabled: true },
          ],
        },
      ]}
    />
  );
}

const CONTROLLED_CODE = `const [open, setOpen] = React.useState(false);

{/* controlled — drive open from anywhere via open + onOpenChange */}
<Button variant="secondary" onClick={() => setOpen((o) => !o)}>
  {open ? "Close menu" : "Open menu"} from outside
</Button>
<DropdownMenu
  open={open}
  onOpenChange={setOpen}
  trigger={<Button variant="secondary" trailing={<ChevronDown />}>Controlled</Button>}
  items={[{ label: "Back" }, { label: "Forward" }, { label: "Reload" }]}
/>

{/* non-modal — no focus trap or scroll-lock; the page keeps scrolling while open */}
<DropdownMenu
  modal={false}
  trigger={<Button variant="secondary" trailing={<ChevronDown />}>Non-modal</Button>}
  items={[{ label: "Back" }, { label: "Forward" }, { label: "Reload" }]}
/>`;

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

/* ============================================================================ */
/*  ACCOUNT MENU (hero — header/footer node slots + submenu + checkbox)        */
/* ============================================================================ */

const ACCOUNT_MENU_CODE = `const [darkMode, setDarkMode] = React.useState(false);

<DropdownMenu
  align="end"
  className="w-60"
  trigger={
    <button type="button" aria-label="Open account menu" className="rounded-full outline-none">
      <Avatar size="sm" src={olivia} name="Olivia Rhye" status="online" />
    </button>
  }
  // Pinned node slots — the flat analog of Dialog's title/footer:
  header={<AvatarLabelGroup size="md" src={olivia} title="Olivia Rhye" subtitle="olivia@untitledui.com" status="online" />}
  footer={<Button variant="secondary" size="xs" className="w-full">Sign out</Button>}
  items={[
    { label: "View profile", leading: <User />, shortcut: "⌘K→P" },
    { label: "Settings", leading: <Settings />, shortcut: "⌘S" },
    { type: "checkbox", label: "Dark mode", leading: <Moon />, checked: darkMode, onCheckedChange: setDarkMode },
    { separator: true },
    { label: "Changelog", leading: <Layers />, shortcut: "⌘⇧C" },
    { label: "Support", leading: <LifeBuoy />, items: [   // submenu (recursive items)
      { label: "Help center", leading: <HelpCircle /> },
      { label: "Contact support", leading: <Mail /> },
      { label: "Send feedback", leading: <MessageSquare /> },
    ]},
    { label: "API", leading: <Box /> },
  ]}
/>`;

function AccountMenu() {
  const [darkMode, setDarkMode] = React.useState(false);
  return (
    <DropdownMenu
      align="end"
      className="w-60"
      trigger={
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
        { label: "View profile", leading: <User />, shortcut: "⌘K→P" },
        { label: "Settings", leading: <Settings />, shortcut: "⌘S" },
        { type: "checkbox", label: "Dark mode", leading: <Moon />, checked: darkMode, onCheckedChange: setDarkMode },
        { separator: true },
        { label: "Changelog", leading: <Layers />, shortcut: "⌘⇧C" },
        {
          label: "Support",
          leading: <LifeBuoy />,
          items: [
            { label: "Help center", leading: <HelpCircle /> },
            { label: "Contact support", leading: <Mail /> },
            { label: "Send feedback", leading: <MessageSquare /> },
          ],
        },
        { label: "API", leading: <Box /> },
      ]}
    />
  );
}

/* ============================================================================ */
/*  page                                                                        */
/* ============================================================================ */

export function DropdownMenuPage() {
  return (
    <div className="flex flex-col gap-12">
      <PageHeader
        title="Dropdown menu"
        description="An action menu triggered by a button, expressed as flat data: a `trigger` element plus an `items` array whose entries are actions, separators, groups, submenus (recursive), checkbox items, or a radio cluster — with leading icons, trailing shortcuts, a destructive tone, and pinned header/footer node slots. Three sizes, four sides, three alignments. Behavior + a11y from Base UI Menu; portalled surface."
        importLine={'import { DropdownMenu } from "jenosizeui"'}
      />

      <DropdownMenuPlayground />

      <ExampleBlock
        title="Trigger patterns"
        description="Anything can open a menu via the trigger prop: a Button (render-composed); a compact ButtonUtility ⋮ for table-row overflow; an Avatar wrapped in a focusable button; or a bare text button. The trigger is any element — the menu composes onto it."
        code={`const ACCOUNT_ITEMS: DropdownMenuItem[] = [
  { label: "Profile", leading: <User />, shortcut: "⌘P" },
  { label: "Settings", leading: <Settings />, shortcut: "⌘S" },
  { separator: true },
  { label: "Sign out", leading: <LogOut />, variant: "destructive" },
];

{/* Button */}
<DropdownMenu trigger={<Button variant="secondary" trailing={<ChevronDown />}>Button trigger</Button>} items={ACCOUNT_ITEMS} />

{/* Icon-only ⋮ overflow (compose a ButtonUtility — no built-in DotsTrigger) */}
<DropdownMenu
  trigger={<ButtonUtility variant="tertiary" icon={<EllipsisVertical />} title="Row actions" />}
  items={[
    { label: "Edit", leading: <Pencil /> },
    { label: "Duplicate", leading: <Copy /> },
    { separator: true },
    { label: "Delete", leading: <Trash2 />, variant: "destructive" },
  ]}
/>

{/* Avatar as a focusable trigger */}
<DropdownMenu align="end" trigger={
  <button type="button" aria-label="Open account menu" className="rounded-full outline-none">
    <Avatar size="md" src="https://i.pravatar.cc/150?img=12" name="Phoenix Baker" />
  </button>
} items={ACCOUNT_ITEMS} />

{/* Bare text button */}
<DropdownMenu
  trigger={<button type="button" className="text-sm font-semibold text-fg-secondary">Bare text trigger</button>}
  items={[{ label: "Back", shortcut: "⌘[" }, { label: "Forward", shortcut: "⌘]" }, { label: "Reload", shortcut: "⌘R" }]}
/>`}
      >
        <DropdownMenu trigger={chevron("Button trigger")} items={ACCOUNT_ITEMS} />

        <DropdownMenu
          trigger={<ButtonUtility variant="tertiary" icon={<EllipsisVertical />} title="Row actions" />}
          items={[
            { label: "Edit", leading: <Pencil /> },
            { label: "Duplicate", leading: <Copy /> },
            { separator: true },
            { label: "Delete", leading: <Trash2 />, variant: "destructive" },
          ]}
        />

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
            <button type="button" className="text-sm font-semibold text-fg-secondary outline-none">
              Bare text trigger
            </button>
          }
          items={SIMPLE_ITEMS}
        />
      </ExampleBlock>

      <ExampleBlock
        title="Sizes"
        description="sm · md (default) · lg — drives item padding, text and icon size for the whole menu. md is the Untitled UI density (16px icons at a 2.25px stroke); sm/lg are house extrapolations. Open each to compare."
        code={`const ACCOUNT_ITEMS: DropdownMenuItem[] = [
  { label: "Profile", leading: <User />, shortcut: "⌘P" },
  { label: "Settings", leading: <Settings />, shortcut: "⌘S" },
  { separator: true },
  { label: "Sign out", leading: <LogOut />, variant: "destructive" },
];

{(["sm", "md", "lg"] as const).map((size) => (
  <DropdownMenu key={size} size={size} trigger={<Button variant="secondary" size={size} trailing={<ChevronDown />}>{size}</Button>} items={ACCOUNT_ITEMS} />
))}`}
      >
        {(["sm", "md", "lg"] as const).map((s) => (
          <DropdownMenu key={s} size={s} trigger={chevron(s.toUpperCase(), s)} items={ACCOUNT_ITEMS} />
        ))}
      </ExampleBlock>

      <ExampleBlock
        title="Item anatomy"
        description='Each action = leading (fg-quaternary) + semibold label + shortcut (fg-subtle) + free-form trailing node. Status dots ride the leading slot; badges/kbd ride trailing. variant: "destructive" renders an error-tone label + icon with an error-soft highlight.'
        code={`items={[
  { label: "Profile", leading: <User />, shortcut: "⌘P" },
  { label: "Invite members", leading: <UserPlus />, trailing: <Badge>New</Badge> },
  { label: "Delete", leading: <Trash2 />, shortcut: "⌘⌫", variant: "destructive" },
]}`}
      >
        <div data-fidelity="default">
          <DropdownMenu
            trigger={chevron("Account")}
            items={[
              { label: "Profile", leading: <User />, shortcut: "⌘P" },
              { label: "Billing", leading: <CreditCard />, shortcut: "⌘B" },
              { label: "Settings", leading: <Settings />, shortcut: "⌘S" },
              { label: "Keyboard shortcuts", leading: <Keyboard />, shortcut: "⌘K" },
            ]}
          />
        </div>

        <div data-fidelity="trailing">
          <DropdownMenu
            trigger={chevron("Team")}
            items={[
              { label: "Olivia Rhye", leading: <StatusDot online /> },
              { label: "Sienna Hewitt", leading: <StatusDot online={false} /> },
              { separator: true },
              {
                label: "Invite members",
                leading: <UserPlus />,
                trailing: <span className="rounded-full bg-bg-brand-soft px-1.5 text-xs font-medium text-fg-brand">New</span>,
              },
              { label: "Manage team", leading: <Users />, trailing: <StatusDot online /> },
            ]}
          />
        </div>

        <div data-fidelity="destructive">
          <DropdownMenu
            trigger={chevron("Edit")}
            items={[
              { label: "Duplicate", leading: <Copy />, shortcut: "⌘D" },
              { label: "Rename", leading: <Pencil /> },
              { separator: true },
              { label: "Delete", leading: <Trash2 />, shortcut: "⌘⌫", variant: "destructive" },
            ]}
          />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Checkbox items"
        description='type: "checkbox" rows are multi-select toggles that stay open on click. The brand check sits leading when the row has no icon, trailing when it does; space is reserved while unchecked. The second menu uses selectionIndicator: "checkbox" — a real checkbox box per row.'
        code={CHECKBOX_CODE}
      >
        <div data-fidelity="checkbox">
          <CheckboxMenu />
        </div>
        <div data-fidelity="checkbox-box">
          <CheckboxBoxMenu />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Radio group"
        description='A type: "radio" entry is a single-select cluster — exactly one option is checked; disabled options stay reachable by arrow nav but can not be selected. First is controlled (value + onValueChange); the second is uncontrolled via defaultValue.'
        code={RADIO_CODE}
      >
        <div data-fidelity="radio">
          <RadioMenu />
        </div>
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
        title="Groups & separators"
        description="A { group, items } entry sections related actions under an aria-labelledby-wired heading; a { separator: true } entry divides distinct clusters."
        code={`items={[
  { group: "My account", items: [
    { label: "Profile", leading: <User />, shortcut: "⌘P" },
    { label: "Billing", leading: <CreditCard />, shortcut: "⌘B" },
  ]},
  { separator: true },
  { group: "Team", items: [
    { label: "Invite users", leading: <UserPlus /> },
    { label: "Manage team", leading: <Users /> },
  ]},
  { separator: true },
  { label: "Sign out", leading: <LogOut />, shortcut: "⇧⌘Q", variant: "destructive" },
]}`}
      >
        <DropdownMenu
          trigger={chevron("Workspace")}
          items={[
            {
              group: "My account",
              items: [
                { label: "Profile", leading: <User />, shortcut: "⌘P" },
                { label: "Billing", leading: <CreditCard />, shortcut: "⌘B" },
              ],
            },
            { separator: true },
            {
              group: "Team",
              items: [
                { label: "Invite users", leading: <UserPlus /> },
                { label: "Manage team", leading: <Users /> },
              ],
            },
            { separator: true },
            { label: "Sign out", leading: <LogOut />, shortcut: "⇧⌘Q", variant: "destructive" },
          ]}
        />
      </ExampleBlock>

      <ExampleBlock
        title="Submenus (multi-level)"
        description="An entry with nested items becomes a submenu — recursive to any depth via the same items key. Submenus open on the right, top-aligned, overlapping the parent by 6px (the Untitled UI offset). Hover or press → to open; a disabled submenu will not open."
        code={`items={[
  { label: "New file", leading: <Plus />, shortcut: "⌘N" },
  { separator: true },
  { label: "Share", leading: <Share2 />, items: [        // level 1
    { label: "Email link", leading: <Mail /> },
    { label: "Invite teammates", leading: <Users />, items: [   // level 2 — same key
      { label: "Olivia Rhye" }, { label: "Phoenix Baker" },
    ]},
  ]},
  { label: "Favorites (Pro)", leading: <Star />, disabled: true, items: [{ label: "Starred" }] },
]}`}
      >
        <div data-fidelity="submenu">
          <DropdownMenu
            trigger={chevron("File")}
            items={[
              { label: "New file", leading: <Plus />, shortcut: "⌘N" },
              { label: "Duplicate", leading: <Copy /> },
              { separator: true },
              {
                label: "Share",
                leading: <Share2 />,
                items: [
                  { label: "Email link", leading: <Mail /> },
                  { label: "Message", leading: <MessageSquare /> },
                  { separator: true },
                  {
                    label: "Invite teammates",
                    leading: <Users />,
                    items: [{ label: "Olivia Rhye" }, { label: "Phoenix Baker" }, { label: "Lana Steiner" }],
                  },
                ],
              },
              {
                label: "Export as",
                leading: <Download />,
                items: [{ label: "PDF" }, { label: "CSV" }, { label: "JSON" }],
              },
              { label: "Favorites (Pro)", leading: <Star />, disabled: true, items: [{ label: "Starred files" }] },
            ]}
          />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Deep nesting (12 levels)"
        description="Because `items` is a single recursive union, a submenu nests to ANY depth with no special API — each level is authored exactly like the first. This chain runs twelve popups deep from one recursive builder. Hover “Go deeper →” to descend all the way to the 🏁 bottom. (Real menus should stop at ~2 levels; this just proves the recursion holds.)"
        code={`// One recursive builder — every level is the same shape:
function deepMenu(level: number, max: number): DropdownMenuItem[] {
  if (level >= max) return [{ label: \`Level \${level} — bottom reached\`, leading: <Flag />, variant: "destructive" }];
  return [
    { label: \`You are at level \${level}\` },
    { separator: true },
    { label: \`Go deeper → level \${level + 1}\`, leading: <ChevronsRight />, items: deepMenu(level + 1, max) },
  ];
}

<DropdownMenu trigger={<Button variant="secondary" trailing={<ChevronDown />}>Dig 12 levels</Button>} items={deepMenu(1, 12)} />`}
      >
        <div data-fidelity="deep">
          <DropdownMenu trigger={chevron("Dig 12 levels")} items={deepMenu(1, 12)} />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Placement & width"
        description="side picks the edge the popup grows from (8px offset from the trigger); align positions it along that edge. Placement is collision-aware and flips when there is no room. The popup is a fixed 248px (w-62) by default; override the width through the layout-only className."
        code={`const SIMPLE_ITEMS: DropdownMenuItem[] = [
  { label: "Back", shortcut: "⌘[" },
  { label: "Forward", shortcut: "⌘]" },
  { label: "Reload", shortcut: "⌘R" },
  { separator: true },
  { label: "Save as…", shortcut: "⌘S" },
];

{/* side + align — the edge the popup grows from, and its position along that edge */}
<DropdownMenu side="bottom" align="end" trigger={<Button variant="secondary" trailing={<ChevronDown />}>Menu</Button>} items={SIMPLE_ITEMS} />

{/* width — override the fixed w-62 through the layout-only className */}
<DropdownMenu className="w-80" trigger={<Button variant="secondary" trailing={<ChevronDown />}>Wide (w-80)</Button>} items={SIMPLE_ITEMS} />`}
      >
        {SIDE_ALIGN_DEMOS.map((d) => (
          <DropdownMenu key={d.label} side={d.side} align={d.align} trigger={chevron(d.label)} items={SIMPLE_ITEMS} />
        ))}
        <DropdownMenu className="w-80" trigger={chevron("Wide (w-80)")} items={SIMPLE_ITEMS} />
      </ExampleBlock>

      <ExampleBlock
        title="Controlled & modal"
        description="Control open with open + onOpenChange (open from anywhere), or seed with defaultOpen. modal={false} drops the focus trap + background scroll-lock — the page keeps scrolling while the menu is open."
        code={CONTROLLED_CODE}
      >
        <ControlledMenu />
        <DropdownMenu modal={false} trigger={chevron("Non-modal")} items={SIMPLE_ITEMS} />
      </ExampleBlock>

      <ExampleBlock
        title="States"
        description="Disabled rows keep their color and fade to opacity-50 with a not-allowed cursor; keyboard nav still reaches them (screen readers announce why) but activation is blocked. Arrow keys move a bg-subtle highlight; keyboard focus additionally draws a 2px inset brand outline."
        code={`items={[
  { label: "Edit", leading: <Pencil /> },
  { label: "Add to favorites (Pro)", leading: <Star />, disabled: true },
  { label: "Delete (locked)", leading: <Trash2 />, variant: "destructive", disabled: true },
]}`}
      >
        <div data-fidelity="disabled">
          <DropdownMenu
            trigger={chevron("Actions")}
            items={[
              { label: "Edit", leading: <Pencil /> },
              { label: "Duplicate", leading: <Copy /> },
              { label: "Add to favorites (Pro)", leading: <Star />, disabled: true },
              { separator: true },
              { label: "Delete (locked)", leading: <Trash2 />, variant: "destructive", disabled: true },
            ]}
          />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Edge cases"
        description="Long labels truncate with an ellipsis while the shortcut stays pinned right (the popup keeps its fixed w-62). A long list scrolls inside the popup with an edge fade — the surface never grows past the viewport."
        code={`{ label: "Download quarterly financial report (PDF, 4.2 MB)", leading: <Download />, shortcut: "⌘⇧E" }
// …and a 25-item timezone list scrolls inside the popup with an edge fade.`}
      >
        <DropdownMenu
          trigger={chevron("Long labels")}
          items={[
            { label: "Download quarterly financial report (PDF, 4.2 MB)", leading: <Download />, shortcut: "⌘⇧E" },
            { label: "Copy shareable link with view-only permissions", leading: <Share2 />, shortcut: "⌘L" },
            { label: "Short one" },
          ]}
        />
        <DropdownMenu trigger={chevron("Timezone (25 items)")} items={TIMEZONES.map((tz) => ({ label: tz }))} />
      </ExampleBlock>

      <ExampleBlock
        title="Account menu"
        description="The power showcase (UUI dropdown-avatar): an Avatar as the trigger; a bordered AvatarLabelGroup profile card in the header slot and a full-width Sign-out button in the footer slot — the flat analog of Dialog's node slots — around the item list, plus icons, shortcuts, a checkbox row, and a Support submenu."
        code={ACCOUNT_MENU_CODE}
      >
        <div data-fidelity="account-menu">
          <AccountMenu />
        </div>
      </ExampleBlock>
    </div>
  );
}
