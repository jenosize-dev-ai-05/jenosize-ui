# Installing `jenosize-ui` in a downstream project

`jenosize-ui` is published to the **public npm registry** (MIT — `LICENSE` and
`THIRD-PARTY-NOTICES.md` ship inside the tarball). It is also installable as a **git dependency
pinned by tag**, which is the form it shipped in before the registry existed and which still works
for anything already pinned. This guide covers: (a) install forms, (b) private-repo auth,
(c) packaging, (d) Tailwind v4 setup, (e) peer deps, (f) quick start.

**The normal install:**

```bash
pnpm add jenosize-ui
```

The package name is **unscoped** — `jenosize-ui` — and that is also what you import from, regardless
of which dependency form you use below.

**The git form**, from a machine whose SSH key can read
`git@gitlab.jenosize.io:package/jenosize-ui.git`:

```bash
pnpm add jenosize-ui@"git+ssh://git@gitlab.jenosize.io/package/jenosize-ui.git#v1.0.0"
```

> **Pin `v1.0.0` or later** on the git form. `v0.1.0` is the one tag you must not install: it carries
> a 5-file `dist/` built in June against a 4-entry `exports` map, so every subpath — and most of the
> barrel — fails to resolve. It was never rebuilt because the publisher was a **GitHub Actions**
> workflow on a **GitLab** repo, and so never ran once. The publisher is now `pnpm release` on the
> maintainer's machine (§c), which is why v1.0.0 is the first tag that installs.
>
> Tags at or before `v1.0.0` also predate the icon change: they expect `@untitledui/icons` as an
> optional peer you install yourself. From `v1.1.0` the catalogue re-exports `lucide-react`, a plain
> dependency, so `jenosize-ui/icons` works on a bare install and `jenosize-ui/icons/file` is gone.

---

## a) Install via git (pin by tag)

Add to the consumer's `package.json` `dependencies`. The fragment after `#` is the **ref**:
`#v1.0.0` (tag, recommended), `#main` (branch), `#<commit-sha>`, or `#semver:^1.0.0`.

| Source                          | `package.json` value                                                                  |
| ------------------------------- | ------------------------------------------------------------------------------------- |
| **This repo** (git+ssh)         | `"jenosize-ui": "git+ssh://git@gitlab.jenosize.io/package/jenosize-ui.git#v1.0.0"`    |
| **GitLab** shorthand            | `"jenosize-ui": "gitlab:group/jenosize-ui#v1.0.0"`                                    |
| **GitHub** shorthand            | `"jenosize-ui": "github:owner/jenosize-ui#v1.0.0"`                                    |
| **Bitbucket** shorthand         | `"jenosize-ui": "bitbucket:owner/jenosize-ui#v1.0.0"`                                 |
| Generic **git+ssh**             | `"jenosize-ui": "git+ssh://git@gitlab.example.com/group/jenosize-ui.git#v1.0.0"`      |
| Generic **git+https**           | `"jenosize-ui": "git+https://gitlab.example.com/group/jenosize-ui.git#v1.0.0"`        |
| git+https + **semver range**    | `"jenosize-ui": "git+https://gitlab.example.com/group/jenosize-ui.git#semver:^1.0.0"` |
| Local **path** (npm/yarn)       | `"jenosize-ui": "file:../jenosize-ui"`                                                |
| Local **link** (pnpm workspace) | `"jenosize-ui": "link:../jenosize-ui"`                                                |
| Local **git** (file URL)        | `"jenosize-ui": "git+file:///abs/path/jenosize-ui#v1.0.0"`                            |

Or from the CLI (writes the same entry):

```bash
# tag-pinned (recommended)
pnpm add jenosize-ui@"git+ssh://git@gitlab.jenosize.io/package/jenosize-ui.git#v1.0.0"
npm  i   github:owner/jenosize-ui#v1.0.0
yarn add jenosize-ui@github:owner/jenosize-ui#v1.0.0

# local dev against a sibling checkout
pnpm add jenosize-ui@link:../jenosize-ui   # pnpm: symlink, live edits
npm  i   jenosize-ui@file:../jenosize-ui   # npm: copies into node_modules
```

> **Always pin to a tag** (`#v1.0.0`) for reproducible installs. Branch refs (`#main`) re-resolve on
> every fresh install and will drift. `semver:` ranges require the repo to publish git **tags** that
> are valid semver (`v1.2.3`).

---

## b) Private-repo authentication

### SSH key (recommended)

Use the `git+ssh://` (or `gitlab:` / `github:` shorthand over SSH) form and let your SSH agent
authenticate. No tokens in files.

```bash
ssh-add ~/.ssh/id_ed25519           # local
ssh -T git@gitlab.example.com       # verify access
```

CI: add a **deploy key** (read-only) for the `jenosize-ui` repo and load it into the agent before install.

### Token (HTTPS) — CI or no-SSH environments

Use a Personal/Project Access Token with `read_repository` scope and inject it via git config so it is
never committed:

```bash
# GitLab
git config --global url."https://oauth2:${JENOSIZEUI_TOKEN}@gitlab.example.com/".insteadOf \
  "https://gitlab.example.com/"

# GitHub
git config --global url."https://${GH_TOKEN}:x-oauth-basic@github.com/".insteadOf \
  "https://github.com/"
```

Then keep the dependency as a normal `git+https://…#v1.0.0` URL. Equivalent inline form (avoid in
committed files): `git+https://oauth2:TOKEN@gitlab.example.com/group/jenosize-ui.git#v1.0.0`.

> `.npmrc` auth only covers registry/tarball fetches — it does **not** authenticate git-protocol
> dependencies. For git deps, configure **git** auth (SSH agent or the `insteadOf` token rewrite
> above), not `.npmrc`.

---

## c) Packaging: prebuilt dist on tag (default) vs ship-source

### Default — prebuilt `dist/` committed at each release tag (recommended)

The release builds **ESM `.js` + `.d.ts` (+ precompiled `styles.css`)** into `dist/` and that `dist/` is
present at the tagged commit. Consumers get a **zero-build, reproducible** install that works with any
bundler.

**Who builds it:** `pnpm release <patch|minor|major> [--push]`, run by the maintainer. It runs the full
gate suite (which ends in `build`), bumps + changelogs, then force-adds the gitignored `dist/` onto a
commit that the **tag alone** reaches, and pushes branch + tag separately. `main` never carries `dist/`,
and the tag always does. There is no CI in this loop **on purpose** — the previous publisher was a
GitHub Actions workflow that could not fire on a GitLab remote, and nothing noticed for months.

Two consequences worth knowing as a consumer:

- **`git push --follow-tags` does not publish a release** — the tag commit is not an ancestor of the
  branch, so the tag needs its own push. `pnpm release --push` does both.
- **There is no `prepare` script, deliberately.** npm/pnpm run `prepare` for a package installed from
  git — which would drag this repo's entire devDependency tree into your install and rebuild a `dist/`
  the tag already has. Your install fetches, unpacks `files: ["dist"]`, and stops.

`jenosize-ui`'s `package.json`:

```jsonc
{
  "name": "jenosize-ui",
  "version": "1.0.0",
  "type": "module",
  "sideEffects": ["*.css"],
  // The negation drops 117 sourcemaps — ~11 MB, and their `sourcesContent` embeds every .tsx.
  // Maps are still built; they just never reach the tarball. Gated by `pnpm pack:check`.
  "files": ["dist", "!dist/**/*.map", "LICENSE", "THIRD-PARTY-NOTICES.md"],
  "publishConfig": { "access": "public" }, // explicit; also required if this ever becomes scoped

  "exports": {
    ".": { "types": "./dist/index.d.ts", "import": "./dist/index.js" },
    "./theme.css": "./dist/theme.css", // the @theme token layer (colors+type)
    "./styles.css": "./dist/styles.css", // precompiled utilities (dist path only)
  },
  "peerDependencies": {
    "react": ">=19",
    "react-dom": ">=19",
    "tailwindcss": ">=4",
    "@base-ui/react": ">=1",
  },
  // the hidden engines — real deps and ONLY that, so a bare `pnpm add jenosize-ui` resolves.
  "dependencies": {
    "@date-fns/tz": "^1.5.0",
    "@tanstack/react-table": "^8.21.3",
    "clsx": "^2.1.1",
    "date-fns": "^4.4.0",
    "react-day-picker": "^10.0.1",
    "react-hook-form": "^7.80.0",
    "tailwind-merge": "^3.0.0",
  },
}
```

> **An engine is a dependency, never also a peer.** These five used to be declared **both** ways, on the
> theory that an app pinning its own copy would win and dedupe. pnpm resolves a name listed in both **as
> the peer**, and an unmet _optional_ peer installs nothing — so a clean consumer install of the root
> barrel died on `Cannot find package 'date-fns'` while `date-fns` sat right there in `dependencies`.
> `pnpm pack:check` now walks the built `dist/` import graph and fails on any specifier that only an
> optional peer declares.

Pros: nothing to transpile, fastest, deterministic. Cons: release step must build before tagging.

### Alternative — ship TS/TSX source, consumer transpiles

Omit the build; `exports` points at `src/*.tsx`. The consumer's bundler compiles it.

- **Next.js:** add to `transpilePackages`:
  ```ts
  // next.config.ts
  export default { transpilePackages: ["jenosize-ui"] };
  ```
- **Vite:** works out of the box; for SSR add `ssr: { noExternal: ["jenosize-ui"] }`.

Pros: trivial releases. Cons: consumer must transpile TSX, builds are slower, and the consumer's
TS/JSX settings must be compatible. **Prefer the prebuilt-dist path** for reproducibility.

---

## d) Tailwind v4 setup in the consumer

`jenosize-ui` ships styling as a **Tailwind v4 `@theme` token layer**, not a JS preset. The consumer must be
on **Tailwind v4** (no `tailwind.config.js` needed). In your global stylesheet:

```css
/* app/global.css */
@import "tailwindcss"; /* 1. Tailwind v4 engine                       */
@import "jenosize-ui/theme.css"; /* 2. our @theme tokens + .dark remap          */

/* 3. let Tailwind SCAN the lib's class strings (node_modules is ignored by default) */
@source "../node_modules/jenosize-ui/dist";
```

- `@source` is **required**: Tailwind does not scan `node_modules`, so without it the utility classes
  used inside `jenosize-ui` produce no CSS. Point it at the installed package's `dist` (or `src` if you ship
  source). Adjust the relative path to your CSS file's location.
- **Point it at the whole `dist` directory — never at a single entry file.** `dist/button.js` is a
  562-byte **re-export stub**; every class string lives in the shared `chunk-*.js` files beside it, so
  a "just the components I use" glob emits **nothing** and the failure is silent — a `<Button>` that
  renders with no fill, no radius and no ring, discovered by eye. Measured: `@source ".../dist"` →
  158,661 bytes; `@source ".../dist/button.js"` → 30,903 bytes, which is **byte-identical to the
  tokens-and-preflight floor with no `@source` at all**. There is no supported way to narrow the glob
  per component; see _CSS weight_ below for why you do not need one.
- `theme.css` already includes `@custom-variant dark (&:where(.dark, .dark *))`, so **class-based dark
  mode** works: toggle `class="dark"` on `<html>`.
- If you took the **prebuilt-dist** path and prefer not to let Tailwind regenerate utilities, you may
  instead `@import "jenosize-ui/styles.css";` for the precompiled CSS. Most apps want the `@source`
  approach so lib + app utilities are merged and de-duplicated by one Tailwind pass.

### CSS weight — one number, and why it is not worth splitting

The whole library's CSS is **~25 KB gzipped** (158 KB raw), and both paths land within 1% of each
other — the precompiled `styles.css` scans `src/`, the `@source` path scans `dist/`, and they emit the
same set:

| What                                                 | raw     | gzip       |
| ---------------------------------------------------- | ------- | ---------- |
| tokens + Tailwind preflight (the floor, unavoidable) | 30,903  | 5,215      |
| ＋ every utility across all 55 components            | 158,661 | **25,257** |
| shipped `jenosize-ui/styles.css` (precompiled)       | 157,712 | 24,995     |

Two things that make the real cost lower than the table:

- **On the `@source` path the marginal cost is well under 20 KB**, because Tailwind runs ONE pass over
  your app and the library together. Every utility your own code already uses (`flex`, `px-3`,
  `rounded-lg`, …) is emitted once, not twice — only the library's unique utilities are new bytes. The
  25 KB figure is the worst case: an app that writes no Tailwind of its own.
- **The 5.2 KB floor is deliberate and not reducible.** `theme.css` opens with `@theme static`, which
  turns OFF Tailwind's custom-property tree-shaking; with a bare `@theme`, 9 of the 127 declared
  `--color-*` were pruned out of `:root` and `token()` began returning `var()`s that resolve to
  nothing. The reasoning is written out at the top of `src/styles/theme.css`.

Splitting the remaining ~20 KB per component would require chunking `dist/` around CSS rather than
around JS, and would trade away the app-side dedupe above. It is not planned.

### Fonts — the library ships none, and loading them is your job

`--font-sans` names **Inter** (variable, `opsz 14..32`), **Noto Sans Thai** (Thai coverage — Inter has
none) and, only if you use `font-mono`, **JetBrains Mono**. There is no `@font-face` anywhere in this
package and none is generated. If you skip this step nothing breaks loudly: `--font-sans` falls
through to `system-ui` and the type still renders. **The tell is that the library looks _almost_
right** — which is the worst failure mode, so it is called out here rather than left implicit. Two
components even re-measure their own layout after webfonts arrive (`document.fonts.ready`), because
row and line heights shift when they do.

```html
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link
  rel="stylesheet"
  href="https://fonts.googleapis.com/css2?family=Inter:ital,opsz,wght@0,14..32,100..900;1,14..32,100..900&family=Noto+Sans+Thai:wght@100..900&family=JetBrains+Mono:ital,wght@0,100..800;1,100..800&display=swap"
/>
```

### The type base rule — main path only

`jenosize-ui/styles.css` (the precompiled path) already contains this. On the `@source` path above you
get the tokens and Tailwind's preflight — so Inter reaches `<html>` — but **not** the three properties
below, because none of them has a utility or a preflight equivalent. Paste it into your global
stylesheet:

```css
@layer base {
  html,
  body {
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
    -webkit-font-variant-ligatures: contextual;
    font-variant-ligatures: contextual;
    -webkit-font-kerning: normal;
    font-kerning: normal;
  }
}
```

The token layer sets the **face**; this block sets **how it renders**. The smoothing pair is the one
that matters most: it makes 500-weight Inter read lighter on macOS, which is part of why this
library's 500-vs-600 weight split reads as a hierarchy. `@layer base` is required — outside a layer
these rules would outrank every Tailwind utility.

See [`typography.md`](./typography.md) for the full ladder.

---

## e) Peer dependencies (consumer installs these)

```bash
pnpm add react react-dom
pnpm add -D tailwindcss @tailwindcss/postcss       # or @tailwindcss/vite
pnpm add @base-ui/react@>=1    # headless behavior/a11y
```

| Package                                        | You install it?                      | Why                                                                                                                   |
| ---------------------------------------------- | ------------------------------------ | --------------------------------------------------------------------------------------------------------------------- |
| `react`, `react-dom`                           | **yes** (>=19) — peer                | runtime — see the React 19 note below                                                                                 |
| `tailwindcss` (v4)                             | **yes** — peer (dev)                 | generates the utilities from our classes + tokens                                                                     |
| `@base-ui/react`                               | **yes** (>=1) — peer                 | headless primitive behind every interactive component                                                                 |
| `react-hook-form`                              | no — our `dependency`                | the engine behind `jenosize-ui/form` (hidden; see [§g](#g-forms-optional-subpath-and-the-template-bridge))            |
| `@tanstack/react-table`                        | no — our `dependency`                | the engine behind `Table`/`useTable` (hidden — no TanStack type reaches our public API)                               |
| `date-fns`, `@date-fns/tz`, `react-day-picker` | no — our `dependency`                | the engines behind `Calendar` / the date family                                                                       |
| `lucide-react`                                 | **automatic** — a plain `dependency` | the source of BOTH icon tiers. ISC, so redistributable; nothing for a consumer to install (see `docs/icon-policy.md`) |

> **The four peers are the whole install.** Everything else the library needs at runtime is a plain
> `dependency` and arrives with it — including `lucide-react`, which is the source of every icon in
> `jenosize-ui/icons` AND of the library's own chrome (`<Select>`'s chevron, `<Checkbox>`'s tick, the
> toast marks). There is nothing optional and nothing extra to add: `pnpm add jenosize-ui` gives you a
> fully drawn library.
>
> That is a deliberate change. The catalogue used to re-export `@untitledui/icons` as an OPTIONAL peer,
> which meant `pnpm` installed nothing for it and an app that skipped it got a chevron-less control.
> Lucide is ISC, so it can simply be a dependency. See [`docs/icon-policy.md`](./icon-policy.md).

> **Why React `>=19` and not `>=18`.** Nothing in the library uses a React-19-only API — every
> provider is a `<Context.Provider>`, there is no `use()`, and the one inline ref callback returns no
> cleanup function — so React 18 would very likely work. The range says 19 anyway because **19 is the
> only version that is ever installed or tested**: the lockfile resolves React 19 and there is no
> 18-matrix run. A peer range should state what was proven, not what is hoped, and an install-time
> error is a better outcome than a runtime surprise inside someone's app. It widens the day an 18 run
> exists.

> **Node >= 22 is declared in `engines`.** npm prints `EBADENGINE` and pnpm fails outright under
> `strict-engines` if your app is on an older Node. That is deliberate — the library is built and
> gated only on Node 22 — but it is an install-time behaviour worth knowing about before you see it.
> `engines` constrains **building and installing** this package, not what your app's own runtime has
> to be.

> **Per-component subpaths.** Import from `jenosize-ui` (the barrel) **or** from a per-component
> subpath — `import { Input } from "jenosize-ui/input"`, `"jenosize-ui/select"`, …, plus
> `"jenosize-ui/form"` (RHF) and `"jenosize-ui/theme"` (ThemeProvider). One package, one
> `@import "jenosize-ui/theme.css"` + one `@source` cover every subpath — you do **not** re-import
> per subpath. **Nothing to install per subpath either** (bar the icon catalogue above), so
> `pnpm add jenosize-ui @base-ui/react` is the whole story. `jenosize-ui/form` needs no
> resolver package and no schema library on top.

---

## f) Quick start

```bash
# 1. install the library (tag-pinned) + peers
pnpm add jenosize-ui@"git+ssh://git@gitlab.jenosize.io/package/jenosize-ui.git#v1.0.0"
pnpm add react react-dom @base-ui/react@>=1
pnpm add -D tailwindcss @tailwindcss/postcss
```

```css
/* 2. app/global.css */
@import "tailwindcss";
@import "jenosize-ui/theme.css";
@source "../node_modules/jenosize-ui/dist";
```

```tsx
// 3. app/page.tsx — first component
import { Button } from "jenosize-ui";

export default function Page() {
  return (
    <main className="min-h-dvh bg-primary p-8 text-primary">
      <Button variant="primary" size="md">
        Get started
      </Button>
    </main>
  );
}
```

```tsx
// 4. (optional) theming — no-flash, SSR-safe. The script goes in the SERVER <head>,
//    the provider in a client boundary, and <html> takes suppressHydrationWarning.

// server layout — note the subpath: `jenosize-ui/theme-script`, NOT the root barrel.
import { ThemeScript } from "jenosize-ui/theme-script";

<html lang="en" suppressHydrationWarning>
  <head>
    <ThemeScript />
  </head>
  <body>
    <Providers>{children}</Providers>
  </body>
</html>;

// a client boundary ("use client" at the top of the file):
import { ThemeProvider, ThemeToggle, useTheme } from "jenosize-ui/theme";
<ThemeProvider defaultTheme="system">{children}</ThemeProvider>;
// then anywhere inside it: const { resolvedTheme, toggle } = useTheme();  // or <ThemeToggle />
```

> **`ThemeScript` has its own subpath, and it matters.** It is the only export that must render in
> the _server_ graph — it has to run before first paint or there is no point to it. It is hook-free,
> but the root barrel and `jenosize-ui/theme` both carry `ThemeProvider`, whose module-scope
> `createContext` does not exist in React's `react-server` build, so importing it from either one
> threw at import time. `jenosize-ui/theme-script` is built separately and shares no chunk with the
> client entries; verified by importing it under `node --conditions=react-server`.
>
> Everything else in the library ships a `"use client"` boundary, so a Server Component may import
> it directly and Next will render it on the client — you do NOT need `transpilePackages` for this,
> and it would not have helped anyway: it changes transpilation, not the `react-server` export
> condition. `ThemeProvider`/`ThemeToggle`/`useTheme` still need to sit inside a client boundary to
> be _useful_ (they hold state), which is a different thing from being importable.

That's it: install by tag, import `theme.css`, add `@source`, render a `<Button/>`.

### Routing — one line, or every nav click is a full page load

If your app is client-routed (Next App Router, React Router), tell the library what a link is.
Without this every `href` the library renders is a plain `<a>`, which is a **full document
navigation**: the bundle re-downloads, React re-mounts, and the shell's state — including the
sidebar's own scroll position — resets on every click.

```tsx
// a client boundary, at the app root — beside <ThemeProvider>
import { JenosizeUIProvider } from "jenosize-ui/provider";
import Link from "next/link";

<JenosizeUIProvider link={Link}>{children}</JenosizeUIProvider>;
```

One declaration covers every component that renders an `href` — `SidebarNavigation`,
`HeaderNavigation`, `Breadcrumb`, `DropdownMenu`, `Toast`, `Callout` and `Table`'s row actions.
`link` takes the **component itself** — `next/link` and React Router's `Link` are both `forwardRef`
components, and the library renders yours with `createElement`. The library merges `className`,
`aria-current`, children and handlers onto it, and `Link` forwards them to the anchor it draws.
React Router names the destination `to`, so that one needs a small wrapper — which must forward its
rest props, or the merged props are dropped:
`link={({ href, ...rest }) => <Link to={href} {...rest} />}`.

For one row rather than the whole app, the per-item escape hatch still wins:
`items={[{ label: "Members", href: "/members", render: <Link href="/members" /> }]}`.

**It is optional.** Mount nothing and every site renders the plain `<a href>` it always did. Full
doc: [`./link-policy.md`](./link-policy.md).

> **SSR note for `SidebarProvider`.** Read the remembered rail where the HTML is made, or the first
> paint is a guess:
>
> ```tsx
> // app/(admin)/layout.tsx — a server component
> import { cookies } from "next/headers";
> import { readSidebarState } from "jenosize-ui/sidebar-state";
>
> const sidebar = readSidebarState(await cookies(), { key: "app-sidebar" });
> return <SidebarProvider state={sidebar}>{children}</SidebarProvider>;
> ```
>
> `jenosize-ui/sidebar-state` is one of the **two entries with no client boundary** (the other is
> `theme-script`), so a server component can import it. It is a cookie and not `localStorage` because
> the server cannot read `localStorage` — and unlike the theme, no pre-paint script can correct the
> rail afterwards: collapsed is a different **tree**, not a class. Reading a cookie makes that segment
> dynamic; that is the price of the HTML being right for the visitor.

---

## g) Forms (optional subpath) and the template bridge

- **`jenosize-ui/form`** — a React Hook Form adapter for the Field-based controls.
  `react-hook-form` is a real **`dependency`**, so it arrives with the library and there is
  **nothing extra to install** — the tanstack shape (also an optional peer, so an app pinning
  its own v7 dedupes to one copy). The main `jenosize-ui` entry still never pulls it in: only
  `dist/form.js` imports it, so a consumer who skips this subpath ships zero bytes of it.
  You never import from `react-hook-form` either — every type has a house name
  (`FormPath`, `FormControl`, …) and the one runtime helper is re-exported as `useWatch`.
  There is no
  schema library in the contract: every rule is a `validate={{…}}` bag on the control,
  evaluated by our own resolver — we do **not** depend on `zod` or `@hookform/resolvers`,
  and neither does anything you install because of us. (Using zod as a predicate _inside_
  a `check` is fine — that is your dependency, not part of this contract.)
- **The RHF range is capped at `>=7.71 <8`, deliberately.** The adapter reads one private
  field (`control._formState`, for the live `dirtyFields` that `dirtyValues()` needs) through
  a cast, so TypeScript cannot see a major-version break — an uncapped range would let RHF 8
  install cleanly and then throw on submit. The cap converts that into an install-time error.
- Consuming `jenosize-ui` from a **`jenosize-template`** app (Tailwind/token
  coexistence, ThemeProvider at the providers-anchor, swapping the shadcn Button):
  see [`integration-template.md`](./integration-template.md).
