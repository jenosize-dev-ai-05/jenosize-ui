import { useState } from "react";
import { Plus, ArrowRight, Trash2, Mail, Search } from "lucide-react";
import { Button, Input } from "../src";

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

export function App() {
  const [dark, setDark] = useState(false);

  return (
    <div className={dark ? "dark" : ""}>
      <main className="min-h-dvh bg-bg text-fg font-sans p-10">
        <div className="mx-auto flex max-w-3xl flex-col gap-10">
          <header className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-semibold">jenosizeui</h1>
              <p className="text-md text-fg-muted">Phase 1 — Button + Input</p>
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
        </div>
      </main>
    </div>
  );
}
