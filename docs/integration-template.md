# Using `jenosize-ui` inside a `jenosize-template` app

This is a **setup guide** for consuming `jenosize-ui` from an app scaffolded by
`jenosize-template` (Next 16 or Vite). It changes only the **consuming app** — there
are no changes to the `jenosize-template` repo itself. For the general install
matrix (auth, packaging), see [`install.md`](./install.md).

> If you later want a one-command `jenosize add jenosize-ui` codemod, that belongs
> in the `jenosize-template` CLI (`modules/`) and is out of scope here.

## 1. Install

```bash
pnpm add jenosize-ui@"git+ssh://git@github.com/<owner>/jenosize-ui.git#v0.1.0"
pnpm add @base-ui/react@>=1
# that's it — the engines behind jenosize-ui/form and <Table> (react-hook-form,
# @tanstack/react-table) are real dependencies and arrive with the library.
```

React + Tailwind v4 are already present in the template.

## 2. Wire Tailwind v4

The template's `src/styles/globals.css` starts with `@import "tailwindcss";` and
`@import "tw-animate-css";`. Add jenosize-ui's token layer + a `@source` so Tailwind
emits the classes the library uses (it does not scan `node_modules` by default):

```css
@import "tailwindcss";
@import "tw-animate-css";
@import "jenosize-ui/theme.css"; /* + .dark remap via @custom-variant */
@source "../../node_modules/jenosize-ui/dist"; /* adjust depth to this file */

@layer base {
  /* …existing shadcn :root OkLCH vars… */
}
```

### Token coexistence (read this)

The two systems mostly **do not collide** because their utilities live in different
namespaces:

|         | shadcn (template)                   | jenosize-ui                             |
| ------- | ----------------------------------- | --------------------------------------- |
| surface | `bg-background` / `text-foreground` | `bg-primary` / `text-primary`           |
| brand   | `bg-primary`                        | `bg-brand-solid`                        |
| radius  | `rounded-[--radius]`                | `rounded-lg` (8px, Tailwind's own step) |

The only real overlap is the generic **`border-secondary`** name (both define a
`border` color). Whichever `@theme` is imported **last** wins for that one utility.
Recommendation: treat **jenosize-ui's `theme.css` as the source of truth** for any
view built with jenosize-ui, and swap the template's lone shadcn `Button` for
jenosize-ui's (next section) so you don't depend on two token systems in one tree.
If you must keep both, import `jenosize-ui/theme.css` last and verify the `* { @apply
border-secondary }` base rule still looks right.

## 3. Mount ThemeProvider + ThemeScript

jenosize-ui ships SSR-safe, no-flash theming. Two pieces:

**a) No-flash script** — in the Next **server** root layout `<head>`, plus
`suppressHydrationWarning` on `<html>` (the script mutates the class before React
hydrates):

```tsx
// src/app/layout.tsx (server component)
import { ThemeScript } from "jenosize-ui/theme-script";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang={locale} suppressHydrationWarning>
      <head>
        <ThemeScript storageKey="jz-theme" defaultTheme="system" />
      </head>
      <body>{children}</body>
    </html>
  );
}
```

**b) ThemeProvider** — splice it in at the template's `jenosize:providers-anchor`
in `src/components/layout/provider/index.tsx` (those providers are already client
components, which is the boundary ThemeProvider needs):

```tsx
import { ThemeProvider } from "jenosize-ui";

// …inside RootProviders, at the // jenosize:providers-anchor line:
<EnvProvider env={env}>
  <ThemeProvider defaultTheme="system" storageKey="jz-theme">
    {/* jenosize:providers-anchor */}
    <QueryProvider>{/* … */}</QueryProvider>
  </ThemeProvider>
</EnvProvider>;
```

Then anywhere in client code: `const { resolvedTheme, toggle } = useTheme()`, or drop
in `<ThemeToggle />`.

> **`"use client"`:** every built entry declares a client boundary, so a Server Component may
> import from jenosize-ui directly — no `transpilePackages` needed (and it would not have helped:
> it changes transpilation, not the `react-server` export condition). Mount
> `ThemeProvider`/`ThemeToggle` inside a client boundary anyway (the providers file above
> qualifies) — they hold state, which is a separate matter from being importable.
>
> `ThemeScript` is the exception and needs the **`jenosize-ui/theme-script`** subpath. It is
> hook-free markup, but the barrel and `jenosize-ui/theme` both carry `ThemeProvider`'s module-scope
> `createContext`, which React's `react-server` build does not export — so importing it from either
> threw at import time, in the one place it has to work: the server `<head>`.

## 4. Swap the shadcn Button for jenosize-ui

The template ships one shadcn primitive, `src/components/ui/button.tsx`. To
standardize on jenosize-ui:

```tsx
// before
import { Button } from "@/components/ui/button";
// after
import { Button } from "jenosize-ui";

<Button variant="primary" size="md">
  Save
</Button>;
```

jenosize-ui's `Button` is polymorphic via Base UI's `render` prop (no `asChild`):

```tsx
import Link from "next/link";
<Button render={<Link href="/dashboard" />}>Go to dashboard</Button>;
```

You can delete `src/components/ui/button.tsx` (and its `components.json` entry) once
no imports remain, or keep both side by side during migration.

## 5. Forms (optional)

The template enforces React Hook Form + Zod. jenosize-ui's `jenosize-ui/form` subpath
binds RHF to the Field-based controls — and replaces the schema with a `validate`
bag on each control:

```tsx
import { useForm } from "jenosize-ui/form";

interface Values {
  email: string;
  role: "admin" | "member" | null;
}

const [, Form] = useForm<Values>({
  defaultValues: { email: "", role: null },
  onSubmit: async (values) => save(values),
});

<Form>
  <Form.Input name="email" label="Email" type="email" validate={{ required: true, email: true }} fullWidth />
  <Form.Submit>Save</Form.Submit>
</Form>;
```

`useForm` returns `[form, Form]` (useState order): the state/API object, then the `<Form>`
bound to it. Reaching a control through that `Form` is what checks `name` — and an option's
`value` — against `Values`. Rules have exactly one home: `validate={{…}}` beside the control,
whose `check` receives `(value, values)` — so a cross-field rule reads a sibling, and an
existing Zod schema is called _inside_ a `check` rather than handed to the form.

`react-hook-form` needs no install of its own — it is a real dependency of the library
(the main `jenosize-ui` entry still never imports it, so you ship none of it unless you
import `jenosize-ui/form`). You never import from it either: every type has a house name
(`FormPath`, `FormControl`, `FormPathValue`, …) and the one runtime helper is re-exported
as `useWatch`. No resolver package and no schema library are needed — a rule is a
`validate={{…}}` bag on the control, and `check` is the one escape.
