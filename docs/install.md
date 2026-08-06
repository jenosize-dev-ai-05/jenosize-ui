# Installing `jenosizeui` in a downstream project

`jenosizeui` is **never published to the npm registry**. It is consumed as a **git dependency**, pinned by
tag, across projects. This guide covers: (a) install forms, (b) private-repo auth, (c) packaging,
(d) Tailwind v4 setup, (e) peer deps, (f) quick start.

The repo's `package.json` `name` is **`jenosizeui`** — that is the name you import from, regardless of
the dependency key you use.

---

## a) Install via git (pin by tag)

Add to the consumer's `package.json` `dependencies`. The fragment after `#` is the **ref**:
`#v1.0.0` (tag, recommended), `#main` (branch), `#<commit-sha>`, or `#semver:^1.0.0`.

| Source                          | `package.json` value                                                                |
| ------------------------------- | ----------------------------------------------------------------------------------- |
| **GitLab** shorthand            | `"jenosizeui": "gitlab:group/jenosizeui#v1.0.0"`                                    |
| **GitHub** shorthand            | `"jenosizeui": "github:owner/jenosizeui#v1.0.0"`                                    |
| **Bitbucket** shorthand         | `"jenosizeui": "bitbucket:owner/jenosizeui#v1.0.0"`                                 |
| Generic **git+ssh**             | `"jenosizeui": "git+ssh://git@gitlab.example.com/group/jenosizeui.git#v1.0.0"`      |
| Generic **git+https**           | `"jenosizeui": "git+https://gitlab.example.com/group/jenosizeui.git#v1.0.0"`        |
| git+https + **semver range**    | `"jenosizeui": "git+https://gitlab.example.com/group/jenosizeui.git#semver:^1.0.0"` |
| Local **path** (npm/yarn)       | `"jenosizeui": "file:../jenosizeui"`                                                |
| Local **link** (pnpm workspace) | `"jenosizeui": "link:../jenosizeui"`                                                |
| Local **git** (file URL)        | `"jenosizeui": "git+file:///abs/path/jenosizeui#v1.0.0"`                            |

Or from the CLI (writes the same entry):

```bash
# tag-pinned (recommended)
pnpm add jenosizeui@"git+ssh://git@gitlab.example.com/group/jenosizeui.git#v1.0.0"
npm  i   github:owner/jenosizeui#v1.0.0
yarn add jenosizeui@github:owner/jenosizeui#v1.0.0

# local dev against a sibling checkout
pnpm add jenosizeui@link:../jenosizeui   # pnpm: symlink, live edits
npm  i   jenosizeui@file:../jenosizeui   # npm: copies into node_modules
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

CI: add a **deploy key** (read-only) for the `jenosizeui` repo and load it into the agent before install.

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
committed files): `git+https://oauth2:TOKEN@gitlab.example.com/group/jenosizeui.git#v1.0.0`.

> `.npmrc` auth only covers registry/tarball fetches — it does **not** authenticate git-protocol
> dependencies. For git deps, configure **git** auth (SSH agent or the `insteadOf` token rewrite
> above), not `.npmrc`.

---

## c) Packaging: prebuilt dist on tag (default) vs ship-source

### Default — prebuilt `dist/` committed at each release tag (recommended)

The release pipeline builds **ESM `.js` + `.d.ts` (+ precompiled `styles.css`)** into `dist/` and that
`dist/` is present at the tagged commit. Consumers get a **zero-build, reproducible** install that
works with any bundler.

`jenosizeui`'s `package.json`:

```jsonc
{
  "name": "jenosizeui",
  "version": "1.0.0",
  "type": "module",
  "sideEffects": ["*.css"],
  "files": ["dist"],
  "exports": {
    ".": { "types": "./dist/index.d.ts", "import": "./dist/index.js" },
    "./theme.css": "./dist/theme.css", // the @theme token layer (colors+type)
    "./styles.css": "./dist/styles.css", // precompiled utilities (dist path only)
  },
  "peerDependencies": {
    "react": ">=18",
    "react-dom": ">=18",
    "tailwindcss": ">=4",
    "@base-ui/react": ">=1",
  },
  // the hidden engines: real deps (so consumers install nothing) AND optional
  // peers (so an app pinning its own copy wins and dedupes to one).
  "dependencies": {
    "@tanstack/react-table": "^8.21.3",
    "clsx": "^2.1.1",
    "react-hook-form": "^7.80.0",
    "tailwind-merge": "^3.0.0",
  },
  "peerDependenciesMeta": { "react-hook-form": { "optional": true }, "@tanstack/react-table": { "optional": true } },
}
```

Pros: nothing to transpile, fastest, deterministic. Cons: release step must build before tagging.

### Alternative — ship TS/TSX source, consumer transpiles

Omit the build; `exports` points at `src/*.tsx`. The consumer's bundler compiles it.

- **Next.js:** add to `transpilePackages`:
  ```ts
  // next.config.ts
  export default { transpilePackages: ["jenosizeui"] };
  ```
- **Vite:** works out of the box; for SSR add `ssr: { noExternal: ["jenosizeui"] }`.

Pros: trivial releases. Cons: consumer must transpile TSX, builds are slower, and the consumer's
TS/JSX settings must be compatible. **Prefer the prebuilt-dist path** for reproducibility.

---

## d) Tailwind v4 setup in the consumer

`jenosizeui` ships styling as a **Tailwind v4 `@theme` token layer**, not a JS preset. The consumer must be
on **Tailwind v4** (no `tailwind.config.js` needed). In your global stylesheet:

```css
/* app/global.css */
@import "tailwindcss"; /* 1. Tailwind v4 engine                       */
@import "jenosizeui/theme.css"; /* 2. our @theme tokens + .dark remap          */

/* 3. let Tailwind SCAN the lib's class strings (node_modules is ignored by default) */
@source "../node_modules/jenosizeui/dist";
```

- `@source` is **required**: Tailwind does not scan `node_modules`, so without it the utility classes
  used inside `jenosizeui` produce no CSS. Point it at the installed package's `dist` (or `src` if you ship
  source). Adjust the relative path to your CSS file's location.
- `theme.css` already includes `@custom-variant dark (&:where(.dark, .dark *))`, so **class-based dark
  mode** works: toggle `class="dark"` on `<html>`.
- If you took the **prebuilt-dist** path and prefer not to let Tailwind regenerate utilities, you may
  instead `@import "jenosizeui/styles.css";` for the precompiled CSS. Most apps want the `@source`
  approach so lib + app utilities are merged and de-duplicated by one Tailwind pass.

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

`jenosizeui/styles.css` (the precompiled path) already contains this. On the `@source` path above you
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

| Peer                    | Required?                                                                                                                                    | Why                                                                                                                                        |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `react`, `react-dom`    | yes (>=18)                                                                                                                                   | runtime                                                                                                                                    |
| `tailwindcss` (v4)      | yes                                                                                                                                          | generates the utilities from our classes + tokens                                                                                          |
| `@base-ui/react`        | yes (>=1)                                                                                                                                    | headless primitive behind every interactive component                                                                                      |
| `react-hook-form`       | shipped as a real `dependency`, so you get it automatically; also declared an optional peer so an app pinning its own v7 dedupes to one copy | the engine behind `jenosizeui/form` (fully hidden — you never import from it; see [§g](#g-forms-optional-subpath-and-the-template-bridge)) |
| `@tanstack/react-table` | shipped as a real `dependency`, so you get it automatically; also declared an optional peer so an app pinning its own v8 dedupes to one copy | the engine behind `Table`/`useTable` (fully hidden — no TanStack type reaches our public API)                                              |

> **Per-component subpaths.** Import from `jenosizeui` (the barrel) **or** from a per-component
> subpath — `import { Input } from "jenosizeui/input"`, `"jenosizeui/select"`, …, plus
> `"jenosizeui/form"` (RHF) and `"jenosizeui/theme"` (ThemeProvider). One package, one
> `@import "jenosizeui/theme.css"` + one `@source` cover every subpath — you do **not** re-import
> per subpath. **Nothing to install per subpath either** — both engines
> (`react-hook-form`, `@tanstack/react-table`) are real `dependencies`, so
> `pnpm add jenosizeui @base-ui/react` is the whole story. `jenosizeui/form` needs no
> resolver package and no schema library on top.

---

## f) Quick start

```bash
# 1. install the library (tag-pinned) + peers
pnpm add jenosizeui@"git+ssh://git@gitlab.example.com/group/jenosizeui.git#v1.0.0"
pnpm add react react-dom @base-ui/react@>=1
pnpm add -D tailwindcss @tailwindcss/postcss
```

```css
/* 2. app/global.css */
@import "tailwindcss";
@import "jenosizeui/theme.css";
@source "../node_modules/jenosizeui/dist";
```

```tsx
// 3. app/page.tsx — first component
import { Button } from "jenosizeui";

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

// server layout — note the subpath: `jenosizeui/theme-script`, NOT the root barrel.
import { ThemeScript } from "jenosizeui/theme-script";

<html lang="en" suppressHydrationWarning>
  <head>
    <ThemeScript />
  </head>
  <body>
    <Providers>{children}</Providers>
  </body>
</html>;

// a client boundary ("use client" at the top of the file):
import { ThemeProvider, ThemeToggle, useTheme } from "jenosizeui/theme";
<ThemeProvider defaultTheme="system">{children}</ThemeProvider>;
// then anywhere inside it: const { resolvedTheme, toggle } = useTheme();  // or <ThemeToggle />
```

> **`ThemeScript` has its own subpath, and it matters.** It is the only export that must render in
> the _server_ graph — it has to run before first paint or there is no point to it. It is hook-free,
> but the root barrel and `jenosizeui/theme` both carry `ThemeProvider`, whose module-scope
> `createContext` does not exist in React's `react-server` build, so importing it from either one
> threw at import time. `jenosizeui/theme-script` is built separately and shares no chunk with the
> client entries; verified by importing it under `node --conditions=react-server`.
>
> Everything else in the library ships a `"use client"` boundary, so a Server Component may import
> it directly and Next will render it on the client — you do NOT need `transpilePackages` for this,
> and it would not have helped anyway: it changes transpilation, not the `react-server` export
> condition. `ThemeProvider`/`ThemeToggle`/`useTheme` still need to sit inside a client boundary to
> be _useful_ (they hold state), which is a different thing from being importable.

That's it: install by tag, import `theme.css`, add `@source`, render a `<Button/>`.

---

## g) Forms (optional subpath) and the template bridge

- **`jenosizeui/form`** — a React Hook Form adapter for the Field-based controls.
  `react-hook-form` is a real **`dependency`**, so it arrives with the library and there is
  **nothing extra to install** — the tanstack shape (also an optional peer, so an app pinning
  its own v7 dedupes to one copy). The main `jenosizeui` entry still never pulls it in: only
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
- Consuming `jenosizeui` from a **`jenosize-template`** app (Tailwind/token
  coexistence, ThemeProvider at the providers-anchor, swapping the shadcn Button):
  see [`integration-template.md`](./integration-template.md).
