import { useEffect, useState } from "react";
import {
  Plus,
  ArrowRight,
  Trash2,
  Mail,
  Search,
  Flag,
  Globe,
  Tag,
  User,
  Settings,
  LogOut,
  Copy,
  FileText,
  Moon,
  BarChart3,
  Info,
  Check,
} from "lucide-react";
import {
  Button,
  Input,
  Textarea,
  Select,
  Combobox,
  Checkbox,
  RadioGroup,
  Switch,
  Tabs,
  DropdownMenu,
  Dialog,
  Tooltip,
  Command,
  Badge,
  Avatar,
  ToastProvider,
  toast,
} from "../src";

const VARIANTS = ["primary", "secondary", "tertiary", "destructive", "link"] as const;
const SIZES = ["sm", "md", "lg"] as const;

const BADGE_COLORS = ["gray", "brand", "success", "warning", "error"] as const;
const BADGE_VARIANTS = ["subtle", "outline", "solid"] as const;
const AVATAR_SIZES = ["xs", "sm", "md", "lg", "xl"] as const;

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="font-sans text-xl font-semibold text-fg">{title}</h2>
      {children}
    </section>
  );
}

function FieldLabel({ children }: { children: React.ReactNode }) {
  return <span className="font-sans text-sm font-medium text-fg">{children}</span>;
}

export function App() {
  const [dark, setDark] = useState(false);

  // Phase 2 — controlled examples
  const [bio, setBio] = useState("");
  const [country, setCountry] = useState<string | null>(null);
  const [comboCountry, setComboCountry] = useState<string | null>(null);
  const [tags, setTags] = useState<string[]>([]);
  const [subscribe, setSubscribe] = useState(true);
  const [plan, setPlan] = useState("pro");
  const [notifications, setNotifications] = useState(true);

  // Phase 3 — overlays & navigation
  const [showArchived, setShowArchived] = useState(true);
  const [density, setDensity] = useState("comfortable");
  const [cmdOpen, setCmdOpen] = useState(false);

  // Phase 4 — display & feedback
  const [filterBadge, setFilterBadge] = useState(true);

  // ⌘K / Ctrl+K toggles the command palette
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setCmdOpen((o) => !o);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <div className={dark ? "dark" : ""}>
      <main className="min-h-dvh bg-bg text-fg font-sans p-10">
        <div className="mx-auto flex max-w-3xl flex-col gap-10">
          <header className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-semibold">jenosizeui</h1>
              <p className="text-md text-fg-muted">
                Phase 1 + 2 — Button, Input & form controls
              </p>
            </div>
            <Button variant="secondary" size="sm" onClick={() => setDark((d) => !d)}>
              {dark ? "Light" : "Dark"} mode
            </Button>
          </header>

          <Section title="Button — variants">
            <div className="flex flex-wrap items-center gap-3">
              {VARIANTS.map((v) => (
                <Button key={v} variant={v}>
                  {v}
                </Button>
              ))}
            </div>
          </Section>

          <Section title="Button — sizes">
            <div className="flex flex-wrap items-center gap-3">
              {SIZES.map((s) => (
                <Button key={s} size={s} leadingIcon={<Plus />}>
                  Add item
                </Button>
              ))}
            </div>
          </Section>

          <Section title="Button — states & modifiers">
            <div className="flex flex-wrap items-center gap-3">
              <Button trailingIcon={<ArrowRight />}>Continue</Button>
              <Button variant="destructive" loading>
                Delete
              </Button>
              <Button disabled>Disabled</Button>
              <Button variant="secondary" iconOnly leadingIcon={<Trash2 />} aria-label="Delete row" />
              <Button render={<a href="#pricing" />} variant="link">
                View pricing
              </Button>
            </div>
            <Button fullWidth>Full width</Button>
          </Section>

          <Section title="Input">
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Email" type="email" placeholder="you@acme.com" leadingIcon={<Mail />} fullWidth />
              <Input label="Search" placeholder="Search…" leadingIcon={<Search />} fullWidth />
              <Input label="Password" type="password" placeholder="••••••••" fullWidth />
              <Input label="Amount" type="number" prefix="$" suffix="USD" fullWidth />
              <Input
                label="Username"
                defaultValue="acme!"
                error="Only letters, numbers, and dashes are allowed."
                fullWidth
              />
              <Input label="Disabled" placeholder="Can't touch this" disabled fullWidth />
            </div>
          </Section>

          <Section title="Textarea">
            <div className="grid gap-4 sm:grid-cols-2">
              <Textarea
                label="Bio"
                placeholder="Tell us about yourself…"
                hint="A short description for your profile."
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                fullWidth
              />
              <Textarea
                label="Feedback"
                placeholder="What went wrong?"
                error="Please describe the issue before submitting."
                fullWidth
              />
              <Textarea
                label="Notes"
                placeholder="Grows as you type…"
                autoResize
                fullWidth
              />
              <Textarea label="Disabled" placeholder="Read-only area" disabled fullWidth />
            </div>
          </Section>

          <Section title="Select">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <FieldLabel>Country</FieldLabel>
                <Select.Root
                  name="country"
                  value={country}
                  onValueChange={(value) => setCountry(value)}
                  error={country ? undefined : "Please select a country."}
                >
                  <Select.Trigger placeholder="Select a country" fullWidth />
                  <Select.Content>
                    <Select.Group>
                      <Select.GroupLabel>Popular</Select.GroupLabel>
                      <Select.Item value="us" leadingIcon={<Flag />}>
                        United States
                      </Select.Item>
                      <Select.Item value="th" leadingIcon={<Flag />}>
                        Thailand
                      </Select.Item>
                    </Select.Group>
                    <Select.Item value="other" leadingIcon={<Globe />}>
                      Somewhere else
                    </Select.Item>
                    <Select.Item value="n/a" disabled>
                      Not applicable
                    </Select.Item>
                  </Select.Content>
                </Select.Root>
              </div>

              <div className="flex flex-col gap-1.5">
                <FieldLabel>Size (small)</FieldLabel>
                <Select.Root size="sm" defaultValue="md">
                  <Select.Trigger placeholder="Pick a size" fullWidth />
                  <Select.Content>
                    <Select.Item value="sm">Small</Select.Item>
                    <Select.Item value="md">Medium</Select.Item>
                    <Select.Item value="lg">Large</Select.Item>
                  </Select.Content>
                </Select.Root>
              </div>
            </div>
          </Section>

          <Section title="Combobox">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <FieldLabel>Country (searchable)</FieldLabel>
                <Combobox.Root
                  value={comboCountry}
                  onValueChange={(value) => setComboCountry(value)}
                  clearable
                  fullWidth
                >
                  <Combobox.Input placeholder="Search countries…">
                    <Combobox.Clear />
                    <Combobox.Trigger />
                  </Combobox.Input>
                  <Combobox.Content>
                    <Combobox.Empty>No countries found.</Combobox.Empty>
                    <Combobox.Group>
                      <Combobox.GroupLabel>Popular</Combobox.GroupLabel>
                      <Combobox.Item value="United States" leadingIcon={<Flag />}>
                        United States
                      </Combobox.Item>
                      <Combobox.Item value="Thailand" leadingIcon={<Flag />}>
                        Thailand
                      </Combobox.Item>
                    </Combobox.Group>
                    <Combobox.Item value="Japan">Japan</Combobox.Item>
                    <Combobox.Item value="Germany">Germany</Combobox.Item>
                  </Combobox.Content>
                </Combobox.Root>
              </div>

              <div className="flex flex-col gap-1.5">
                <FieldLabel>Tags (multiple)</FieldLabel>
                <Combobox.Root
                  multiple
                  value={tags}
                  onValueChange={(value) => setTags(value)}
                  error={tags.length === 0 ? "Pick at least one tag." : undefined}
                  fullWidth
                >
                  <Combobox.Input placeholder="Add tags…">
                    <Combobox.Trigger />
                  </Combobox.Input>
                  <Combobox.Content>
                    <Combobox.Empty>No tags found.</Combobox.Empty>
                    <Combobox.Item value="Design" leadingIcon={<Tag />}>
                      Design
                    </Combobox.Item>
                    <Combobox.Item value="Engineering" leadingIcon={<Tag />}>
                      Engineering
                    </Combobox.Item>
                    <Combobox.Item value="Marketing" leadingIcon={<Tag />}>
                      Marketing
                    </Combobox.Item>
                  </Combobox.Content>
                </Combobox.Root>
              </div>
            </div>
          </Section>

          <Section title="Checkbox">
            <div className="flex flex-col gap-4">
              <Checkbox
                label="Subscribe to the newsletter"
                description="Weekly product updates. No spam."
                checked={subscribe}
                onCheckedChange={(checked) => setSubscribe(checked)}
              />
              <Checkbox label="Select all" indeterminate />
              <Checkbox
                label="I accept the terms and conditions"
                error="You must accept the terms to continue."
              />
              <Checkbox label="Disabled option" disabled defaultChecked />
              <Checkbox size="sm" label="Small checkbox" />
            </div>
          </Section>

          <Section title="Radio">
            <div className="grid gap-6 sm:grid-cols-2">
              <RadioGroup
                aria-label="Subscription plan"
                value={plan}
                onValueChange={(value) => setPlan(value)}
              >
                <RadioGroup.Item value="free" label="Free" description="For individuals getting started." />
                <RadioGroup.Item value="pro" label="Pro" description="For growing teams. $12/mo." />
                <RadioGroup.Item value="enterprise" label="Enterprise" description="Custom limits & SSO." />
              </RadioGroup>

              <RadioGroup
                aria-label="Contact method"
                orientation="horizontal"
                error="Please choose how we should reach you."
              >
                <RadioGroup.Item value="email" label="Email" />
                <RadioGroup.Item value="sms" label="SMS" />
                <RadioGroup.Item value="phone" label="Phone" disabled />
              </RadioGroup>
            </div>
          </Section>

          <Section title="Switch">
            <div className="flex flex-col gap-4">
              <Switch
                label="Enable notifications"
                checked={notifications}
                onCheckedChange={(checked) => setNotifications(checked)}
              />
              <Switch label="Public profile" defaultChecked />
              <Switch size="sm" label="Compact mode" />
              <Switch label="Maintenance mode" disabled />
            </div>
          </Section>

          <Section title="Tabs">
            <Tabs defaultValue="overview">
              <Tabs.List aria-label="Project sections">
                <Tabs.Tab value="overview" leadingIcon={<Info />}>
                  Overview
                </Tabs.Tab>
                <Tabs.Tab value="analytics" leadingIcon={<BarChart3 />} count={3}>
                  Analytics
                </Tabs.Tab>
                <Tabs.Tab value="settings" leadingIcon={<Settings />}>
                  Settings
                </Tabs.Tab>
              </Tabs.List>
              <Tabs.Panel value="overview" className="text-sm text-fg-muted">
                A quick summary of your project. Switch tabs to see other panels.
              </Tabs.Panel>
              <Tabs.Panel value="analytics" className="text-sm text-fg-muted">
                Traffic, conversions, and engagement charts would live here.
              </Tabs.Panel>
              <Tabs.Panel value="settings" className="text-sm text-fg-muted">
                Configure project name, members, and danger-zone actions.
              </Tabs.Panel>
            </Tabs>
          </Section>

          <Section title="Dropdown menu">
            <DropdownMenu.Root size="md">
              <DropdownMenu.Trigger render={<Button variant="secondary">Options</Button>} />
              <DropdownMenu.Content align="start" side="bottom">
                <DropdownMenu.Label>My account</DropdownMenu.Label>
                <DropdownMenu.Group>
                  <DropdownMenu.Item leadingIcon={<User />} shortcut="⌘P">
                    Profile
                  </DropdownMenu.Item>
                  <DropdownMenu.Item leadingIcon={<Settings />}>Settings</DropdownMenu.Item>
                </DropdownMenu.Group>

                <DropdownMenu.Separator />

                <DropdownMenu.CheckboxItem
                  checked={showArchived}
                  onCheckedChange={(checked) => setShowArchived(checked)}
                >
                  Show archived
                </DropdownMenu.CheckboxItem>

                <DropdownMenu.Separator />

                <DropdownMenu.RadioGroup
                  value={density}
                  onValueChange={(value) => setDensity(value)}
                >
                  <DropdownMenu.Label>Density</DropdownMenu.Label>
                  <DropdownMenu.RadioItem value="comfortable">Comfortable</DropdownMenu.RadioItem>
                  <DropdownMenu.RadioItem value="compact">Compact</DropdownMenu.RadioItem>
                </DropdownMenu.RadioGroup>

                <DropdownMenu.Separator />

                <DropdownMenu.Item variant="destructive" leadingIcon={<LogOut />}>
                  Sign out
                </DropdownMenu.Item>
              </DropdownMenu.Content>
            </DropdownMenu.Root>
          </Section>

          <Section title="Dialog">
            <Dialog.Root>
              <Dialog.Trigger render={<Button variant="secondary">Delete project</Button>} />
              <Dialog.Content size="md">
                <Dialog.Header>
                  <Dialog.Title>Delete project</Dialog.Title>
                  <Dialog.Description>
                    This permanently removes the project and all of its data. This action cannot
                    be undone.
                  </Dialog.Description>
                </Dialog.Header>

                <Dialog.Body>
                  <p>Type the project name to confirm you want to proceed.</p>
                </Dialog.Body>

                <Dialog.Footer>
                  <Dialog.Close render={<Button variant="secondary">Cancel</Button>} />
                  <Dialog.Close render={<Button variant="destructive">Delete</Button>} />
                </Dialog.Footer>
              </Dialog.Content>
            </Dialog.Root>
          </Section>

          <Section title="Tooltip">
            <Tooltip.Provider>
              <Tooltip.Root>
                <Tooltip.Trigger
                  render={
                    <Button
                      variant="secondary"
                      iconOnly
                      leadingIcon={<Info />}
                      aria-label="More information"
                    />
                  }
                />
                <Tooltip.Content side="top">Shows extra details</Tooltip.Content>
              </Tooltip.Root>
            </Tooltip.Provider>
          </Section>

          <Section title="Command palette">
            <Button variant="secondary" leadingIcon={<Search />} onClick={() => setCmdOpen(true)}>
              Search… ⌘K
            </Button>
            <Command.Dialog
              open={cmdOpen}
              onOpenChange={setCmdOpen}
              size="md"
              label="Command palette"
            >
              <Command.Input placeholder="Type a command or search…" />
              <Command.List>
                <Command.Empty>No results found.</Command.Empty>

                <Command.Group heading="Navigation">
                  <Command.Item
                    icon={<User />}
                    shortcut="G P"
                    onSelect={() => setCmdOpen(false)}
                  >
                    Go to profile
                  </Command.Item>
                  <Command.Item
                    icon={<Settings />}
                    shortcut="G S"
                    onSelect={() => setCmdOpen(false)}
                  >
                    Go to settings
                  </Command.Item>
                </Command.Group>

                <Command.Separator />

                <Command.Group heading="Actions">
                  <Command.Item
                    icon={<FileText />}
                    shortcut="⌘N"
                    keywords={["create", "add"]}
                    onSelect={() => setCmdOpen(false)}
                  >
                    New document
                  </Command.Item>
                  <Command.Item icon={<Copy />} onSelect={() => setCmdOpen(false)}>
                    Copy link
                  </Command.Item>
                  <Command.Item icon={<Moon />} onSelect={() => setCmdOpen(false)}>
                    Toggle dark mode
                  </Command.Item>
                </Command.Group>
              </Command.List>
            </Command.Dialog>
          </Section>

          <Section title="Badge">
            <div className="flex flex-col gap-3">
              {BADGE_COLORS.map((color) => (
                <div key={color} className="flex flex-wrap items-center gap-3">
                  {BADGE_VARIANTS.map((variant) => (
                    <Badge key={variant} color={color} variant={variant}>
                      {color} {variant}
                    </Badge>
                  ))}
                </div>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Badge color="success" dot>
                Active
              </Badge>
              <Badge color="warning" leadingIcon={<Check />}>
                Pending
              </Badge>
              {filterBadge ? (
                <Badge
                  color="brand"
                  onDismiss={() => setFilterBadge(false)}
                  dismissLabel="Remove status filter"
                >
                  Status
                </Badge>
              ) : (
                <Button variant="tertiary" size="sm" onClick={() => setFilterBadge(true)}>
                  Restore badge
                </Button>
              )}
            </div>
          </Section>

          <Section title="Avatar">
            <div className="flex flex-wrap items-center gap-4">
              {AVATAR_SIZES.map((size) => (
                <Avatar key={size} name="Ada Lovelace" size={size} />
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <Avatar
                src="https://i.pravatar.cc/120?img=12"
                name="Ada Lovelace"
                status="online"
              />
              <Avatar name="Grace Hopper" />
              <Avatar name="Alan Turing" status="offline" />
              <Avatar shape="square" name="Linus Torvalds" />
              <Avatar shape="square" size="lg" />
            </div>
          </Section>

          <Section title="Toast">
            <div className="flex flex-wrap items-center gap-3">
              <Button variant="secondary" onClick={() => toast("Saved as draft")}>
                Default
              </Button>
              <Button
                variant="secondary"
                onClick={() =>
                  toast.success("Changes saved", {
                    description: "Your profile was updated.",
                  })
                }
              >
                Success
              </Button>
              <Button
                variant="secondary"
                onClick={() =>
                  toast.error("Upload failed", {
                    description: "The file exceeds the 25 MB limit.",
                    action: { label: "Retry", onClick: () => toast("Retrying…") },
                  })
                }
              >
                Error
              </Button>
            </div>
          </Section>
        </div>
      </main>
      <ToastProvider />
    </div>
  );
}
