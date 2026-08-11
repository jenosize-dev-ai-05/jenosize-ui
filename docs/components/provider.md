# JenosizeUIProvider

> App-level configuration — what an `href` renders as, what the library's own copy says, and the date defaults. Every prop is optional.

- **Status:** ready
- **Primitive:** none — three nested React contexts, no DOM of its own.
- **Import:** `import { JenosizeUIProvider } from "jenosize-ui/provider"`
- **Peer deps:** none extra (`date-fns` for a `locale` object, already a dependency)

**Not a component in the usual sense.** It renders no element, has no variants, no states and no
appearance, so several of the sections below say so rather than inventing content. It lives at
`src/provider/`, not `src/components/provider/`, which is why `pnpm check:component provider` is
waived. The written source of truth for two of its four concerns is
[`../link-policy.md`](../link-policy.md) and [`../i18n-policy.md`](../i18n-policy.md); this spec is
the API surface only.

## Anatomy

```
<JenosizeUIProvider>          (no DOM — three contexts, in this order)
 ├─ LinkContext               ← link
 ├─ LabelsContext             ← labels          (merged with any outer provider, per scope)
 └─ LocaleContext             ← locale · timeZone · era · weekStartsOn   (merged per field)
     └─ children
```

**Mount it once, at the app root.** It is independent of `ThemeProvider` — that one owns a
_preference_ and writes `document.documentElement.classList` plus `localStorage["jz-theme"]`, while
this one owns _settings_ and writes nothing. Either may be the outer of the two.

**Every prop is optional, and mounting it with none set is a no-op by design.** Each of the ~110
built-in label defaults is byte-identical to the literal it replaced, and every date default is the
one the components shipped with, so an app that mounts this provider empty renders exactly what it
did before the provider existed — same DOM, same accessible names, same pixels.

## Usage

```tsx
import { JenosizeUIProvider } from "jenosize-ui/provider";
import Link from "next/link";
import { th } from "date-fns/locale";

<JenosizeUIProvider
  link={Link}
  labels={{
    table: { selectRow: "เลือกแถว", selectionCount: (c) => `เลือกแล้ว ${c.count} แถว` },
    pagination: { rowsPerPage: "แถวต่อหน้า" },
  }}
  locale={th}
  timeZone="Asia/Bangkok"
  era="be"
>
  {children}
</JenosizeUIProvider>;
```

React Router names the destination `to`, so it needs a wrapper — which **must forward its rest
props**, or the `className` and `aria-current` the library merges are lost:

```tsx
import { Link } from "react-router";

<JenosizeUIProvider link={({ href, ...rest }) => <Link to={href} {...rest} />}>{children}</JenosizeUIProvider>;
```

## Props

### JenosizeUIProvider

| Prop           | Type                                                                                                   | Default              | Description                                                                                                                                                                                                 |
| -------------- | ------------------------------------------------------------------------------------------------------ | -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `link`         | `LinkComponent` = `ComponentType<LinkProps>`                                                           | a plain `<a href>`   | What an `href` renders as, at the seven components that own one. Pass the router's link **component**, not an element. A per-item `render` still wins. See [`../link-policy.md`](../link-policy.md).        |
| `labels`       | `LibraryLabels`                                                                                        | the built-in English | The library's own copy, keyed by component scope (23 scopes, every key optional). A per-instance `labels` prop wins over this; a content prop wins over both. See [`../i18n-policy.md`](../i18n-policy.md). |
| `locale`       | `Locale` (date-fns)                                                                                    | `enUS`               | Weekday names, month captions and every printed date format. Does **not** set the week start.                                                                                                               |
| `timeZone`     | `string` (IANA)                                                                                        | the runtime zone     | The zone every instant is rendered in. Invalid or absent falls back to the runtime's.                                                                                                                       |
| `era`          | `"ce" \| "be"`                                                                                         | `"ce"`               | Which era the **printed** year uses. `"be"` is the Thai Buddhist era (CE + 543); every emitted `Date` stays CE.                                                                                             |
| `weekStartsOn` | `"locale" \| "sunday" \| "monday" \| "tuesday" \| "wednesday" \| "thursday" \| "friday" \| "saturday"` | `"monday"`           | Which day a week grid starts on. Monday in **every** locale — `"locale"` is the opt-in member that defers to the date-fns locale.                                                                           |
| `children`     | `React.ReactNode`                                                                                      | —                    | The subtree the settings apply to.                                                                                                                                                                          |

There is no `theme` prop (that is `ThemeProvider`), no `direction` prop (RTL is a layout audit, not
a setting) and no number/currency format prop (no component formats a number by locale today).

**Resolution is `prop ?? provider ?? the shipped default`, never a default parameter.** A default
parameter fires on `undefined`, which is exactly what an unset prop is, so it would shadow this
provider entirely — `weekStartsOn` shipped that way in four date components and the app-wide setting
silently did nothing. `src/lib/locale.integration.test.tsx` asserts all three tiers per field.

## Variants

**None.** There is no visual axis: the provider renders no element. The four settings are
independent — each has its own default and none changes what another does.

## States

**None** — no hover, focus, disabled or open state, because there is nothing to interact with.

The one behaviour worth knowing is **nesting**, and the three props differ:

| Prop                                           | Nested behaviour                                                                                              |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `labels`                                       | **merges** per scope AND per key — an inner provider that translates one table keeps the outer's other scopes |
| `locale` / `timeZone` / `era` / `weekStartsOn` | **merges** per field — changing `era` in a subtree keeps the outer `locale`                                   |
| `link`                                         | **replaces** — it is one value with no parts, so an inner provider that omits it **blanks** it                |

That last row is the sharp edge: a nested provider set up only to translate a subtree will silently
return every link beneath it to a full document navigation unless it passes `link` through too.

## Tokens used

**None.** The provider emits no class and no element, so it consumes no `@theme` token. Its
`labels` payload is text and its locale payload is data.

## Accessibility

The provider has no role and no accessible name — it is not in the accessibility tree at all. What it
does own is a11y **content**, and that is the point of two of its props:

- **`labels` is an accessibility feature first.** Roughly half of the ~110 strings it reaches are
  `sr-only` text, an `aria-label` or a live-region announcement — copy that is invisible to
  `pnpm test:visual`, to every screenshot and to a design review. Without this seam an app could
  restyle every pixel of the library and still ship an English screen reader.
- **`link` must not cost `aria-current`.** The library merges `aria-current="page"`, `target` and
  `rel` onto whatever element the app's `link` returns, so a wrapper that forwards only `children`
  drops them: the active nav row still renders its brand fill and says nothing to assistive tech.
  Forward `{...rest}`.
- A destination the router cannot own stays a plain `<a>` whatever is configured — `target="_blank"`,
  anything carrying a scheme (`https:`, `mailto:`, `tel:`), a protocol-relative `//host`, and a bare
  `#fragment`. A row with no destination stays a `<button>`, because an `<a>` has no role without
  `href` and no disabled state at all.

## Fixed by design (what we deliberately do NOT expose)

- **No `theme`.** Theming is `ThemeProvider` (`jenosize-ui/theme`) — a preference that writes the
  document and `localStorage`, a different concern with a different lifetime.
- **No bundled translations.** The library ships English defaults and a seam. A `th` bundle is the
  app's file, fed from its own i18n runtime; shipping one here would make the library own words it
  cannot review.
- **No `{token}` string grammar for labels.** An interpolating key is a function, because a
  mini-templating language cannot express a plural and `Intl.PluralRules` belongs to the app.
- **No central default-label registry.** Defaults are passed into `useLabels` by each component, so a
  `Badge`-only bundle never drags in Table and Calendar (`pnpm treeshake:check` defends this).
- **No locale-derived week start.** `weekStartsOn` stays Monday in every locale; most locales are
  Sunday-start and that is not what a work calendar wants. `"locale"` is the opt-in.
- **No per-form / per-page scope.** App-wide IS i18n and per-instance IS the one-off; a third tier in
  between has no job. Same rule `src/form/messages.tsx` set for validation copy.
- **No `direction` / RTL.** Logical properties are a layout audit across every component, not a
  setting one prop can turn on.
- **Seamless:** not applicable — `seamless` strips a component's box, and this one has no box, no
  border and no element.

## Do / Don't

- ✅ Mount it once at the app root, and pass the router's link **component** (`link={Link}`) — the
  library renders it with `createElement`, so a `forwardRef` object works bare.
- ✅ Forward the rest props in a wrapper: `link={({ href, ...rest }) => <Link to={href} {...rest} />}`.
- ✅ Memoise a `labels` object built from `t()`, so a new object per render does not re-merge the
  table every time.
- ✅ Set `locale` / `era` here rather than on each `<DatePicker>` — the seventh call site is the one
  that forgets `era` and prints a Gregorian year to a Thai user.
- ❌ Don't pass an element (`link={<Link />}`) or a string tag (`link="a"`) — the type rejects both.
- ❌ Don't nest a second provider for labels alone if the outer one sets `link`: `link` **replaces**,
  so pass it through or every link beneath becomes a full document navigation.
- ❌ Don't translate a per-instance content prop through `labels` — `placeholder`, `emptyMessage`,
  `label`, `aria-label`, `removeLabel` and `dismissLabel` stay props and still win.
- ❌ Don't reword an English default expecting `labels` to be the fix; a changed built-in default is a
  bug, because the byte-identical guarantee is what keeps every committed baseline valid.
