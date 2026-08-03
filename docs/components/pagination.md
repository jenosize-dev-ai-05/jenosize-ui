# Pagination

> Page navigation for a table, a card grid, or any paged list — responsive to its container, not the viewport.

- **Status:** ready
- **Primitive:** none (styled composition over `ButtonUtility`) — paging is a handful of buttons and a number.
- **Import:** `import { Pagination } from "jenosizeui"`
- **Peer deps:** none extra

## Anatomy

```
<Pagination>
 ├─ rows-per-page select     (@[30rem] and wider)
 ├─ total readout            (@[42rem] and wider)
 └─ controls
     ├─ first / previous
     ├─ number strip + ellipsis   (@[46rem] and wider)
     ├─ "Page [3] of 24"          (below @[46rem], or always in compact)
     └─ next / last
```

**Container queries, not viewport breakpoints.** The footer usually sits inside a card whose width
has nothing to do with the window — a table beside a sidebar is narrow on a wide screen. A viewport
breakpoint gets that backwards.

## Usage

```tsx
import { Pagination } from "jenosizeui";

const [page, setPage] = useState(1);

<Pagination page={page} pageCount={24} onPageChange={setPage} pageSize={10} onPageSizeChange={setPageSize} totalItems={240} />;
```

`<Table pagination>` renders one in its card footer, wired to `useTable` — you rarely place it by
hand for a table. Use it directly for a card grid or a list.

## Props

### `Pagination`

| Prop               | Type                                        | Default             | Description                                                                         |
| ------------------ | ------------------------------------------- | ------------------- | ----------------------------------------------------------------------------------- |
| `page`             | `number`                                    | —                   | The current page, **1-based**.                                                      |
| `pageCount`        | `number`                                    | —                   | Total number of pages. Floored at 1.                                                |
| `onPageChange`     | `(page: number) => void`                    | —                   | Fires with the clamped target page.                                                 |
| `pageSize`         | `number`                                    | —                   | Rows per page. Renders the select when paired with `onPageSizeChange`.              |
| `pageSizeOptions`  | `readonly number[]`                         | `[10, 25, 50, 100]` | The steps offered in the rows-per-page select.                                      |
| `onPageSizeChange` | `(size: number) => void`                    | —                   | Fires with the chosen page size.                                                    |
| `totalItems`       | `number`                                    | —                   | Renders the "240 results" readout.                                                  |
| `variant`          | `"numbered" \| "compact" \| "minimal"`      | `"numbered"`        | Full strip · arrows plus "Page X of Y" · arrows only.                               |
| `align`            | `"start" \| "center" \| "end" \| "between"` | `"between"`         | Horizontal distribution.                                                            |
| `density`          | `"default" \| "compact"`                    | `"default"`         | `compact` tightens **desktop** gaps only — mobile touch targets never shrink.       |
| `siblingCount`     | `number`                                    | `1`                 | Pages shown either side of the current one. Window width is `siblingCount * 2 + 5`. |
| `disabled`         | `boolean`                                   | `false`             | Disables every control (used while a table is loading).                             |
| `className`        | `string`                                    | —                   | Layout/spacing only, merged via `cn()`.                                             |

## Variants

- **`variant`** — **`numbered`** (full strip + go-to-page field + first/last) · `compact`
  (arrows + "Page X of Y", no strip) · `minimal` (arrows only).
- **`align`** — `start` · `center` · `end` · **`between`**. `between` is what a card footer wants:
  metadata left, controls right.
- **`density`** — **`default`** · `compact`.

## States

| State           | Treatment                                                                 |
| --------------- | ------------------------------------------------------------------------- |
| current page    | `bg-bg-muted` + `text-fg-secondary` + `aria-current="page"`               |
| hover           | `bg-bg-muted` + `text-fg-secondary`                                       |
| focus-visible   | 2px `outline-ring` at `offset-2`, raised `z-index` so it is never clipped |
| disabled (ends) | `opacity-50`, **disabled not hidden** — hiding would reflow the strip     |

## Tokens used

- `bg-bg` (fields) · `bg-bg-muted` (current/hover page fill)
- `text-fg` · `text-fg-muted` · `text-fg-quaternary` · `text-fg-secondary`
- `ring-border` (field hairlines) · `outline-ring` (focus)

## Accessibility

- Rendered as `<nav aria-label="Pagination">`.
- The current page carries `aria-current="page"`; every page button is labelled `Page N`.
- Arrows are labelled First / Previous / Next / Last, not left to their glyphs.
- The ellipsis is `aria-hidden` — it is a spacer, not a destination.
- The go-to-page field is a labelled textbox that commits on Enter or blur.

## Fixed by design (what we deliberately do NOT expose)

- **No compound parts** — no `Pagination.Item` / `.Prev` / `.Ellipsis`. The window is computed, not
  authored.
- **No dot / line (carousel) variants.** Those are a carousel indicator, not page navigation.
- No `as` / polymorphism, no per-internal `className` hooks.
- Out-of-range input is **clamped, never rejected** — an error message for "you typed a letter in a
  page box" is noise.
- **Seamless: no.** It is a standalone footer control, never placed inside an `<Input>` add-on.

## Do / Don't

- ✅ Let `useTable` own the state and spread it in, so the page-reset and clamp invariants apply.
- ✅ Use `compact` when the container is genuinely narrow and a strip would never show anyway.
- ❌ Don't hide the disabled end arrows — the strip will jump every time you reach an edge.
- ❌ Don't feed it a `page` you have not clamped; it will clamp, but the mismatch will confuse your
  own state.
