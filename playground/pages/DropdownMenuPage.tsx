import {
  ChevronDown,
  Cloud,
  Copy,
  CreditCard,
  Download,
  Eye,
  Keyboard,
  LogOut,
  Mail,
  MessageSquare,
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

import { Button, DropdownMenu, type DropdownMenuAlign, type DropdownMenuSide, type DropdownMenuSize } from "../../src";
import { CodeBlock } from "../ui/CodeBlock";
import { ControlPanel } from "../ui/controls/ControlPanel";
import { ControlSelect } from "../ui/controls/ControlSelect";
import { ControlToggle } from "../ui/controls/ControlToggle";
import { Field } from "../ui/controls/Field";
import { SegmentedControl } from "../ui/controls/SegmentedControl";
import { ExampleBlock } from "../ui/ExampleBlock";
import { PageHeader } from "../ui/PageHeader";

/* ---------------------------------------------------------------- shared data */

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

/* ---------------------------------------------------------------- checkbox menu */

function CheckboxMenu() {
  const [state, setState] = React.useState({ preview: true, autosave: false, wrap: true });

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
        <DropdownMenu.CheckboxItem checked={state.wrap} onCheckedChange={(v) => setState((s) => ({ ...s, wrap: v }))}>
          Word wrap
        </DropdownMenu.CheckboxItem>
      </DropdownMenu.Content>
    </DropdownMenu.Root>
  );
}

/* ---------------------------------------------------------------- radio menu */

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
          <DropdownMenu.RadioItem value="kind">Kind</DropdownMenu.RadioItem>
        </DropdownMenu.RadioGroup>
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
        title="Sizes"
        description="sm · md (default) · lg set on Root — drives item padding, text and icon size for every descendant. Open each to compare density."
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
        title="Items with icons + shortcuts"
        description="Each Item can carry a leadingIcon (tinted fg-muted, auto-sized to the menu) and a trailing keyboard-shortcut hint."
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
      </ExampleBlock>

      <ExampleBlock
        title="Destructive item"
        description='variant="destructive" renders an error-tone label + icon and an error-soft highlight — reserved for irreversible actions.'
      >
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
        description="Multi-select toggles that stay open on click; each shows a trailing brand check while checked. State is controlled below — toggle and reopen to confirm it persists."
      >
        <div data-fidelity="checkbox">
          <CheckboxMenu />
        </div>
      </ExampleBlock>

      <ExampleBlock title="Radio group" description="Single-select items inside a RadioGroup — exactly one is checked. Controlled value persists across opens.">
        <div data-fidelity="radio">
          <RadioMenu />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Groups, labels & separators"
        description="Section related actions with Group + Label, and divide distinct clusters with Separator. Labels are non-interactive and skipped by keyboard nav."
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
              <DropdownMenu.Item leadingIcon={<Settings />} shortcut="⌘S">
                Settings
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
      </ExampleBlock>

      <ExampleBlock
        title="Submenus"
        description='Sub + SubTrigger nest a child Content (side="right"). Hover or press → to open. Nesting is kept to two levels (Share → Invite teammates).'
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
                <DropdownMenu.Content side="right">
                  <DropdownMenu.Item leadingIcon={<Mail />}>Email link</DropdownMenu.Item>
                  <DropdownMenu.Item leadingIcon={<MessageSquare />}>Message</DropdownMenu.Item>
                  <DropdownMenu.Separator />
                  <DropdownMenu.Sub>
                    <DropdownMenu.SubTrigger leadingIcon={<Users />}>Invite teammates</DropdownMenu.SubTrigger>
                    <DropdownMenu.Content side="right">
                      <DropdownMenu.Item>Olivia Rhye</DropdownMenu.Item>
                      <DropdownMenu.Item>Phoenix Baker</DropdownMenu.Item>
                      <DropdownMenu.Item>Lana Steiner</DropdownMenu.Item>
                    </DropdownMenu.Content>
                  </DropdownMenu.Sub>
                </DropdownMenu.Content>
              </DropdownMenu.Sub>
              <DropdownMenu.Sub>
                <DropdownMenu.SubTrigger leadingIcon={<Download />}>Export as</DropdownMenu.SubTrigger>
                <DropdownMenu.Content side="right">
                  <DropdownMenu.Item>PDF</DropdownMenu.Item>
                  <DropdownMenu.Item>CSV</DropdownMenu.Item>
                  <DropdownMenu.Item>JSON</DropdownMenu.Item>
                </DropdownMenu.Content>
              </DropdownMenu.Sub>
            </DropdownMenu.Content>
          </DropdownMenu.Root>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Sides & aligns"
        description="side picks the edge the popup grows from; align positions it along that edge. Placement is collision-aware and flips when there is no room."
      >
        {SIDE_ALIGN_DEMOS.map((d) => (
          <DropdownMenu.Root key={d.label}>
            <TriggerButton>{d.label}</TriggerButton>
            <DropdownMenu.Content side={d.side} align={d.align}>
              <SimpleItems />
            </DropdownMenu.Content>
          </DropdownMenu.Root>
        ))}
      </ExampleBlock>

      <ExampleBlock
        title="Disabled item"
        description="A disabled Item greys to fg-disabled, drops pointer events and is skipped by typeahead/arrow nav while keeping its position — shown here for both default and destructive tones."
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
    </div>
  );
}
