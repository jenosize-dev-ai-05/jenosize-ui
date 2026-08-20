# jenosize-ui

An **opinionated** React component library. Every interactive component ships **fixed styling that
is ours**, built on a best-in-slot **headless primitive** ([Base UI](https://base-ui.com) —
`@base-ui/react`); behavior + accessibility come from the primitive, the look comes from us.

It is **opinionated, not flexible**: few fixed variants, strong defaults, no arbitrary color/style
props. `className` is for layout/spacing only. Published to npm as **`jenosize-ui`** (MIT), and
still installable as a **git dependency** pinned by tag.

**ESM-only, Node ≥ 22.** There is no `main`, no `types`, and no `require` export condition — the
package resolves through `exports` alone. A CJS `require()`, or any tool that ignores `exports`,
resolves nothing.

- **Specs:** [`docs/`](./docs/) — the per-component contracts, theme tokens, and typography.
- **Implementation plan:** [`docs/IMPLEMENTATION-PLAN.md`](./docs/IMPLEMENTATION-PLAN.md).
- **Install guide:** [`docs/install.md`](./docs/install.md).

## Components (57)

`AreaChart` · `Avatar` · `Badge` · `BarChart` · `Breadcrumb` · `Button` · `Calendar` · `Callout` ·
`Card` · `Carousel` · `Checkbox` · `ColorInput` · `ColorPicker` · `Combobox` · `DateCalendar` · `DateInput` · `DatePicker` · `Dialog` · `Drawer` ·
`DropdownMenu` · `Dropzone` · `FileList` · `FileTrigger` · `HeaderNavigation` · `Illustration` · `Indicator` ·
`InlineBanner` · `Input` ·
`KanbanBoard` · `LineChart` · `NumberInput` · `Pagination` · `PaymentInput` · `PieChart` ·
`Popover` · `Progress` · `ProgressSteps` · `QrCode` ·
`RadarChart` · `RadialChart` · `RadioGroup` · `RichTextEditor` · `ScrollArea` · `Select` · `Separator` · `SidebarNavigation` · `Skeleton` · `Slider` ·
`Switch` · `Table` · `Tabs` · `Tag` · `TagInput` · `Textarea` · `Toast` · `Tooltip` · `Tree` ·
`VerificationCodeInput`

Plus a **~2,600-icon catalogue** on its own subpaths (`jenosize-ui/icons` ＋ `/payment` `/app`
`/integration` `/flag`) and a **form layer** on `jenosize-ui/form`. One spec per component in
[`docs/components/`](./docs/components/); `pnpm index:check` keeps this list honest.

## Quick start

```bash
# install from npm + peers
pnpm add jenosize-ui
pnpm add react react-dom @base-ui/react
pnpm add -D tailwindcss @tailwindcss/postcss      # or @tailwindcss/vite
# nothing else — the hidden engines (react-hook-form, @tanstack/react-table, date-fns,
# @date-fns/tz, react-day-picker) are real dependencies and come with the library.
# The icon catalogue needs nothing extra — lucide-react is a plain dependency.
```

```css
/* app/global.css — Tailwind v4 (CSS-first, no tailwind.config.js) */
@import "tailwindcss";
@import "jenosize-ui/theme.css"; /* @theme tokens + .dark remap   */
@source "../node_modules/jenosize-ui/dist"; /* let Tailwind scan the lib      */
/* …or skip @source and use the precompiled bundle: @import "jenosize-ui/styles.css"; */
```

```tsx
import { Button } from "jenosize-ui";

export default function Page() {
  return (
    <main className="min-h-dvh bg-primary p-8 text-primary">
      <Button variant="primary">Get started</Button>
    </main>
  );
}
```

Toggle dark mode by putting `class="dark"` on `<html>`.

## Develop

```bash
pnpm install
pnpm hooks:install  # once per clone — activates the pre-commit/pre-push gates
pnpm dev            # Vite playground at http://localhost:5173
pnpm typecheck      # tsc --noEmit
pnpm build          # ESM .js + .d.ts + theme.css + styles.css → dist/
```

Releasing (maintainer): `pnpm release <patch|minor|major> --push --npm` runs the full gate suite,
bumps + changelogs, commits the built `dist/` onto the tag (never onto `main`), pushes branch + tag,
then publishes to npm. That local step **is** the publisher — there is no CI in the loop; see
[`docs/install.md` §c](./docs/install.md).

`--npm` is opt-in and refused alongside `--skip-checks` or without `--push`: a git push is
retryable, an npm publish is a one-way door.

Add **`--npm-tag next`** to publish a version that is installable by name but is **not** what a bare
`pnpm add jenosize-ui` resolves to — the way to test the real tarball before it becomes everyone's
default. Promote it with `npm dist-tag add jenosize-ui@<version> latest`.

## License

MIT — see [`LICENSE`](./LICENSE).

This package redistributes third-party artwork (national flags, payment/app/integration brand
marks, and four illustrations) under separate permissive licences. Their copyright notices and
full licence texts are in [`THIRD-PARTY-NOTICES.md`](./THIRD-PARTY-NOTICES.md), which ships inside
the package. The Tier-2 core icon catalogue (`jenosize-ui/icons`) contains **no** glyph data — it
re-exports lucide-react (ISC), which installs automatically as a plain dependency, so there is no
optional peer to install and no upstream terms for a consumer to accept. See
[`docs/icon-policy.md`](./docs/icon-policy.md) § Licensing.

The brand marks and flags are third-party trademarks. MIT grants copyright permission, never
trademark rights, and their inclusion implies no affiliation or endorsement.
