import { useState } from "react";
import {
  Plus,
  ArrowRight,
  Trash2,
  Mail,
  Search,
  Flag,
  Globe,
  Tag,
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
} from "../src";

const VARIANTS = ["primary", "secondary", "tertiary", "destructive", "link"] as const;
const SIZES = ["sm", "md", "lg"] as const;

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
        </div>
      </main>
    </div>
  );
}
