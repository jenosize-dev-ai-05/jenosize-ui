# <ComponentName>

> One-line purpose. <= 140 chars.

- **Status:** draft
- **Primitive:** <headless lib + sub-components used> — _why best-in-slot (1 line)_
- **Import:** `import { <Name> } from "jenosize-ui"`
- **Peer deps:** <e.g. @base-ui/react> (none extra if pure styled)

## Anatomy

List the parts / sub-components and how they compose. Use a small tree, e.g.

```
<Name>.Root
 ├─ <Name>.Trigger
 └─ <Name>.Content
```

## Usage

A minimal, realistic code example showing the FIXED public API (TSX).

## Props

One table PER part. Columns: `Prop | Type | Default | Description`.
Types must be concrete unions for variants (e.g. `"sm" | "md" | "lg"`), not `string`.
Include the layout-only `className?: string` row where applicable.

## Variants

The FIXED variant axes (e.g. variant, size, color). For each: the allowed values, the default (bold), and a one-line visual description + which tokens drive it. Keep the set tight.

## States

hover / focus-visible / active / disabled / loading / error / open / selected — only those that apply. Describe the visual change and the token used (e.g. focus ring = `--color-brand-500`).

## Tokens used

Bullet list of the exact @theme token names this component consumes.

## Accessibility

Roles, keyboard interactions, ARIA — note what the primitive handles for free vs what we add.

## Fixed by design (what we deliberately do NOT expose)

Explicitly list the flexibility we are dropping (the "less customizable" promise), e.g. "no polymorphic 'as' prop", "no custom colors beyond the variant enum", "single-select only".

- **Seamless (required decision — see `docs/seamless-policy.md`):** state whether this component is
  seamless-capable. Either "seamless: yes (embeds flush in an `<Input>` add-on)" **or** the one-line
  reason it is not (e.g. "not seamless: a decorative dot has no box to strip and is not interactive").

## Do / Don't

- ✅ ...
- ❌ ...
