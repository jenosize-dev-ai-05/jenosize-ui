# jenosize-ui — Implementation Plan

> ⚠️ **ARCHIVED — finished work, kept for provenance only. Do not follow this document.**
>
> All five phases shipped. It is frozen at "Phase 1 ← _this phase_", says "before scaling to the
> other 14" when 28 components ship, describes a Sonner toast backend that never existed, and its
> LOCKED sizing rule predates the toggle family's two-step ladder. AGENTS.md §4 is the live version.
> Authoritative today: **AGENTS.md** for the house rules, `docs/components/*.md` for the specs.

Building the library from the (audited + remediated) specs in `./components/`. Five phases,
each ending in a buildable, reviewable checkpoint. Phase 1 validates the whole
spec → code → render pipeline on two pilot components before scaling to the other 14.

**Primitive package:** **`@base-ui/react` (1.6.x)** — the current official MUI Base UI package.
It was formerly published as `@base-ui-components/react` (now npm-deprecated and renamed); the specs,
`install.md`, and code were all synced to the new name in Phase 5.

**Toolchain:** Tailwind CSS v4 (CSS-first `@theme`), `tsup` for the library build (ESM `.js` + `.d.ts`),
Vite + `@tailwindcss/vite` for the dev playground, `tailwind-merge` + `clsx` for `cn()`. Node 22 / pnpm.

---

## Phase 1 — Foundation & pipeline validation ← _this phase_

Goal: prove the pipeline end-to-end with the smallest real slice.

- Project scaffold: `package.json` (name `jenosize-ui`, ESM, exports, peer deps), `tsconfig`, `tsup`, `.gitignore`.
- `src/styles/theme.css` — the real `@theme` token layer (colors/radii/shadows + typography + `.dark` remap), transcribed from `theme.md` + `typography.md`.
- `src/lib/cn.ts` — `clsx` + `tailwind-merge`.
- **Pilot components:** `Button` (Base UI `useRender`, 5 variants × 3 sizes, icon/loading/iconOnly/fullWidth) and `Input` (Base UI `Field`, `invalid` + `error?` contract, sizes, affix/icon slots, password reveal).
- `src/index.ts` barrel export.
- `playground/` — Vite app that imports `theme.css` + renders the pilots in light/dark.
- **Exit criteria:** `pnpm build` emits `dist/` (`.js` + `.d.ts` + `theme.css`); `pnpm typecheck` clean; playground renders.

## Phase 2 — Form controls

`textarea`, `select`, `combobox`, `checkbox`, `radio`, `switch`. Reuse the Phase-1 `Field` +
`invalid/error` validity contract, the `sm|md|lg` size convention, and `(value, event)` callbacks.
Fan-out: one agent per component against its spec, then a consistency pass.

## Phase 3 — Overlays & navigation

`dialog`, `dropdown-menu`, `tooltip`, `tabs`. Shared positioning/portal/focus-trap patterns.

## Phase 4 — Display & feedback

`badge` (pure styled), `avatar` (Base UI `Avatar`, `role="img"` fallback), `toast`
(Base UI `Toast` + optional Sonner backend).

## Phase 5 — Packaging & release

Finalize `exports` (`.`, `./theme.css`, precompiled `./styles.css`), prebuilt `dist/` on tag,
dark-mode visual QA, CI build-on-tag, sync specs ↔ code (incl. the `@base-ui/react` rename), tag `v0.1.0`.

---

### Conventions locked in Phase 1 (every later component follows these)

- **Styling:** Tailwind utilities over `@theme` semantic-role tokens only (`bg-brand-solid`, `text-primary`, `ring-focus-ring`, …); no raw ramp stops in components; no `tailwind.config.js`.
- **Variants:** small `cva`-like map keyed by concrete unions; default in the type.
- **`className`:** layout/spacing only, merged via `cn()`; never restyles internals.
- **Validity:** `invalid?: boolean` (+ `error?: string`) wired through Base UI `Field`.
- **Polymorphism:** Base UI `render` prop via `useRender` — no `as` string prop.
- **Sizing:** `sm` (h-9) · **`md` (h-10)** · `lg` (h-11), per `theme.md` §3.
