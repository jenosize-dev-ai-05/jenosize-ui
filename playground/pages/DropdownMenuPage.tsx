import {
  Box,
  ChevronDown,
  Cloud,
  Copy,
  CreditCard,
  Download,
  Eye,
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
  DropdownMenu,
  type DropdownMenuAlign,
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

/** A library `Button` wired up as a menu trigger via Base UI's `render` prop. */
function TriggerButton({ children, size }: { children: React.ReactNode; size?: DropdownMenuSize }) {
  return (
    <DropdownMenu.Trigger
      render={
        <Button variant="secondary" size={size} trailingIcon={<ChevronDown />}>
          {children}
        </Button>
      }
    />
  );
}

/** The canonical account actions, reused across several menus. */
function AccountItems() {
  return (
    <>
      <DropdownMenu.Item leadingIcon={<User />} shortcut="⌘P">
        Profile
      </DropdownMenu.Item>
      <DropdownMenu.Item leadingIcon={<Settings />} shortcut="⌘S">
        Settings
      </DropdownMenu.Item>
      <DropdownMenu.Separator />
      <DropdownMenu.Item variant="destructive" leadingIcon={<LogOut />}>
        Sign out
      </DropdownMenu.Item>
    </>
  );
}

/** A plain item list (no icons) for the side/align placement demos. */
function SimpleItems() {
  return (
    <>
      <DropdownMenu.Item shortcut="⌘[">Back</DropdownMenu.Item>
      <DropdownMenu.Item shortcut="⌘]">Forward</DropdownMenu.Item>
      <DropdownMenu.Item shortcut="⌘R">Reload</DropdownMenu.Item>
      <DropdownMenu.Separator />
      <DropdownMenu.Item shortcut="⌘S">Save as…</DropdownMenu.Item>
    </>
  );
}

/** Leading presence dot (Untitled UI dropdown-button-advanced pattern). */
function StatusDot({ online = true }: { online?: boolean }) {
  return <span className={`inline-block size-2 shrink-0 rounded-full ${online ? "bg-fg-success-secondary" : "bg-fg-disabled"}`} />;
}

/* ---------------------------------------------------------------- playground */

type MenuCfg = {
  size: DropdownMenuSize;
  side: DropdownMenuSide;
  align: DropdownMenuAlign;
  modal: boolean;
};

function buildMenuCode(c: MenuCfg): string {
  const root: string[] = [];
  if (c.size !== "md") root.push(`size="${c.size}"`);
  if (!c.modal) root.push("modal={false}");
  const rootLine = root.length > 0 ? `<DropdownMenu.Root ${root.join(" ")}>` : "<DropdownMenu.Root>";

  const content: string[] = [];
  if (c.side !== "bottom") content.push(`side="${c.side}"`);
  if (c.align !== "start") content.push(`align="${c.align}"`);
  const contentLine = content.length > 0 ? `  <DropdownMenu.Content ${content.join(" ")}>` : "  <DropdownMenu.Content>";

  return [
    rootLine,
    '  <DropdownMenu.Trigger render={<Button variant="secondary" trailingIcon={<ChevronDown />}>Options</Button>} />',
    contentLine,
    '    <DropdownMenu.Item leadingIcon={<User />} shortcut="⌘P">Profile</DropdownMenu.Item>',
    "    <DropdownMenu.Item leadingIcon={<Settings />}>Settings</DropdownMenu.Item>",
    "    <DropdownMenu.Separator />",
    '    <DropdownMenu.Item variant="destructive" leadingIcon={<LogOut />}>Sign out</DropdownMenu.Item>',
    "  </DropdownMenu.Content>",
    "</DropdownMenu.Root>",
  ].join("\n");
}

function DropdownMenuPlayground() {
  const [cfg, setCfg] = React.useState<MenuCfg>({
    size: "md",
    side: "bottom",
    align: "start",
    modal: true,
  });

  function set<K extends keyof MenuCfg>(key: K, value: MenuCfg[K]) {
    setCfg((c) => ({ ...c, [key]: value }));
  }

  const preview = (
    <DropdownMenu.Root size={cfg.size} modal={cfg.modal}>
      <TriggerButton size={cfg.size}>Options</TriggerButton>
      <DropdownMenu.Content side={cfg.side} align={cfg.align}>
        <DropdownMenu.Item leadingIcon={<User />} shortcut="⌘P">
          Profile
        </DropdownMenu.Item>
        <DropdownMenu.Item leadingIcon={<Settings />}>Settings</DropdownMenu.Item>
        <DropdownMenu.Separator />
        <DropdownMenu.Item variant="destructive" leadingIcon={<LogOut />}>
          Sign out
        </DropdownMenu.Item>
      </DropdownMenu.Content>
    </DropdownMenu.Root>
  );

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h3 className="text-lg font-semibold text-fg">Dropdown menu playground</h3>
        <p className="text-sm text-fg-muted">Configure one menu and copy the code. Click the trigger to open the popup.</p>
      </div>

      <div className="grid gap-6 rounded-xl border border-border bg-bg-subtle p-6 sm:grid-cols-[minmax(0,1fr)_280px]">
        <div className="flex min-h-[220px] items-center justify-center rounded-lg border border-border bg-bg p-6">{preview}</div>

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

/* ---------------------------------------------------------------- checkbox menus */

function CheckboxMenu() {
  const [state, setState] = React.useState({ preview: true, autosave: false });

  return (
    <DropdownMenu.Root>
      <TriggerButton>View options</TriggerButton>
      <DropdownMenu.Content>
        <DropdownMenu.Label>Editor</DropdownMenu.Label>
        <DropdownMenu.CheckboxItem leadingIcon={<Eye />} checked={state.preview} onCheckedChange={(v) => setState((s) => ({ ...s, preview: v }))}>
          Show preview
        </DropdownMenu.CheckboxItem>
        <DropdownMenu.CheckboxItem leadingIcon={<Cloud />} checked={state.autosave} onCheckedChange={(v) => setState((s) => ({ ...s, autosave: v }))}>
          Auto-save to cloud
        </DropdownMenu.CheckboxItem>
        {/* Uncontrolled: seeded with defaultChecked, state lives in the item. */}
        <DropdownMenu.CheckboxItem defaultChecked>Word wrap</DropdownMenu.CheckboxItem>
        <DropdownMenu.CheckboxItem disabled>Sync (requires plan)</DropdownMenu.CheckboxItem>
      </DropdownMenu.Content>
    </DropdownMenu.Root>
  );
}

/** `selectionIndicator="checkbox"` — a real checkbox box per row (UUI multi-select menus). */
function CheckboxBoxMenu() {
  const [people, setPeople] = React.useState<Record<string, boolean>>({ olivia: true, phoenix: false, lana: true, demi: false });

  return (
    <DropdownMenu.Root>
      <TriggerButton>Assignees</TriggerButton>
      <DropdownMenu.Content>
        <DropdownMenu.Label>Assign to</DropdownMenu.Label>
        {(["olivia", "phoenix", "lana", "demi"] as const).map((id) => (
          <DropdownMenu.CheckboxItem
            key={id}
            selectionIndicator="checkbox"
            checked={people[id]}
            onCheckedChange={(v) => setPeople((s) => ({ ...s, [id]: v }))}
          >
            {{ olivia: "Olivia Rhye", phoenix: "Phoenix Baker", lana: "Lana Steiner", demi: "Demi Wilkinson" }[id]}
          </DropdownMenu.CheckboxItem>
        ))}
      </DropdownMenu.Content>
    </DropdownMenu.Root>
  );
}

/* ---------------------------------------------------------------- radio menus */

function RadioMenu() {
  const [sort, setSort] = React.useState("name");

  return (
    <DropdownMenu.Root>
      <TriggerButton>Sort by</TriggerButton>
      <DropdownMenu.Content>
        <DropdownMenu.RadioGroup value={sort} onValueChange={(v) => setSort(v)}>
          <DropdownMenu.Label>Sort by</DropdownMenu.Label>
          <DropdownMenu.RadioItem value="name">Name</DropdownMenu.RadioItem>
          <DropdownMenu.RadioItem value="date">Date modified</DropdownMenu.RadioItem>
          <DropdownMenu.RadioItem value="size">Size</DropdownMenu.RadioItem>
          <DropdownMenu.RadioItem value="owner" disabled>
            Owner (Pro)
          </DropdownMenu.RadioItem>
        </DropdownMenu.RadioGroup>
      </DropdownMenu.Content>
    </DropdownMenu.Root>
  );
}

/* ---------------------------------------------------------------- controlled open */

function ControlledMenu() {
  const [open, setOpen] = React.useState(false);

  return (
    <div className="flex items-center gap-3">
      <Button variant="secondary" onClick={() => setOpen((o) => !o)}>
        {open ? "Close menu" : "Open menu"} from outside
      </Button>
      <DropdownMenu.Root open={open} onOpenChange={(o) => setOpen(o)}>
        <TriggerButton>Controlled</TriggerButton>
        <DropdownMenu.Content>
          <SimpleItems />
        </DropdownMenu.Content>
      </DropdownMenu.Root>
    </div>
  );
}

/* ---------------------------------------------------------------- account menu (killer demo) */

function AccountMenu() {
  const [darkMode, setDarkMode] = React.useState(false);

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger data-hero-open="[role=menu]" aria-label="Open account menu" className="rounded-full">
        <Avatar size="sm" src={photo(47)} name="Olivia Rhye" status="online" />
      </DropdownMenu.Trigger>
      <DropdownMenu.Content align="end" className="w-60">
        {/* Free-form header card before the item list (escape hatch: any node works inside Content). */}
        <div className="-mt-1 border-b border-border p-3">
          <AvatarLabelGroup size="md" src={photo(47)} title="Olivia Rhye" subtitle="olivia@untitledui.com" status="online" />
        </div>

        <DropdownMenu.Item leadingIcon={<User />} shortcut="⌘K→P">
          View profile
        </DropdownMenu.Item>
        <DropdownMenu.Item leadingIcon={<Settings />} shortcut="⌘S">
          Settings
        </DropdownMenu.Item>
        <DropdownMenu.CheckboxItem leadingIcon={<Moon />} checked={darkMode} onCheckedChange={setDarkMode}>
          Dark mode
        </DropdownMenu.CheckboxItem>
        <DropdownMenu.Separator />
        <DropdownMenu.Item leadingIcon={<Layers />} shortcut="⌘⇧C">
          Changelog
        </DropdownMenu.Item>
        <DropdownMenu.Sub>
          <DropdownMenu.SubTrigger leadingIcon={<LifeBuoy />}>Support</DropdownMenu.SubTrigger>
          <DropdownMenu.Content className="w-54">
            <DropdownMenu.Item leadingIcon={<HelpCircle />}>Help center</DropdownMenu.Item>
            <DropdownMenu.Item leadingIcon={<Mail />}>Contact support</DropdownMenu.Item>
            <DropdownMenu.Item leadingIcon={<MessageSquare />}>Send feedback</DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Sub>
        <DropdownMenu.Item leadingIcon={<Box />}>API</DropdownMenu.Item>

        {/* Free-form footer after the item list. */}
        <div className="-mb-1 border-t border-border p-3">
          <Button variant="secondary" size="xs" className="w-full">
            Sign out
          </Button>
        </div>
      </DropdownMenu.Content>
    </DropdownMenu.Root>
  );
}

/* ---------------------------------------------------------------- page */

export function DropdownMenuPage() {
  return (
    <div className="flex flex-col gap-12">
      <PageHeader
        title="Dropdown menu"
        description="An action menu triggered by a button: items with leading icons and trailing shortcuts, a destructive tone, checkbox and single-select radio items, grouped sections, and nested submenus — three sizes, four sides, three alignments. Behavior + a11y from Base UI Menu; portalled surface."
        importLine={'import { DropdownMenu } from "jenosizeui"'}
      />

      <DropdownMenuPlayground />

      <ExampleBlock
        title="Trigger patterns"
        description="Anything can open a menu: a Button via the render prop; the first-class DotsTrigger (icon-only ⋮, resting fg-quaternary → darkens on hover/open); an Avatar as a bare trigger (escape hatch — override the focus-outline radius with className); or a bare text Trigger, which carries its own focus-visible outline."
      >
        <DropdownMenu.Root>
          <TriggerButton>Button trigger</TriggerButton>
          <DropdownMenu.Content>
            <AccountItems />
          </DropdownMenu.Content>
        </DropdownMenu.Root>

        <div data-fidelity="dots-trigger">
          <DropdownMenu.Root>
            <DropdownMenu.DotsTrigger aria-label="Row actions" />
            <DropdownMenu.Content>
              <DropdownMenu.Item leadingIcon={<Pencil />}>Edit</DropdownMenu.Item>
              <DropdownMenu.Item leadingIcon={<Copy />}>Duplicate</DropdownMenu.Item>
              <DropdownMenu.Separator />
              <DropdownMenu.Item variant="destructive" leadingIcon={<Trash2 />}>
                Delete
              </DropdownMenu.Item>
            </DropdownMenu.Content>
          </DropdownMenu.Root>
        </div>

        <DropdownMenu.Root>
          <DropdownMenu.Trigger data-hero-open="[role=menu]" aria-label="Open account menu" className="rounded-full">
            <Avatar size="md" src={photo(12)} name="Phoenix Baker" />
          </DropdownMenu.Trigger>
          <DropdownMenu.Content align="end">
            <AccountItems />
          </DropdownMenu.Content>
        </DropdownMenu.Root>

        <DropdownMenu.Root>
          <DropdownMenu.Trigger className="text-sm font-semibold text-fg-secondary">Bare text trigger</DropdownMenu.Trigger>
          <DropdownMenu.Content>
            <SimpleItems />
          </DropdownMenu.Content>
        </DropdownMenu.Root>
      </ExampleBlock>

      <ExampleBlock
        title="Sizes"
        description="sm · md (default) · lg set on Root — drives item padding, text and icon size for every descendant. md is the Untitled UI density (16px icons at a 2.25px stroke); sm/lg are house extrapolations. Open each to compare."
      >
        {(["sm", "md", "lg"] as const).map((s) => (
          <DropdownMenu.Root key={s} size={s}>
            <TriggerButton size={s}>{s.toUpperCase()}</TriggerButton>
            <DropdownMenu.Content>
              <AccountItems />
            </DropdownMenu.Content>
          </DropdownMenu.Root>
        ))}
      </ExampleBlock>

      <ExampleBlock
        title="Item anatomy"
        description="Each Item = leadingIcon (fg-quaternary) + semibold label + shortcut (fg-subtle) + free-form trailing node. Status dots ride the leadingIcon slot; badges/kbd ride trailing. variant=&quot;destructive&quot; renders an error-tone label + icon with an error-soft highlight — reserved for irreversible actions."
      >
        <div data-fidelity="default">
          <DropdownMenu.Root>
            <TriggerButton>Account</TriggerButton>
            <DropdownMenu.Content>
              <DropdownMenu.Item leadingIcon={<User />} shortcut="⌘P">
                Profile
              </DropdownMenu.Item>
              <DropdownMenu.Item leadingIcon={<CreditCard />} shortcut="⌘B">
                Billing
              </DropdownMenu.Item>
              <DropdownMenu.Item leadingIcon={<Settings />} shortcut="⌘S">
                Settings
              </DropdownMenu.Item>
              <DropdownMenu.Item leadingIcon={<Keyboard />} shortcut="⌘K">
                Keyboard shortcuts
              </DropdownMenu.Item>
            </DropdownMenu.Content>
          </DropdownMenu.Root>
        </div>

        <div data-fidelity="trailing">
          <DropdownMenu.Root>
            <TriggerButton>Team</TriggerButton>
            <DropdownMenu.Content>
              <DropdownMenu.Item leadingIcon={<StatusDot online />}>Olivia Rhye</DropdownMenu.Item>
              <DropdownMenu.Item leadingIcon={<StatusDot online={false} />}>Sienna Hewitt</DropdownMenu.Item>
              <DropdownMenu.Separator />
              <DropdownMenu.Item
                leadingIcon={<UserPlus />}
                trailing={<span className="rounded-full bg-bg-brand-soft px-1.5 text-xs font-medium text-fg-brand">New</span>}
              >
                Invite members
              </DropdownMenu.Item>
              <DropdownMenu.Item leadingIcon={<Users />} trailing={<StatusDot online />}>
                Manage team
              </DropdownMenu.Item>
            </DropdownMenu.Content>
          </DropdownMenu.Root>
        </div>

        <div data-fidelity="destructive">
          <DropdownMenu.Root>
            <TriggerButton>Edit</TriggerButton>
            <DropdownMenu.Content>
              <DropdownMenu.Item leadingIcon={<Copy />} shortcut="⌘D">
                Duplicate
              </DropdownMenu.Item>
              <DropdownMenu.Item leadingIcon={<Pencil />}>Rename</DropdownMenu.Item>
              <DropdownMenu.Separator />
              <DropdownMenu.Item variant="destructive" leadingIcon={<Trash2 />} shortcut="⌘⌫">
                Delete
              </DropdownMenu.Item>
            </DropdownMenu.Content>
          </DropdownMenu.Root>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Checkbox items"
        description="Multi-select toggles that stay open on click. The brand check sits leading when the row has no icon, trailing when it does; space is reserved while unchecked. First two are controlled, &quot;Word wrap&quot; is uncontrolled (defaultChecked), and one is disabled. The second menu uses selectionIndicator=&quot;checkbox&quot; — a real checkbox box per row (multi-select people pattern)."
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
        description="Single-select items inside a RadioGroup — exactly one is checked; disabled options stay reachable by arrow nav but can't be selected. First menu is controlled; the second is uncontrolled via defaultValue."
      >
        <div data-fidelity="radio">
          <RadioMenu />
        </div>
        <DropdownMenu.Root>
          <TriggerButton>Density</TriggerButton>
          <DropdownMenu.Content>
            <DropdownMenu.RadioGroup defaultValue="comfortable">
              <DropdownMenu.Label>Density</DropdownMenu.Label>
              <DropdownMenu.RadioItem value="comfortable">Comfortable</DropdownMenu.RadioItem>
              <DropdownMenu.RadioItem value="compact">Compact</DropdownMenu.RadioItem>
            </DropdownMenu.RadioGroup>
          </DropdownMenu.Content>
        </DropdownMenu.Root>
      </ExampleBlock>

      <ExampleBlock
        title="Groups, labels & separators"
        description="Section related actions with Group + Label (aria-labelledby-wired), and divide distinct clusters with Separator. A standalone Label outside any Group renders as a plain presentational heading — same look, no group semantics."
      >
        <DropdownMenu.Root>
          <TriggerButton>Workspace</TriggerButton>
          <DropdownMenu.Content>
            <DropdownMenu.Group>
              <DropdownMenu.Label>My account</DropdownMenu.Label>
              <DropdownMenu.Item leadingIcon={<User />} shortcut="⌘P">
                Profile
              </DropdownMenu.Item>
              <DropdownMenu.Item leadingIcon={<CreditCard />} shortcut="⌘B">
                Billing
              </DropdownMenu.Item>
            </DropdownMenu.Group>
            <DropdownMenu.Separator />
            <DropdownMenu.Group>
              <DropdownMenu.Label>Team</DropdownMenu.Label>
              <DropdownMenu.Item leadingIcon={<UserPlus />}>Invite users</DropdownMenu.Item>
              <DropdownMenu.Item leadingIcon={<Users />}>Manage team</DropdownMenu.Item>
            </DropdownMenu.Group>
            <DropdownMenu.Separator />
            <DropdownMenu.Item variant="destructive" leadingIcon={<LogOut />} shortcut="⇧⌘Q">
              Sign out
            </DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Root>

        <DropdownMenu.Root>
          <TriggerButton>Standalone label</TriggerButton>
          <DropdownMenu.Content>
            <DropdownMenu.Label>Recent files</DropdownMenu.Label>
            <DropdownMenu.Item>Q3 report.pdf</DropdownMenu.Item>
            <DropdownMenu.Item>Roadmap.fig</DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Root>
      </ExampleBlock>

      <ExampleBlock
        title="Submenus"
        description="Sub + SubTrigger nest a child Content — it defaults to opening on the right, top-aligned, overlapping the parent popup by 6px (the Untitled UI submenu offset). Hover or press → to open; a disabled SubTrigger won't open its submenu. Sub also takes defaultOpen to start pre-expanded."
      >
        <div data-fidelity="submenu">
          <DropdownMenu.Root>
            <TriggerButton>File</TriggerButton>
            <DropdownMenu.Content>
              <DropdownMenu.Item leadingIcon={<Plus />} shortcut="⌘N">
                New file
              </DropdownMenu.Item>
              <DropdownMenu.Item leadingIcon={<Copy />}>Duplicate</DropdownMenu.Item>
              <DropdownMenu.Separator />
              <DropdownMenu.Sub>
                <DropdownMenu.SubTrigger leadingIcon={<Share2 />}>Share</DropdownMenu.SubTrigger>
                <DropdownMenu.Content>
                  <DropdownMenu.Item leadingIcon={<Mail />}>Email link</DropdownMenu.Item>
                  <DropdownMenu.Item leadingIcon={<MessageSquare />}>Message</DropdownMenu.Item>
                  <DropdownMenu.Separator />
                  <DropdownMenu.Sub>
                    <DropdownMenu.SubTrigger leadingIcon={<Users />}>Invite teammates</DropdownMenu.SubTrigger>
                    <DropdownMenu.Content>
                      <DropdownMenu.Item>Olivia Rhye</DropdownMenu.Item>
                      <DropdownMenu.Item>Phoenix Baker</DropdownMenu.Item>
                      <DropdownMenu.Item>Lana Steiner</DropdownMenu.Item>
                    </DropdownMenu.Content>
                  </DropdownMenu.Sub>
                </DropdownMenu.Content>
              </DropdownMenu.Sub>
              <DropdownMenu.Sub>
                <DropdownMenu.SubTrigger leadingIcon={<Download />}>Export as</DropdownMenu.SubTrigger>
                <DropdownMenu.Content>
                  <DropdownMenu.Item>PDF</DropdownMenu.Item>
                  <DropdownMenu.Item>CSV</DropdownMenu.Item>
                  <DropdownMenu.Item>JSON</DropdownMenu.Item>
                </DropdownMenu.Content>
              </DropdownMenu.Sub>
              <DropdownMenu.Sub>
                <DropdownMenu.SubTrigger leadingIcon={<Star />} disabled>
                  Favorites (Pro)
                </DropdownMenu.SubTrigger>
                <DropdownMenu.Content>
                  <DropdownMenu.Item>Starred files</DropdownMenu.Item>
                </DropdownMenu.Content>
              </DropdownMenu.Sub>
            </DropdownMenu.Content>
          </DropdownMenu.Root>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Placement & width"
        description="side picks the edge the popup grows from (8px offset from the trigger); align positions it along that edge. Placement is collision-aware and flips when there is no room. The popup is a fixed 248px (w-62) by default; override the width through Content's layout-only className."
      >
        {SIDE_ALIGN_DEMOS.map((d) => (
          <DropdownMenu.Root key={d.label}>
            <TriggerButton>{d.label}</TriggerButton>
            <DropdownMenu.Content side={d.side} align={d.align}>
              <SimpleItems />
            </DropdownMenu.Content>
          </DropdownMenu.Root>
        ))}
        <DropdownMenu.Root>
          <TriggerButton>Wide (w-80)</TriggerButton>
          <DropdownMenu.Content className="w-80">
            <SimpleItems />
          </DropdownMenu.Content>
        </DropdownMenu.Root>
      </ExampleBlock>

      <ExampleBlock
        title="Controlled & modal"
        description="Root supports controlled open (open + onOpenChange) and defaultOpen. modal={false} drops the focus trap + background scroll-lock — the page keeps scrolling while the menu is open."
      >
        <ControlledMenu />
        <DropdownMenu.Root modal={false}>
          <TriggerButton>Non-modal</TriggerButton>
          <DropdownMenu.Content>
            <SimpleItems />
          </DropdownMenu.Content>
        </DropdownMenu.Root>
      </ExampleBlock>

      <ExampleBlock
        title="States"
        description="Disabled rows keep their color and fade to opacity-50 with a not-allowed cursor; keyboard nav still reaches them (screen readers announce why) but activation is blocked. Arrow keys move a bg-subtle highlight (label darkens one step) and keyboard focus additionally draws a 2px inset brand outline — tab to the trigger, open with Enter and arrow through to see it."
      >
        <div data-fidelity="disabled">
          <DropdownMenu.Root>
            <TriggerButton>Actions</TriggerButton>
            <DropdownMenu.Content>
              <DropdownMenu.Item leadingIcon={<Pencil />}>Edit</DropdownMenu.Item>
              <DropdownMenu.Item leadingIcon={<Copy />}>Duplicate</DropdownMenu.Item>
              <DropdownMenu.Item leadingIcon={<Star />} disabled>
                Add to favorites (Pro)
              </DropdownMenu.Item>
              <DropdownMenu.Separator />
              <DropdownMenu.Item variant="destructive" leadingIcon={<Trash2 />} disabled>
                Delete (locked)
              </DropdownMenu.Item>
            </DropdownMenu.Content>
          </DropdownMenu.Root>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Edge cases"
        description="Long labels truncate with an ellipsis while the shortcut stays pinned right (the popup keeps its fixed w-62). A long list scrolls inside the popup with an edge fade — the surface never grows past the viewport."
      >
        <DropdownMenu.Root>
          <TriggerButton>Long labels</TriggerButton>
          <DropdownMenu.Content>
            <DropdownMenu.Item leadingIcon={<Download />} shortcut="⌘⇧E">
              Download quarterly financial report (PDF, 4.2 MB)
            </DropdownMenu.Item>
            <DropdownMenu.Item leadingIcon={<Share2 />} shortcut="⌘L">
              Copy shareable link with view-only permissions
            </DropdownMenu.Item>
            <DropdownMenu.Item>Short one</DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Root>

        <DropdownMenu.Root>
          <TriggerButton>Timezone (25 items)</TriggerButton>
          <DropdownMenu.Content>
            {TIMEZONES.map((tz) => (
              <DropdownMenu.Item key={tz}>{tz}</DropdownMenu.Item>
            ))}
          </DropdownMenu.Content>
        </DropdownMenu.Root>
      </ExampleBlock>

      <ExampleBlock
        title="Account menu"
        description="The power showcase (UUI dropdown-avatar): an Avatar as the bare trigger with a rounded-full focus outline; a bordered AvatarLabelGroup header card and a Sign-out footer as free-form children around the item list; icons, shortcuts, a checkbox item, a Support submenu — all in one composition."
      >
        <div data-fidelity="account-menu">
          <AccountMenu />
        </div>
      </ExampleBlock>
    </div>
  );
}
